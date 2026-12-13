import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { prisma } from "../src/lib/prisma";
import { createWorkPacket, exportWorkReceipt, getWorkPacket, HandoffError, transitionWorkPacket } from "../src/lib/handoff";
import { canAccessTicket } from "../src/lib/ticket-access";
import { getProjectForViewerWithVisibleTickets } from "../src/lib/project-access";

const suffix = Math.random().toString(36).slice(2);
let ownerId = "";
let collaboratorId = "";
let outsiderId = "";
let bridgeId = "";
let agentId = "";
let ticketId = "";
let agent: { kind: "AGENT"; id: string };
let owner: { kind: "HUMAN"; id: string };

before(async () => {
  const ownerUser = await prisma.user.create({ data: { email: "owner-" + suffix + "@example.test", name: "Owner" } });
  const collaborator = await prisma.user.create({ data: { email: "collab-" + suffix + "@example.test", name: "Collaborator" } });
  const outsider = await prisma.user.create({ data: { email: "outsider-" + suffix + "@example.test", name: "Outsider" } });
  ownerId = ownerUser.id;
  collaboratorId = collaborator.id;
  outsiderId = outsider.id;
  owner = { kind: "HUMAN", id: ownerId };
  const bridge = await prisma.bridge.create({ data: { name: "handoff test" } });
  bridgeId = bridge.id;
  await prisma.bridgeMember.createMany({
    data: [
      { bridgeId, userId: ownerId, role: "OWNER" },
      { bridgeId, userId: collaboratorId, role: "MEMBER" },
    ],
  });
  const apiKey = "proofticket_test_" + suffix;
  const proxy = await prisma.agentProxy.create({
    data: {
      name: "Test agent",
      ownerId,
      apiKey: createHash("sha256").update(apiKey).digest("hex"),
      canWorkPackets: true,
      requiresApproval: true,
    },
  });
  agentId = proxy.id;
  agent = { kind: "AGENT", id: agentId };
});

after(async () => {
  await prisma.$disconnect();
});

test("packet lifecycle is versioned, authorized, idempotent, redacted, and export-stable", async () => {
  const input = {
    title: "Portable handoff test",
    description: "Test only",
    goal: "Complete and review one bounded unit of work.",
    scope: "One small change.",
    constraints: ["Do not publish."],
    acceptanceCriteria: ["A focused check passes."],
    contextReferences: [{ uri: "repo://README.md", visibility: "shared" }],
    allowedAuthority: ["read", "propose"],
    bridgeId,
    recipient: { kind: "AGENT", id: agentId },
  };
  const packet = await createWorkPacket(ownerId, input, "test:create:" + suffix);
  ticketId = packet.ticketId;
  const duplicateCreate = await createWorkPacket(ownerId, input, "test:create:" + suffix);
  assert.equal(duplicateCreate.id, packet.id);
  await assert.rejects(
    () => getWorkPacket(ticketId, { kind: "HUMAN", id: outsiderId }),
    (error: unknown) => error instanceof HandoffError && error.status === 403,
  );

  const claimInput = { expectedRevision: 0 };
  const claim = await transitionWorkPacket({ ticketId, actor: agent, command: "claim", idempotencyKey: "test:claim:" + suffix, input: claimInput });
  assert.equal(claim.packet.state, "CLAIMED");
  const claimRetry = await transitionWorkPacket({ ticketId, actor: agent, command: "claim", idempotencyKey: "test:claim:" + suffix, input: claimInput });
  assert.equal(claimRetry.idempotent, true);
  assert.equal(claimRetry.packet.revision, 1);
  const question = await transitionWorkPacket({
    ticketId,
    actor: agent,
    command: "clarify",
    idempotencyKey: "test:question:" + suffix,
    input: { expectedRevision: 1, question: "Should the change include public tickets?" },
  });
  assert.equal(question.packet.state, "CLARIFICATION_REQUESTED");
  const answer = await transitionWorkPacket({
    ticketId,
    actor: owner,
    command: "answer",
    idempotencyKey: "test:answer:" + suffix,
    input: { expectedRevision: 2, answer: "Keep the first change private-ticket only." },
  });
  assert.equal(answer.packet.state, "CLAIMED");

  const submissionInput = {
    expectedRevision: 3,
    runtime: "test-runtime",
    summary: "Added owner and bridge-member checks.",
    done: "The private response read is checked.",
    notDone: "Hosted rollout was not performed.",
    evidenceReferences: [{ uri: "test://authorization", visibility: "shared" }],
    provenance: { apiKey: "secret-value-that-must-not-persist", source: "local-test" },
    reportedMetrics: {},
  };
  const submitted = await transitionWorkPacket({
    ticketId,
    actor: agent,
    command: "submit",
    idempotencyKey: "test:submit:" + suffix,
    input: submissionInput,
  });
  assert.equal(submitted.packet.state, "SUBMITTED");
  assert.equal(submitted.packet.currentSubmission, 1);
  const submissionRetry = await transitionWorkPacket({
    ticketId,
    actor: agent,
    command: "submit",
    idempotencyKey: "test:submit:" + suffix,
    input: submissionInput,
  });
  assert.equal(submissionRetry.idempotent, true);
  assert.equal(submissionRetry.packet.currentSubmission, 1);

  await assert.rejects(
    () => transitionWorkPacket({
      ticketId,
      actor: agent,
      command: "review",
      idempotencyKey: "test:agent-review:" + suffix,
      input: { expectedRevision: 4, submissionVersion: 1, decision: "ACCEPT", rationale: "Agent says done." },
    }),
    (error: unknown) => error instanceof HandoffError && error.status === 403,
  );

  await assert.rejects(
    () => transitionWorkPacket({
      ticketId, actor: owner, command: "review", idempotencyKey: "test:review-incomplete:" + suffix,
      input: { expectedRevision: 4, submissionVersion: 1, decision: "ACCEPT", rationale: "Attempt acceptance without checking the criterion.", criteriaResults: [] },
    }),
    (error: unknown) => error instanceof HandoffError && error.status === 400,
  );
  await assert.rejects(
    () => transitionWorkPacket({
      ticketId, actor: owner, command: "review", idempotencyKey: "test:review-not-accepted:" + suffix,
      input: { expectedRevision: 4, submissionVersion: 1, decision: "ACCEPT", rationale: "Attempt acceptance with an unresolved criterion.", criteriaResults: [{ criterion: "A focused check passes.", outcome: "not_checked" }] },
    }),
    (error: unknown) => error instanceof HandoffError && error.status === 400,
  );

  const revisionRequest = await transitionWorkPacket({
    ticketId,
    actor: owner,
    command: "review",
    idempotencyKey: "test:review-one:" + suffix,
    input: {
      expectedRevision: 4,
      submissionVersion: 1,
      decision: "REQUEST_CHANGES",
      rationale: "State the exact test command in the evidence.",
      criteriaResults: [{ criterion: "A focused check passes.", outcome: "change" }],
      nextAction: "Resubmit with the command and result.",
    },
  });
  assert.equal(revisionRequest.packet.state, "REVISION_REQUESTED");

  const reclaimed = await transitionWorkPacket({
    ticketId,
    actor: agent,
    command: "claim",
    idempotencyKey: "test:claim-two:" + suffix,
    input: { expectedRevision: 5 },
  });
  assert.equal(reclaimed.packet.state, "CLAIMED");
  await transitionWorkPacket({
    ticketId,
    actor: agent,
    command: "submit",
    idempotencyKey: "test:submit-two:" + suffix,
    input: {
      expectedRevision: 6,
      summary: "Version 2 includes the exact test command and result.",
      done: "The focused check command and result are recorded.",
      notDone: "No deployment.",
      reportedMetrics: {},
    },
  });
  const accepted = await transitionWorkPacket({
    ticketId,
    actor: owner,
    command: "review",
    idempotencyKey: "test:review-two:" + suffix,
    input: {
      expectedRevision: 7,
      submissionVersion: 2,
      decision: "ACCEPT",
      rationale: "The revised evidence answers the acceptance criteria.",
      criteriaResults: [{ criterion: "A focused check passes.", outcome: "accept" }],
    },
  });
  assert.equal(accepted.packet.state, "ACCEPTED");
  assert.equal(accepted.packet.revision, 8);

  await assert.rejects(
    () => transitionWorkPacket({
      ticketId,
      actor: owner,
      command: "review",
      idempotencyKey: "test:stale:" + suffix,
      input: { expectedRevision: 7, submissionVersion: 1, decision: "REJECT", rationale: "Stale review." },
    }),
    (error: unknown) => error instanceof HandoffError && error.status === 409,
  );

  const receiptA = await exportWorkReceipt(ticketId, owner);
  const receiptB = await exportWorkReceipt(ticketId, owner);
  assert.equal(receiptA, receiptB);
  assert.equal(receiptA.includes("secret-value-that-must-not-persist"), false);
  assert.equal(receiptA.includes('"decision": "ACCEPT"'), true);
  assert.equal(JSON.parse(receiptA).submissions.length, 2);
  const packetSchema = JSON.parse(readFileSync("schemas/work-packet-v1.schema.json", "utf8"));
  const receiptSchema = JSON.parse(readFileSync("schemas/work-receipt-v1.schema.json", "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validatePacket = ajv.compile(packetSchema);
  const packetExample = JSON.parse(readFileSync("examples/five-minute-demo/handoff-packet.json", "utf8"));
  assert.equal(validatePacket(packetExample), true, JSON.stringify(validatePacket.errors));
  const validateReceipt = ajv.compile(receiptSchema);
  assert.equal(validateReceipt(JSON.parse(receiptA)), true, JSON.stringify(validateReceipt.errors));
});

test("expired packets record an explicit terminal event and reject further work", async () => {
  const packet = await createWorkPacket(ownerId, {
    title: "Expired test",
    description: "Test expiry",
    goal: "Expire clearly.",
    scope: "No action.",
    acceptanceCriteria: ["Expired state is visible."],
    expiresAt: new Date(Date.now() - 60_000).toISOString(),
  }, "test:expiry-create:" + suffix);
  const result = await transitionWorkPacket({
    ticketId: packet.ticketId,
    actor: owner,
    command: "claim",
    idempotencyKey: "test:expiry-claim:" + suffix,
    input: { expectedRevision: 0 },
  });
  assert.equal(result.packet.state, "EXPIRED");
  assert.equal(result.event.type, "EXPIRED");
  assert.equal(result.expired, true);
});

test("ticket visibility checks require owner, accepted friendship, or bridge membership", async () => {
  const privateTicket = { authorId: ownerId, visibility: "PRIVATE" as const, bridgeId: null };
  const friendsTicket = { authorId: ownerId, visibility: "FRIENDS" as const, bridgeId: null };
  assert.equal(await canAccessTicket(privateTicket, outsiderId), false);
  assert.equal(await canAccessTicket(privateTicket, ownerId), true);
  assert.equal(await canAccessTicket({ ...privateTicket, bridgeId }, collaboratorId), true);
  assert.equal(await canAccessTicket(friendsTicket, outsiderId), false);
  await prisma.friendship.create({ data: { requesterId: ownerId, receiverId: outsiderId, status: "ACCEPTED" } });
  assert.equal(await canAccessTicket(friendsTicket, outsiderId), true);
});

test("project page data is restricted to collaborators and visible tickets", async () => {
  const project = await prisma.project.create({
    data: { name: "Project visibility " + suffix, description: "Authorization regression", ownerId, contributors: { create: { userId: collaboratorId } } },
  });
  const ownPrivate = await prisma.ticket.create({
    data: { title: "Owner private " + suffix, content: "private", authorId: ownerId, projectId: project.id, visibility: "PRIVATE" },
  });
  const publicTicket = await prisma.ticket.create({
    data: { title: "Public " + suffix, content: "public", authorId: outsiderId, projectId: project.id, visibility: "PUBLIC" },
  });
  const friendsTicket = await prisma.ticket.create({
    data: { title: "Friends " + suffix, content: "friends", authorId: outsiderId, projectId: project.id, visibility: "FRIENDS" },
  });
  const [ownerView, collaboratorView, outsiderView] = await Promise.all([
    getProjectForViewerWithVisibleTickets(project.id, ownerId),
    getProjectForViewerWithVisibleTickets(project.id, collaboratorId),
    getProjectForViewerWithVisibleTickets(project.id, outsiderId),
  ]);
  assert.deepEqual(new Set(ownerView?.tickets.map((ticket) => ticket.id)), new Set([ownPrivate.id, publicTicket.id, friendsTicket.id]));
  assert.deepEqual(new Set(collaboratorView?.tickets.map((ticket) => ticket.id)), new Set([publicTicket.id]));
  assert.equal(outsiderView, null);
});

test("concurrent reviews can commit only one decision for a submission revision", async () => {
  const packet = await createWorkPacket(ownerId, {
    title: "Concurrent review test",
    description: "Competing decisions must not both commit.",
    goal: "Accept one review only.",
    scope: "A single submission.",
    acceptanceCriteria: ["Only one review is recorded."],
  }, "test:race-create:" + suffix);
  await transitionWorkPacket({
    ticketId: packet.ticketId,
    actor: owner,
    command: "claim",
    idempotencyKey: "test:race-claim:" + suffix,
    input: { expectedRevision: 0 },
  });
  await transitionWorkPacket({
    ticketId: packet.ticketId,
    actor: owner,
    command: "submit",
    idempotencyKey: "test:race-submit:" + suffix,
    input: { expectedRevision: 1, summary: "Submitted once.", done: "Evidence present.", notDone: "Nothing else." },
  });
  const attempts = await Promise.allSettled([
    transitionWorkPacket({
      ticketId: packet.ticketId, actor: owner, command: "review", idempotencyKey: "test:race-review-a:" + suffix,
      input: { expectedRevision: 2, submissionVersion: 1, decision: "ACCEPT", rationale: "Accepted.", criteriaResults: [{ criterion: "Only one review is recorded.", outcome: "accept" }] },
    }),
    transitionWorkPacket({
      ticketId: packet.ticketId, actor: owner, command: "review", idempotencyKey: "test:race-review-b:" + suffix,
      input: { expectedRevision: 2, submissionVersion: 1, decision: "REJECT", rationale: "Rejected.", criteriaResults: [{ criterion: "Only one review is recorded.", outcome: "reject" }] },
    }),
  ]);
  assert.equal(attempts.filter((attempt) => attempt.status === "fulfilled").length, 1);
  const rejected = attempts.find((attempt) => attempt.status === "rejected");
  assert.ok(rejected && rejected.status === "rejected");
  assert.ok(rejected.reason instanceof HandoffError && rejected.reason.status === 409);
  const finalPacket = await getWorkPacket(packet.ticketId, owner);
  assert.equal(finalPacket.submissions[0].review ? 1 : 0, 1);
});

test("handoff transfers the scoped claim to a human collaborator with preserved lineage", async () => {
  const packet = await createWorkPacket(ownerId, {
    title: "Cross-actor handoff test",
    description: "Agent hands a partial task to a bridge collaborator.",
    goal: "Preserve recipient and actor history.",
    scope: "One bridge-scoped review.",
    acceptanceCriteria: ["The assigned human can claim after transfer."],
    bridgeId,
    recipient: { kind: "AGENT", id: agentId },
  }, "test:handoff-create:" + suffix);
  await transitionWorkPacket({
    ticketId: packet.ticketId, actor: agent, command: "claim", idempotencyKey: "test:handoff-claim:" + suffix,
    input: { expectedRevision: 0 },
  });
  const transferred = await transitionWorkPacket({
    ticketId: packet.ticketId, actor: agent, command: "handoff", idempotencyKey: "test:handoff-transfer:" + suffix,
    input: { expectedRevision: 1, recipient: { kind: "HUMAN", id: collaboratorId }, reason: "Please review the affected access path." },
  });
  assert.equal(transferred.packet.state, "READY");
  assert.equal(transferred.packet.recipientId, collaboratorId);
  assert.equal(transferred.packet.events.at(-1)?.type, "HANDED_OFF");
  const collaborator = { kind: "HUMAN" as const, id: collaboratorId };
  const claimed = await transitionWorkPacket({
    ticketId: packet.ticketId, actor: collaborator, command: "claim", idempotencyKey: "test:handoff-human-claim:" + suffix,
    input: { expectedRevision: 2 },
  });
  assert.equal(claimed.packet.claimedById, collaboratorId);
});

test("documented CLI completes a human-agent-human handoff without a browser cookie", async () => {
  const env = { ...process.env, PROOFTICKET_LOCAL_OPERATOR_EMAIL: "owner-" + suffix + "@example.test" };
  const runCli = (args: string[], input?: unknown, apiKey?: string) => {
    const result = execFileSync("npm", ["run", "--silent", "proofticket:work", "--", ...args], {
      cwd: process.cwd(),
      env: { ...env, ...(apiKey ? { PROOFTICKET_AGENT_API_KEY: apiKey } : {}) },
      input: input === undefined ? undefined : JSON.stringify(input),
      encoding: "utf8",
    });
    return result.trim();
  };
  const packet = JSON.parse(runCli(["create", "--idempotency-key", "demo:create:001", "--input-file", "examples/five-minute-demo/handoff-packet.json"]));
  const id = packet.ticketId as string;
  runCli(["claim", "--ticket-id", id, "--idempotency-key", "demo:claim:001", "--input-file", "examples/five-minute-demo/claim.json"], undefined, "proofticket_test_" + suffix);
  runCli(["submit", "--ticket-id", id, "--idempotency-key", "demo:submit:001", "--input-file", "examples/five-minute-demo/submission.json"], undefined, "proofticket_test_" + suffix);
  runCli(["review", "--ticket-id", id, "--idempotency-key", "demo:review:001", "--input-file", "examples/five-minute-demo/review.json"]);
  const receipt = JSON.parse(runCli(["export", "--ticket-id", id]));
  assert.equal(receipt.packet.state, "ACCEPTED");
  assert.equal(receipt.submissions[0].review.decision, "ACCEPT");
});

test("shell/MCP-style agent receipt preserves unknown metrics and session provenance", async () => {
  const packet = await createWorkPacket(ownerId, {
    title: "Shell runtime handoff",
    description: "A shell agent receives the same scoped request.",
    goal: "Record useful output without importing a transcript.",
    scope: "One bounded repository check.",
    acceptanceCriteria: ["Receipt identifies runtime and evidence reference."],
    contextReferences: [{ uri: "repo://README.md", visibility: "shared", version: "working-tree" }],
    bridgeId,
    recipient: { kind: "AGENT", id: agentId },
  }, "test:shell-create:" + suffix);
  await transitionWorkPacket({ ticketId: packet.ticketId, actor: agent, command: "claim", idempotencyKey: "test:shell-claim:" + suffix, input: { expectedRevision: 0 } });
  await transitionWorkPacket({
    ticketId: packet.ticketId, actor: agent, command: "submit", idempotencyKey: "test:shell-submit:" + suffix,
    input: {
      expectedRevision: 1,
      runtime: "openclaw-shell",
      sessionId: "synthetic-session-1",
      summary: "Completed the bounded check.",
      done: "The referenced check passed.",
      notDone: "No remote change was made.",
      evidenceReferences: [{ uri: "repo://outputs/check.log", visibility: "shared" }],
      provenance: { source: "shell adapter test", sessionToken: "synthetic-session-token" },
      reportedMetrics: {},
    },
  });
  await transitionWorkPacket({
    ticketId: packet.ticketId, actor: owner, command: "review", idempotencyKey: "test:shell-review:" + suffix,
    input: { expectedRevision: 2, submissionVersion: 1, decision: "ACCEPT", rationale: "The evidence satisfies the check.", criteriaResults: [{ criterion: "Receipt identifies runtime and evidence reference.", outcome: "accept" }] },
  });
  const receipt = JSON.parse(await exportWorkReceipt(packet.ticketId, owner));
  assert.equal(receipt.submissions[0].runtime, "openclaw-shell");
  assert.equal(receipt.submissions[0].reportedMetrics && Object.keys(receipt.submissions[0].reportedMetrics).length, 0);
  assert.equal(receipt.submissions[0].sessionId, "synthetic-session-1");
  assert.equal(receipt.submissions[0].provenance.sessionToken, "[REDACTED]");
  assert.doesNotMatch(JSON.stringify(receipt), /synthetic-session-token/);
});

test("maintainer workflow carries a GitHub PR reference through human handoff and review", async () => {
  const packet = await createWorkPacket(ownerId, {
    title: "Review a linked pull request",
    description: "Keep the exact PR reference with this bounded review request.",
    goal: "Review the patch and record the outcome.",
    scope: "One pull request; no GitHub write-back.",
    acceptanceCriteria: ["The reviewer records a decision against the submitted evidence.", "Automated GitHub checks are fetched."],
    contextReferences: [{
      uri: "https://github.com/example/repo/pull/42",
      label: "Pull request 42",
      summary: "Context reference only; ProofTicket does not fetch this URL.",
      visibility: "shared",
      version: "head:abc123",
    }],
    bridgeId,
    recipient: { kind: "HUMAN", id: collaboratorId },
  }, "test:github-create:" + suffix);
  const maintainer = { kind: "HUMAN" as const, id: collaboratorId };
  await transitionWorkPacket({ ticketId: packet.ticketId, actor: maintainer, command: "claim", idempotencyKey: "test:github-claim:" + suffix, input: { expectedRevision: 0 } });
  await transitionWorkPacket({
    ticketId: packet.ticketId, actor: maintainer, command: "submit", idempotencyKey: "test:github-submit:" + suffix,
    input: {
      expectedRevision: 1,
      runtime: "human-review",
      summary: "Reviewed the linked change.",
      done: "Acceptance criteria were evaluated.",
      notDone: "No automated GitHub checks were fetched.",
      evidenceReferences: [{ uri: "https://github.com/example/repo/commit/abc123", visibility: "shared", version: "abc123" }],
    },
  });
  await transitionWorkPacket({
    ticketId: packet.ticketId, actor: owner, command: "review", idempotencyKey: "test:github-review:" + suffix,
    input: { expectedRevision: 2, submissionVersion: 1, decision: "PARTIAL", rationale: "Review is recorded; external checks were not fetched.", criteriaResults: [{ criterion: "The reviewer records a decision against the submitted evidence.", outcome: "accept" }, { criterion: "Automated GitHub checks are fetched.", outcome: "not_checked" }] },
  });
  const receipt = JSON.parse(await exportWorkReceipt(packet.ticketId, owner));
  assert.equal(receipt.packet.state, "PARTIALLY_ACCEPTED");
  assert.equal(receipt.packet.contextReferences[0].uri, "https://github.com/example/repo/pull/42");
  assert.equal(receipt.submissions[0].review.decision, "PARTIAL");
});
