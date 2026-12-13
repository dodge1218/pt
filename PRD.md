# ProofTicket PRD

## Product hypothesis

When a friend suggests an improvement, a project owner can invite them to build a small example with their own tools. The owner supplies just enough context and reviews the returned work before deciding whether to use it or offer to cover token costs. Test whether this leads to more usable contributions without a repository invitation. Demand remains unverified.

## Initial user and workflow

Start with one maintainer and one contributor who can share a sample dataset and a patch, mockup or prototype. The contributor can work by hand or with an agent. A solo builder can reuse the same review workflow with an agent. GitHub references are optional. The current shared workflow requires two users on the same instance and a bridge. See [the contributor guide](docs/CONTRIBUTIONS.md).

## Core lifecycle

1. A human creates a packet attached to a ticket: goal, scope, constraints, acceptance criteria, references, allowed-authority declaration, optional budget/expiry/dependencies/output format, and optional recipient.
2. An assigned human or enabled agent claims it, requests clarification, or hands it off. The current actor and revision are recorded.
3. The claimant submits an immutable version with done/not-done statements, evidence/output references, provenance, optional runtime/provider/model/session fields, and optional usage and checks with a source.
4. An authorized human reviews the exact version, records criterion outcomes and rationale, then accepts, partially accepts, requests changes, rejects, or escalates. On acceptance the ticket author can explicitly offer the eligible contributor their reported USD token cost. The offer is a record in the review event and moves no money.
5. A redacted deterministic receipt exports the packet, ordered events, all submissions, reviews, and next action.

## State and trust rules

States: `READY`, `CLAIMED`, `CLARIFICATION_REQUESTED`, `SUBMITTED`, `REVISION_REQUESTED`, `PARTIALLY_ACCEPTED`, and terminal `ACCEPTED`, `REJECTED`, `ESCALATED`, `ABANDONED`, `EXPIRED`. State changes require an expected revision. Every mutation requires an idempotency key. A correction is a new submission version; prior review history stays attached to the version it evaluated. Expiry is recorded on the next attempted transition, not by a background scheduler.

Human session identity is used by HTTP. An agent actor is resolved from a hashed API key with explicit `canWorkPackets` permission. The CLI reuses the lifecycle service; its human principal is a configured local operator and is accepted only for local SQLite or loopback Postgres. MCP uses the authenticated HTTP API with an agent key. Review remains human-only. Project, bridge, ticket visibility and recipient scope are checked server-side. There is no tenant-level authorization model.

`allowedAuthority` is an assignment declaration, not an enforcement token. Budgets and runtime metrics are descriptive unless a named external source is recorded; ProofTicket does not meter or enforce them. Context is references, not raw session transcript ingestion. SHA-256 hashes aid change detection but are not cryptographic attestation.

## Acceptance criteria for this prototype

- Local setup can complete create → claim → clarify/answer → submit → revise/review → export using documented commands and seeded demo data, without database edits or a browser cookie.
- HTTP, CLI, and MCP use the same packet schemas, permission checks, transition rules, idempotency, and receipt service.
- Duplicate requests are safe; changed requests cannot reuse an idempotency key; stale revisions and competing reviews fail closed.
- Every review points to one immutable submission version; agent reviewers and out-of-scope actors are rejected.
- Receipt output is stable for an unchanged record set, redacted, human-readable JSON, and validates against the published v1 schema.
- SQLite and Postgres schema paths validate; build, preflight, redaction, MCP and demo checks report current results.

## Deferred

- Hosted multi-tenancy, organizations, roles, invitations, and production security hardening.
- Runtime launch/sandboxing, policy enforcement, budget enforcement, transcript capture, generic orchestration, and performance scoring.
- GitHub write-back, remote evidence fetching, automatic PR/check synchronization, and broad OAuth scopes.
- Hash-chained/signed receipts, zero-knowledge proofs, compliance claims, billing, payouts, contribution marketplace, and generic project-board expansion.
- Profile proof cards and matching as a primary product surface; counts and spend do not establish work quality.

## Evidence needed next

Observe at least five target users completing this local workflow; record setup failures, time to first useful handoff, evidence completeness, review latency, acceptance/rework, and whether the exported receipt replaces transcript reconstruction. Keep the sample exploratory; it cannot establish market size or willingness to pay. Compare the receipt with platform-native session histories before adding integrations.
