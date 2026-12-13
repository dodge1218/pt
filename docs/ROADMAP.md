# ProofTicket Roadmap

Status: hypothesis test, not a committed product launch plan. The repository contains no validated customer demand or market-size evidence.

## Shipped in this local prototype

- Ticket-anchored portable packet with scoped claim, clarification, handoff, immutable submissions, human version-specific review, expiry/abandonment events, and deterministic redacted receipt export.
- Shared lifecycle service for HTTP, local CLI, and MCP; agent API-key permission and human identity/scope checks; expected-revision and idempotency handling.
- JSON Schema v1 packet/receipt, examples, basic ticket detail review UI, isolated SQLite lifecycle tests, and a runnable CLI walkthrough.
- Private response/project read paths now check parent ticket/project visibility; the old shared-secret human approval path now derives approver from an Auth.js session.

## Next experiment

Walk at least three people through the local workflow in these settings:

1. Human assignment → coding CLI agent → human review.
2. Human assignment → shell/MCP agent → human review.
3. GitHub PR/check reference → a different actor → human review.

Record setup time, first successful claim, clarification usefulness, evidence completeness, review latency, acceptance/rework, and whether the receipt removes transcript reconstruction. Treat small-sample observations as exploratory, not demand proof. Cost remains unknown unless a provider supplies source evidence.

## Prioritized only if the experiment supports it

- Authenticated route-level tests and a live MCP/server test.
- Cross-runtime packet import/export plus reference visibility policy.
- Explicit actor key rotation/revocation and webhook replay review.
- Postgres authorization integration tests and a real provider-specific migration/rollback plan.
- Optional GitHub PR/check linking only if users repeatedly need it; no broad OAuth scopes or write-back by default.

## Deferred with current evidence

- **Hosted multi-tenancy/RBAC:** no tenant boundary exists; invite gating is insufficient.
- **Runtime launch, sandboxing, budget enforcement, scheduling, fleet/anti-loop controls:** execution harness responsibilities; adjacent local docs describe them, but this product slice has not established the need.
- **Transcript ingestion/telemetry dashboards:** platform and observability products already expose session or trace histories; the wedge is a portable record, and transcript access raises privacy costs.
- **Payments, contribution scores, payouts/refunds/marketplace:** no demonstrated requirement; current token/spend fields cannot measure contribution quality.
- **Signed or zero-knowledge proof, compliance claims:** hashes here are change-detection aids, not identity attestations; no threat model or user requirement justifies a stronger claim yet.

Revisit this roadmap after the workflow experiment, and change direction if users mainly need runtime execution, platform-native PR review, or observability instead of cross-runtime handoff records.
