# GABAH — Owner-Approved Project Context

**Status:** APPROVED project constraints supplied by the product owner; not a statement that implementation is complete.  
**Reviewed:** 23 November 2026  
**Purpose:** Stable business context shared by ChatGPT, Dyad, Codex, Gemini, and human contributors.

This document records decisions and constraints explicitly supplied by the project owner. It outranks historical audit narratives and inferred assumptions. If a newer explicit owner decision changes one of these items, update this file and the related business rules/ADR in the same change.

## 1. Product direction

- GABAH is the existing General Asset & Business Administration Hub application. The task is to rescue, stabilize, correct, and complete this application—not replace it with a new product or rewrite it from scratch.
- The application must support real business workflows, backend authorization, persistence, auditability, and role-appropriate dashboards. Visual redesign alone is not completion.
- Work should proceed in evidence-based stages: identity/role assignment → menu and navigation → role landing/dashboard → create/edit/approve/view workflows → backend permission and data scope → tests by persona.
- Do not claim production-ready until the applicable CI, integration, browser UAT, security, backup/restore, deployment, and owner sign-off gates are evidenced.

## 2. Organization, role, and location

- Supply Chain is referred to as **RPC** in current organizational terminology. Do not reintroduce “Supply Chain/SC” as an application role merely because legacy records or account aliases use it.
- **RPC/SC and PIBC are office/operational locations, not application roles, divisions, organizational units, or automatic asset-owner domains.** Legacy SC/PIBC division rows and location-placeholder unit IDs remain only as inactive historical references; the active office-location master carries the real locations.
- Active office/operational locations recorded for the current model: HO, PIBC, RPC/SC, Pangsub, and Kantor Perawatan. Subang is closed/inactive; preserve historical references.
- A person at any location may hold a job level such as Kadiv, Kadep, Kasi, or Staf. Location does not determine job level or permission.
- Keep these dimensions separate: employee identity, application role/capability, permission, data scope, job level, organizational unit, office location, asset owner domain, physical asset location, and custodian/PIC.
- Profil utama akun hanya `Admin GABAH` dan `Karyawan`. Tidak ada katalog role operasional tetap atau role bawaan berdasarkan nama fungsi. Role operasional, permission, dan data scope dibuat serta dikelola secara dinamis oleh administrator.
- Humas dan Sekretariat Direksi (Sekdir) adalah identitas pegawai biasa, bukan role, template role, atau jalur otorisasi khusus. Jika ada kebutuhan fungsi khusus (misalnya dokumentasi foto), berikan permission/capability spesifik kepada user atau role dinamis yang ditunjuk. Jangan membuat akses berdasarkan nama Humas/Sekdir, jabatan, atau unit.
- RPC/SC dan PIBC tidak boleh muncul sebagai role aplikasi, divisi aktif, atau unit organisasi placeholder. Akun lama tetap dipertahankan sebagai profil Karyawan; assignment fungsi yang sah tetap terpisah melalui Dynamic RBAC. Nilai divisi/unit lama dipertahankan sebagai referensi historis nonaktif sampai ada pemetaan HR yang disetujui.
- Role operasional, permission, dan scope harus fleksibel dan dapat dikelola. Jangan hard-code katalog role fungsi atau menganggap nama fungsi, jabatan, unit, maupun lokasi memberi permission.

## 3. Asset ownership and access

- IT is responsible for IT computing assets (including PCs and laptops) across all locations; the physical location of an IT asset does not transfer ownership to another function.
- GA manages GA-owned assets. GA may be granted configured **read-only** visibility to IT laptops and PCs; that does not grant GA create, edit, assign, move, lifecycle, or approval rights over IT assets.
- Superadmin has full administrative access.
- Existing asset records with ambiguous or legacy owner values must be preserved and reviewed. Do not bulk reclassify ownership from location, category, old prefix, or custodian without an approved mapping and rollback plan.
- Asset numbering policy is not final until the company confirms its corporate standard. Keep the numbering engine configurable for Superadmin; do not present historical prefixes or implementation examples as the official company standard.

## 4. Service routing and special capabilities

- PIBC has ME (Mechanical/Electrical/Perawatan) operational maintenance capability. This is a maintenance function, not a ticket queue or application role.
- Humas and Sekretariat Direksi are ordinary employee identities, not application roles. Any special workflow (for example, photography/documentation) must target explicit user/role permission assignments and must not infer access from Humas/Sekdir labels.
- GA asset administration must be separated from GA supervisory/reporting responsibilities. Kasi GA is not automatically an asset data-entry/operator identity.
- GA staff may receive separate permissions for asset operations, cakes, contracts, supervision, or reporting. Do not create or infer an `Admin GA` role marker; grant each required capability explicitly through Dynamic RBAC.

## 5. Module lifecycle

- Module availability and permissions should be configurable by role/user and operational need. A module may be enabled for some users and inactive for others.
- GABAH V2 does not include IT Helpdesk, ticketing, ticket queues, or ticket workflows. Do not implement them as part of this product.
- Maintenance is an asset maintenance register/workflow, not a ticketing system.
- Meeting-room booking is outside GABAH V2. Keep the existing meeting-room application separate; do not add meeting-room menus, modules, APIs, permissions, notifications, dashboard metrics, or reservation workflows to GABAH. Vehicle booking requires separate future approval.

## 6. Future roadmap (not current implementation commitments)

- A Windows/Linux endpoint agent for automated asset inventory collection may be considered after the core GABAH application is stable.
- The agent is a later phase. Do not divert core application stabilization into an endpoint-agent rebuild before the owner approves that phase.

## 7. Non-negotiable data and delivery safeguards

- Preserve existing users, assets, workflows, and historical data unless a reviewed migration is explicitly approved.
- No destructive database reset, mass reclassification, bulk role reassignment, or production data mutation without inventory, approval, export/backup, and tested rollback.
- A passing typecheck/build is not equivalent to workflow UAT or production readiness.
- Every AI handoff must report the exact branch and commit, files changed, decisions followed, tests/CI actually run, and unresolved issues. Never invent successful tests or claim a PR is merged when it is not.

## 8. Reconciliation rule

This file captures owner-approved intent. Actual code behavior must be recorded separately as IMPLEMENTED/PARTIAL/NOT VERIFIED and linked to source files and tests. If code differs from this context, document the gap; do not silently rewrite the business rule to match a bug or legacy implementation.
