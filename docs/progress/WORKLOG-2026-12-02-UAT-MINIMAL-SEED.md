# Worklog — Minimal UAT Seed Accounts

Date: 2026-12-02
Branch: `fix/uat-minimal-seed-accounts-20261202`
Base: `fix/remove-meeting-room-module-20261202`

## Approved UAT seed set

Development and UAT now seed only four canonical accounts:
- Admin GABAH bootstrap administrator
- IT employee with dynamic IT capability
- GA employee with dynamic GA capability
- One ordinary Karyawan at office location RPC with an assigned desktop PC

The generic employee fixture uses `karyawan@foodstation.co.id`, profile `Karyawan`, division `Umum`, office location `OFF-RPC`, and the existing assigned OptiPlex PC. RPC is not encoded as a role or division.

## Test-only personas

The larger integration persona matrix (Auditor, PIBC, legacy identities, and additional employee fixtures) is retained only when `GABAH_APP_MODE=test`. The CR-04/CR-05 integration harness now explicitly uses test mode. Production continues to seed only the bootstrap administrator.

## Existing UAT data reconciliation

- Old canonical demo users outside the four-account UAT set are filtered from file-store snapshots.
- Existing PostgreSQL demo accounts are deactivated only in development/UAT, not deleted; exact canonical ID + email pairs are required.
- Active asset assignments held by retired seed personas are closed with `returned_date`; assignment history is retained and assets return to `available`.
- Pending demo loans belonging to retired seed personas are cancelled; historical returned loans remain.
- Seed contract PIC references to retired personas are moved to the bootstrap administrator.
- The retained Karyawan's existing account identity is normalized to the generic Karyawan RPC fixture; its PC assignment remains intact.

## UAT documentation

- Removed meeting-room booking, VIP reservation, and Humas documentation-queue scenarios from the UAT guide.
- Removed Humas/Sekretariat Direksi as named seeded/test personas; any future function capability must be tested as a dynamic permission assignment on an ordinary employee account.
- Updated the guide to distinguish UAT personas from test-only fixtures.

## Verification

- Added `test:uat-seed`, which runs `seedInitialData()` with `GABAH_APP_MODE=uat` and asserts exactly four accounts, RPC location separation, the assigned PC, and reconciliation of retired demo references.
- CI UAT credential step now runs both credential-mode and minimal-seed regressions.
- CR-04/CR-05 integration uses `GABAH_APP_MODE=test` so its full persona matrix remains isolated to test fixtures.
- Final exact-head CI is pending.

- Extended CR-04/CR-05 live PostgreSQL integration: after the full persona test run in isolated `test` mode, the same database is restarted in `uat` mode. The integration now verifies four active core users, four retired canonical personas inactive (not deleted), Karyawan RPC profile/office location, active OptiPlex assignment, closed retired-user assignments, rejected pending loan, and reconciled contract PIC.
- The standalone `test:uat-seed` also verifies the in-memory UAT seed; the PostgreSQL restart verifies the actual existing-database cleanup path.

- First live PostgreSQL run caught an invalid `OFF-HO` office-location FK on a test-only legacy employee fixture. Removed that unsupported location assignment; the UAT core Karyawan remains explicitly at valid `OFF-RPC`.

- The P0 live-security test still logged in with the retired Hendra seed email. Updated it to use the approved generic Karyawan UAT account; asset creation and security-path checks continue to exercise an ordinary employee session without requiring a retired persona.

- Updated the loan authorization integration fixture to log in with the retained Karyawan UAT account rather than the retired Hendra persona. The loan tests still create isolated loanable assets and validate borrower scoping against a real active employee.

- Migrated the live user-directory RBAC scope test from the retired Hendra account to the approved Karyawan UAT account. This keeps the ordinary-staff 403 assertion while testing the minimal seed catalogue.

- Loan authorization regression showed the retained Karyawan fixture needed the ordinary employee capability baseline. Added `assets.read`, `loans.read`, `loans.create`, `loans.return`, and `maintenances.read` alongside notifications; the UAT seed regression now asserts the asset/loan permissions explicitly.

- UAT seed regression also verifies the GA staff account retains its assigned desktop PC, in addition to the ordinary Karyawan RPC account.

- Organization-model integration is a full persona-matrix test, so it now explicitly opts into `GABAH_APP_MODE=test` and looks up the normalized Karyawan RPC account rather than the retired `sc.warehouse` email. This preserves Auditor/PIBC test personas without seeding them into UAT.

- Updated the RPC/PIBC static location regression to expect the generic Karyawan UAT account and explicit `OFF-RPC` office location, rather than the retired `Karyawan — Lokasi RPC` legacy label.

- Added a test-only ordinary Karyawan at RPC with no maintenance capability so the maintenance authorization matrix can still prove that location does not imply permission. The maintenance authz test now runs in explicit test mode; this fixture is excluded/deactivated in UAT.
