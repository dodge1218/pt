import { createHash } from "node:crypto";
import type { HandoffEventType, HandoffState, WorkActorKind, WorkReviewDecision } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./prisma";
import { eligibleReimbursement, reportedMetricsSchema } from "./work-metrics";
import { redactRecord } from "./redact";

export type WorkActor =
  | { kind: "HUMAN"; id: string }
  | { kind: "AGENT"; id: string };

export class HandoffError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "HandoffError";
  }
}

const referenceSchema = z.object({
  uri: z.string().min(1).max(2000),
  label: z.string().max(200).optional(),
  summary: z.string().max(1000).optional(),
  visibility: z.enum(["private", "shared", "public"]).default("private"),
  version: z.string().max(200).optional(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
}).strict();

export const packetInputSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(10000),
  goal: z.string().trim().min(1).max(4000),
  scope: z.string().trim().min(1).max(8000),
  constraints: z.array(z.string().trim().min(1).max(1000)).max(50).default([]),
  acceptanceCriteria: z.array(z.string().trim().min(1).max(1000)).min(1).max(50),
  contextReferences: z.array(referenceSchema).max(50).default([]),
  allowedAuthority: z.array(z.enum(["read", "propose", "edit_shared_state", "external_action"])).max(4).default(["read", "propose"]),
  budget: z.object({
    amount: z.number().nonnegative().optional(),
    currency: z.string().length(3).optional(),
    source: z.string().max(200).optional(),
    enforcement: z.enum(["informational", "external_policy"]).default("informational"),
  }).strict().optional(),
  expiresAt: z.string().datetime().optional(),
  dependencies: z.array(z.string().max(200)).max(50).default([]),
  outputFormat: z.string().max(2000).optional(),
  recipient: z.object({ kind: z.enum(["HUMAN", "AGENT"]), id: z.string().min(1).max(200) }).strict().optional(),
  visibility: z.enum(["PRIVATE", "PUBLIC"]).default("PRIVATE"),
  bridgeId: z.string().optional(),
  projectId: z.string().optional(),
}).strict();

const commandSchemas = {
  claim: z.object({ expectedRevision: z.number().int().nonnegative() }).strict(),
  clarify: z.object({ expectedRevision: z.number().int().nonnegative(), question: z.string().trim().min(1).max(4000) }).strict(),
  answer: z.object({ expectedRevision: z.number().int().nonnegative(), answer: z.string().trim().min(1).max(8000) }).strict(),
  handoff: z.object({
    expectedRevision: z.number().int().nonnegative(),
    recipient: z.object({ kind: z.enum(["HUMAN", "AGENT"]), id: z.string().min(1).max(200) }).strict(),
    reason: z.string().trim().min(1).max(4000),
  }).strict(),
  submit: z.object({
    expectedRevision: z.number().int().nonnegative(),
    runtime: z.string().max(120).optional(),
    provider: z.string().max(120).optional(),
    model: z.string().max(160).optional(),
    sessionId: z.string().max(300).optional(),
    summary: z.string().trim().min(1).max(8000),
    done: z.string().max(8000),
    notDone: z.string().max(8000),
    outputReferences: z.array(referenceSchema).max(50).default([]),
    evidenceReferences: z.array(referenceSchema).max(100).default([]),
    provenance: z.record(z.string(), z.unknown()).default({}),
    reportedMetrics: reportedMetricsSchema.default({}),
  }).strict(),
  review: z.object({
    offerReimbursement: z.boolean().optional(),
    expectedRevision: z.number().int().nonnegative(),
    submissionVersion: z.number().int().positive(),
    decision: z.enum(["ACCEPT", "PARTIAL", "REQUEST_CHANGES", "REJECT", "ESCALATE"]),
    rationale: z.string().trim().min(1).max(8000),
    criteriaResults: z.array(z.object({
      criterion: z.string().min(1).max(1000),
      outcome: z.enum(["accept", "change", "reject", "not_checked"]),
      note: z.string().max(2000).optional(),
    }).strict()).max(50).default([]),
    nextAction: z.string().max(2000).optional(),
  }).strict(),
  abandon: z.object({ expectedRevision: z.number().int().nonnegative(), reason: z.string().trim().min(1).max(4000) }).strict(),
};

export type HandoffCommandName = keyof typeof commandSchemas;

export async function createWorkPacket(actorUserId: string, input: unknown, idempotencyKey: string) {
  if (!/^[A-Za-z0-9._:-]{8,200}$/.test(idempotencyKey)) throw new HandoffError("A valid idempotencyKey is required");
  const parsed = packetInputSchema.safeParse(input);
  if (!parsed.success) throw new HandoffError("Invalid work packet: " + parsed.error.issues.map((issue) => issue.path.join(".") + ": " + issue.message).join("; "));
  const data = parsed.data;
  const actor: WorkActor = { kind: "HUMAN", id: actorUserId };
  const safe = redactRecord(data);
  const requestHash = hash({ actor, packet: safe });
  try {
   return await prisma.$transaction(async (tx) => {
    const prior = await tx.workPacket.findUnique({ where: { createRequestKey: idempotencyKey }, include: packetInclude });
    if (prior) {
      if (prior.createRequestHash !== requestHash || prior.ticket.authorId !== actorUserId) throw new HandoffError("Creation idempotency key was used for a different request", 409);
      return prior;
    }
    await assertPacketScope(tx, actorUserId, data.bridgeId, data.projectId);
    if (data.recipient?.kind === "HUMAN") await assertUserInScope(tx, { authorId: actorUserId, bridgeId: data.bridgeId }, data.recipient.id);
    if (data.recipient?.kind === "AGENT") await assertAgentInScope(tx, { authorId: actorUserId, bridgeId: data.bridgeId }, data.recipient.id);
    const ticket = await tx.ticket.create({
      data: {
        title: safe.title,
        content: safe.description,
        type: "PROPOSAL",
        visibility: safe.visibility,
        bridgeId: data.bridgeId,
        projectId: data.projectId,
        authorId: actorUserId,
      },
    });
    const packet = await tx.workPacket.create({
      data: {
        ticketId: ticket.id,
        createRequestKey: idempotencyKey,
        createRequestHash: requestHash,
        goal: safe.goal,
        scope: safe.scope,
        constraints: JSON.stringify(safe.constraints),
        acceptanceCriteria: JSON.stringify(safe.acceptanceCriteria),
        contextReferences: JSON.stringify(safe.contextReferences),
        allowedAuthority: JSON.stringify(safe.allowedAuthority),
        budget: safe.budget ? JSON.stringify(safe.budget) : null,
        outputFormat: safe.outputFormat,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        dependencies: JSON.stringify(safe.dependencies),
        recipientKind: data.recipient?.kind as WorkActorKind | undefined,
        recipientId: data.recipient?.id,
      },
    });
    const eventPayload = { packet: safe, actor };
    await tx.workEvent.create({
      data: {
        packetId: packet.id,
        type: "CREATED",
        actorKind: actor.kind,
        actorId: actor.id,
        idempotencyKey: "created:" + idempotencyKey,
        requestHash: hash(eventPayload),
        payload: JSON.stringify(redactRecord(eventPayload)),
      },
    });
    return tx.workPacket.findUniqueOrThrow({ where: { id: packet.id }, include: packetInclude });
   });
  } catch (error) {
    if (isUniqueError(error)) {
      const prior = await prisma.workPacket.findUnique({ where: { createRequestKey: idempotencyKey }, include: packetInclude });
      if (prior?.createRequestHash === requestHash && prior.ticket.authorId === actorUserId) return prior;
      throw new HandoffError("Conflicting duplicate packet creation", 409);
    }
    throw error;
  }
}

export async function getWorkPacket(ticketId: string, actor: WorkActor) {
  const packet = await prisma.workPacket.findUnique({
    where: { ticketId },
    include: packetInclude,
  });
  if (!packet || packet.ticket.deletedAt) throw new HandoffError("Work packet not found", 404);
  await assertCanRead(packet, actor);
  return packet;
}

export async function transitionWorkPacket(params: {
  ticketId: string;
  actor: WorkActor;
  command: HandoffCommandName;
  idempotencyKey: string;
  input: unknown;
}) {
  if (!/^[A-Za-z0-9._:-]{8,200}$/.test(params.idempotencyKey)) throw new HandoffError("A valid idempotencyKey is required");
  if (!Object.hasOwn(commandSchemas, params.command)) throw new HandoffError("Unknown work-packet command");
  const schema = commandSchemas[params.command];
  const parsed = schema.safeParse(params.input);
  if (!parsed.success) throw new HandoffError("Invalid command: " + parsed.error.issues.map((issue) => issue.path.join(".") + ": " + issue.message).join("; "));
  const commandData = redactRecord(parsed.data as Record<string, unknown>);
  const requestHash = hash({ command: params.command, input: commandData });

  try {
    return await prisma.$transaction(async (tx) => {
      const packet = await tx.workPacket.findUnique({
        where: { ticketId: params.ticketId },
        include: { ticket: { select: { id: true, authorId: true, bridgeId: true, visibility: true, deletedAt: true } } },
      });
      if (!packet || packet.ticket.deletedAt) throw new HandoffError("Work packet not found", 404);
      await assertCanRead(packet, params.actor, tx);
      const prior = await tx.workEvent.findUnique({
        where: { packetId_idempotencyKey: { packetId: packet.id, idempotencyKey: params.idempotencyKey } },
      });
      if (prior) {
        if (prior.requestHash !== requestHash || prior.actorKind !== params.actor.kind || prior.actorId !== params.actor.id) {
          throw new HandoffError("Idempotency key was already used for a different request", 409);
        }
        return { packet: await tx.workPacket.findUniqueOrThrow({ where: { id: packet.id }, include: packetInclude }), event: prior, idempotent: true };
      }

      const input = commandData as Record<string, any>;
      if (packet.expiresAt && packet.expiresAt <= new Date() && !isTerminal(packet.state)) {
        const event = await expirePacket(tx, packet);
        return { packet: await tx.workPacket.findUniqueOrThrow({ where: { id: packet.id }, include: packetInclude }), event, expired: true };
      }
      if (input.expectedRevision !== packet.revision) throw new HandoffError("Stale packet revision; inspect the current packet and retry", 409);

      const actorCanWork = await assertCanWork(tx, packet, params.actor);
      let eventType: HandoffEventType;
      let nextState: HandoffState;
      let payload: Record<string, unknown> = input;
      let update: Record<string, unknown> = { revision: { increment: 1 } };

      switch (params.command) {
        case "claim":
          requireState(packet.state, ["READY", "REVISION_REQUESTED", "PARTIALLY_ACCEPTED"]);
          if (!actorCanWork) throw new HandoffError("Only an assigned recipient or authorized collaborator can claim", 403);
          eventType = "CLAIMED";
          nextState = "CLAIMED";
          update.claimedByKind = params.actor.kind;
          update.claimedById = params.actor.id;
          update.nextAction = null;
          break;
        case "clarify":
          requireState(packet.state, ["CLAIMED"]);
          if (!actorCanWork || !isCurrentClaim(packet, params.actor)) throw new HandoffError("Only the claimant can request clarification", 403);
          eventType = "CLARIFICATION_REQUESTED";
          nextState = "CLARIFICATION_REQUESTED";
          update.nextAction = input.question;
          break;
        case "answer":
          requireState(packet.state, ["CLARIFICATION_REQUESTED"]);
          await assertCanReview(tx, packet, params.actor);
          eventType = "CLARIFICATION_ANSWERED";
          nextState = "CLAIMED";
          update.nextAction = null;
          break;
        case "handoff":
          requireState(packet.state, ["READY", "CLAIMED", "REVISION_REQUESTED", "PARTIALLY_ACCEPTED"]);
          if (!actorCanWork && params.actor.id !== packet.ticket.authorId) throw new HandoffError("Not allowed to hand off this packet", 403);
          if (input.recipient.kind === "HUMAN") {
            await assertUserInScope(tx, packet.ticket, input.recipient.id);
          } else {
            await assertAgentInScope(tx, packet.ticket, input.recipient.id);
          }
          eventType = "HANDED_OFF";
          nextState = "READY";
          update.recipientKind = input.recipient.kind;
          update.recipientId = input.recipient.id;
          update.claimedByKind = null;
          update.claimedById = null;
          update.nextAction = input.reason;
          break;
        case "submit": {
          requireState(packet.state, ["CLAIMED"]);
          if (!isCurrentClaim(packet, params.actor)) throw new HandoffError("Only the current claimant can submit", 403);
          const version = packet.currentSubmission + 1;
          const submissionContent = { ...input, version, actor: params.actor };
          const contentHash = hash(submissionContent);
          const submission = await tx.workSubmission.create({
            data: {
              packetId: packet.id,
              version,
              actorKind: params.actor.kind,
              actorId: params.actor.id,
              runtime: input.runtime,
              provider: input.provider,
              model: input.model,
              sessionId: input.sessionId,
              summary: input.summary,
              done: input.done,
              notDone: input.notDone,
              outputReferences: JSON.stringify(input.outputReferences),
              evidenceReferences: JSON.stringify(input.evidenceReferences),
              provenance: JSON.stringify(input.provenance),
              reportedMetrics: JSON.stringify(input.reportedMetrics),
              contentHash,
              idempotencyKey: params.idempotencyKey,
            },
          });
          eventType = "SUBMITTED";
          nextState = "SUBMITTED";
          update.currentSubmission = version;
          update.nextAction = "Human review required";
          payload = { ...input, submissionId: submission.id, version, contentHash };
          break;
        }
        case "review": {
          requireState(packet.state, ["SUBMITTED"]);
          await assertCanReview(tx, packet, params.actor);
          if (input.submissionVersion !== packet.currentSubmission) throw new HandoffError("Review must target the current submission version", 409);
          const submission = await tx.workSubmission.findUnique({
            where: { packetId_version: { packetId: packet.id, version: input.submissionVersion } },
          });
          if (!submission) throw new HandoffError("Submission not found", 404);
          const expectedCriteria = parseJson(packet.acceptanceCriteria);
          const submittedCriteria = input.criteriaResults as Array<{ criterion: string; outcome: string }>;
          if (!Array.isArray(expectedCriteria) || submittedCriteria.length !== expectedCriteria.length ||
              expectedCriteria.some((criterion: string) => submittedCriteria.filter((result) => result.criterion === criterion).length !== 1)) {
            throw new HandoffError("Review must record exactly one result for every acceptance criterion");
          }
          if (input.decision === "ACCEPT" && submittedCriteria.some((result) => result.outcome !== "accept")) {
            throw new HandoffError("Accept requires an explicit accept result for every criterion");
          }
          if (input.decision === "PARTIAL" && (!submittedCriteria.some((result) => result.outcome === "accept") || submittedCriteria.every((result) => result.outcome === "accept"))) {
            throw new HandoffError("Partial acceptance requires at least one accepted and one unresolved criterion");
          }
          if (input.decision === "REQUEST_CHANGES" && !submittedCriteria.some((result) => result.outcome === "change")) {
            throw new HandoffError("Requesting changes requires at least one criterion marked change");
          }
          // Derive both amount and beneficiary from the reviewed version.
          // A bridge reviewer can accept work but cannot offer the owner's funds.
          let reimbursementOffer;
          if (input.offerReimbursement) {
            if (params.actor.id !== packet.ticket.authorId) {
              throw new HandoffError("Only the ticket owner can offer reimbursement", 403);
            }
            if (input.decision !== "ACCEPT" || packet.ticket.visibility !== "PRIVATE") {
              throw new HandoffError("Offers require acceptance of a private submission");
            }
            const metrics = reportedMetricsSchema.safeParse(parseJson(submission.reportedMetrics));
            const evidence = z.array(referenceSchema).safeParse(parseJson(submission.evidenceReferences));
            const evidenceCount = evidence.data?.filter((ref) => ref.uri.trim() && ref.uri !== "[REDACTED]").length ?? 0;
            const amount = metrics.success && eligibleReimbursement(metrics.data, evidenceCount);
            if (!amount) {
              throw new HandoffError("Offers require a reported USD token cost, source, token count and evidence");
            }
            const recipientUserId = submission.actorKind === "HUMAN"
              ? submission.actorId
              : submission.actorKind === "AGENT"
                ? (await tx.agentProxy.findUnique({ where: { id: submission.actorId }, select: { ownerId: true } }))?.ownerId
                : null;
            if (!recipientUserId || recipientUserId === params.actor.id) {
              throw new HandoffError("Offers require another contributor");
            }
            await assertUserInScope(tx, packet.ticket, recipientUserId);
            reimbursementOffer = { amount, currency: "USD", recipientUserId };
          }
          const stateByDecision: Record<string, HandoffState> = {
            ACCEPT: "ACCEPTED",
            PARTIAL: "PARTIALLY_ACCEPTED",
            REQUEST_CHANGES: "REVISION_REQUESTED",
            REJECT: "REJECTED",
            ESCALATE: "ESCALATED",
          };
          nextState = stateByDecision[input.decision];
          eventType = "REVIEWED";
          const review = await tx.workReview.create({
            data: {
              submissionId: submission.id,
              reviewerUserId: params.actor.id,
              decision: input.decision as WorkReviewDecision,
              rationale: input.rationale,
              criteriaResults: JSON.stringify(input.criteriaResults),
              nextAction: input.nextAction,
              idempotencyKey: params.idempotencyKey,
            },
          });
          payload = {
            ...input,
            reviewId: review.id,
            submissionId: submission.id,
            contentHash: submission.contentHash,
            ...(reimbursementOffer ? { reimbursementOffer } : {}),
          };
          update.nextAction = input.nextAction || decisionNextAction(input.decision);
          if (nextState === "ACCEPTED") {
            await tx.ticket.update({ where: { id: packet.ticketId }, data: { status: "RESOLVED" } });
          } else if (nextState === "REVISION_REQUESTED" || nextState === "PARTIALLY_ACCEPTED") {
            await tx.ticket.update({ where: { id: packet.ticketId }, data: { status: "IN_PROGRESS" } });
          }
          break;
        }
        case "abandon":
          requireState(packet.state, ["READY", "CLAIMED", "CLARIFICATION_REQUESTED", "SUBMITTED", "REVISION_REQUESTED", "PARTIALLY_ACCEPTED"]);
          if (params.actor.kind === "AGENT" && !isCurrentClaim(packet, params.actor)) throw new HandoffError("Only the current claimant or owner can abandon", 403);
          if (params.actor.kind === "HUMAN" && params.actor.id !== packet.ticket.authorId) throw new HandoffError("Only the owner can abandon", 403);
          eventType = "ABANDONED";
          nextState = "ABANDONED";
          update.nextAction = input.reason;
          break;
      }

      const changed = await tx.workPacket.updateMany({
        where: { id: packet.id, revision: packet.revision, state: packet.state },
        data: { state: nextState, ...update },
      });
      if (changed.count !== 1) throw new HandoffError("Packet changed concurrently; inspect the current packet and retry", 409);
      const event = await tx.workEvent.create({
        data: {
          packetId: packet.id,
          type: eventType,
          actorKind: params.actor.kind,
          actorId: params.actor.id,
          idempotencyKey: params.idempotencyKey,
          requestHash,
          payload: JSON.stringify(redactRecord(payload)),
        },
      });
      if (eventType === "CLAIMED") {
        await tx.ticket.updateMany({ where: { id: packet.ticketId, status: "OPEN" }, data: { status: "IN_PROGRESS" } });
      }
      return { packet: await tx.workPacket.findUniqueOrThrow({ where: { id: packet.id }, include: packetInclude }), event, idempotent: false };
    });
  } catch (error) {
    if (isUniqueError(error)) {
      const packet = await prisma.workPacket.findUnique({ where: { ticketId: params.ticketId }, select: { id: true } });
      const prior = packet && await prisma.workEvent.findUnique({
        where: { packetId_idempotencyKey: { packetId: packet.id, idempotencyKey: params.idempotencyKey } },
      });
      if (prior?.requestHash === requestHash && prior.actorKind === params.actor.kind && prior.actorId === params.actor.id) {
        return { packet: await prisma.workPacket.findUniqueOrThrow({ where: { id: packet!.id }, include: packetInclude }), event: prior, idempotent: true };
      }
      throw new HandoffError("Conflicting duplicate handoff command", 409);
    }
    throw error;
  }
}

export async function exportWorkReceipt(ticketId: string, actor: WorkActor) {
  const packet = await getWorkPacket(ticketId, actor);
  const bundle = redactRecord({
    schemaVersion: 1,
    ticket: {
      id: packet.ticket.id,
      title: packet.ticket.title,
      description: packet.ticket.content,
      createdAt: packet.ticket.createdAt.toISOString(),
    },
    packet: portablePacket(packet),
    events: packet.events.map((event) => ({
      type: event.type,
      actor: { kind: event.actorKind, id: event.actorId },
      idempotencyKey: event.idempotencyKey,
      payload: parseJson(event.payload),
      createdAt: event.createdAt.toISOString(),
    })).sort(stableEventOrder),
    submissions: packet.submissions.map((submission) => ({
      version: submission.version,
      actor: { kind: submission.actorKind, id: submission.actorId },
      runtime: submission.runtime,
      provider: submission.provider,
      model: submission.model,
      sessionId: submission.sessionId,
      summary: submission.summary,
      done: submission.done,
      notDone: submission.notDone,
      outputReferences: parseJson(submission.outputReferences),
      evidenceReferences: parseJson(submission.evidenceReferences),
      provenance: parseJson(submission.provenance),
      reportedMetrics: parseJson(submission.reportedMetrics),
      contentHash: submission.contentHash,
      createdAt: submission.createdAt.toISOString(),
      review: submission.review ? {
        decision: submission.review.decision,
        rationale: submission.review.rationale,
        criteriaResults: parseJson(submission.review.criteriaResults),
        nextAction: submission.review.nextAction,
        reviewerUserId: submission.review.reviewerUserId,
        createdAt: submission.review.createdAt.toISOString(),
      } : null,
    })).sort((a, b) => a.version - b.version),
    nextAction: packet.nextAction,
    integrity: { algorithm: "sha256", note: "Content hashes detect accidental changes; the database and actor claims are not cryptographically attested." },
  });
  return JSON.stringify(bundle, null, 2) + "\n";
}

function portablePacket(packet: any) {
  return {
    schemaVersion: packet.schemaVersion,
    title: packet.ticket.title,
    description: packet.ticket.content,
    goal: packet.goal,
    scope: packet.scope,
    constraints: parseJson(packet.constraints),
    acceptanceCriteria: parseJson(packet.acceptanceCriteria),
    contextReferences: parseJson(packet.contextReferences),
    allowedAuthority: parseJson(packet.allowedAuthority),
    budget: parseJson(packet.budget || "null"),
    expiresAt: packet.expiresAt?.toISOString() || null,
    dependencies: parseJson(packet.dependencies),
    outputFormat: packet.outputFormat,
    recipient: packet.recipientId ? { kind: packet.recipientKind, id: packet.recipientId } : null,
    state: packet.state,
    revision: packet.revision,
    currentSubmission: packet.currentSubmission,
  };
}

const packetInclude = {
  ticket: { select: { id: true, title: true, content: true, authorId: true, bridgeId: true, visibility: true, deletedAt: true, createdAt: true, status: true } },
  events: { orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }] },
  submissions: { include: { review: true }, orderBy: [{ version: "asc" as const }, { id: "asc" as const }] },
};

async function assertCanRead(packet: any, actor: WorkActor, tx: any = prisma) {
  if (packet.ticket.visibility === "PUBLIC") return;
  const ownerId = actor.kind === "HUMAN"
    ? actor.id
    : (await tx.agentProxy.findUnique({ where: { id: actor.id }, select: { ownerId: true } }))?.ownerId;
  if (!ownerId) throw new HandoffError("Unknown actor", 401);
  if (ownerId === packet.ticket.authorId) return;
  if (packet.ticket.bridgeId) {
    const membership = await tx.bridgeMember.findUnique({ where: { userId_bridgeId: { userId: ownerId, bridgeId: packet.ticket.bridgeId } } });
    if (membership) return;
  }
  throw new HandoffError("Forbidden", 403);
}

async function assertCanWork(tx: any, packet: any, actor: WorkActor) {
  if (packet.recipientId && (packet.recipientKind !== actor.kind || packet.recipientId !== actor.id)) return false;
  if (actor.kind === "HUMAN") {
    if (actor.id === packet.ticket.authorId) return true;
    if (!packet.ticket.bridgeId) return false;
    return Boolean(await tx.bridgeMember.findUnique({ where: { userId_bridgeId: { userId: actor.id, bridgeId: packet.ticket.bridgeId } } }));
  }
  const agent = await tx.agentProxy.findUnique({ where: { id: actor.id }, select: { ownerId: true } });
  if (!agent) return false;
  if (packet.ticket.authorId === agent.ownerId) return true;
  if (!packet.ticket.bridgeId) return false;
  return Boolean(await tx.bridgeMember.findUnique({ where: { userId_bridgeId: { userId: agent.ownerId, bridgeId: packet.ticket.bridgeId } } }));
}

function isCurrentClaim(packet: any, actor: WorkActor) {
  return packet.claimedByKind === actor.kind && packet.claimedById === actor.id;
}

async function assertCanReview(tx: any, packet: any, actor: WorkActor) {
  if (actor.kind !== "HUMAN") throw new HandoffError("Only a human can review work", 403);
  if (actor.id === packet.ticket.authorId) return;
  if (packet.ticket.bridgeId) {
    const membership = await tx.bridgeMember.findUnique({ where: { userId_bridgeId: { userId: actor.id, bridgeId: packet.ticket.bridgeId } } });
    if (membership?.role === "OWNER") return;
  }
  throw new HandoffError("Only the packet owner or bridge owner can review", 403);
}

async function assertPacketScope(tx: any, actorUserId: string, bridgeId?: string, projectId?: string) {
  if (bridgeId) {
    const member = await tx.bridgeMember.findUnique({ where: { userId_bridgeId: { userId: actorUserId, bridgeId } } });
    if (!member) throw new HandoffError("Bridge not found or forbidden", 403);
  }
  if (projectId) {
    const project = await tx.project.findFirst({ where: { id: projectId, ownerId: actorUserId }, select: { id: true } });
    if (!project) throw new HandoffError("Project not found or forbidden", 403);
  }
}

async function assertUserInScope(tx: any, ticket: any, userId: string) {
  const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw new HandoffError("Recipient not found", 404);
  if (userId === ticket.authorId) return;
  if (ticket.bridgeId && await tx.bridgeMember.findUnique({ where: { userId_bridgeId: { userId, bridgeId: ticket.bridgeId } } })) return;
  throw new HandoffError("Human recipient is outside the ticket scope", 403);
}

async function assertAgentInScope(tx: any, ticket: any, agentId: string) {
  const agent = await tx.agentProxy.findUnique({ where: { id: agentId }, select: { id: true, ownerId: true } });
  if (!agent) throw new HandoffError("Agent recipient not found", 404);
  if (agent.ownerId === ticket.authorId) return;
  if (ticket.bridgeId && await tx.bridgeMember.findUnique({ where: { userId_bridgeId: { userId: agent.ownerId, bridgeId: ticket.bridgeId } } })) return;
  throw new HandoffError("Agent recipient is outside the ticket scope", 403);
}

async function expirePacket(tx: any, packet: any) {
  const changed = await tx.workPacket.updateMany({
    where: { id: packet.id, revision: packet.revision, state: packet.state },
    data: { state: "EXPIRED", revision: { increment: 1 }, nextAction: "Packet expired before completion" },
  });
  if (changed.count !== 1) throw new HandoffError("Packet changed concurrently; retry", 409);
  return tx.workEvent.create({
    data: {
      packetId: packet.id,
      type: "EXPIRED",
      actorKind: "SYSTEM",
      actorId: "system",
      idempotencyKey: "system:expiry:" + packet.expiresAt.toISOString(),
      requestHash: hash({ type: "EXPIRED", expiresAt: packet.expiresAt.toISOString() }),
      payload: JSON.stringify({ expiresAt: packet.expiresAt.toISOString() }),
    },
  });
}

function requireState(current: HandoffState, allowed: HandoffState[]) {
  if (!allowed.includes(current)) throw new HandoffError("Cannot perform this action while packet is " + current, 409);
}

function isTerminal(state: HandoffState) {
  return ["ACCEPTED", "REJECTED", "ESCALATED", "ABANDONED", "EXPIRED"].includes(state);
}

function decisionNextAction(decision: string) {
  return ({
    ACCEPT: "Work accepted",
    PARTIAL: "Continue only against the remaining criteria",
    REQUEST_CHANGES: "Claim the revision and submit a new version",
    REJECT: "Do not continue without a new assignment",
    ESCALATE: "Human escalation required",
  } as Record<string, string>)[decision];
}

function hash(value: unknown) {
  return createHash("sha256").update(stableJson(value)).digest("hex");
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(stableJson).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => JSON.stringify(key) + ":" + stableJson(entry)).join(",") + "}";
  }
  return JSON.stringify(value);
}

function parseJson(value: string) {
  try { return JSON.parse(value); } catch { return null; }
}

function stableEventOrder(a: { createdAt: string; type: string; idempotencyKey: string }, b: { createdAt: string; type: string; idempotencyKey: string }) {
  return a.createdAt.localeCompare(b.createdAt) || a.type.localeCompare(b.type) || a.idempotencyKey.localeCompare(b.idempotencyKey);
}

function isUniqueError(error: unknown) {
  return Boolean(error && typeof error === "object" && "code" in error && (error as { code?: string }).code === "P2002");
}
