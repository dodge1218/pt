# ProofTicket product and technical assessment

**Reviewed:** 2026-12-12 against the remote working checkout and public repository source. The checkout already contained uncommitted product, profile-card, demo, and packaging changes; this assessment preserves them. It is a local prototype, not a hosted customer deployment.

## What the code demonstrates

- Next.js 15 / TypeScript / Prisma with SQLite quickstart and a parallel PostgreSQL schema; existing CI validates both schemas, runs preflight, MCP framing and redaction smokes, demo readiness, build, and a production dependency audit.
- Human-authenticated ticket/project/bridge surfaces; API-keyed agent action submissions; default human approval for agent actions; ticket artifacts; signed GitHub and machine webhook ingestion; ContextClaw manifest/receipt ingestion; local MCP stdio adapter; CLI registration, action, receipt, and evidence commands.
- Local setup/seed and a five-minute demo exist. The current data model records tickets, mutable responses/comments, artifacts, actions, and best-effort audit rows. It does not model a typed handoff lifecycle, versioned output, claim/clarification lineage, or review against a specific submission version.

## Gaps that block a trustworthy cross-runtime workflow

- Project detail and ticket response reads need authorization checks; current source review found private-data exposure paths.
- Several webhook/action idempotency paths use lookup-then-create without unique database keys or an atomic state claim. Machine routes also accept caller-selected actor identities; a shared secret does not prove that identity or authorize a human review.
- Audit writes are best-effort. Generic ticket status and editable responses do not encode legal handoff/review transitions.
- Evidence export includes a generated export time and lacks an immutable submission/review link, so it is not byte-deterministic as currently implemented. Redaction is heuristic and does not make a bundle safe to publish.
- There is no tenant/workspace boundary or consistent project contributor authorization. Invite gating alone is not multi-tenancy.
- The existing June test report describes a prior run, not current verification. No lifecycle test suite exists in the inspected checkout.

## Adjacent written context

Adjacent written task-execution plans contribute bounded goals, explicit context, acceptance checks, stop conditions, proof requirements, and a limited revision loop. Their TUI, runtime launch, model routing, spend enforcement, and anti-loop controls belong to an execution harness, not this work ledger. A separate ecosystem architecture note distinguishes durable tickets/review from runtime control and context/spend governance. Uncommitted finish-up notes list screenshots, a redacted bundle sample, and demo reruns; those are presentation tasks, not user-demand evidence. Existing profile metrics are secondary and must not imply contribution quality.

## Narrow initial user and hypothesis

**User hypothesis:** a solo builder or small maintainer who alternates between a person, a coding agent, and a shell/background agent and needs one bounded change reviewed after the original session is gone.

**Workflow hypothesis:** a structured assignment with context references and permitted authority moves to a different actor/runtime; the actor claims or asks a question, submits a versioned result with provenance and explicit done/not-done fields, and a human reviews that exact version. The record exports without the raw transcript.

This is a hypothesis for onboarding and workflow tests, not evidence of willingness to pay. Validate with at least three workflows (human-to-Codex, human-to-shell/OpenClaw, and GitHub/MCP-originated work) and measure setup time, successful first claim, review latency, acceptance/rework, evidence completeness, and any cost only where source-reported.
