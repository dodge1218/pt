# Turn a suggestion into a contribution

“Could I export just the rows I filtered?” Give the person who asked a sample table, a small assignment and a way to return their build. The project owner controls which changes land.

## Try it on one machine

Use Node 22 or newer. Run `npm ci`, then `npm run demo:ticket`. Open the JSON receipt at the path it prints. Compare it with `npm run demo:ticket -- --agent`. Both create fresh temporary SQLite databases and exercise the lifecycle service. The named users, artifacts and costs are fictional. No model or payment service runs. For individual commands use the [CLI walkthrough](../examples/five-minute-demo/README.md).

## Work with a friend

1. Sign in on the same ProofTicket instance. Normal sign-in uses GitHub. No access to the owner's Git repository is required. In **Friends**, accept the connection. In **Shared bridges**, create a bridge with the contributor. Use a separate bridge for this collaboration because members can see shared work.
2. Choose **New ticket** and **Work with review**. Record the suggestion, the goal, a safe sample and criteria. Choose the bridge and contributor. For example, ask for a CSV export that preserves filters, column order and quoted fields. Exclude changes to storage or production.
3. The contributor opens **My tickets**, claims the assignment and builds with their own tools. Return a patch or prototype reference, evidence, what changed and what remains. Arrange file access separately. The ticket stores references and does not fetch the files. Share only material all participants may see.
4. Optionally include a report. Name the source, report known usage and list each check with its outcome and supporting detail. Omit unknown values. A skipped check is different from a passing one.
5. The reviewer examines the linked output and evidence, records an outcome for each criterion, explains the decision and names the next action. A correction is a new version. An outdated review must be refreshed.
6. On acceptance the owner can explicitly offer to cover an eligible reported token charge. Export the receipt and arrange any payment separately. The owner still decides whether to apply the patch.

## What the report means

A submission can include this `reportedMetrics` object. These example numbers are self-reported.

```json
{
  "source": "Contributor usage statement and local test run",
  "inputTokens": 18240,
  "outputTokens": 3860,
  "elapsedSeconds": 754,
  "turns": 6,
  "cost": 1.84,
  "currency": "USD",
  "costBasis": "reported",
  "checks": [
    { "name": "Filtered rows only", "outcome": "pass", "evidence": "3 selected rows, 3 exported" },
    { "name": "Large file", "outcome": "skipped" }
  ]
}
```

Any nonempty report needs a source. Counts are nonnegative integers. Check outcomes are `pass`, `fail` or `skipped` (up to 50 checks). Send cost and currency together. Mark a reported charge as `reported`, a projection as `estimate` or a subscription comparison as `subscription_equivalent`. A missing basis is ineligible for an offer. These claims do not determine review outcomes or verify a bill.

## Import a local gate-ledger summary

If you already use gate-ledger, generate its aggregate JSON with its `--json` option for the relevant main thread. Keep that file local. At the submit step of the CLI walkthrough, use the following command in place of the normal submit command.

```bash
npm run proofticket:work -- submit --ticket-id "$TICKET_ID" \
  --input-file examples/five-minute-demo/submission.json \
  --idempotency-key demo:submit:001 --gate-ledger summary.json
```

Only aggregate fields are mapped. Prompts count as turns. Model calls, tool calls, fresh input, output, cache reads and five-minute and one-hour cache writes stay separate. The CLI allows additional elapsed seconds and checks in the submission. It does not send the original file, prompts, tool names or call records. Inspect [the test fixture](../tests/fixtures/gate-ledger.json) for the expected shape.

Missing pricing coverage, bad lines, unpriced calls or later price cards suppress the imported cost. API list and batch prices are estimates. A subscription equivalent does not establish an out-of-pocket charge. No imported estimate qualifies for reimbursement.

## Offer rules

Only the ticket owner can opt in while accepting a private submission from a different in-scope contributor. The service requires evidence, positive input or output tokens, a usable source and a positive reported USD charge. It derives the amount and recipient from that version, resolving an agent to its owner. A reviewer cannot supply a different payee or amount. The event records an offer only. ProofTicket neither transfers money nor checks whether it changed hands.

Before sharing a receipt, inspect it for sensitive details. Redaction is best effort. The hash helps detect changes to content and does not attest to the truth of a report.
