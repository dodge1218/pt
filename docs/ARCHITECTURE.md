# ProofTicket Architecture

Status: describes the checked local prototype as of 2026-12-12. See the [product/technical assessment](PRODUCT-TECHNICAL-ASSESSMENT.md) for current verified gaps and the [ADR](decisions/ADR-2026-12-12-portable-review-ledger.md) for scope choices.

## Layers

- **Next.js UI and routes:** Auth.js sessions for humans, bearer API keys for agents, and signed secrets for specific incoming integrations.
- **Prisma persistence:** existing tickets remain the anchor. `WorkPacket` holds the current versioned summary/state, `WorkEvent` records append-only transitions, `WorkSubmission` records immutable versioned output, and `WorkReview` records the human decision for one submission.
- **Shared lifecycle service (`src/lib/handoff.ts`):** Zod validation, scope checks, transition rules, optimistic revision checks, idempotency, redaction, and deterministic receipt construction. HTTP, CLI, and MCP use the same service or route.
- **Portable formats:** JSON Schema v1 for packet inputs and receipt outputs. Context and evidence are references with visibility/provenance metadata; ProofTicket does not fetch arbitrary URLs.
- **Adapters:** local CLI for packet create/inspect/claim/clarify/answer/handoff/submit/review/abandon/export; stdio MCP for agent inspect/claim/clarify/handoff/submit/abandon/export; existing GitHub/webhook/ContextClaw ingestion remains separate.

## Packet transitions

```text
READY -> CLAIMED -> CLARIFICATION_REQUESTED -> CLAIMED -> SUBMITTED
  ^         |                                          |
  |         +-> HANDED_OFF -> READY                    +-> ACCEPTED
  |                                                    +-> PARTIALLY_ACCEPTED
  +----------- REQUEST_CHANGES <- REVIEWED             +-> REVISION_REQUESTED
                                                       +-> REJECTED
                                                       +-> ESCALATED
Any active state may become ABANDONED or EXPIRED under its rules.
```

Every mutation has an expected revision. A stable idempotency key is unique per packet; reusing it with changed input or actor is a conflict. A submission creates the next immutable version. One review may be recorded per version. Review uses a compare-and-set packet state update in the same transaction; concurrent conflicting reviews have one winner. Expiry is written on the next attempted transition after the deadline, so no background expiry SLA is implied.

## Authority and identity

- Human HTTP actors derive from the signed Auth.js session.
- Agent HTTP/MCP actors derive from an API key digest lookup and require `canWorkPackets`.
- Human CLI is a local operator convenience; it only works with a local SQLite file or loopback Postgres URL and a configured operator email. Local DB access is an OS trust boundary, not hosted auth.
- Review is human-only. The approval API no longer trusts caller-supplied actor identity paired with a shared secret.
- Packet `allowedAuthority`, budgets, and runtime identifiers are declarative/reported fields. They do not grant shell/GitHub/deployment authority or meter actual spend.
- Ticket reads check ticket visibility, owner, accepted friendship where applicable, and bridge membership. Project API reads require project owner/contributor membership and filter ticket contents by ticket visibility.

There is no tenant/organization model. Invite gating is not tenant isolation. Do not deploy this as a multi-tenant service based on the present route boundaries.

## Persistence and deployment

SQLite is the default schema and local path. `schema.postgres.prisma` duplicates the model set for Postgres. The project currently relies on `prisma db push` and has no checked Prisma migration history; the two schemas validate, but a production migration/rollback plan remains work. Review SQL and create provider-specific migrations before any hosted upgrade.

Receipt hashes use canonical JSON serialization of packet submission content; receipt JSON sorts events by timestamp and id and submissions by version. Hashes detect content changes but are not signatures, a hash chain, or proof of identity or truth. Existing account export is a separate export path and has its own PII/determinism limitations.

## Privacy and operational limits

- Stored strings are run through the existing redaction helper before packet/event/submission persistence and export.
- Context is never fetched by packet create/export. References may still point to private data; visibility labels are caller declarations and need recipient-side enforcement.
- Webhook secrets authenticate integrations but integration-specific actor attribution and replay/idempotency must be reviewed independently.
- Rate limiting is process-local and may rely on forwarded address headers; it is not distributed abuse protection.
- No external write-back, runtime launcher, remote session capture, budget enforcement, tenant RBAC, signature verification of agent receipts, or compliance control is claimed.
