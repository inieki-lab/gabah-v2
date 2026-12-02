# GABAH-V2 — Architecture & Product Decision Log

Record date, decision, rationale, impact and superseding decision. New decisions must not silently contradict earlier approved decisions.

| ID | Date | Decision | Status |
|---|---|---|---|
| V2-001 | 2026-11-30 | GABAH-V2 is the successor product based on reviewed GABAH-GAS source, not a greenfield rewrite. | Proposed |
| V2-002 | 2026-11-30 | Keep React/TypeScript + Node.js/Express + PostgreSQL + Docker Compose for first V2 release; no full Rust rewrite. | Proposed |
| V2-003 | 2026-11-30 | GABAH V2 is an asset and business administration application. IT Helpdesk/ticketing, meeting-room booking/documentation, and vehicle booking are strictly excluded from V2 native scope. Meeting-room booking and vehicle booking may exist only as separate, externally-owned applications that coexist with GABAH V2 without being integrated into it. | Approved by product owner |
| V2-004 | 2026-11-30 | All employees remain users; account profile, organization, role, permission and data scope are separate concepts. | Approved by product owner |
| V2-005 | 2026-11-30 | Roles and menu/module access are dynamic and administrator-configurable; role names are not authorization logic. | Approved by product owner |
| V2-006 | 2026-11-30 | Asset-category access for GA to IT assets is configurable. Initial default recommendation is read-only for IT laptops/desktops and no access to other categories until granted. | Proposed |
| V2-007 | 2026-11-30 | IT asset management scope spans all active locations; physical location does not determine owner domain. | Approved by product owner |
| V2-008 | 2026-11-30 | V2 uses isolated database, secrets, volumes and deployment namespace; never share legacy production database. | Proposed |
| V2-009 | 2026-11-30 | No destructive legacy data deletion or migration without backup, retention decision, approval and tested rollback. | Proposed |
| V2-010 | 2026-11-30 | Production merge requires CI, automated security/RBAC regression and persona UAT evidence. | Proposed |
| V2-011 | 2026-11-30 | Every operational role is administrator-defined Dynamic RBAC. Humas and Sekretariat Direksi are not roles or built-in capability rules; their legacy templates/assignments are removed from the active role catalogue by migration 108. Any future access is granted through ordinary configurable roles and explicit permissions. | Approved by product owner |
| V2-012 | 2026-12-01 | Synthetic UAT personas are restricted to Admin GABAH/Superadmin, IT, GA/staf GA, and an ordinary Karyawan with an assigned PC. Other personas must be created as temporary test fixtures rather than static canonical accounts. Production boot must not seed synthetic users or business records. | Approved by product owner — implementation pending fixture refactor |

## Pending approvals and evidence
- Confirm system-of-record and integration boundaries for optional meeting-room/documentation and vehicle-borrowing modules.
- Confirm which asset maintenance workflows remain native.
- Confirm retention and migration approach for legacy tickets and reservations.
- Confirm authoritative organizational/employee data source.
- Confirm asset numbering standard; no tentative pattern is hard-coded.
- Confirm Finance data visibility and approval boundaries.
- Confirm whether endpoint inventory collection is a later phase.
