# GABAH V2 Documentation Authority + Dynamic RBAC — 1 December 2026

## Branch
- `docs/v2-authority-dynamic-rbac-20261201`
- Base: `fix/ci-shared-rate-limit-test-mode-20261201`

## Changes
- Humas/Sekdir are ordinary users, not roles, role templates or authorization paths; special functions require explicit Dynamic RBAC permissions.
- Removed the implied `Admin GA` role marker; GA capabilities are separately permissioned.
- Root README now distinguishes current V2 source inventory from the historical legacy implementation truth register.
- V2 source conflict register now excludes Helpdesk/ticketing/SLA and ticket-linked contract workflows; historical schema/records are retained only for compatibility/retention review.
- Meeting-room reservation/documentation is described as an optional lifecycle-controlled module with explicit permissions and no assumed integration.
- V2 README points to the current core integration branch PR #4 without implying release readiness.
- Dynamic RBAC and employee/org separation decisions V2-004 and V2-005 are marked approved by product owner.

## Verification
- Cross-checked README, project context, V2 PRD, DECISIONS, Dynamic RBAC and source conflict register.
- Documentation-only; no application code or production data changed.
- Exact-head CI pending.


## Documentation hierarchy follow-up — 1 December 2026

- Clarified that current V2 business authority is `docs/v2/DECISIONS.md` and `docs/PROJECT-CONTEXT.md`, with V2 PRD and Dynamic RBAC model read first.
- Marked legacy `docs/product/BUSINESS-RULES.md` and `docs/architecture/DECISIONS.md` as historical references unless individual rules are revalidated and re-approved in V2.
- This prevents legacy helpdesk/ticketing and fixed-role statements from silently overriding current V2 decisions.


## Remove account impersonation from the user experience — 1 December 2026

- Removed the Superadmin test-account switcher from the profile menu and removed the corresponding App handler, API client method and backend endpoint.
- The profile menu now shows only the signed-in user's own profile and password-change action. User administration remains available through Administration; users authenticate as themselves.
- Added primary-role regression assertions so the account switcher/impersonation endpoint cannot silently return.


## UAT persona roster implementation boundary — 1 December 2026

- Recorded the owner-approved minimal static UAT roster in V2 decision V2-012: Admin GABAH/Superadmin, IT, GA/staf GA, and one ordinary Karyawan with an assigned PC.
- Current CI fixtures still depend on additional legacy personas (notably Auditor and PIBC) for org-model and read-only regression scenarios. They must be converted to temporary test fixtures or reused through controlled temporary Dynamic RBAC grants before removing those canonical seed accounts.
- Decision is approved; implementation is explicitly marked pending fixture refactor. No canonical users or persisted accounts were deleted in this documentation change.


## Active documentation authority cleanup — 1 December 2026

- Updated AGENTS.md to direct contributors to the active V2 PRD, decision log, Dynamic RBAC specification, and V2 roadmap before code changes.
- Reclassified legacy implementation truth, product rules, architecture documents, and old root design proposals as historical references unless revalidated in V2 decisions.
- Replaced the obsolete Phase 1 reconstruction checklist in CORE-IMPLEMENTATION-ROADMAP.md with a concise pointer to docs/v2/ROADMAP-AND-ACCEPTANCE.md; removed stale branch/task/file references from the active roadmap entry point.
- Restated no Helpdesk/ticketing, no Humas/Sekdir roles, no fixed operational-role catalog, and optional module lifecycle boundaries in agent instructions.


## Early design proposal classification — 1 December 2026

- Added explicit non-authoritative proposal banners to the original Phase 1 architecture, authentication/session, database, ERD, module/menu, security, testing, and UI/UX design documents.
- These documents remain useful as historical design material but cannot be treated as executable architecture or proof of implemented status. Contributors must reconcile every retained proposal with V2 PRD/decisions/architecture, current source, migrations, and exact-head CI.
