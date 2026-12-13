# ProofTicket MCP Adapter

The repository includes a local stdio MCP adapter. It calls the ProofTicket HTTP API and never writes directly to the database. The portable work-packet tool uses the same identity, authorization, validation, idempotency, and transition service as other HTTP requests.

## Run

```bash
npm run mcp:server
```

Example local client config:

```json
{
  "mcpServers": {
    "proofticket": {
      "command": "npm",
      "args": ["run", "mcp:server"],
      "env": {
        "PROOFTICKET_BASE_URL": "http://localhost:3000",
        "PROOFTICKET_AGENT_API_KEY": "<agent-key-enabled-for-work-packets>"
      }
    }
  }
}
```

Treat the agent key as a secret. It is one agent credential and does not grant human review or broader runtime permissions. Register an agent with `--work-packets` to enable the new packet path.

## Tools

### `proofticket_work_packet`

Accepts a packet `ticketId`, a `command`, optional `input`, and an `idempotencyKey` for mutations. Commands: `inspect`, `claim`, `clarify`, `handoff`, `submit`, `abandon`, and `export`. Mutations require `expectedRevision` in `input`. Agent reviewers and actions outside the assigned scope are rejected by the API. Human review remains in the authenticated app or trusted local CLI.

Example claim:

```json
{
  "ticketId": "ticket-id",
  "command": "claim",
  "idempotencyKey": "mcp:claim:001",
  "input": { "expectedRevision": 0 }
}
```

Example submission `input`:

```json
{
  "expectedRevision": 1,
  "runtime": "openclaw-shell",
  "summary": "Checked the failing path and fixed the bounded issue.",
  "done": "The target check passes.",
  "notDone": "No remote deployment was performed.",
  "evidenceReferences": [{ "uri": "repo://outputs/check.log", "visibility": "shared" }],
  "outputReferences": [{ "uri": "git://working-tree", "visibility": "shared" }],
  "provenance": { "source": "local shell session" },
  "reportedMetrics": {}
}
```

### `proofticket_create_action`

Creates a legacy pending agent action through `POST /api/agent`. This remains separate from the portable packet flow.

### `proofticket_attach_artifact`

Attaches a ticket artifact through the session-authenticated API. It requires `PROOFTICKET_SESSION_COOKIE` or a `sessionCookie` argument. Prefer packet evidence references for ordinary agent submissions; do not put cookies in prompts or logs.

## Human review and privacy

There is intentionally no MCP tool to approve an action or review a packet. A shared secret and agent-supplied email/id cannot establish a human approver. Human review uses a signed app session or the local-only trusted operator CLI. Hosted human CLI review is rejected.

Context references are metadata; the MCP adapter does not fetch their URLs or ingest raw transcripts. The caller supplies runtime/model/session/spend fields, so they remain reported claims unless the source is linked and independently checked.

## Smoke test

```bash
npm run mcp:smoke
```

This verifies stdio framing and tool discovery without a running server. It does not prove authenticated end-to-end connectivity. For a live connection, start the app, register an agent with work-packet permission, configure the base URL/key in the MCP client, and invoke `inspect` against a packet visible to that agent.

## Returning a contributor report

Supply [reportedMetrics](CONTRIBUTIONS.md) under the submit input for source-attributed token counts, elapsed seconds, turns, checks and cost basis. Leave unknown fields out. Send references to evidence and outputs separately. The local CLI can import a gate-ledger summary. The MCP tool takes the structured fields only. Reported checks never approve the work. An agent cannot record a reimbursement offer.
