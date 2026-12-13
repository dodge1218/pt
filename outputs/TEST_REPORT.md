# ProofTicket verification report

2026-12-12 · `codex/proofticket-portable-handoff` · local prototype

The main test follows a suggestion through assignment, claim, submission, human review, an optional owner offer and receipt export. The [contributor guide](../docs/CONTRIBUTIONS.md) explains what is reported, and the [screenshots](../docs/DEMO-ASSETS.md) show the local build. All actors, outputs and costs used for these examples are synthetic.

## Reproduction and results

An export of the Git index was tested without the checkout's local environment or untracked documents. The installation, two demos, SQLite tests, MCP discovery and redaction smoke all passed there. The build and schema checks ran in the working checkout.

| Check | Result |
| --- | --- |
| `npm ci --prefer-offline --no-audit --no-fund` | PASS, 233 packages. npm warned about install scripts and deprecated node-domexception. |
| `npm run demo:ticket` | PASS, Maya accepted Sam's v1, 3 checks, 6 turns, 754 seconds, 18,240 input and 3,860 output tokens, USD 1.84 offered, receipt saved. |
| `npm run demo:ticket -- --agent` | PASS, solo agent receipt saved, estimated cost, no offer. |
| `npm run preflight` | PASS with warning for missing AUTH_SECRET or NEXTAUTH_SECRET. Optional providers and webhooks unconfigured. |
| `npx prisma generate` | PASS, SQLite client 6.19.3. |
| `npx prisma validate` | PASS, SQLite. |
| `DATABASE_URL=postgresql://proofticket:proofticket@localhost:5432/proofticket npx prisma validate --schema prisma/schema.postgres.prisma` | PASS, schema only. |
| `npx tsc --noEmit` | PASS. |
| `npm run test:handoff` | PASS, 12 passed, 0 failed, 0 skipped. Temporary SQLite database. |
| `npm run mcp:smoke` | PASS, stdio discovery of work packet, action creation and artifact tools. |
| `npm run smoke:redaction` | PASS, redaction smoke ok. |
| `npm run demo:readiness` | PASS, 50 files and 18 scripts, including an index-only export. |
| `npm run build` | PASS, Next.js 15.5.29 generated 30 static pages including /demo and /demo/receipt. |
| `git diff --cached --check` | PASS. |
| `npm audit --omit=dev --audit-level=moderate` | FAIL, four high findings through Prisma 6.19.3 and @prisma/config, including deepmerge-ts 7.1.5 and effect 3.21.0. A dry run did not clear them. No forced major upgrade. |

Tests cover stale revisions, concurrent review, required criteria, idempotency, identity, ticket and project visibility, handoff lineage, expiry, redaction, deterministic receipt and schema checks, real CLI execution, shell provenance, GitHub reference handoff, bounded metrics, gate-ledger import and owner-only offer rules. The importer test uses synthetic aggregates. An additional local check ran gate-ledger on a synthetic example with one prompt, four model calls and two tool calls. The adapter omitted incomplete pricing.

## Browser results

- Local demo sign-in against disposable SQLite. Created, claimed and submitted a prototype with a pass, a skipped check and a USD 0.51 estimate. Reviewed a separate seeded contribution and accepted v1 with an explicit USD 1.84 offer. The signed-in page showed the evidence, decision and amount.
- The local HTTP path returned 409 for changing packet visibility and 403 for adding a non-friend to a new bridge. Confirmed an expired demo session can reach login and sign in again.
- Opened the homepage receipt, followed it to /demo/receipt and parsed the download. The JSON matched the title, amount and recipient. No horizontal overflow at 390 px.
- Lighthouse navigation on the local production build scored 100 each for accessibility, best practices, SEO and agentic browsing on mobile and desktop. Homepage passed 52 mobile and 53 desktop checks. Walkthrough passed 51 mobile and 52 desktop checks. Zero failures on the final runs. These measurements cover the two public pages only and do not measure field performance or establish full accessibility.

## Limits and release state

No live GitHub OAuth login, Postgres server, remote agent, hosted isolation or real billing integration was tested. No payment was made. The demo login was enabled only on loopback. The receipt content hash does not certify bills, identity or correctness. Check linked evidence and inspect redaction before sharing.

The database path uses Prisma db push. Hosted migration and rollback, tenancy, webhook attribution and replay, API key lifecycle, shared audit integrity, legacy action races and process-local rate limits remain open work. The branch is for review. No merge or deployment command was run. External preview automation was not verified.
