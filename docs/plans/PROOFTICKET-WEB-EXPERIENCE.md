# ProofTicket web experience

Decision updated 2026-12-12. The original suggestion and the contributor's implementation belong together. The product hypothesis is that giving a friend a small sample and an explicit way to return a build will make more suggestions reviewable without handing over the repository. Solo builders can use the same record with their own agent.

## Interaction decisions

- The homepage opens with an inspectable paper receipt. Its amounts, checks and version come from the same fictional example as the downloadable receipt. A background illustration is decorative.
- The public walkthrough traces idea, ticket, build, review and receipt. Switch between a friend and a personal agent. Show an explicit offer in the first example and a cost estimate in the second.
- The signed-in flow starts with a ticket. Pick a scoped recipient, describe the sample and criteria, submit references and optional checks, then review that version. A reported cost never authorizes payment.
- Keep installation adjacent to the walkthrough. No account or API subscription is needed for either local example.

[Current screenshots](../DEMO-ASSETS.md) · [Contributor guide](../CONTRIBUTIONS.md) · [Checks and limitations](../../outputs/TEST_REPORT.md)

## Next usability test

Ask a project owner and the person who suggested a change to complete the loop from a sample. Observe whether they can find the right build, identify unchecked work, explain the cost basis and tell who controls adoption. Repeat with an owner's agent. Keep payments, contribution ranking, marketplace matching and hosted tenant claims out of scope.
