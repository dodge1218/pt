# ProofTicket Web Experience

Create a credible, polished developer-facing ProofTicket experience for solo builders and small engineering teams. Show one bounded assignment moving across actors, evidence, and human review; let a visitor inspect the workflow before signing in; and make the signed-in packet/review UI feel like the same carefully designed product.

## Agreed scope

- Speak to solo builders using local coding agents and small engineering teams with equal priority. The shared job is carrying bounded work and review evidence across a person/agent handoff.
- Include the public marketing site, a no-login sample demo, and the signed-in packet creation, handoff, submission, review, and receipt experience.
- Keep the solo CLI as the tested first-run path. Show team collaboration honestly as a constrained prototype; do not imply hosted tenant isolation or enterprise controls.
- Refresh the actual ticket/packet surfaces used by this workflow; leave unrelated dashboard, profile, and legacy ticket features out unless they block this path.
- No deployment or public release is in scope. Hosted use remains blocked on tenant isolation and the security items in deployment docs.

## Product walkthrough

A visitor sees one real-looking packet with goal, scope, criteria, authority, actor, and next action. The sample walks through claim, a versioned submission with done/not-done and evidence links, a human decision against that version, and a portable receipt. A visitor can switch between two examples: the tested solo local CLI path and the limited bridge/collaborator team path. Demo data is synthetic and contains no fake usage, customer, or performance claims.

A signed-in user creates the packet, assigns or hands it to an eligible human/agent, inspects linked evidence, and records review in the ticket detail. The UI should display understandable event labels and evidence references rather than raw JSON event payloads. The server remains the authority for permission and state changes.

## Proposed visual direction

Use an original “evidence ledger” system: warm paper surfaces around a precise dark packet panel, deep ink text, one saturated cobalt action color, crisp rules and alignment, restrained monospaced metadata, and a clear review mark for accepted/needs-changes states. The packet and receipt are the hero visual, built from real schema/example data. Avoid generic dashboards, emoji feature grids, stock AI imagery, ornamental animation, and invented product metrics. This is a design proposal for review, not a user-selected brand system.

## Implementation sequence

1. Confirm copy/claims and extract type, color, spacing, focus, and motion tokens; build a tested synthetic sample packet/receipt from the published schema.
2. Replace the landing page with a clear product explanation, responsive packet artifact, lifecycle walkthrough, equal solo/team entry paths, developer setup proof, status/limits, and a local-demo CTA. Add a no-login demo with deterministic sample state and receipt download.
3. Refine packet creation and ticket detail/review UI; expose recipient/bridge selection and handoff transfer, evidence references, version-bound review, and human-readable history. Check bridge-review authorization and reuse the shared server permission path.
4. Add/update lifecycle and UI coverage; verify keyboard and touch use, mobile/desktop screenshots, public empty/error states, browser console/network, and performance/accessibility checks. Keep team screens local until hosted tenant isolation is separately implemented and verified.

## Done when

- A first-time visitor can explain the workflow after a short pass through the sample and can copy/run the local demo without a browser cookie.
- The sample and app show the same packet fields, submission version, evidence, review decision, and next action. No claim exceeds the implemented local prototype.
- A human reviewer can complete the packet flow in the app, including an authorized bridge handoff in the supported local prototype path; unauthorized transitions fail closed.
- Desktop and narrow mobile layouts have no horizontal overflow, keyboard users can complete review, headings are ordered, focus remains visible, normal text meets WCAG AA contrast, and reduced motion is respected.
- Lighthouse accessibility, best-practices, and SEO audits each score at least 95 on desktop and mobile; no browser console or failed local asset requests remain. Performance gets a separately recorded lab trace with LCP/CLS; field metrics are reported only if real-user data becomes available.
- Fresh synthetic screenshots show the actual public and packet/review experience. No public launch/deployment occurs in this scope.

## Plan status

Accepted by the user on 2026-12-12. The visual direction remains an implementation recommendation that can be refined from rendered results.

## Current evidence

- Live site: [prooft.vercel.app](https://prooft.vercel.app), checked 2026-12-12. Homepage still leads with “Finish the project without handing over the repo,” six broad feature cards, and a launch/partner invitation; it does not show the new packet lifecycle or receipt.
- The public board showed a server exception on first load, then loaded after reload with an empty state. Sign-in rendered with a GitHub button.
- One desktop and one mobile Lighthouse navigation audit each scored Accessibility 92, Best Practices 96, SEO 100, and Agentic Browsing 100. Both flagged low CTA contrast (3.78:1), a skipped heading level, and a missing favicon returning 404. A separate unthrottled lab trace measured LCP 344 ms and CLS 0.00; CrUX has no field data. These are single-run observations.
- Fourhands is the closest public comparison for concrete agent task proof and setup. See [market and positioning](../MARKET-AND-POSITIONING.md) for dated sources and boundaries.
- The repository includes a local five-minute CLI lifecycle and ticket-detail packet/review panel. Small-team work can use current owner/bridge permissions, but the app has no tenant/workspace boundary; the site must not imply hosted team isolation or enterprise RBAC.
- Workflow maturity is uneven: the solo CLI is end-to-end tested; the web UI now exposes bridge recipient selection, transfer, and owner review for the constrained collaborator path. Hosted tenant isolation is absent.
- Detailed live-site and competitor observations are in [web experience research](./WEB-EXPERIENCE-RESEARCH.md).
- The implemented evidence-ledger home page and no-login sample are captured in [demo asset inventory](../DEMO-ASSETS.md). On the local production build, desktop and mobile Lighthouse scores were 100 for Accessibility, Best Practices, SEO, and Agentic Browsing on both home (48 checks) and sample demo (49 checks), with none failed. A 1x unthrottled lab trace measured LCP 224 ms and CLS 0.00; CrUX has no field data. Browser console was clean and the icon request returned 200.
- The sample walkthrough now switches between solo local CLI and a synthetic bridge collaborator. The latter is clearly labeled as a constrained prototype. The signed-in packet panel has transfer, bridge-owner review, criterion results, evidence/output references, event summaries, and receipt download. Browser OAuth interaction remains unverified because local auth credentials are not configured.
- The current product’s intended scope is recorded in [the product assessment](../PRODUCT-TECHNICAL-ASSESSMENT.md) and [the portable review ledger decision](../decisions/ADR-2026-12-12-portable-review-ledger.md).

## Deferred

No deployment or public release is authorized by this plan. GitHub feature-branch updates are authorized by the user and should be limited to reviewed ProofTicket changes.
