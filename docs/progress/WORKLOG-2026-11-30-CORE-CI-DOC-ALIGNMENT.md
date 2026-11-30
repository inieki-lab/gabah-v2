# Core CI and Documentation Alignment — 30 November 2026

## Branch and scope

- Task branch: `ai/chatgpt/core-ci-doc-alignment-20261130`
- Base: `fix/core-foundation-no-ticketing`
- Base HEAD inspected: `33189314b9a961e55cb30e108253727b13ce9323`
- Scope: repair one false-negative regression assertion and remove contradictory agent/governance instructions that still described IT Helpdesk as core.

## Evidence and changes

1. GitHub Actions CI run #170 on base HEAD `33189314b9a961e55cb30e108253727b13ce9323` failed at `npm run test:asset-scope-policy`.
2. The failing check was `User import preview passes legacy values to server-side preservation checks only`. Source inspection confirmed the UI comment and allowlists were correct, but a literal substring assertion expected a sentence across a line break. The assertion now accepts the whitespace/newline between the words; no product behavior or authorization rule was changed.
3. `AGENTS.md` now explicitly excludes Helpdesk/ticketing/ticket queues/ticket SLAs from V2 and keeps maintenance separate.
4. `docs/GABAH-DOCUMENTATION-CONTROL.md` now states the same approved product boundary.
5. `docs/ops/BRANCH-AND-AI-COLLABORATION.md` now identifies the V2 repository and removes stale branch/PR snapshots as operational instructions.

## Verification

- CI #170, exact base HEAD: **FAIL** at asset-scope policy script; **111/112 assertions passed** in that script. Earlier steps in the job passed, including dependency gates, typecheck, RBAC foundation, and module scope checks. Remaining steps were skipped after failure.
- Root cause: brittle test string matching across a source comment line break; not an application runtime failure.
- Local execution of the modified test: **NOT RUN** in this environment.
- CI #172 on the first task-branch head failed at the same assertion because the source comment includes `//` continuation markers between lines. The verifier was tightened to allow the comment continuation; latest branch head is `0ee7f8ef2230dd7eb834a4f74dc3f33578693a67`. A new exact-head CI run has not yet been observed.
- Browser/persona UAT, fresh PostgreSQL migration run, and full production-readiness gates: **NOT VERIFIED**.

- A full source scan of all 11 active UI files in the no-ticketing verifier found and removed the remaining asset-history and global-search ticket wording; the same scan now returns zero matches.

## Data and migration impact

- No runtime application code, schema, migration history, or operational data changed.
- No destructive operations.
- The only script change relaxes whitespace matching in a source-inspection assertion; it does not weaken the behavior being asserted.

## Next actions

1. Run exact-head CI for this branch and confirm the corrected asset-scope assertion passes.
2. Continue through remaining CI checks; fix actual failures only after inspecting source and logs.
3. Keep PR #3 draft until exact-head CI, clean/upgrade PostgreSQL verification, and persona UAT are evidenced.


CI #184 confirmed the HeaderNavbar ticket wording was gone, then found one more stale tooltip in `ReportsView.tsx` claiming tickets were attributed through assets. The tooltip now describes only the asset-owner division filter. Exact-head CI after this copy cleanup is pending.
