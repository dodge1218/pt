# ProofTicket Web Experience Research

**Checked:** 2026-12-12. Live website and competitor page statements are observations from public pages on this date. Lighthouse and trace values are single-run lab observations, not field performance or user research.

## Live ProofTicket

URL: [https://prooft.vercel.app](https://prooft.vercel.app)

- Homepage loads and uses a dark background, blue accent, oversized centered headline, two calls to action, and six emoji-led feature cards. The hero says “Finish the project without handing over the repo.” The footer asks people to help launch it. The page does not show a handoff packet, versioned evidence, human review, or receipt export.
- The six cards include delivery-window controls and GitHub PR/push/check ingestion. These are broad claims that distract from the current product’s more specific portable packet lifecycle.
- A full-page capture showed consistent alignment and spacing, but the hierarchy resembles a generic dark SaaS template; no actual product artifact or sample receipt establishes credibility.
- One desktop and one mobile Lighthouse navigation audit each reported Accessibility 92, Best Practices 96, SEO 100, and Agentic Browsing 100. Each flagged the CTA foreground/background contrast at 3.78:1, a skipped H2 level before feature-card H3 headings, and a 404 request for /favicon.ico. These audits do not score performance.
- A separate desktop trace with no CPU/network throttling reported lab LCP 344 ms and CLS 0.00; CrUX had no field data for the page. This is a one-run baseline, not a performance guarantee.
- The public board threw a server-side exception on first load, then loaded on reload and showed no public tickets. The sign-in page rendered the GitHub sign-in action. Treat the initial board failure as intermittent pending repeated checks.
- Source-backed current product facts: local CLI completes create → agent claim → submission → human review → receipt export; the ticket-detail view contains packet state and human review. The web form does not expose recipient/bridge selection, and the panel does not expose handoff transfer. Bridge collaborator authorization exists at the service layer, but bridge-owner review is not available in the panel. See the five-minute demo, `tests/handoff.test.ts`, `src/components/ticket-form.tsx`, and `src/components/work-packet-panel.tsx`.

## Product comparisons

### Fourhands — direct competitor

[Fourhands](https://fourhands.io/) (accessed 2026-12-12) presents the tracker for software teams and AI agents. Its landing page opens with a working sample register, sample-project selectors, and register/board/timeline/calendar tabs. Numbered sections demonstrate clarification, code/PR/release status, agent access, audit attribution, and an explicit three-step MCP setup with endpoint and tool names.

**Quality lesson:** lead with observable product behavior and setup evidence. Its restrained editorial system uses clear typography, section labels, disciplined spacing, thin rules, teal accents, and sample data. This is a reference for specificity and craft, not a visual or feature template to copy. The site also establishes that task tracking, agent participation, MCP, and audit attribution alone are not unique ProofTicket claims.

### GitHub Copilot — platform-native session history

[GitHub agent management](https://docs.github.com/en/copilot/concepts/agent-capabilities/choosing-and-delegating-agent-work/agent-management) (accessed 2026-12-12) documents launching and managing agent sessions, live logs, steering, local continuation, and pull-request review.

**Positioning boundary:** ProofTicket should show the durable packet, linked evidence, and reviewer decision traveling beyond one session. It should not compete as a session monitor.

### OpenAI workspace agents — adjacent governance

[OpenAI workspace agents for business](https://openai.com/business/workspace-agents/) (accessed 2026-12-12) presents business workflow use cases and organization governance such as permissions, audit, and approval checkpoints.

**Positioning boundary:** this is an execution-platform and governance experience. ProofTicket can connect to runtime evidence, but its current hosted app has no tenant/workspace isolation and is not ready for untrusted multi-tenant data.

## Design opportunity

Use one shared lifecycle so the site speaks to both solo builders and small engineering teams. Show one real packet moving through claim, submission, review, and portable receipt. Then show two entry paths at equal prominence: the tested local CLI demo for solo builders and the constrained bridge/collaborator prototype for teams. Label the maturity and hosted boundary plainly.

A proposed public journey is:

1. Understand the handoff in one screen through the packet and receipt.
2. Inspect each lifecycle step with sample data and a reviewer decision tied to a specific version.
3. Choose the solo local demo or inspect the team prototype path.
4. Verify developer details through CLI commands, MCP/API/schema links, and an exportable sample.
5. See prototype status, known limits, and the next action before sign-in.

A future implementation brief should define original type/color/layout tokens and custom product visuals rather than assemble generic cards. Quality gates should include keyboard-only review, semantic heading order, WCAG AA text contrast, mobile layout at narrow widths, reduced motion, no console/network errors, Lighthouse accessibility/SEO/best-practices, a separately recorded performance trace, and screenshot review at desktop/mobile sizes. Performance targets should be set after a representative baseline and must not be reported as field Core Web Vitals without CrUX or equivalent data.

These observations do not establish demand, conversion, differentiation, or willingness to pay.
