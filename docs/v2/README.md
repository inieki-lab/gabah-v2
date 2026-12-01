# GABAH-V2 — Product Foundation

**Status:** Active V2 product specification; repository established, implementation verification in progress  
**Date:** 30 November 2026  
**Source baseline:** inieki-lab/gabah-gas (legacy reference)  
**Successor repository:** inieki-lab/gabah-v2. Current core integration is tracked by PR #3 (`fix/core-foundation-no-ticketing`), with the V2 documentation-authority cleanup from PR #40 incorporated into that branch. PR #3 is still open and has a base-history reconciliation blocker; it is not a production release. Verify CI against the exact current head before claiming the integration is green.

## Purpose
GABAH-V2 is the successor product for asset governance and business administration at PT Food Station Tjipinang Jaya (Perseroda). It is based on the existing GABAH-GAS source, but its product scope, documentation, menus, permissions, data model and deployment boundaries must be deliberately cleaned up.

This directory is the V2 product source of truth inside the established successor repository. Product decisions are authoritative here; implementation claims must still be backed by source inspection, CI and UAT evidence.

## Runtime implementation truth

- The active production build entrypoint is the restored root `server.ts`, bundled by `scripts/build-server.cjs` to `dist/server.cjs`.
- The newer modular scaffold under `server/server.ts`, `server/app/routes.ts`, `server/auth/` and `server/authorization/` is not yet wired into the production runtime. Its login route currently returns HTTP 501.
- Do not switch Docker/runtime to the modular scaffold until authentication, session lifecycle, cookie handling, RBAC policy, route registration, frontend API contracts and integration tests are complete.
- The immediate stabilization path preserves approved GABAH V2 workflows and legacy data. IT Helpdesk/ticketing is explicitly outside V2 scope; historical records are retained only for compatibility/retention review. Modularization is incremental and must not silently change approved business workflows.

## Product boundary
GABAH-V2 is intended to own:
- Asset register and lifecycle, including assignment, transfer, condition and disposal workflows as approved.
- Employee self-service for viewing assigned assets and eligible asset-loan requests/acknowledgements.
- Asset loan, approval, handover evidence/BAST and return.
- Asset maintenance register, schedules, history and costs where GABAH is the approved system of record.
- Software licence inventory and renewal tracking where no other authoritative register exists.
- Vendor and contract administration.
- Asset, financial and operational reports subject to data scope.
- Dynamic administration: users, roles, permissions, menus, modules, locations, organizational references, numbering rules, notifications, audit and system health.

Optional modules governed by the Dynamic Module Lifecycle:
- Meeting-room reservation and meeting documentation may be enabled as an optional module. The existing meeting-room application remains separate and may coexist; do not claim or create an integration until its owner, API, security and system-of-record boundary are approved.
- Vehicle borrowing/booking may be introduced as a separately approved optional module, with its own permission, approval and asset-availability rules.
- Optional modules must be independently activatable/deactivatable and must not create duplicate records in an external system without an approved integration.

GABAH V2 does not include IT Helpdesk, ticketing, ticket queues, or ticket workflows. Maintenance is an asset lifecycle capability and remains separate from unrelated service systems. All employees remain eligible GABAH users.

## Non-negotiable product principles
1. Preserve and improve the existing product; do not rewrite from zero without evidence that a subsystem must be replaced.
2. Dynamic roles: administrators can create, rename, activate/deactivate and retire roles without code changes.
3. Dynamic permissions: separate module/menu visibility, actions, data scope and location scope.
4. Authorization is enforced by the backend on every protected operation; hiding a menu is not security.
5. A user may have multiple role assignments and explicit scoped assignments.
6. Organization, job title, role, asset owner domain and physical location are distinct concepts.
7. GA access to IT assets is configurable by asset category and scope; the initial baseline can be read-only for laptops and desktops, but is not a hard-coded permanent limitation.
8. IT asset custodianship spans all active company locations. Location does not determine asset ownership.
9. No production data deletion or destructive migration without backup, retention decision, approval and tested rollback.
10. No merge to the production branch until CI and role-based UAT pass.

## Technology decision
Retain the existing stack for the first V2 delivery:
- Frontend: React + TypeScript + Vite.
- Backend: Node.js + TypeScript + Express (existing service boundary).
- Database: PostgreSQL.
- Runtime: Docker Compose for consistent development, UAT and deployment.

Do not migrate the application to Rust as part of the V2 foundation. Rust would add a full rewrite/migration burden without addressing the current product and authorization gaps. Reconsider Rust only for a separately measured performance-critical component with a clear operational benefit.

## Repository and environment boundary
The intended successor repository is inieki-lab/gabah-v2. The legacy repository must remain intact as a reference until V2 has passed acceptance. V2 must use a separate database, secrets, volumes, deployment project name and environment configuration. Never point V2 at the legacy production database during development.

The successor repository has been created. GitHub is the source of truth; development changes must be committed on task branches and synchronized to `/home/ekky/projapps/gabah-v2`. The legacy repository remains intact as a reference. Do not merge to `main` or treat a branch as production-ready without CI and persona UAT evidence.

## Delivery gates
- G0: product scope and repository boundary approved.
- G1: source inventory, sensitive-data review, dependency and license review.
- G2: clean V2 baseline builds and runs in isolated Docker environment.
- G3: dynamic RBAC and administration pass automated security tests.
- G4: asset, loan, maintenance, contract and reporting workflows pass persona UAT.
- G5: migration rehearsal, backup/restore, security review and production readiness.
- G6: production deployment and monitored cutover.

No gate is considered passed without a commit SHA and recorded test evidence.

## Preparation evidence

- [Legacy source baseline and conflict register](./SOURCE-BASELINE-AND-CONFLICT-REGISTER.md) — concrete source-tree evidence, excluded-workflow dependencies, documentation freshness risks, extraction sequence and review limitations.
- [Legacy documentation migration map](./LEGACY-DOCUMENTATION-MIGRATION-MAP.md) — disposition of existing documentation before V2 migration.
