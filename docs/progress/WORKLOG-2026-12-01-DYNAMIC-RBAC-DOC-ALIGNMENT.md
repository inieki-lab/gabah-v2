# Dynamic RBAC Documentation Alignment — 1 December 2026

## Branch and scope
- Branch: `docs/align-dynamic-rbac-guidance-20261201`
- Base: `ai/chatgpt/core-ci-doc-alignment-20261130`
- Base HEAD inspected: `6f96656d19b7e4d4718d8d8068b817b4b319d002`
- Scope: reconcile architecture and primary-role guidance with the approved V2 dynamic-role model and migration 108.

## Changes
1. `docs/architecture/RBAC.md`
   - Updated the product name and status date.
   - Removed the obsolete "Humas/Sekretariat Direksi are additional role assignments" rule.
   - Clarified that those functions are not role templates, profile labels, role keys, or authorization fallbacks.
   - Documented that documentation and director-priority functions are granted through explicit permissions on neutral custom roles.
   - Removed ticketing from the Karyawan base-function matrix and from the active service-domain list.
   - Replaced the stale nine-person/legacy-role account table with the eight current UAT fixture identities; explicitly states they are not production seed users or an HR roster.
   - Reconciled migration 048 history with migration 108 retirement.
2. `docs/PRIMARY-ROLE-AND-LOCATION-MAPPING.md`
   - Records migration 108 as the final retirement of Humas/Sekretariat Direksi templates and assignments.
3. `README.md`
   - Clarifies that operational access is granted through configurable permissions and custom roles, not department/function labels.

## Product decisions preserved
- Primary profiles remain Admin GABAH and Karyawan.
- Operational roles are administrator-defined Dynamic RBAC records; no fixed catalogue of IT/GA/Finance/Auditor/Humas/Sekretariat Direksi/etc.
- Room reservation/documentation remains an optional lifecycle-controlled module that may coexist with the external room-booking application.
- IT Helpdesk/ticketing remains excluded from GABAH V2.
- Production boot provisions only the Admin GABAH bootstrap identity; other canonical identities are UAT fixtures.

## Verification
- Manual source/document cross-check against `server/db.ts`, migration 108, `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, and current PR4 branch.
- No application runtime code or database migration changed in this documentation PR.
- Documentation link check and full CI: pending on the pull request.
- Browser UAT and production deployment verification: not performed.

## Follow-up
- Keep `docs/v2/PRD.md` and `docs/v2/DECISIONS.md` authoritative for scope.
- Remove or revise any remaining docs that present department/function names as fixed roles.
- Ensure future test fixtures create neutral custom roles and assign explicit permissions instead of depending on legacy function templates.
