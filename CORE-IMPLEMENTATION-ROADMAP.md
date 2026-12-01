# GABAH V2 — Roadmap Entry Point

> **ARCHIVED PLAN NOTICE:** The former Phase 1 reconstruction checklist on this path is obsolete. It described a proposed scaffold and branch sequence that no longer matches the active GABAH V2 repository. Do not execute its old task IDs, file paths, branch names, or migration numbers.

## Current roadmap authority

Use `docs/v2/ROADMAP-AND-ACCEPTANCE.md` for delivery sequencing, gates, and acceptance criteria.

Use `docs/v2/PRD.md` for product scope and requirements, `docs/v2/DECISIONS.md` for approved decisions, and `docs/GABAH-DOCUMENTATION-CONTROL.md` for documentation authority.

## Execution truth

- The current implementation is the existing React/TypeScript + Node/Express + PostgreSQL application; do not rebuild it using the earlier proposed modular scaffold.
- Every implementation claim must be supported by the exact Git commit, tests, and CI results.
- Work on a dedicated GitHub branch and PR. Never commit directly to `main`.
- Do not merge until exact-head CI, security/RBAC regressions, migration safety, and required UAT evidence are green and the owner has approved the merge.
- GABAH V2 excludes IT Helpdesk/ticketing. Meeting-room and vehicle functions are optional modules controlled by module lifecycle and Dynamic RBAC.
