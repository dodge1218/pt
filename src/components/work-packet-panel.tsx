"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  eligibleReimbursement,
  type ReportedMetrics,
} from "@/lib/work-metrics";
import { UsageFields, UsageReport, usageFromForm } from "./usage-report";
import { Download } from "lucide-react";

type Reference = {
  uri: string;
  label?: string;
  summary?: string;
  visibility?: string;
};
type PacketData = {
  id: string;
  ticketId: string;
  goal: string;
  scope: string;
  constraints: string;
  acceptanceCriteria: string;
  contextReferences: string;
  allowedAuthority: string;
  state: string;
  revision: number;
  currentSubmission: number;
  claimedByKind: string | null;
  claimedById: string | null;
  recipientKind: string | null;
  recipientId: string | null;
  nextAction: string | null;
  events: Array<{
    id: string;
    type: string;
    actorKind: string;
    actorId: string;
    payload: string;
    createdAt: string | Date;
  }>;
  submissions: Array<{
    id: string;
    version: number;
    actorKind: string;
    actorId: string;
    reportedMetrics: string;
    runtime: string | null;
    summary: string;
    done: string;
    notDone: string;
    evidenceReferences: string;
    outputReferences: string;
    contentHash: string;
    review: null | {
      decision: string;
      rationale: string;
      nextAction: string | null;
      criteriaResults: string;
    };
  }>;
};
type Recipient = { kind: string; id: string; label: string };
type Props = {
  ownerId: string;
  privateTicket: boolean;
  agentOwners: Record<string, string>;
  ticketId: string;
  initialPacket: PacketData;
  viewerId: string;
  isOwner: boolean;
  canReview?: boolean;
  canHandoff?: boolean;
  recipients?: Recipient[];
};

export function WorkPacketPanel({
  ownerId,
  privateTicket,
  agentOwners,
  ticketId,
  initialPacket,
  viewerId,
  isOwner,
  canReview = isOwner,
  canHandoff = isOwner,
  recipients = [],
}: Props) {
  const router = useRouter();
  const [packet, setPacket] = useState(initialPacket);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [summary, setSummary] = useState("");
  const [done, setDone] = useState("");
  const [notDone, setNotDone] = useState("");
  const [evidence, setEvidence] = useState("");
  const [decision, setDecision] = useState("ACCEPT");
  const [rationale, setRationale] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [criteriaOutcomes, setCriteriaOutcomes] = useState<
    Record<number, string>
  >({});
  const [target, setTarget] = useState("");
  const [handoffReason, setHandoffReason] = useState("");
  const criteria = readArray(packet.acceptanceCriteria);
  const constraints = readArray(packet.constraints);
  const references = readReferences(packet.contextReferences);
  const isClaimant =
    packet.claimedByKind === "HUMAN" && packet.claimedById === viewerId;
  const canClaim =
    ["READY", "REVISION_REQUESTED", "PARTIALLY_ACCEPTED"].includes(
      packet.state,
    ) &&
    (!packet.recipientId ||
      (packet.recipientKind === "HUMAN" && packet.recipientId === viewerId));
  const canTransfer =
    canHandoff &&
    (isOwner ||
      !packet.recipientId ||
      (packet.recipientKind === "HUMAN" && packet.recipientId === viewerId)) &&
    ["READY", "CLAIMED", "REVISION_REQUESTED", "PARTIALLY_ACCEPTED"].includes(
      packet.state,
    ) &&
    recipients.length > 0;

  async function act(command: string, payload: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        "/api/work-packets/" + encodeURIComponent(ticketId),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            command,
            idempotencyKey:
              "ui:" + command + ":" + crypto.randomUUID().replaceAll("-", ""),
            ...payload,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Request failed");
      setPacket(result.packet);
      router.refresh();
      if (command === "review") {
        setCriteriaOutcomes({});
        setRationale("");
        setNextAction("");
        setDecision("ACCEPT");
      }
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Request failed");
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function sendSubmission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const reportedMetrics = usageFromForm(data, criteria);
    if (Object.keys(reportedMetrics).length && !reportedMetrics.source) {
      setError("Add a source for your usage report and checks.");
      return;
    }
    const outputs = String(data.get("outputs") || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean)
      .map((uri) => ({ uri, visibility: "shared" }));
    const ok = await act("submit", {
      expectedRevision: packet.revision,
      runtime: "browser",
      summary,
      done,
      notDone,
      evidenceReferences: evidence
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean)
        .map((uri) => ({ uri, visibility: "shared" })),
      outputReferences: outputs,
      provenance: { source: "ProofTicket web form" },
      reportedMetrics,
    });
    if (ok) {
      setSummary("");
      setDone("");
      setNotDone("");
      setEvidence("");
    }
  }
  async function sendReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await act("review", {
      expectedRevision: packet.revision,
      submissionVersion: packet.currentSubmission,
      decision,
      rationale,
      offerReimbursement: new FormData(event.currentTarget).has("offer"),
      nextAction: nextAction || undefined,
      criteriaResults: criteria.map((criterion, index) => ({
        criterion,
        outcome: criteriaOutcomes[index] || "not_checked",
      })),
    });
  }
  async function sendHandoff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [kind, id] = target.split(":", 2);
    if (!kind || !id) return;
    const ok = await act("handoff", {
      expectedRevision: packet.revision,
      recipient: { kind, id },
      reason: handoffReason,
    });
    if (ok) {
      setTarget("");
      setHandoffReason("");
    }
  }

  const latest = packet.submissions.at(-1);
  const usage: ReportedMetrics = JSON.parse(latest?.reportedMetrics || "{}");
  const contributor =
    latest?.actorKind === "AGENT"
      ? agentOwners[latest.actorId]
      : latest?.actorId;
  const builder =
    recipients.find(
      (r) => r.kind === latest?.actorKind && r.id === latest?.actorId,
    )?.label ||
    (latest?.actorKind === "HUMAN" && latest?.actorId === viewerId
      ? "You"
      : latest?.actorId);
  const offerTo = recipients.find(
    (r) => r.kind === "HUMAN" && r.id === contributor,
  );
  const amount =
    isOwner && privateTicket && contributor !== ownerId && offerTo && latest
      ? eligibleReimbursement(
          usage,
          readReferences(latest.evidenceReferences).filter(
            (r) => r.uri.trim() && r.uri !== "[REDACTED]",
          ).length,
        )
      : null;
  const acceptedOffer = packet.events
    .filter((e) => e.type === "REVIEWED")
    .map((e) => JSON.parse(e.payload).reimbursementOffer)
    .find(Boolean);
  const recipient = recipients.find(
    (r) => r.kind === packet.recipientKind && r.id === packet.recipientId,
  );

  return (
    <section
      aria-labelledby="work-packet-heading"
      className="proof-packet-panel mb-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
            Ticket · revision {packet.revision}
          </p>
          <h2 id="work-packet-heading" className="mt-1 text-lg font-semibold">
            {packet.state.replaceAll("_", " ")}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {canClaim && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void act("claim", { expectedRevision: packet.revision })
              }
              className="rounded-md bg-[hsl(var(--primary))] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              Claim packet
            </button>
          )}
          <a
            href={
              "/api/work-packets/" +
              encodeURIComponent(ticketId) +
              "?format=receipt"
            }
            className="rounded-md border border-[hsl(var(--border))] px-4 py-2 text-sm"
          >
            <Download size={15} /> Receipt JSON
          </a>
        </div>
      </div>
      <div className="pt-columns">
        <div className="pt-assignment">
          <div className="grid gap-5">
            <Info
              label="Assigned to"
              value={
                recipient?.label ||
                (packet.recipientId === viewerId
                  ? "You"
                  : packet.recipientId || "Unassigned")
              }
            />
            <Info label="Goal" value={packet.goal} />
            <Info label="Scope" value={packet.scope} />
            <Info
              label="Constraints"
              value={
                constraints.length ? constraints.join("\n") : "None specified"
              }
            />
            <Info
              label="Allowed authority"
              value={
                readArray(packet.allowedAuthority).join(", ") || "Not specified"
              }
            />
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-semibold">Acceptance criteria</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[hsl(var(--muted-foreground))]">
              {criteria.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ol>
          </div>
          {references.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold">Context references</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {references.map((item, index) => (
                  <li key={index} className="break-all">
                    <span className="font-medium">
                      {item.label || item.uri}
                    </span>
                    {item.summary && (
                      <span className="ml-2 text-[hsl(var(--muted-foreground))]">
                        {item.summary}
                      </span>
                    )}
                    <span className="ml-2 text-xs text-[hsl(var(--muted-foreground))]">
                      ({item.visibility || "private"})
                    </span>
                    {item.uri && (
                      <div className="font-mono text-xs text-[hsl(var(--muted-foreground))]">
                        {item.uri}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {packet.nextAction && (
            <p className="mt-4 rounded-md bg-[hsl(var(--secondary))] p-3 text-sm">
              <strong>Next action:</strong> {packet.nextAction}
            </p>
          )}
          {canTransfer && (
            <details className="pt-transfer">
              <summary>Transfer ticket</summary>
              <form
                onSubmit={sendHandoff}
                className="mt-5 grid gap-2 border-t border-[hsl(var(--border))] pt-4"
              >
                <h3 className="text-sm font-semibold">Transfer this packet</h3>
                <label className="grid gap-1 text-sm">
                  Eligible recipient
                  <select
                    required
                    value={target}
                    onChange={(event) => setTarget(event.target.value)}
                    className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"
                  >
                    <option value="">Choose a person or agent</option>
                    {recipients.map((person) => (
                      <option
                        key={person.kind + ":" + person.id}
                        value={person.kind + ":" + person.id}
                      >
                        {person.kind === "AGENT" ? "Agent · " : "Person · "}
                        {person.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm">
                  Handoff note
                  <textarea
                    required
                    value={handoffReason}
                    onChange={(event) => setHandoffReason(event.target.value)}
                    maxLength={4000}
                    rows={2}
                    className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"
                  />
                </label>
                <button
                  disabled={busy || !target || !handoffReason.trim()}
                  className="justify-self-start rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm disabled:opacity-50"
                >
                  Transfer scope
                </button>
              </form>
            </details>
          )}
        </div>
        <div className="pt-return">
          {!latest && !isClaimant && packet.state === "READY" && (
            <div className="pt-wait">
              <h3>Waiting for a claim</h3>
              <p>
                The builder can claim this ticket and send back a patch, a
                prototype or a link. Their usage report and checks will appear
                here.
              </p>
            </div>
          )}
          {packet.state === "CLAIMED" && isClaimant && (
            <>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void act("clarify", {
                    expectedRevision: packet.revision,
                    question,
                  }).then((ok) => ok && setQuestion(""));
                }}
                className="mt-5 grid gap-2 border-t border-[hsl(var(--border))] pt-4"
              >
                <label htmlFor="work-question" className="text-sm font-medium">
                  Ask for clarification
                </label>
                <textarea
                  id="work-question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  maxLength={4000}
                  rows={2}
                  className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2 text-sm"
                />
                <button
                  disabled={busy || !question.trim()}
                  className="justify-self-start rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm"
                >
                  Request clarification
                </button>
              </form>
              <form
                onSubmit={sendSubmission}
                className="mt-5 grid gap-3 border-t border-[hsl(var(--border))] pt-4"
              >
                <h3 className="text-sm font-semibold">
                  Submit work version {packet.currentSubmission + 1}
                </h3>
                <Field
                  label="Summary"
                  value={summary}
                  setValue={setSummary}
                  required
                />
                <Field label="Done" value={done} setValue={setDone} />
                <Field
                  label="Not done / unknown"
                  value={notDone}
                  setValue={setNotDone}
                />
                <label className="grid gap-1 text-sm">
                  Evidence references, one URI per line
                  <textarea
                    value={evidence}
                    onChange={(event) => setEvidence(event.target.value)}
                    rows={3}
                    className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2 text-sm"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Patch or prototype references, one URI per line
                  <textarea name="outputs" rows={2} />
                </label>
                <UsageFields criteria={criteria} />
                <button
                  disabled={busy || !summary.trim()}
                  className="justify-self-start rounded-md bg-[hsl(var(--primary))] px-4 py-2 text-sm text-white"
                >
                  Submit for review
                </button>
              </form>
            </>
          )}
          {packet.state === "CLARIFICATION_REQUESTED" && canReview && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void act("answer", {
                  expectedRevision: packet.revision,
                  answer,
                }).then((ok) => ok && setAnswer(""));
              }}
              className="mt-5 grid gap-2 border-t border-[hsl(var(--border))] pt-4"
            >
              <label htmlFor="work-answer" className="text-sm font-medium">
                Answer clarification request
              </label>
              <textarea
                id="work-answer"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                maxLength={8000}
                rows={3}
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2 text-sm"
              />
              <button
                disabled={busy || !answer.trim()}
                className="justify-self-start rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm"
              >
                Send answer
              </button>
            </form>
          )}
          {latest && (
            <div className="mt-5 border-t border-[hsl(var(--border))] pt-4">
              <h3 className="text-sm font-semibold">
                Build v{latest.version} · {builder}
              </h3>
              <div className="mt-2 rounded-md border border-[hsl(var(--border))] p-3 text-sm">
                <p>
                  <strong>Summary:</strong> {latest.summary}
                </p>
                <p className="mt-2">
                  <strong>Done:</strong> {latest.done || "Not reported"}
                </p>
                <p className="mt-2">
                  <strong>Not done:</strong> {latest.notDone || "Not reported"}
                </p>
                <UsageReport usage={usage} />
                <details className="mt-3 text-xs">
                  <summary>Submission SHA-256</summary>
                  <code>{latest.contentHash}</code>
                </details>
                {renderReferences(
                  "Evidence",
                  readReferences(latest.evidenceReferences),
                )}
                {renderReferences(
                  "Outputs",
                  readReferences(latest.outputReferences),
                )}
                {acceptedOffer && (
                  <p className="pt-offer">
                    Reimbursement offered · {acceptedOffer.currency}{" "}
                    {acceptedOffer.amount} to{" "}
                    {offerTo?.label ||
                      (acceptedOffer.recipientUserId === viewerId
                        ? "you"
                        : acceptedOffer.recipientUserId)}
                    . Arrange payment separately.
                  </p>
                )}
                {latest.review && (
                  <div className="mt-3 border-t border-[hsl(var(--border))] pt-3">
                    <strong>Review · {latest.review.decision}</strong>
                    <p className="mt-1">{latest.review.rationale}</p>
                    {latest.review.nextAction && (
                      <p className="mt-1">
                        <b>Next:</b> {latest.review.nextAction}
                      </p>
                    )}
                    <ul className="mt-2 list-disc pl-5 text-xs">
                      {readObjectArray(latest.review.criteriaResults).map(
                        (result, index) => (
                          <li key={index}>
                            {String(result.outcome || "")} ·{" "}
                            {String(result.criterion || "")}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
          {packet.state === "SUBMITTED" && canReview && (
            <form
              onSubmit={sendReview}
              className="mt-5 grid gap-3 border-t border-[hsl(var(--border))] pt-4"
            >
              <h3 className="text-sm font-semibold">
                Review submission version {packet.currentSubmission}
              </h3>
              <label className="grid gap-1 text-sm">
                Decision
                <select
                  value={decision}
                  onChange={(event) => setDecision(event.target.value)}
                  className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"
                >
                  <option value="ACCEPT">Accept</option>
                  <option value="PARTIAL">Partially accept</option>
                  <option value="REQUEST_CHANGES">Request changes</option>
                  <option value="REJECT">Reject</option>
                  <option value="ESCALATE">Escalate</option>
                </select>
              </label>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">
                  Criterion-level result
                </legend>
                {criteria.map((criterion, index) => (
                  <label
                    key={index}
                    className="grid gap-1 rounded-md border border-[hsl(var(--border))] p-2 text-sm sm:grid-cols-[1fr_12rem]"
                  >
                    <span>{criterion}</span>
                    <select
                      aria-label={"Result for: " + criterion}
                      value={criteriaOutcomes[index] || "not_checked"}
                      onChange={(event) =>
                        setCriteriaOutcomes((current) => ({
                          ...current,
                          [index]: event.target.value,
                        }))
                      }
                      className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"
                    >
                      <option value="accept">Accept</option>
                      <option value="change">Request change</option>
                      <option value="reject">Reject criterion</option>
                      <option value="not_checked">Not checked</option>
                    </select>
                  </label>
                ))}
              </fieldset>
              <Field
                label="Reviewer rationale"
                value={rationale}
                setValue={setRationale}
                required
              />
              <Field
                label="Next action"
                value={nextAction}
                setValue={setNextAction}
              />
              {amount !== null && decision === "ACCEPT" && (
                <label className="pt-offer">
                  <input type="checkbox" name="offer" /> Offer {offerTo?.label}{" "}
                  USD {amount} for this run. This records an offer only. Settle
                  separately.
                </label>
              )}
              <button
                disabled={busy || !rationale.trim()}
                className="justify-self-start rounded-md bg-[hsl(var(--primary))] px-4 py-2 text-sm text-white"
              >
                Record review
              </button>
            </form>
          )}
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-200"
            >
              {error}
            </p>
          )}
        </div>
      </div>
      <div className="pt-history">
        <h3 className="text-sm font-semibold">Handoff history</h3>
        <ol className="mt-3 space-y-3">
          {packet.events.map((event) => (
            <li
              key={event.id}
              className="border-l-2 border-[hsl(var(--border))] pl-3"
            >
              <p className="text-xs font-semibold">
                {eventTitle(event.type)} · {event.actorKind.toLowerCase()}
              </p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                {new Date(event.createdAt).toLocaleString()}
              </p>
              {eventDetail(event)}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
        {label}
      </h3>
      <p className="mt-1 whitespace-pre-wrap text-sm">{value}</p>
    </div>
  );
}
function Field({
  label,
  value,
  setValue,
  required = false,
}: {
  label: string;
  value: string;
  setValue: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <textarea
        required={required}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        rows={2}
        maxLength={8000}
        className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2 text-sm"
      />
    </label>
  );
}
function readArray(value: string): string[] {
  try {
    const result = JSON.parse(value);
    return Array.isArray(result)
      ? result.map((entry) =>
          typeof entry === "string" ? entry : JSON.stringify(entry),
        )
      : [];
  } catch {
    return [];
  }
}
function readObjectArray(value: string): Array<Record<string, unknown>> {
  try {
    const result = JSON.parse(value);
    return Array.isArray(result)
      ? result.filter(
          (entry) =>
            entry && typeof entry === "object" && !Array.isArray(entry),
        )
      : [];
  } catch {
    return [];
  }
}
function readReferences(value: string): Reference[] {
  return readObjectArray(value)
    .filter(
      (item): item is Record<string, unknown> & { uri: string } =>
        typeof item.uri === "string",
    )
    .map((item) => ({
      uri: item.uri,
      label: typeof item.label === "string" ? item.label : undefined,
      summary: typeof item.summary === "string" ? item.summary : undefined,
      visibility:
        typeof item.visibility === "string" ? item.visibility : undefined,
    }));
}
function renderReferences(title: string, items: Reference[]) {
  return items.length ? (
    <div className="mt-3">
      <b>{title}</b>
      <ul className="mt-1 space-y-1">
        {items.map((item, index) => (
          <li key={index} className="break-all text-xs">
            <span>{item.label || item.uri}</span>
            {item.summary && (
              <span className="text-[hsl(var(--muted-foreground))]">
                {" "}
                — {item.summary}
              </span>
            )}
            <div className="font-mono text-[hsl(var(--muted-foreground))]">
              {item.uri}
            </div>
          </li>
        ))}
      </ul>
    </div>
  ) : null;
}
function eventTitle(type: string) {
  const labels: Record<string, string> = {
    CREATED: "Packet created",
    CLAIMED: "Claimed",
    CLARIFICATION_REQUESTED: "Clarification requested",
    CLARIFICATION_ANSWERED: "Clarification answered",
    HANDED_OFF: "Scope transferred",
    SUBMITTED: "Work submitted",
    REVIEWED: "Review recorded",
    ABANDONED: "Work abandoned",
    EXPIRED: "Packet expired",
  };
  return labels[type] || type.toLowerCase().replaceAll("_", " ");
}
function eventDetail(event: PacketData["events"][number]) {
  let payload: Record<string, unknown> = {};
  try {
    const value = JSON.parse(event.payload);
    if (value && typeof value === "object" && !Array.isArray(value))
      payload = value;
  } catch {}
  const parts = [
    "reason",
    "question",
    "answer",
    "summary",
    "rationale",
    "nextAction",
  ]
    .filter((key) => typeof payload[key] === "string")
    .map((key) => [key, payload[key] as string] as const);
  return parts.length ? (
    <div className="mt-1 space-y-1 text-xs text-[hsl(var(--muted-foreground))]">
      {parts.map(([key, value]) => (
        <p key={key}>
          <b>
            {key === "nextAction"
              ? "Next action"
              : key[0].toUpperCase() + key.slice(1)}
            :
          </b>{" "}
          {value}
        </p>
      ))}
    </div>
  ) : null;
}
