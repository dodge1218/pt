# Deployment and Local Operations

ProofTicket is a local prototype. Hosted-alpha notes are preparation only; no production deployment is authorized or performed. Invite allowlisting controls who can sign in, but the application does not enforce tenant/workspace isolation and is not ready for untrusted multi-tenant data.

## Local SQLite

```bash
npm install
npm run setup:local
export PROOFTICKET_LOCAL_OPERATOR_EMAIL="builder@example.com"
npm run dev
```

`setup:local` creates `.env` only if absent, generates the SQLite Prisma client, pushes the schema, seeds demo data, and runs preflight. It does not overwrite existing `.env`. Human CLI lifecycle actions accept only local SQLite or loopback Postgres and use the configured local operator identity. Agent CLI/MCP actions use `PROOFTICKET_AGENT_API_KEY` and agent scope checks.

## Local Postgres

```bash
docker compose up -d postgres
npm run setup:postgres
set -a; . ./.env.postgres.local; set +a
npm run dev
```

Switching back to SQLite:

```bash
npm run setup:local -- --skip-seed
```

## Schema/deploy boundary

The SQLite schema is `prisma/schema.prisma`; `prisma/schema.postgres.prisma` duplicates the model set for local Postgres. Validate both before changes. The current repository has no checked Prisma migration history and uses `prisma db push`; `prisma migrate deploy` is not a verified path. Before any hosted schema upgrade, review provider-specific SQL migrations, test forward/rollback on copies, and document backups/restores.

Hosted alpha guidance in [`ALPHA-DEPLOYMENT.md`](ALPHA-DEPLOYMENT.md) is not deployment authorization. Its blockers include tenant isolation, webhook attribution/replay defense, API key lifecycle, distributed rate limiting, migration/restore plans, audit failure handling, export PII semantics, and Postgres authorization tests.

## External integrations

GitHub webhook ingestion creates tickets/artifacts from signed events and performs no GitHub writes. ContextClaw ingestion records caller-supplied receipts/manifests; values are reported, not independently verified. The old shared-secret agent action resolution endpoint now requires a human app session; a machine key and caller-supplied email/id cannot approve as a human.

Do not put secrets in tickets, evidence, screenshots, environment examples, or shell history. Redaction is best-effort pattern handling, not DLP. Never treat packet references as permission to fetch private URLs.

## Checks

```bash
npm run preflight
npx prisma validate
DATABASE_URL="postgresql://proofticket:proofticket@localhost:5432/proofticket" npx prisma validate --schema prisma/schema.postgres.prisma
npm run test:handoff
npm run mcp:smoke
npm run smoke:redaction
npm run demo:readiness
npm run build
npm audit --audit-level=moderate --omit=dev
```

Record exact outputs and unavailable infrastructure in [`outputs/TEST_REPORT.md`](../outputs/TEST_REPORT.md). Passing local checks do not prove production safety, certification, customer demand, or successful deployment.
