# Hosted Alpha Runbook

Status: preparation notes only. No hosted deployment is approved or performed by this work. Invite gating does not provide tenant isolation, and this prototype is not ready for untrusted multi-user production data.

## Local Postgres path

```bash
docker compose up -d postgres
npm run setup:postgres
set -a; . ./.env.postgres.local; set +a
npm run dev
```

The setup script validates/generates/pushes the Postgres schema and seeds demo data. For SQLite use `npm run setup:local`. The repository has no checked Prisma migration history; `migrate deploy` is not a verified upgrade path. The current schema uses `db push`; production deployment needs provider-specific reviewed migrations and rollback steps first.

## Hosted blockers

Before using real multi-user data, establish and test:

- tenant/workspace ownership on every route and query; current invite allowlist only gates sign-in,
- provider-specific versioned migrations, backups, restore, and deletion/retention semantics,
- secure human and agent key lifecycle, rotation, revocation, rate limiting, and incident response,
- webhook actor attribution/replay defense and atomic legacy-agent action execution,
- redaction coverage for metadata and export determinism/PII boundaries,
- audit failure handling and integrity semantics,
- representative authorization, idempotency, privacy, and load tests against Postgres.

Current human web review is session-authenticated. Machine-supplied actor identifiers cannot approve as a human. The local human CLI is explicitly restricted to local SQLite or loopback Postgres and is not hosted authentication. `allowedAuthority`, budget, runtime, and cost fields are declarative/reported, not enforced.

## Current verification commands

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

Review exact results in [`outputs/TEST_REPORT.md`](../outputs/TEST_REPORT.md). Passing local checks do not establish hosted isolation, production readiness, certification, or customer demand.
