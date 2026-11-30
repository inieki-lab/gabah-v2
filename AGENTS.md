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
- Work on task branches and Pull Requests. Never commit directly to `main`; never merge without explicit owner approval.
- Inspect the exact implementation and callers before editing. Preserve existing data and migration history; do not remove or replace workflows until dependencies are traced.
- Server-side permission and data-scope enforcement is mandatory; hiding UI controls is not security.
- Keep employee identity, primary profile, function role, job level, organizational unit, office location, asset owner and physical asset location separate.
- IT owns IT computing assets across locations. GA may receive configurable read-only visibility of selected IT asset categories; it must not gain IT asset management rights by implication.
- IT ticketing remains core. GA/ME queues are optional/configurable by module, assignment and location. IT routes directly to IT Support. Maintenance is separate from helpdesk.
- Do not invent official asset-numbering formats or rewrite migration history. No destructive migrations or bulk data changes without explicit approval and rollback evidence.
- Run relevant automated tests and report exact commands/results. If execution is unavailable, mark NOT RUN; never infer PASS from documentation, comments or build output.
- Update active specifications and dated WORKLOG in the same PR.
- Endpoint agent, vehicle booking and meeting-room integration are later workstreams unless explicitly reprioritized by the owner.
