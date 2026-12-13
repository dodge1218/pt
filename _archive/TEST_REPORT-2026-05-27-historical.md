# ProofTicket Test Report

Updated: 2026-05-27

## ProofTicket Finish Slice

- Reframed the project around public-safe ProofTicket naming.
- Removed remaining public references to the previous project name and private demo identities.
- Removed old private strategy docs from the tracked public package.
- Added `docs/DOCTRINE.md` and `docs/AGENT-HANDOFF-PROOFTICKET.md`.
- Added local receipt/evidence scripts:
  - `scripts/inspect-agent-action.mjs`
  - `scripts/export-ticket-evidence.mjs`
  - `scripts/lib/env.mjs`
  - `scripts/lib/redact.mjs`
- Added package scripts:
  - `npm run proofticket:agent`
  - `npm run proofticket:actions`
  - `npm run proofticket:action`
  - `npm run proofticket:receipt`
  - `npm run proofticket:evidence`
  - `npm run github:webhook:demo`
- Added signed GitHub webhook ingestion at `POST /api/webhooks/github`.
  - Supports `pull_request`, `push`, and `check_run`.
  - Requires `PROOFTICKET_GITHUB_WEBHOOK_SECRET`.
  - Creates private ProofTicket tickets with GitHub artifacts and idempotency.
  - Performs no GitHub write operations.
- Added GitHub webhook fixture and sender under `examples/github-webhook/`.
- Updated the five-minute demo to include:
  - spend/context receipt artifact in the sample payload,
  - action receipt inspection,
  - evidence bundle export,
  - optional signed GitHub PR event ingestion.
- Updated README positioning and command references around proof-of-work receipts and evidence bundles.
- Ran `npm audit fix`, which updated Next.js from `15.5.16` to `15.5.18` and cleared the high Next.js advisory.

## Local Postgres Slice

- Added `docker-compose.yml` for a local Postgres 16 database.
- Added `.env.postgres.example` and ignored `.env.postgres.local` through the existing `.env.*.local` rule.
- Added `prisma/schema.postgres.prisma` because Prisma database providers are schema-level, not only `DATABASE_URL`-level.
- Added `npm run setup:postgres` for Postgres generate/db-push/seed/preflight.
- Updated README, deployment notes, public-release checklist, and next-ticket status with SQLite vs Postgres setup.

## Agent Registration CLI Slice

- Added `npm run proofticket:agent-register`.
- Added `scripts/register-agent.mjs`.
- The CLI resolves an existing local owner by email or id, creates an agent, prints the raw `proofticket_...` key once, and stores only the SHA-256 digest.
- The CLI writes an `agent.register.local_cli` audit entry.
- Updated the five-minute demo to register a fresh local agent instead of relying on the seeded demo key.

## Stored-Input Redaction Slice

- Added `src/lib/redact.ts` for server-side stored-input redaction.
- Added `npm run smoke:redaction` and `scripts/smoke-redaction.ts`.
- Applied redaction before storage for:
  - authenticated ticket, response, comment, and artifact creation,
  - agent-submitted action payloads,
  - agent approval payload revisions,
  - machine ticket webhook input,
  - terminal approval revisions,
  - GitHub webhook mapped ticket/artifact content,
  - ContextClaw receipt and manifest artifact content/metadata.
- This is prospective only; it does not mutate existing database rows.

## API Reference Slice

- Added `docs/API.md`.
- Documented current local API routes and CLI-only flows for:
  - health,
  - agent registration/action creation,
  - terminal action list/approve/reject,
  - machine ticket webhook,
  - GitHub webhook,
  - ContextClaw receipt/manifest ingest,
  - ticket artifacts,
  - delivery queue,
  - evidence export CLI.
- Linked the API reference from `README.md`.
- Marked Ticket 6 shipped in `NEXT_TICKETS.md`.

## MCP Adapter Slice

- Added `scripts/mcp-server.mjs` as a local stdio MCP adapter.
- Added `scripts/smoke-mcp-server.mjs` for MCP framing and tool discovery smoke coverage.
- Added package scripts:
  - `npm run mcp:server`
  - `npm run mcp:smoke`
- Added `docs/MCP.md`.
- Exposed thin wrappers over existing HTTP API routes for:
  - creating agent actions,
  - listing pending/resolved actions,
  - approving or rejecting actions,
  - attaching ticket artifacts with a session cookie.
- Linked the adapter docs from `README.md`.
- Marked Ticket 8 shipped in `NEXT_TICKETS.md`.

## Hosted Alpha Prep Slice

- Added `docs/ALPHA-DEPLOYMENT.md` as the invite-only hosted alpha runbook.
- Added `PROOFTICKET_ALLOWED_EMAILS` invite gating to Auth.js sign-in.
- Updated login copy for invite-only hosted alpha mode.
- Added `PROOFTICKET_ALLOWED_EMAILS` and GitHub webhook env coverage to examples/preflight.
- Refined `docs/DEPLOYMENT.md` with hosted alpha env, webhook secret, and Postgres migration guidance.
- Updated `docs/PUBLIC-RELEASE-CHECKLIST.md` with hosted alpha requirements.
- Updated README status and roadmap to stop listing shipped MCP/evidence/GitHub work as future work.
- Marked Tickets 1, 4, 7, 9, and 10 shipped in `NEXT_TICKETS.md`.

## CI Alpha Verification Slice

- Added Postgres Prisma schema validation to CI.
- Added MCP adapter smoke coverage to CI.
- Added redaction smoke coverage to CI.
- Added hosted-alpha-shaped production preflight to CI.
- Marked Ticket 11 shipped in `NEXT_TICKETS.md`.

## Account Export Slice

- Added `GET /api/profile/export` for authenticated account data export.
- Added a Settings data-control link to download the export JSON.
- Added `src/lib/account-export.ts` for redacted account export bundle construction.
- Export includes profile, authored tickets/responses/comments/artifacts, bridge memberships, owned projects, project contributions, agents/actions, deliveries, audit entries, prompt analysis metadata, interests, and matches.
- Export omits OAuth accounts, sessions, and raw agent API keys.
- Account export writes an `account.export` audit event.
- Documented the account export route in `docs/API.md`.
- Marked Ticket 12 shipped in `NEXT_TICKETS.md`.

## Deletion Request Slice

- Added `POST /api/profile/deletion-request` for authenticated alpha deletion requests.
- Added Settings form with explicit confirmation phrase.
- Deletion requests write `account.deletion_request` audit events for manual processing.
- The endpoint is rate-limited and does not immediately delete or anonymize shared records.
- Documented the route in `docs/API.md` and alpha operations docs.
- Marked Ticket 13 shipped in `NEXT_TICKETS.md`.

## Deletion Request Operator CLI Slice

- Added `npm run proofticket:deletion-requests`.
- Added `scripts/list-deletion-requests.mjs` to list `account.deletion_request` audit events.
- Supports human-readable and JSON output.
- Redacts request metadata before printing.
- Documented the operator command in API and alpha deployment docs.
- Marked Ticket 14 shipped in `NEXT_TICKETS.md`.

## Demo Readiness Gate Slice

- Added `npm run demo:readiness`.
- Added `scripts/check-demo-readiness.mjs`.
- The readiness gate checks required public demo docs, examples, scripts, and package scripts.
- The readiness gate runs the private/stale string scan used during local verification.
- Added demo readiness to CI.
- Marked Ticket 15 shipped in `NEXT_TICKETS.md`.

## Submission Packet Slice

- Added `docs/SUBMISSION-PACKET.md`.
- The packet includes one-liner, short description, demo story, built-feature list, claims boundary, judge-relevant differentiators, asset checklist, and verification commands.
- Added the packet to `README.md`.
- Added the packet to the demo readiness gate.
- Marked Ticket 16 shipped in `NEXT_TICKETS.md`.

## Demo Asset Manifest Slice

- Added `docs/DEMO-ASSETS.md`.
- Documented existing desktop, mobile, and login screenshots.
- Listed remaining workflow screenshots useful before external submission.
- Added baseline screenshot files to `npm run demo:readiness`.
- Marked Ticket 17 shipped in `NEXT_TICKETS.md`.

## Devpost Draft Slice

- Added `docs/DEVPOST-DRAFT.md`.
- Draft includes project name, tagline, inspiration, what it does, how it was built, challenges, accomplishments, lessons, next steps, built-with list, and demo commands.
- Linked the draft from README and the submission packet.
- Added the draft to `npm run demo:readiness`.
- Marked Ticket 18 shipped in `NEXT_TICKETS.md`.

## Public GitHub and Article Prep Slice

- Added `docs/ARTICLE.md` as a public article draft.
- Linked the article from README and the submission packet.
- Expanded README verification copy with the full local proof command set.
- Added the article to `npm run demo:readiness`.
- Removed old planning docs from the public tree.
- Reworded public-facing webhook copy as signed machine-webhook ingestion.
- Marked Ticket 19 shipped in `NEXT_TICKETS.md`.

## Verification

- `npm run proofticket:receipt -- --help` passed.
- `npm run proofticket:evidence -- --help` passed.
- `npm run setup:local` passed with approved permissions for `tsx` IPC.
- `npm run health` passed against the local dev server.
- `npm run proofticket:agent` created a pending ticket action from the five-minute demo fixture.
- `npm run proofticket:receipt` inspected the pending action receipt.
- `npm run proofticket:action` approved the pending action and created ticket `cmpmuirju0006twnpvuzztnpm`.
- `npm run proofticket:evidence` exported JSON and Markdown evidence for ticket `cmpmuirju0006twnpvuzztnpm`.
- `npm run github:webhook:demo` created GitHub PR ticket `cmpmukfke000btwnp3x8pfrua`.
- `npx prisma validate` passed.
- `DATABASE_URL=postgresql://... npx prisma validate --schema prisma/schema.postgres.prisma` passed.
- `docker compose config` passed.
- `docker compose up -d postgres` started a healthy local Postgres container.
- `npm run setup:postgres -- --skip-seed` pushed the schema to local Postgres and ran preflight.
- `docker compose stop postgres` stopped the local Postgres container after verification.
- `npx prisma generate` regenerated the default SQLite Prisma client after Postgres verification.
- `npm run proofticket:agent-register -- --help` passed.
- `npm run proofticket:agent-register -- --owner-email builder@example.com --name "Smoke CLI Agent" --json` created a local agent with a one-time key.
- `npm run proofticket:agent` created a pending action using the newly registered key.
- `npm run smoke:redaction` passed.
- `npx tsc --noEmit` passed.
- Placeholder/stale-claim scan for `docs/API.md` returned no matches.
- Full private-name/stale-claim scan across public docs, scripts, source, examples, Prisma, package metadata, and outputs returned no matches.
- Stale shipped-feature scan for old brand labels and completed roadmap items returned no matches.
- `npm run mcp:smoke` passed and discovered all four MCP tools.
- `npm run preflight` passed with expected local placeholder warnings for GitHub OAuth/auth/API secrets.
- `npm run preflight:production` passed with hosted-alpha-shaped env overrides.
- `DATABASE_URL=postgresql://... npx prisma validate --schema prisma/schema.postgres.prisma` passed after overriding the default SQLite `DATABASE_URL`.
- `npm run build` passed with Next.js `15.5.18`.
- `npm audit --audit-level=moderate --omit=dev` passed with `0 vulnerabilities`.
- `git diff --check` passed.

## Verification Refresh - 2026-06-03

- Updated public-facing ProofTicket copy to present the repo as a polished prototype instead of a fully launched product.
- Added `docs/FINISH-UP-A-THON.md` as the explicit finish-up-a-thon packaging brief for the current submission lane.
- Added the collaboration-origin framing and explicit cofounder / early tester CTA to the README, article draft, Devpost draft, submission packet, and landing page.
- Tightened `docs/PUBLIC-RELEASE-CHECKLIST.md` to require prototype framing and removal of the old internal product name.
- Updated `scripts/check-demo-readiness.mjs` so the stale-name scan still catches the old brand without leaving visible direct references in the public repo.
- direct old-brand grep across the public repo tree returned no matches.
- `npm run demo:readiness` passed.
- `npx prisma validate` passed.
- `npm audit --audit-level=moderate --omit=dev` passed with `0 vulnerabilities`.
- `npm run build` passed.
- `git diff --check` passed.

## Verification Refresh - 2026-06-04

- Added `src/lib/profile-proof.ts` to aggregate collaborator-level receipt metadata from existing ContextClaw receipt artifacts.
- Rebuilt `src/components/profile-card.tsx` into a proof-style card that surfaces ticket count, receipt count, total tokens, context saved, tracked spend, most-used model, and delivery state.
- Wired the proof card into:
  - own profile page
  - public profile page
  - friends list and incoming request cards
- Kept the first version read-only and backed by existing artifact fields rather than adding new profile-only tables.
- `npx prisma validate` passed.
- `npm run build` passed.

## Verification Refresh - 2026-06-05

- Continued the ProofTicket proof-card slice.
- Restricted friends and incoming-request proof cards to public-ticket counts and public-ticket receipt artifacts so discovery surfaces do not expose private receipt totals.
- Re-ran the public demo and build verification gates.
- `npm run demo:readiness` passed.
- `npm run preflight` passed with expected local missing-secret warnings.
- `npx prisma validate` passed.
- `npm run build` passed with Next.js `15.5.18`.
- `npm audit --audit-level=moderate --omit=dev` passed with `0 vulnerabilities`.
- `git diff --check` passed.

## Submission Packaging Refresh - 2026-06-06

- Confirmed ProofTicket as the final Finish-Up-A-Thon topic.
- Re-checked the live DEV Challenge rules and corrected the Copilot interpretation:
  - the challenge prompt asks for before/after plus how GitHub Copilot helped,
  - the contest rules' minimum required element is a published DEV post using the template,
  - the submission package should not frame Copilot as a separate "prove it helped" gate.
- Added `outputs/finish-up-a-thon-context-2026-06-06.md` with:
  - old project shape,
  - old ideas preserved,
  - old ideas deferred,
  - contest-window completion arc,
  - ideal additions before publishing,
  - core public post structure.
- Updated `docs/DEVPOST-DRAFT.md` to restore the Copilot section with owner-confirmed material Copilot use across the initial build pass and finish-up pass.
- Updated `docs/FINISH-UP-A-THON.md`, `docs/SUBMISSION-PACKET.md`, and `NEXT_TICKETS.md` with the new context file and remaining gates.
- Added `outputs/ui-screenshots/proofticket-before-after-thumbnail.png` as a custom Finish-Up-A-Thon before/after thumbnail asset.
- Re-ran public draft scrub:
  - Used the public-submission-preflight grep pattern against `docs/DEVPOST-DRAFT.md`.
  - Result: no hits.
- Re-ran `npm run demo:readiness`; passed with `ok: true`, `checkedFileCount: 28`, `checkedScriptCount: 15`.
- Re-ran `git diff --check`; passed.
- Submitted the DEV Challenge article:
  - URL: https://dev.to/vonb/proofticket-turning-agent-work-into-reviewable-agent-tickets-3ld5
  - DEV API result: HTTP 201, article id `3838828`.
  - Rendered page check confirmed title, challenge link, repo link, body image, and Copilot section are present.

## Note

The default sandbox blocked the Next/PostCSS build worker from binding a local helper port. Running `npm run build` with approved escalated permissions completed successfully.
