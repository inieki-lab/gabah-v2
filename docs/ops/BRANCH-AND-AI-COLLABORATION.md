# Branch and AI Collaboration Policy

**Reviewed:** 30 November 2026  
**Repository:** `inieki-lab/gabah-v2`  
**Status:** Current workflow policy. PR numbers, branch names, and historical snapshots below are not permanent integration instructions.

## Canonical collaboration rules

1. Each agent works on a unique branch; never share or overwrite another agent's branch.
2. Start from the explicitly agreed current base branch. Verify its name and HEAD SHA before editing.
3. Open a pull request against the intended integration branch and include evidence, changed files, migration impact, tests, risks, and rollback.
4. Never commit directly to `main`.
5. Do not merge or deploy without explicit repository-owner approval.
6. Do not merge stale branches wholesale. Compare histories and port only individually reviewed changes that are still needed.
7. Dependabot changes remain separate from product changes unless there is a documented dependency-security reason to coordinate them.
8. A closed PR does not mean its remote branch is safe to delete. Review unique commits and references before cleanup.

## Branch naming

Use a unique, descriptive branch name, for example:

- `ai/codex/ticket-scope-audit`
- `ai/gemini/room-reservation-uat`
- `docs/ai-handoff-source-of-truth-2026-11-23`
- `fix/session-cookie-integration-tests`

The prefix may reflect the work type or agent. The critical rule is branch isolation and an explicit base/target, not a hard-coded agent list.

## Pull request evidence

Every PR must state:

- Problem statement and source evidence.
- Exact base branch/SHA and head branch/SHA.
- Files and behavior changed.
- Business-rule and data-impact assessment.
- Migrations and rollback plan, or explicitly "none".
- Commands and tests actually run, with pass/fail output.
- CI result for the exact head SHA; "no checks" is not a pass.
- Browser UAT and production-readiness gaps.
- Documentation synchronized and unresolved decisions.

## Current branch selection

- Do not hard-code a branch name, PR number, or old base SHA in agent instructions.
- Before starting, fetch the repository default branch, the agreed integration target, open PRs, and exact branch HEAD.
- Each agent must use a unique task branch and submit a PR to the explicitly agreed target.
- The owner reviews and tests the branch locally before any merge unless the owner explicitly changes that workflow. Never merge to `main` without explicit approval.
