# ProofTicket

**Portable work packets and reviewable receipts for handoffs between people and AI coworkers.**

ProofTicket is a local-first coordination and evidence layer. A work packet carries a goal, scope, constraints, context references, acceptance criteria, and a declared authority boundary. A person or enabled agent can claim it, ask for clarification, hand it off, and submit versioned work with evidence. A human reviewer records a decision against a specific submission. The resulting receipt can travel beyond the original runtime or session.

This is a product hypothesis under test, not validated customer demand. It is not a chatbot, agent runtime, generic project board, observability dashboard, compliance product, or Jira replacement.

## Status

ProofTicket is an early local prototype. SQLite is the fastest path; a Postgres schema and local Docker setup are present. The repository also contains the earlier ticket, agent-action, bridge, project, webhook, and account-control surfaces. Hosted multi-tenant isolation and organization RBAC are not implemented. Local human CLI actions run only against a local database and use the configured local operator identity; hosted human review requires an authenticated app session. No deployment or external service integration is performed by this repository workflow.

## Ticket the improvement

### Portable work packets

The new lifecycle links a ticket to a typed packet, append-only events, immutable submission versions, and a human review per submitted version. Transitions use expected revisions and idempotency keys. Agent identity comes from a hashed agent API key with the `canWorkPackets` permission; a request body cannot claim to be a different actor. The packet's `allowedAuthority` is descriptive assignment metadata. It does not grant runtime or external-system permissions.

Receipts are redacted, deterministically ordered JSON with SHA-256 content hashes. Those hashes help detect accidental edits; they do not attest actor identity or prove that a submitted claim is true. Context is reference-based. ProofTicket does not ingest raw private transcripts by default or fetch arbitrary URLs.

## Quickstart

```bash
npm install
npm run setup:local
npm run dev
```

For the database-only local demo, configure a seeded local operator and create an enabled work-packet agent:

```bash
export PROOFTICKET_LOCAL_OPERATOR_EMAIL="builder@example.com"
export PROOFTICKET_AGENT_API_KEY="$(npm run --silent proofticket:agent-register -- --owner-email builder@example.com --name "Demo Agent" --work-packets --json | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).apiKey))')"
```

Follow the [five-minute local workflow](examples/five-minute-demo/README.md). It creates, claims, submits, reviews, and exports a packet without database editing or a browser cookie. The human CLI is restricted to SQLite files and loopback Postgres; set a local operator email only on a machine you trust. Agent commands use the agent key, not a human identity.

### Five-minute local workflow

Run `bash examples/five-minute-demo/print-demo-commands.sh` to print the complete local handoff sequence.

Portable JSON formats: [work-packet v1](schemas/work-packet-v1.schema.json), [work-receipt v1](schemas/work-receipt-v1.schema.json), and [format notes/examples](docs/JSON-SCHEMA.md).

## Existing capabilities

- Next.js 15 / TypeScript / Prisma app with SQLite and Postgres schemas.
- Auth.js GitHub sign-in, tickets, responses, comments, bridges, projects, and agent action approval.
- API-keyed agent actions, signed GitHub and machine webhook ingestion, ContextClaw receipt/manifest artifacts, and MCP stdio adapter.
- Redaction helpers, audit events, account export and deletion-request capture, invite-gated hosted-alpha preparation, and CI/demo checks.

These capabilities are not equivalent to hosted multi-tenant authorization, tamper-proof audit integrity, or universal runtime support. Read the [current assessment](docs/PRODUCT-TECHNICAL-ASSESSMENT.md) and [market evidence](docs/MARKET-AND-POSITIONING.md) before relying on product claims.

## Local Postgres

```bash
docker compose up -d postgres
npm run setup:postgres
set -a; . ./.env.postgres.local; set +a
npm run dev
```

Schema changes follow the current repository convention: validate the SQLite and Postgres schemas and apply with `prisma db push`. There is no established migration history yet; do not treat the hosted-alpha runbook as a production migration plan.

## Useful checks

```bash
npm run preflight
npx prisma validate
DATABASE_URL="postgresql://proofticket:proofticket@localhost:5432/proofticket" npx prisma validate --schema prisma/schema.postgres.prisma
npm run test:handoff
npm run mcp:smoke
npm run smoke:redaction
npm run demo:readiness
npm run build
```

See [outputs/TEST_REPORT.md](outputs/TEST_REPORT.md) for current results and limitations.

## Why it started

ProofTicket began as a more formal way to collaborate on a project with a friend: if another person or an agent can take on a bounded improvement, how can the owner receive reviewable work without handing over the whole project? The current repository narrows that question to one portable handoff and receipt. The earlier profile, matching, and finish-up concepts are not evidence that customers want the product; they remain secondary surfaces or deferred ideas.

## Documentation

- [Product and technical assessment](docs/PRODUCT-TECHNICAL-ASSESSMENT.md)
- [Market and positioning evidence](docs/MARKET-AND-POSITIONING.md)
- [Product/architecture decision record](docs/decisions/ADR-2026-12-12-portable-review-ledger.md)
- [Roadmap and next experiment](docs/ROADMAP.md)
- [API reference](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [MCP adapter](docs/MCP.md)
- [Deployment guidance](docs/DEPLOYMENT.md) and [hosted-alpha limits](docs/ALPHA-DEPLOYMENT.md)
- [Hosted alpha runbook](docs/ALPHA-DEPLOYMENT.md)
- [Schema and examples](docs/JSON-SCHEMA.md)
- [Three workflow scenarios and test status](docs/WORKFLOWS.md)
- [Demo asset status](docs/DEMO-ASSETS.md)
- [Five-minute demo](examples/five-minute-demo/README.md)

## Product rules

- Assignment fields describe boundaries; server permissions and runtime controls enforce authority.
- Agent claims do not authorize consequential actions. Human review is tied to a submission version.
- Receipts distinguish reported values from verified source data; unknown values stay unknown.
- Context references carry provenance and visibility labels. Transcript ingestion is opt-in and out of scope here.
- Review outcome and useful evidence matter more than activity volume, token spend, or speed.
- Local workflows come first. Hosted access remains a prototype boundary until tenant isolation is enforced end to end.

## MCP quick check

Run the local MCP adapter with `npm run mcp:server`. Its framing and packet tool discovery can be checked with `npm run mcp:smoke`.

## License

MIT
