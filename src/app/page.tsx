import example from "@/lib/sample-ticket.json";
import Link from "next/link";
import { ArrowRight, Terminal, Check, ArrowUpRight } from "lucide-react";
import { SiteHeader, SiteFooter, guide } from "@/components/site-shell";
import { PublicHandoffDemo } from "@/components/public-handoff-demo";
import { Setup } from "@/components/setup";

function SampleReceipt() {
  const { reportedMetrics: usage, version } = example.submissions[0];
  const time = usage.elapsedSeconds;
  return (
    <Link href="/demo/receipt" className="pt-art">
      <div className="pt-postcard" aria-hidden="true" />
      <div className="pt-slip">
        <div className="pt-stock">
          <div className="pt-serial">
            <strong>
              <img src="/icon.svg" alt="" width="26" height="26" />
              ProofTicket
            </strong>
            <span>PT–014</span>
          </div>
          <h2>{example.ticket.title}</h2>
          <div className="pt-builder">
            Sam → Maya <span>v{version}</span>
          </div>
          <dl>
            <div>
              <dt>Input / output tokens</dt>
              <dd>
                {usage.inputTokens.toLocaleString("en-US")} /{" "}
                {usage.outputTokens.toLocaleString("en-US")}
              </dd>
            </div>
            <div>
              <dt>Elapsed time</dt>
              <dd>
                {Math.floor(time / 60)}m {time % 60}s
              </dd>
            </div>
            <div>
              <dt>Turns</dt>
              <dd>{usage.turns}</dd>
            </div>
            <div>
              <dt>Checks</dt>
              <dd>
                {usage.checks.filter((c) => c.outcome === "pass").length} of{" "}
                {usage.checks.length} passed
              </dd>
            </div>
            <div className="pt-total">
              <dt>Reported cost</dt>
              <dd>${usage.cost.toFixed(2)}</dd>
            </div>
          </dl>
          <div className="pt-approved">
            <Check size={17} strokeWidth={2.6} /> Accepted · reimbursement
            offered
          </div>
          <div className="pt-barcode" aria-hidden="true" />
          <div className="pt-serial">
            <span>Sample receipt</span>
            <span>Inspect ↗</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function LandingPage() {
  return (
    <div className="pt-site">
      <SiteHeader />
      <main>
        <section className="pt-hero pt-width">
          <div className="pt-intro">
            <h1>
              They suggested it.
              <br />
              Let them build it<span>.</span>
            </h1>
            <p>
              Give a friend a ticket for the feature they keep suggesting. They
              send back a patch or prototype with a work receipt. Review it and
              offer to cover their token costs.
            </p>
            <div className="pt-actions">
              <Link className="pt-btn" href="/demo">
                See how it works <ArrowRight size={18} />
              </Link>
              <a className="pt-btn pt-light" href="#local">
                <Terminal size={18} />
                Run locally
              </a>
            </div>
            <p className="pt-note">
              No repo invite required. You decide what lands.
            </p>
          </div>
          <SampleReceipt />
        </section>
        <section id="example" className="pt-band">
          <div className="pt-width">
            <PublicHandoffDemo />
          </div>
        </section>
        <section className="pt-local pt-width" id="local">
          <div>
            <h2>Try it on your machine</h2>
            <p>
              Run the example from the project folder. Two sample users complete
              a ticket in a temporary SQLite database. You get a JSON receipt.
            </p>
            <a className="pt-link" href={guide}>
              Set up your own agent <ArrowUpRight size={16} />
            </a>
          </div>
          <Setup />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
