# GABAH V2 — Agent Instructions

Before changing code, read these active V2 authorities in order:
1. `README.md`
2. `docs/GABAH-DOCUMENTATION-CONTROL.md`
3. `docs/AI-CHANGE-GUARDRAILS.md`
4. `docs/PROJECT-CONTEXT.md`
5. `docs/v2/README.md`
6. `docs/v2/PRD.md`
7. `docs/v2/DECISIONS.md`
8. `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`
9. `docs/v2/ROADMAP-AND-ACCEPTANCE.md`
10. The relevant current source, migrations and tests.

`docs/IMPLEMENTATION-TRUTH-REGISTER.md`, `docs/product/*`, `docs/architecture/*`, and the original root design documents are legacy/historical references unless explicitly revalidated in the V2 decision log. They must not override V2 product scope.

## Operating rules
- GitHub repository `inieki-lab/gabah-v2` is the source of truth. Keep the user's local working copy at `/home/ekky/projapps/gabah-v2` synchronized with committed GitHub work.
- Work on task branches and Pull Requests. Never commit directly to `main`; never merge without explicit owner approval.
- Inspect the exact implementation and callers before editing. Preserve existing data and migration history; do not remove or replace workflows until dependencies are traced.
- Server-side permission and data-scope enforcement is mandatory; hiding UI controls is not security.
- Keep employee identity, primary profile, function role, job level, organizational unit, office location, asset owner and physical asset location separate.
- IT owns IT computing assets across locations. GA may receive configurable read-only visibility of selected IT asset categories; it must not gain IT asset management rights by implication.
- GABAH V2 has no IT Helpdesk, ticketing, ticket queues, ticket intake, or ticket SLA workflow. Do not reintroduce them from legacy code/docs. Asset maintenance is a separate module/workflow, not a ticket substitute.
- Do not invent official asset-numbering formats or rewrite migration history. No destructive migrations or bulk data changes without explicit approval and rollback evidence.
- Run relevant automated tests and report exact commands/results. If execution is unavailable, mark NOT RUN; never infer PASS from documentation, comments or build output.
- Update active specifications and dated WORKLOG in the same PR.
- GABAH V2 has no Helpdesk/ticketing module. Preserve legacy ticket records only as compatibility/retention data; do not expose ticket workflows.
- Humas and Sekretariat Direksi (Sekdir) are ordinary users, not roles, templates or authorization branches. Any special function must be granted by explicit Dynamic RBAC permissions.
- No fixed operational-role catalog is allowed. Administrators create/maintain operational roles, permissions, scopes and module visibility as data.
- Meeting-room reservation and vehicle borrowing are optional lifecycle-controlled modules; do not assume integration with existing applications.
- Endpoint inventory agent is deferred until core application stabilization.
