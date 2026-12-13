# ADR: ProofTicket as a portable review ledger

**Date:** 2026-12-12
**Status:** accepted for this implementation slice

## Context

Current source has tickets, approval-gated agent actions, artifacts, audit records, ContextClaw/GitHub/OpenClaw ingestion, CLI and MCP adapters. It does not represent claim, clarification, handoff lineage, versioned work submission, criterion-level review, or decision against an exact submitted version. Adjacent local task-execution notes propose runtime controls; a separate ecosystem architecture note keeps durable records separate from runtime and context-cost governance. Market research finds direct task tracking and platform-native session/review features already exist; product differentiation and demand remain unproven.

## Decision

Keep Ticket as the assignment anchor. Add an explicit typed handoff packet, append-only lifecycle events, versioned immutable submissions, and append-only reviews tied to a submission version. Enforce transitions and actor permissions in one shared service called by the local CLI and HTTP/MCP adapters. Bind idempotency to a database uniqueness constraint and use conditional version/state updates so retries and concurrent decisions cannot fork accepted state. Export the packet, event lineage, submission, evidence references, review, and next action deterministically after redaction.

The minimum loop is:

READY -> CLAIMED -> (CLARIFICATION_REQUESTED | HANDED_OFF | SUBMITTED) -> (REVISION_REQUESTED -> SUBMITTED | PARTIALLY_ACCEPTED | ACCEPTED | REJECTED | ESCALATED | ABANDONED | EXPIRED)

Each submission increments a version. One review decision may attach to each submitted version; a revision request permits a new submission. Stale and duplicate commands return the prior result only for an identical idempotency key, otherwise conflict. Expiry and abandonment are explicit terminal/blocked outcomes. Human review is required; an agent assertion or shared integration secret cannot approve external or shared-state effects.

## Consequences and boundaries

- Reuse tickets, users/agent proxies, artifacts, bridge membership, and existing local setup. Do not create a general task board or an agent runner.
- Do not treat caller-provided cost, model, runtime, or done statements as verified; retain source/provenance and unknown values.
- Do not use raw transcripts as default context. Context is references/manifests with visibility and hash/version when available.
- Do not claim tenant isolation: authorization stays owner/bridge-scoped until a real organization boundary exists.
- Defer execution budgets, scheduling/fleet management, payouts, zero-knowledge proofs, broad OAuth write scopes, and profile contribution scores.
- Add regression tests for transition legality, unauthorized actors/private reads, stale/concurrent reviews, duplicate submissions/events, redaction, and deterministic export.

## Revisit when

The first workflow experiment shows repeated use across at least two distinct execution systems and that packet/review portability is a real bottleneck. If users mainly need GitHub PR review or a runtime harness, revise the wedge rather than expanding integrations by default.
