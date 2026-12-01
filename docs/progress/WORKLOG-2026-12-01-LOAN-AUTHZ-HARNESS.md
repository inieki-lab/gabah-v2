# Loan Authorization Regression Harness — 1 December 2026

## Finding
- CI run #403 (job 142649388839) on PR #30 failed before runtime assertions with `ReferenceError: Cannot access 'loanServiceSource' before initialization`.
- `scripts/loan-authz-verify.mjs` referenced the `const loanServiceSource` binding in an assertion before its declaration. This is a test-harness declaration-order defect, not a loan authorization runtime failure.

## Change
- Move the source-file read before the first assertion that consumes it.
- Keep the same assertion and explicit permission/scope contract unchanged.

## Verification
- Root cause confirmed from exact CI job log.
- Exact-head CI pending; no claim of PASS.
