# GABAH-V2 — Roadmap, Delivery Gates & Acceptance

**Status:** Proposed sequencing  
**Date:** 30 November 2026

## Phase 0 — Establish successor safely
- [x] Create successor repository inieki-lab/gabah-v2 from a reviewed copy of the legacy source.
- [x] Keep legacy repository unchanged and available for reference.
- [ ] Review source for secrets, personal data, local artifacts, test credentials and generated files before publishing/copying.
- [x] Copy this V2 documentation set and make it the successor's documentation authority.
- [ ] Complete isolated database/secrets setup and verify the separate V2 Compose project, volumes, ports and CI on the exact release candidate.

## Phase 1 — Source and product inventory
- [ ] Inventory all routes, pages, forms, APIs, services, migrations, tables and background jobs.
- [ ] Classify each feature as retain, refactor, disable, external integration candidate or archive.
- [x] IT Helpdesk/ticketing is excluded from GABAH V2; active navigation/dashboard/API references are removed, ticket permissions/module are deactivated by migration 106, and legacy records are preserved. Migration 107 retires SC/PIBC division rows and location-placeholder org units while keeping office locations active and preserving historical references.
- [ ] Decommission the still-active meeting-room reservation/documentation surface from the GABAH V2 application (navigation, dashboard actions, API endpoints and module/permissions). Preserve historical reservation data and keep the separate meeting-room application outside V2; any integration requires separate approval. Vehicle booking remains future scope.
- [ ] Complete clean/upgrade PostgreSQL migration verification, exact-head CI and source-wide API/security scan.
- [ ] Preserve legacy records; no destructive data cleanup in this phase.
- [ ] Verify all docs against source and label obsolete documents rather than blindly copying them.

## Phase 2 — Identity, administration and Dynamic RBAC
- [ ] Establish identity, organizational references, dynamic roles, assignments, permissions and data scopes.
- [ ] Build module/menu lifecycle and administration UI.
- [ ] Implement central backend authorization and field/row filtering.
- [ ] Test GA category-specific read/manage access, IT cross-location scope and employee self-service.
- [ ] Test direct API, exports, attachments, reports and IDOR negative cases.

## Phase 3 — Core asset operations
- [ ] Asset register and taxonomy.
- [ ] Asset assignment, transfer, status and lifecycle history.
- [ ] Asset loan request, approval, conflict prevention, handover/BAST and return.
- [ ] Optional GA/PIBC ME maintenance register and scheduling, enabled by module/assignment and location.
- [ ] Software licence, vendor and contract registers.

## Phase 4 — Reporting and operational readiness
- [ ] Role-aware dashboards, reports and exports.
- [ ] Audit log, notifications, health and security views.
- [ ] Performance, accessibility and security review.
- [ ] Backup/restore rehearsal and migration rehearsal.

## Phase 5 — UAT and production
- [ ] UAT with configurable employee assignments and permission/data-scope scenarios; include Superadmin and ordinary employee baselines without treating job titles or example functions as fixed roles.
- [ ] All critical CI checks pass on exact commit.
- [ ] No unresolved critical/high security findings.
- [ ] Data migration reconciliation signed off.
- [ ] Production runbook, rollback and monitoring prepared.
- [ ] Production cutover approved.

## Merge and release rule
Never merge a release into the production branch solely because it compiles. Require CI green on exact commit; automated RBAC/API regression green; persona UAT evidence; database migration and restore evidence; security and operational review; and product owner approval.

## Status reporting
Every progress report must include repository and branch, commit SHA, files/code changed, tests actually run and results, known failures/blockers, and next concrete work. Do not report a phase complete based only on documentation or code comments.
