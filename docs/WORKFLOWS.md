# Workflows to Test

These are test scenarios for the chosen wedge, not proof of external use or customer demand.

## 1. Solo builder → local coding agent → owner review

The builder creates a private packet with a repository reference and acceptance criteria. A local coding CLI claims it using its enabled agent key, submits a summary plus test/evidence references, and a local trusted operator reviews the specific version. The owner exports the receipt and opens it outside the original agent session.

**Repository coverage:** the real-database integration suite invokes the actual npm CLI with the create, claim, submission, and acceptance JSON fixtures, without a browser cookie. Other service tests cover creation retry, clarification/answer, revision request, second submission, stale review, redaction, export determinism, schema validation, and competing reviews. The printable shell wrapper itself is not executed by the test.

## 2. Shell/OpenClaw-style agent → MCP → human reviewer

A shell agent receives the same packet ID through MCP, inspects the current revision, claims it with a stable key, and submits output/evidence references. A human reviewer checks it in the app. The MCP adapter uses an agent key and the HTTP work-packet endpoint; there is no remote agent approval tool. Runtime/session/model/cost values are caller reported unless independently sourced.

**Repository coverage:** the MCP stdio smoke verifies framing and packet-tool discovery; TypeScript/build and service tests cover implementation/types. A live MCP-to-running-server connection was not exercised. OpenClaw is an example client path, not a dedicated tested connector.

## 3. GitHub maintainer → coding agent → PR/check review

A maintainer creates a packet around one PR or failing check, includes the exact repository/PR/check links as context references, and sends the same work to any enabled agent. The submission points to a commit/branch and check output; the maintainer reviews against packet criteria, then exports the receipt. References remain text metadata; ProofTicket does not fetch GitHub URLs or write to GitHub from this flow.

**Repository coverage:** a real-database service scenario carries a GitHub PR/commit URL as text metadata through human handoff, submission, and review. References are not fetched; packet reference validation and human-only review are covered at the service layer. Existing signed GitHub event ingestion can create separate tickets/artifacts, but automatic packet/PR/check linking and write-back are not implemented. This is not an end-to-end GitHub integration test.

## Decision signal

Run these scenarios with builders and maintainers. Observe time to first useful packet, setup failures, whether boundaries/context survive a runtime switch, evidence completeness, review latency, accepted/partial/rework outcomes, and whether the receipt removes transcript reconstruction. Do not count generated packets, messages, token volume, or agent confidence as success on their own.
