# ProofTicket PRD

## What
A Next.js/Prisma proof-ticket system for registering agent actions, receipts, evidence exports, MCP smoke paths, and reviewable work units.

## Why
It exists to make agent work auditable before it affects external systems.

## User / Buyer
Internal Ryan/Fable operator and agent-system builder. No direct buyer in branch 02.

## Acceptance Criteria For Working
- `npm run preflight` completes.
- Required secrets are explicit and fail closed.
- A ticket can capture action, evidence, owner, and resolution locally.

## Non-Goals
- No external send, deploy, publish, purchase, account, wallet, or capital action from this project without Ryan's explicit approval.
- No fabricated product-market claim; anything not verified from local evidence is UNVERIFIED.
