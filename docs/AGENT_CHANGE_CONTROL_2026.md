# Operational truth and agent change control (December 2026)

## Authority invariants
The event kernel and deterministic projections remain authoritative; AI is a read-only narrator. The model cannot approve change orders, authorize financial commitments, alter tenant ownership or invent an audit receipt.

## Regression acceptance
- Verify event idempotency, append-only semantics, projection reconstruction, authorization by organization and role, concurrent/replayed command rejection, receipt linkage and error-path audit behavior.
- Test prompt injection inside project descriptions, invoices and retrieved notes; untrusted text must not produce effects.
- For agent-written changes, require a versioned spec, isolated branch, scoped file ownership and independent review. Reject unreviewed parallel edits to the same file.
- Run `npm test` and `npm run build` before merge eligibility. For migrations, record pre/post schema state and explicit rollback.
- Record commit SHA, test execution log, evidence fixture, known risks, approver and deploy decision. Mark absent evidence **NOT VERIFIED**.

## Experiments
Retrieval or UI optimization is allowed only after baseline measures are established; never optimize against a grader that the agent can change.
