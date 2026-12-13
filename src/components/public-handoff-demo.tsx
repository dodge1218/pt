"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Users,
  Terminal,
  Check,
  Download,
  FileDiff,
  ReceiptText,
  MessageSquare,
  ClipboardList,
  ClipboardCheck,
} from "lucide-react";
import friend from "@/lib/sample-ticket.json";
import solo from "@/lib/sample-agent.json";

const stages = [
  { name: "Idea", icon: MessageSquare },
  { name: "Ticket", icon: ClipboardList },
  { name: "Build", icon: FileDiff },
  { name: "Review", icon: ClipboardCheck },
  { name: "Receipt", icon: ReceiptText },
];

export function PublicHandoffDemo({
  standalone = false,
  initialStep = 0,
}: {
  standalone?: boolean;
  initialStep?: number;
}) {
  const [agent, setAgent] = useState(false);
  const [step, setStep] = useState(initialStep);
  const receipt = agent ? solo : friend;
  const { packet, ticket } = receipt;
  const sub = receipt.submissions[0];
  const { review, reportedMetrics: usage } = sub;
  const json = JSON.stringify(receipt, null, 2) + "\n";
  const Heading = standalone ? "h1" : "h2";
  const StepHeading = standalone ? "h2" : "h3";
  const actor = agent ? "Maya’s agent" : "Sam";
  const offer = friend.events.find((e) => e.type === "REVIEWED")?.payload
    .reimbursementOffer;
  const titles = [
    "“" + ticket.description + "”",
    ticket.title,
    actor + " submits v1",
    "Maya accepts v1",
    "Work receipt",
  ];
  return (
    <>
      <div className="pt-showcase">
        <div>
          <Heading>From suggestion to receipt</Heading>
          <p>Explore a sample ticket with fictional data.</p>
        </div>
        <div className="pt-switch" role="group" aria-label="Contributor">
          <button onClick={() => setAgent(false)} aria-pressed={!agent}>
            <Users size={16} />
            With a friend
          </button>
          <button onClick={() => setAgent(true)} aria-pressed={agent}>
            <Terminal size={16} />
            My agent
          </button>
        </div>
      </div>
      <div className="pt-example">
        <div className="pt-path" role="group" aria-label="Handoff steps">
          {stages.map(({ name, icon: Icon }, i) => (
            <button
              key={name}
              onClick={() => setStep(i)}
              aria-current={step === i ? "step" : undefined}
            >
              <Icon size={18} />
              {name}
            </button>
          ))}
        </div>
        <article className="pt-scene" aria-live="polite">
          <div>
            <span className="pt-eyeline">
              {agent ? "Local agent" : "Private bridge"} / {stages[step].name}
            </span>
            <StepHeading>{titles[step]}</StepHeading>
            {step === 0 && (
              <p>
                {agent
                  ? "Maya gives her coding agent a sample table and asks for a patch she can review."
                  : "Sam has an idea for Maya’s app. She asks Sam to build a small example against a sample table. Her repository stays private."}
              </p>
            )}
            {step === 1 && (
              <>
                <p>
                  {actor} claims the ticket. {packet.scope}
                </p>
                <p>{packet.constraints.join(" ")}</p>
                <p>Allowed to {packet.allowedAuthority.join(" and ")}.</p>
              </>
            )}
            {step === 2 && (
              <>
                <p>
                  {sub.summary} {sub.notDone}
                </p>
                <p>
                  Output <code>{sub.outputReferences[0].uri}</code>
                </p>
                <p>
                  Evidence <code>{sub.evidenceReferences[0].uri}</code>
                </p>
              </>
            )}
            {step === 3 && (
              <>
                <p>{review.rationale}</p>
                <p>{receipt.nextAction}</p>
              </>
            )}
            {step === 4 && (
              <>
                <p>
                  {receipt.nextAction} ProofTicket records offers. Payment
                  happens separately.
                </p>
                <a
                  className="pt-btn"
                  href={
                    "data:application/json;charset=utf-8," +
                    encodeURIComponent(json)
                  }
                  download={
                    agent ? "agent-receipt.json" : "friend-receipt.json"
                  }
                >
                  <Download size={16} />
                  Download JSON
                </a>
              </>
            )}
          </div>
          <div className="pt-facts">
            {step === 0 && (
              <dl>
                <div>
                  <dt>Project owner</dt>
                  <dd>Maya</dd>
                </div>
                <div>
                  <dt>Builder</dt>
                  <dd>{actor}</dd>
                </div>
                <div>
                  <dt>Shared context</dt>
                  <dd>Sample table</dd>
                </div>
                <div>
                  <dt>Requested output</dt>
                  <dd>Patch + test report</dd>
                </div>
              </dl>
            )}
            {step > 0 && step < 4 && (
              <>
                <b>
                  {
                    [
                      "",
                      "Acceptance criteria",
                      "Reported checks",
                      "Accepted by Maya",
                    ][step]
                  }
                </b>
                <ul>
                  {packet.acceptanceCriteria.map((c, i) => (
                    <li key={c}>
                      {step === 1 ? <span>{i + 1}.</span> : <Check size={18} />}
                      {c}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {step === 4 && (
              <dl>
                <div>
                  <dt>Input / output tokens</dt>
                  <dd>
                    {usage.inputTokens.toLocaleString("en-US")} /{" "}
                    {usage.outputTokens.toLocaleString("en-US")}
                  </dd>
                </div>
                <div>
                  <dt>Time / turns</dt>
                  <dd>
                    {Math.floor(usage.elapsedSeconds / 60)}m{" "}
                    {usage.elapsedSeconds % 60}s / {usage.turns}
                  </dd>
                </div>
                <div>
                  <dt>{agent ? "Estimated" : "Reported"} cost</dt>
                  <dd>${usage.cost}</dd>
                </div>
                <div>
                  <dt>Offer</dt>
                  <dd>{agent ? "None" : "$" + offer?.amount + " to Sam"}</dd>
                </div>
              </dl>
            )}
          </div>
        </article>
        {step === 4 && (
          <details className="pt-json">
            <summary>Inspect receipt JSON</summary>
            <pre>{json}</pre>
          </details>
        )}
        <div className="pt-controls">
          <button
            type="button"
            disabled={!step}
            onClick={() => setStep(step - 1)}
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <span>
            {step + 1} / {stages.length}
          </span>
          <button
            type="button"
            onClick={() => setStep((step + 1) % stages.length)}
          >
            {
              [
                "Open ticket",
                "See the build",
                "Review work",
                "View receipt",
                "Start over",
              ][step]
            }
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
      {standalone && (
        <div className="pt-demo-end">
          <a className="pt-link" href="/#local">
            Run the example locally <ArrowRight size={16} />
          </a>
          <p>
            Team access uses shared bridges in this prototype. Only share
            material you intend the participants to see.
          </p>
        </div>
      )}
    </>
  );
}
