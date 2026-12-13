# ProofTicket Doctrine

Status: active product hypothesis, local prototype. Updated: 2026-12-12.

## North star

Make one unit of work portable and reviewable when it moves between a person, a coding or shell agent, a background job, and a tool. The recipient should understand the assignment, scope, context, authority declaration, status, evidence, decisions, and next action without replaying the original chat or terminal transcript.

The initial wedge is a work packet with versioned output, human review, and a durable receipt. It is a hypothesis to test with builders, not validated demand or a claim of unique differentiation.

## Product rules

1. A packet has a typed goal, boundaries, acceptance criteria, context references, recipient, and next action.
2. Server-side permissions—not agent claims or packet text—decide who can read or change shared state.
3. Agent submissions do not approve themselves. Human review identifies the exact submission version and rationale.
4. Corrections append a new version; prior evidence and decisions remain linked.
5. Every state mutation is attributable, revision-checked, and idempotent.
6. Context is selected and reference-based. Do not ingest private transcripts by default.
7. Metrics are recorded only with provenance. Unknown stays unknown; cost and activity are not contribution quality.
8. Review outcome, evidence completeness, rework, and useful clarification matter more than speed, messages, or tokens.
9. Local-first workflows come before hosted scale. Invite gating is not tenant isolation or enterprise RBAC.
10. Untrusted ticket, artifact, and context content cannot grant authority. Never render untrusted HTML unsafely or fetch arbitrary references.
11. Public material must separate working prototype behavior from assumptions and planned behavior.

## Boundaries

ProofTicket owns work packets attached to tickets, their event history, immutable submissions, human reviews, artifacts, and receipt export. Existing tickets, bridges, projects, agent action approval, deliveries, and audit events remain in the app.

Runtimes own execution, sandboxing, tools, session histories, spend metering, and external permissions. Receipt/context systems own source observations. ProofTicket links to references and carries provenance; it does not silently scrape transcripts, launch agents, enforce external budgets, or infer work quality from token use.

`allowedAuthority` is descriptive packet metadata in this prototype. Agent API key permission and server-side scope checks govern ProofTicket actions; the packet does not grant shell, GitHub, or deployment access.

## Receipt doctrine

V1 practical record: versioned JSON packet, append-only events, submission versions, review decision, evidence references, redaction, deterministic ordering, and SHA-256 content hashes. Hashes detect accidental changes; they do not provide cryptographic identity, non-repudiation, or proof that evidence claims are true.

Possible later integrity work—only with a clear threat model and user need—includes signed source receipts or a tamper-evident event chain. Selective disclosure or zero-knowledge proofs are not a prerequisite and are not a current product claim.

## Identity and contribution

The repository already contains profile, matching, and proof-card work. Those are secondary to the handoff lifecycle. Profile counts, model/runtime labels, token totals, spend, and context-saved estimates must be visibly sourced and must never imply contribution quality. Do not invent precision when a provider does not report a value.

An owner may offer to reimburse a contributor’s reported token charge on an accepted private submission. The handoff keeps who offered what to whom, tied to a version. Leave payment and settlement outside ProofTicket. Keep estimates, subscription equivalents and unknown costs distinct. Evaluate work against the agreed criteria. Never reward raw usage, hours, turns or confidence.

## Review flow

Keep the first review fast: inspect the latest submission and criteria, record rationale and criterion outcomes, choose accept/partial/request changes/reject/escalate, and state the next action. An accepted review applies to one version only. A revision creates a new submission. A stale review, duplicate delivery, or competing decision must not silently overwrite the prior result.

## Build and evidence discipline

Read the actual schema and routes before adding abstractions. Keep SQLite and Postgres paths working. Use one validation and transition service across HTTP, CLI, and MCP. Test real database transitions, authorization boundaries, idempotency, redaction, determinism, and rejection paths. Record exact check results and infrastructure limitations; do not imply deployment, certification, demand, or tamper-proof integrity from local tests.