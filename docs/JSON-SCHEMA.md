# Portable Work Packet and Receipt Schemas

ProofTicket publishes JSON Schema draft 2020-12 formats:

- [`work-packet-v1.schema.json`](../schemas/work-packet-v1.schema.json) describes create input and the packet snapshot included in a receipt.
- [`work-receipt-v1.schema.json`](../schemas/work-receipt-v1.schema.json) describes the deterministic exported bundle.
- [`five-minute-demo/`](../examples/five-minute-demo/) contains create, claim, submission, and review examples.

## Packet fields

Required create fields are `schemaVersion: 1`, `title`, `description`, `goal`, `scope`, and non-empty `acceptanceCriteria`. Optional fields carry constraints, context/output references, declared authority, budget and its source/enforcement status, expiry, dependencies, recipient, visibility, and existing bridge/project scope. References are labels and metadata only: ProofTicket does not fetch a URI. A visibility label is declarative and does not replace recipient authorization.

The receipt's packet snapshot adds lifecycle `state`, monotonic `revision`, and `currentSubmission`. A caller's packet fields are validated with strict Zod schemas on create; transition inputs use command-specific strict schemas. Receipt serialization is redacted and stable for an unchanged record set.

## Event and submission semantics

Events record actor kind/id, event type, idempotency key, request payload, and timestamp. Submission versions are immutable and have a canonical JSON SHA-256 content hash. Each submission may have one immutable human review containing a decision, rationale, criterion results, reviewer identity, and next action. A revision is a new submission, never an edit to an old version.

Missing runtime/model/session/metric fields mean “not reported.” Do not fill missing values from model defaults or infer contribution quality from tokens/cost. Budget enforcement is informational unless the receipt names an external policy/source; this app does not enforce it.

## Integrity limits

Ordering plus hashes make exported content easier to compare and accidental edits easier to detect. The bundle is not signed, hash-chained, non-repudiable, or proof that the attributed actor or linked artifact is genuine. Actor identity is enforced at request time by a session, enabled agent key, or the documented local operator boundary.

The lifecycle tests validate an exported receipt against the published draft-2020-12 schema. Schema evolution requires a new major schema version for incompatible changes; additive optional fields may remain within v1 only when they preserve validation for existing consumers.
