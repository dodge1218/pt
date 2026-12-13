# Market and positioning

**Checked:** 2026-12-12. Product capability statements below are from first-party documentation or product pages. Undated documentation was observed on this date and may change. These sources establish what adjacent products document, not demand for ProofTicket.

## Product landscape

| Category | Documented product and source | Boundary relevant to ProofTicket |
|---|---|---|
| Direct work tracking | Fourhands describes a tracker where people and agents share tasks, agents can create/update/claim jobs, ask and answer questions, open pull requests and report deploys; it offers MCP, REST, webhooks, a local runner, and actor-attributed audit entries. Current product page (undated, accessed 2026-12-12): [fourhands.io](https://fourhands.io/). | Portable agent-aware tasks and audit attribution are already claimed by a direct product. Do not claim these features alone differentiate ProofTicket. Its page emphasizes work tracking and execution handoff; ProofTicket should test a smaller cross-runtime packet whose reviewer decision is bound to an immutable submission and export. The page does not independently validate usage or outcomes. |
| Platform-native coding-agent history | GitHub documents an Agents view to start tasks, monitor live session logs, steer and stop sessions, review/merge pull requests, and query past sessions. [GitHub: Agent management](https://docs.github.com/en/copilot/concepts/agent-capabilities/choosing-and-delegating-agent-work/agent-management) and [Managing agent sessions](https://docs.github.com/en/enterprise-cloud%40latest/copilot/how-tos/copilot-on-github/use-copilot-agents/manage-and-track-agents), accessed 2026-12-12. GitHub's June 10, 2026 changelog says Copilot Chat can retrieve cloud-agent session logs to explain changes and validation: [GitHub Changelog](https://github.blog/changelog/2026-06-10-copilot-chat-now-sees-agent-sessions/). | In GitHub, session recovery and PR review are increasingly native. ProofTicket should not compete on session logs or replace pull-request review. A possible bridge is a durable assignment, explicit authority, evidence references, and decision that can travel beyond a single provider/repository session. |
| Platform-native agent workflows and governance | OpenAI announced ChatGPT workspace agents as generally available for Business, Enterprise, and Edu on April 22, 2026; the announcement describes shared multi-step workflows across tools, long-running work, and organization controls: [OpenAI announcement](https://openai.com/index/introducing-workspace-agents-in-chatgpt/). Current admin docs cover creation, sharing, schedules/API/Slack, approvals and role-based controls: [OpenAI Help Center](https://help.openai.com/en/articles/20001143-chatgpt-workspace-agents-for-enterprise-and-business), accessed 2026-12-12. | Handoff, approval, sharing, and governance are becoming features of execution platforms. ProofTicket should connect and preserve work records rather than claim to be a general agent governance console. |
| Runtime observability/evaluation | Datadog describes tracing agent requests and nested model/tool/workflow spans, investigating cost, latency and errors, evaluating quality/safety, and inspecting production patterns: [Agent Observability docs](https://docs.datadoghq.com/llm_observability/), [Agent Monitoring guide](https://docs.datadoghq.com/llm_observability/guide/agent_monitoring/), and the dated June 10, 2025 [launch announcement](https://www.datadoghq.com/newsroom/press-releases/datadog-expands-llm-observability-with-new-capabilities-to-monitor-agentic-ai-accelerate-development-and-improve-model-performance/). | This is an adjacent operations job: instrumented traces and production diagnosis. ProofTicket should link to such evidence when available, not ingest transcripts or reproduce telemetry dashboards. |

## Positioning hypothesis

> A local-first handoff and evidence record that lets a person or agent pass one bounded job to another runtime, submit versioned work, and preserve the human review decision without carrying the whole transcript.

This does not claim universal runtime compatibility, cryptographic proof, tenant isolation, compliance, or market demand. Existing CLI/MCP/webhook paths are adapters to validate and improve; each still needs end-to-end permission checks and reliability evidence.

## Candidate ranking

Scores are relative (1 low, 5 high) and are prioritization judgments, not measured customer data.

| Candidate | User pain/frequency | Distinctiveness after market review | Adoption friction | Technical risk | Evidence in repo/FABLE | Decision |
|---|---:|---:|---:|---:|---|---|
| Versioned portable handoff + claim/clarify/submit/review/export | 4 | 3 | 2 | 4 | Existing tickets, agent actions, artifacts, CLI/MCP/webhooks; TaskRail notes on bounded specs/proof; clear lifecycle gap in schema | Build narrow vertical slice and test with three actor/runtime workflows |
| Deterministic, redacted evidence export tied to submission and review | 4 | 3 | 2 | 3 | Existing export exists but timestamps and mutable objects weaken repeatability | Build as part of the lifecycle, state limitations plainly |
| Better permission path, idempotency, private-data access checks | 5 | 2 | 2 | 4 | Concrete authorization and race findings in current source | Fix the paths touched by the slice; add regressions |
| TUI/runtime launch, budgets enforced against spend, anti-loop/fleet controls | 3 | 1 | 5 | 5 | TaskRail concept only; execution systems own these concerns | Defer; would turn ProofTicket into a harness |
| Profile scoring, payouts, refunds, marketplace | 1 | 1 | 4 | 5 | Old PRD ideas only; no demand or scoring evidence | Defer; risks rewarding noisy or unverifiable metrics |
| Hosted teams, organization RBAC, compliance claims | 2 | 1 | 5 | 5 | No tenant model; invite email gate only | Defer until a real tenant boundary and user evidence exist |

## First experiment

Walk three people/workflows through the local quickstart: (1) human packet picked up by a coding CLI agent, (2) human packet handed to a shell/background actor using a signed integration, (3) GitHub or MCP-linked work reviewed by a different human/actor. Record time to first useful packet, claim success, clarification rate, version-specific review outcome, rework, evidence completeness, and setup failures. Cost stays unknown unless a provider receipt supplies it. This experiment can falsify the workflow hypothesis; it cannot establish market size or willingness to pay by itself.
