# GABAH V2 — Agent Instructions

Before changing code, read:
1. `README.md`
2. `docs/GABAH-DOCUMENTATION-CONTROL.md`
3. `docs/AI-CHANGE-GUARDRAILS.md`
4. `docs/PROJECT-CONTEXT.md`
5. `docs/IMPLEMENTATION-TRUTH-REGISTER.md`
6. The relevant requirements, business rules, architecture, migrations and tests.

## Operating rules
- GitHub repository `inieki-lab/gabah-v2` is the source of truth. Keep the user's local working copy at `/home/ekky/projapps/gabah-v2` synchronized with committed GitHub work.
- Work on task branches and Pull Requests. Never commit directly to `main`. The owner has authorized merging a task PR to `main` when its exact-head required CI/tests are green and the change is verified; never merge while checks are failing, pending, skipped unexpectedly, or not run.
- Inspect the exact implementation and callers before editing. Preserve existing data and migration history; do not remove or replace workflows until dependencies are traced.
- Server-side permission and data-scope enforcement is mandatory; hiding UI controls is not security.
- Keep employee identity, primary profile, configurable Dynamic RBAC role/permission, job level, organizational unit, office location, asset owner and physical asset location separate. The only primary profiles are `Admin GABAH` and `Karyawan`; there is no fixed operational role catalogue. Humas and Sekretariat Direksi are not role templates, role keys, or name-based authorization shortcuts. Grant documentation/priority functions through explicit permissions on configurable roles.
- IT owns IT computing assets across locations. GA may receive configurable read-only visibility of selected IT asset categories; it must not gain IT asset management rights by implication.
- GABAH V2 has no IT Helpdesk, ticketing, ticket queues, ticket intake, or ticket SLA workflow. Do not reintroduce them from legacy code/docs. Asset maintenance is a separate module/workflow, not a ticket substitute. Meeting-room reservation/documentation may exist as an optional lifecycle-controlled module and must coexist with the existing application; do not assume an integration. Vehicle borrowing may be a separately approved optional module.
- Do not invent official asset-numbering formats or rewrite migration history. No destructive migrations or bulk data changes without explicit approval and rollback evidence.
- Run relevant automated tests and report exact commands/results. If execution is unavailable, mark NOT RUN; never infer PASS from documentation, comments or build output.
- Update active specifications and dated WORKLOG in the same PR.
- A Windows/Linux endpoint inventory agent remains a later workstream until the core application is stable. Optional room-reservation and vehicle-borrowing capabilities must follow the approved module lifecycle and scope decisions.
