# Five-Minute Portable Handoff Demo

This local CLI walkthrough completes one human-to-agent-to-human handoff and writes a portable receipt. It needs no browser cookie, hosted account, external service, or database editing. The local operator identity is trusted only because the operator controls the local database and machine.

## 1. Prepare the local database

```bash
npm install
npm run setup:local
unset PROOFTICKET_AGENT_API_KEY
export PROOFTICKET_LOCAL_OPERATOR_EMAIL="builder@example.com"
```

`setup:local` seeds the demo owner `builder@example.com`. The CLI refuses human operations when `DATABASE_URL` is not a SQLite file or loopback Postgres URL. This is not a way to authenticate to a hosted ProofTicket instance.

## 2. Create the packet as the local human

```bash
TICKET_ID="$(npm run --silent proofticket:work -- create \
  --idempotency-key demo:create:001 \
  --input-file examples/five-minute-demo/handoff-packet.json \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).ticketId))')"
echo "$TICKET_ID"
```

The packet declares a goal, scope, constraints, acceptance criteria, a repository context reference, and an informational budget. Those declarations describe the request; they do not grant shell or external-system authority.

## 3. Register an agent with packet permission

```bash
export PROOFTICKET_AGENT_API_KEY="$(npm run --silent proofticket:agent-register -- \
  --owner-email builder@example.com \
  --name "Five-Minute Demo Agent" \
  --work-packets \
  --json \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).apiKey))')"
```

The raw key is returned once and only its SHA-256 digest is stored. Keep the key out of files, transcripts, and screenshots.

## 4. Claim and submit as the agent

```bash
npm run proofticket:work -- claim \
  --ticket-id "$TICKET_ID" \
  --idempotency-key demo:claim:001 \
  --input-file examples/five-minute-demo/claim.json

npm run proofticket:work -- submit \
  --ticket-id "$TICKET_ID" \
  --idempotency-key demo:submit:001 \
  --input-file examples/five-minute-demo/submission.json
```

The agent key determines actor identity and must belong to the ticket owner or an authorized bridge collaborator. The submission records done/not-done, runtime declaration, evidence/output references, and optional source-reported metrics. Empty metrics mean “not reported.”

## 5. Review the exact version as the human

```bash
unset PROOFTICKET_AGENT_API_KEY
npm run proofticket:work -- review \
  --ticket-id "$TICKET_ID" \
  --idempotency-key demo:review:001 \
  --input-file examples/five-minute-demo/review.json
```

The example accepts the first submitted version, so the printed command sequence ends in `ACCEPTED`. The automated lifecycle test also exercises a requested revision, second submission, and final acceptance. To inspect that branch manually, change the fixture to `REQUEST_CHANGES` and mark at least one criterion `change`, then follow the revision sequence below.

To demonstrate a revision, the agent reclaims at revision 3, submits a new version at revision 4 with a new idempotency key and an input file updated to `expectedRevision: 4`; then the human reviews version 2 at revision 5. Prior submission and review remain in the receipt.

## 6. Export a portable receipt

```bash
npm run proofticket:work -- export --ticket-id "$TICKET_ID" --output "${TICKET_ID}-receipt.json"
```

The JSON links the ticket and packet to actor-attributed events, all immutable submission versions, the review decision, evidence, hashes, and next action. Re-exporting unchanged records produces byte-identical output. Hashes detect accidental content changes; they do not prove actor identity or claim truth.

## 7. Optional web and MCP surfaces

Start the app separately with `npm run dev` to inspect the ticket and accessible review UI after signing in. The local demo's human CLI does not use a session cookie. For MCP, enable packet permission for an agent, set `PROOFTICKET_BASE_URL` and `PROOFTICKET_AGENT_API_KEY`, then use `proofticket_work_packet`; MCP does not expose human review.

## What this workflow demonstrates

- One packet survives the boundary between local CLI actors and the web/MCP APIs.
- Server-side code validates actor scope, revision, state transitions, and idempotency.
- A human decision evaluates one specific submission version.
- The receipt is redacted, deterministic, and readable without the runtime transcript.

It does not establish hosted tenant isolation, external customer demand, GitHub write-back, runtime sandboxing, budget enforcement, signed proof, or compliance.
