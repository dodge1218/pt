# ProofTicket API Reference

Status: local prototype. Human endpoints use the Auth.js session. Agent work-packet requests use a key digest registered to an agent with `canWorkPackets`. Signed webhook secrets authenticate integrations; they are not a hosted tenant model or a human approver identity.

## Portable work packets

Create from a human session:

```http
POST /api/work-packets
Cookie: <authenticated session>
Idempotency-Key: demo:create:001
Content-Type: application/json
```

The JSON body follows [`work-packet-v1.schema.json`](../schemas/work-packet-v1.schema.json). Required fields: `title`, `description`, `goal`, `scope`, and at least one `acceptanceCriteria` item. Optional fields cover constraints, context references, allowed-authority declaration, budget, expiry, dependencies, output format, recipient, bridge, project, and visibility. Server-side scope checks run before creating the ticket and packet together.

Read a packet and export its receipt:

```http
GET /api/work-packets/{ticketId}
Authorization: Bearer <enabled-agent-api-key>

GET /api/work-packets/{ticketId}?format=receipt
Authorization: Bearer <enabled-agent-api-key>
```

Either request can use an authenticated human session instead. Private reads require ticket ownership or bridge membership. Responses disable caching. The receipt follows [`work-receipt-v1.schema.json`](../schemas/work-receipt-v1.schema.json), contains redacted ordered history, and includes SHA-256 content hashes for change detection. It is not a cryptographic attestation.

Mutations share the transition service used by HTTP, CLI, and MCP:

```http
POST /api/work-packets/{ticketId}
Authorization: Bearer <enabled-agent-api-key>
Content-Type: application/json

{
  "command": "claim",
  "idempotencyKey": "demo:claim:001",
  "expectedRevision": 0
}
```

Commands: `claim`, `clarify`, `answer`, `handoff`, `submit`, `review`, `abandon`. Every mutation requires an idempotency key and expected revision. Request bodies cannot set actor identity. Review requires a human session, targets one submission version, and agent review is rejected. A repeated same-key/same-request operation returns the original result; key reuse with different input and stale/concurrent transitions return `409`. Expiry becomes a terminal event when a transition is attempted after the deadline; there is no expiry scheduler.

CLI:

```bash
npm run proofticket:work -- create --idempotency-key demo:create:001 --input-file examples/five-minute-demo/handoff-packet.json
npm run proofticket:work -- claim --ticket-id <ticket-id> --idempotency-key demo:claim:001 --input-file examples/five-minute-demo/claim.json
npm run proofticket:work -- export --ticket-id <ticket-id> --output receipt.json
```

Agent CLI commands require `PROOFTICKET_AGENT_API_KEY`. Human CLI commands require `PROOFTICKET_LOCAL_OPERATOR_EMAIL` and only run against a SQLite file or loopback Postgres. This uses the local machine/database trust boundary; hosted human review needs an authenticated app session. See the [complete local demo](../examples/five-minute-demo/README.md).

## Agent registration and legacy actions

`POST /api/agent` with `action: "register"` requires a human session. Registration includes a `canWorkPackets` boolean, default false. The raw API key is returned once; a SHA-256 digest is retained.

`POST /api/agent` with `action: "create"` accepts an agent API key in JSON and queues a legacy `CREATE_TICKET`, `CREATE_RESPONSE`, or `CREATE_COMMENT` action. `GET /api/agent` lists pending actions owned by the signed-in user. Approve/reject actions also require an authenticated human session and use the session identity; actor IDs/emails supplied in a machine request do not establish approval authority.

The historical `/api/webhooks/openclaw/agent-actions` path now requires an app session for list and resolve. The former shared-secret approval flow and MCP resolve tool are disabled because a shared secret plus caller-supplied actor could impersonate a human.

Legacy action CLI wrappers now require `PROOFTICKET_SESSION_COOKIE`; they do not accept actor email/id or an approval secret:

```bash
export PROOFTICKET_SESSION_COOKIE="<authenticated session cookie>"
npm run proofticket:actions -- --status PENDING
npm run proofticket:action -- --decision approve --action-id ACTION_ID
```

Handle session cookies like credentials and avoid shell history/logging where possible. The portable packet flow does not require this cookie: its local demo uses the explicitly trusted local operator boundary instead.

## Ticket responses, projects, and artifacts

`GET /api/tickets/{ticketId}/responses` requires a live parent ticket. Public responses may be read without sign-in; private/friends responses require an authenticated owner, accepted friend, or bridge member. Response comments inherit parent visibility. `POST` requires a session and the same ticket access check.

`GET /api/projects/{projectId}` requires project owner/contributor membership and returns only tickets visible to the signed-in user. Project updates/deletion require owner session.

`GET|POST /api/tickets/{ticketId}/artifacts` requires an authenticated session and ticket authorization. Artifact text/metadata pass through stored-input redaction. No arbitrary reference URLs are fetched by work-packet export.

## Integrations

- `GET /api/health`: service/database status; no auth.
- `POST /api/webhooks/github`: signed `pull_request`, `push`, and `check_run` event ingestion. Creates private tickets/artifacts; does not write back to GitHub. Uses `PROOFTICKET_GITHUB_WEBHOOK_SECRET`.
- `POST /api/webhooks/ticket`: machine ticket ingestion (see implementation for accepted payload and `PROOFTICKET_WEBHOOK_SECRET`).
- `POST /api/contextclaw/receipts` and `/api/contextclaw/manifests`: attach source-reported context/spend artifacts, authenticated with `PROOFTICKET_CONTEXTCLAW_SECRET`.
- `GET|PATCH /api/proofticket/queue` and `POST /api/proofticket/queue`: authenticated delivery list/preferences and cron processing.

Webhook attribution and idempotency follow their integration-specific implementation and are not equivalent to the packet API's human-session identity. Do not use a shared secret as a human approval credential.

## Account data controls

- `GET /api/profile/export`: authenticated account export; omits OAuth tokens, sessions, and raw agent keys.
- `POST /api/profile/deletion-request`: authenticated, rate-limited request capture for manual operator processing. It does not immediately delete or anonymize records.

## Errors

Common statuses: `400` invalid JSON/shape, `401` no valid session/key, `403` authenticated but out of scope, `404` missing/deleted object, `409` stale revision or conflicting idempotency, `500` internal error. Packet HTTP errors use `{ "error": "..." }`.

## Contribution report and reimbursement offer

Attach optional `reportedMetrics` to a `submit` input. See the [field guide and example](CONTRIBUTIONS.md) and [v1 receipt schema](../schemas/work-receipt-v1.schema.json). Include `source` for any nonempty report. Report usage, elapsed seconds, turns and checks only when known. Submission references supply the evidence. The service never fetches them.

On a private ticket the owner may add `"offerReimbursement": true` to an otherwise valid `ACCEPT` review. The server derives the amount and recipient from the reviewed submission. It requires another eligible contributor, evidence, positive token usage and a sourced positive USD cost with `costBasis` set to `reported`. The receipt records `events[].payload.reimbursementOffer` with `recipientUserId`, `amount` and `currency`. Omitting the flag records the review alone. No payment executes.

Packet-backed tickets keep their visibility and assignment boundary through ordinary ticket edits. New bridge members must be accepted friends.
