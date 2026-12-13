# ProofTicket Verification Report

Updated: 2026-12-12. Branch: `codex/proofticket-portable-handoff`. The reviewed branch was pushed to origin after verification; no deployment command was run. The prior May 2026 report is preserved as `_archive/TEST_REPORT-2026-05-27-historical.md`; its results are not evidence of current behavior.

## Product slice verified

- Portable ticket-anchored packet with claim, clarification, answer, handoff, submission versions, human review, expiry, abandon, and next-action state.
- Expected-revision transitions, unique idempotency, human/agent identity checks, bridge/project scope checks, redaction, deterministic receipt export, and published JSON Schema v1.
- Authenticated human review in the app; local human CLI limited to SQLite/loopback Postgres and `PROOFTICKET_LOCAL_OPERATOR_EMAIL`; agent CLI/MCP identity from enabled hashed API key.
- Legacy shared-secret human approval removed. Private ticket response reads now check parent ticket authorization; project API and detail-page reads require owner/contributor; the detail page filters tickets by visibility and removes deleted tickets.
- Five-minute CLI example finishes `ACCEPTED`; automated test invokes the actual CLI without a browser cookie. The web surface now includes a no-login synthetic walkthrough and bridge recipient, transfer, owner-review, evidence, event-summary, and receipt controls.

## Exact checks

| Check | Result |
| --- | --- |
| `npm run preflight` | PASS with expected warning: `AUTH_SECRET`/`NEXTAUTH_SECRET` missing; optional provider/webhook env values unset. |
| `npx prisma generate` | PASS; generated Prisma Client 6.19.3 for SQLite schema. |
| `npx prisma validate` | PASS (`prisma/schema.prisma`). |
| `DATABASE_URL=postgresql://proofticket:proofticket@localhost:5432/proofticket npx prisma validate --schema prisma/schema.postgres.prisma` | PASS. This validates the schema; no Postgres server integration test was run. |
| `npx tsc --noEmit` | PASS. |
| `npm run test:handoff` | PASS: 9 real-database SQLite tests; lifecycle/revision, explicit criterion-level review outcomes and rejection of incomplete acceptance, redaction/export determinism and schema validation, expiry, private ticket/project visibility, concurrent reviews, scoped handoff lineage, full local CLI flow, shell-runtime session provenance/redaction, and GitHub reference handoff/review. |
| `npm run mcp:smoke` | PASS; discovers packet, action-create, and artifact tools. This is framing/tool-discovery coverage, not a live MCP server auth test. |
| `npm run smoke:redaction` | PASS (`redaction smoke ok`). |
| `npm run demo:readiness` | PASS: 46 required files and 17 package scripts; stale/private scan passed. |
| `npm run build` | PASS; optimized Next.js 15.5.29 build, 29 static pages generated, packet routes plus demo, icon, robots, and sitemap included. |
| `git diff --check` | PASS. |
| Local production browser audit — mobile | PASS: homepage 100/100/100/100 (48 checks, 0 failed); sample demo 100/100/100/100 (49 checks, 0 failed) for Accessibility/Best Practices/SEO/Agentic Browsing, rerun after the final content changes. |
| Local production browser audit — desktop | PASS: homepage 100/100/100/100 (48 checks, 0 failed); sample demo 100/100/100/100 (49 checks, 0 failed) for Accessibility/Best Practices/SEO/Agentic Browsing. |
| Local production browser console/network | PASS: no console messages; page CSS, scripts, font, and `icon.svg` requests returned 200. |
| Local responsive check | PASS: 390 px viewport, no horizontal overflow; packet hero and five-stage sample manually inspected. |
| Local performance trace | LCP 224 ms, CLS 0.00 at 1x CPU and unthrottled network; CrUX has no field data. |
| `npm audit --audit-level=moderate --omit=dev` | FAIL: 4 high findings reported through `prisma@6.19.3` → `@prisma/config@6.19.3` → vulnerable `deepmerge-ts@7.1.5` and `effect@3.21.0`. npm recommends fixes that require a Prisma major update; no forced Prisma upgrade was applied. Auth.js, Zod, PostCSS, and esbuild advisories from the initial audit were addressed with compatible package updates/overrides. |

## Environment and limitations

- Lifecycle tests use a fresh temporary SQLite database with `prisma db push`; they do not mutate the checkout's existing local database.
- SQLite and Postgres schema files are kept in sync. The repository has no established Prisma migration history and uses `db push`; no production migration/rollback chain was invented or tested. Hosted upgrades need reviewed provider-specific migrations.
- Postgres validation passed, but no Postgres server/container integration check was run in this verification.
- No authenticated HTTP end-to-end test or live MCP-to-app call was run. The service and actual CLI use real SQLite persistence; MCP smoke covers only stdio framing and discovery.
- Three realistic actor/runtime scenarios are documented in `docs/WORKFLOWS.md`. The coding CLI/human path is executable and tested; shell runtime provenance and GitHub reference handoff are covered at the service layer; MCP is smoke-tested at the protocol level. Neither shell/MCP nor GitHub is a live external integration.
- The existing `dashboard.png` is a blank-content stale screenshot and has been marked “do not use” in `docs/DEMO-ASSETS.md`. The new public and demo screens were inspected in the browser at desktop and mobile sizes; the browser screenshot-file export was blocked by its workspace-path allowlist, so no new PNG was added to the repository.
- The shared audit writer, legacy agent-action transaction race, webhook attribution/replay behavior, API-key rotation/revocation, process-local rate limiting, and tenant isolation remain known risks. No compliance or tamper-proof proof claim is made.

## Dependency changes

Security updates moved Next.js to 15.5.29, Auth.js to 5.0.0-beta.32, Zod to 4.6.7, PostCSS override to 8.5.23, and esbuild override to 0.28.1. Zod v4 error/record API changes were updated across server validators and verified with typecheck, lifecycle tests, and production build. The remaining audit findings are listed above.

## Deployment state

Feature branch `codex/proofticket-portable-handoff` was pushed to origin at commit `f7f1efaee3118d1d9b983f90f578a06ffa2bc535`. The GitHub connector returned 403 for branch writes, so the configured Git remote performed the push. No deployment command or production release was run. GitHub returned no Actions workflow run for the push event; any external preview provider automation was not inspected. Existing user changes/deletions outside the selected product scope were preserved.
