# GABAH V2 — Agent Instructions

Before changing code, read `README.md`, `docs/GABAH-DOCUMENTATION-CONTROL.md`, `docs/AI-CHANGE-GUARDRAILS.md`, `docs/PROJECT-CONTEXT.md`, and `docs/IMPLEMENTATION-TRUTH-REGISTER.md`, then inspect the relevant source, migrations and tests.

## Operating rules
- GitHub repository `inieki-lab/gabah-v2` is the source of truth. Keep `/home/ekky/projapps/gabah-v2` synchronized with committed GitHub work.
- Use task branches and Pull Requests. Never commit directly to `main`; never merge without explicit owner approval.
- Preserve the existing application and data. Inspect dependencies before removing or replacing any workflow.
- Server-side permission and data-scope enforcement is mandatory; hiding UI controls is not security.
- Keep employee identity, primary profile, function role, job level, organizational unit, office location, asset owner and physical asset location separate.
- IT owns IT computing assets across locations. GA may receive configurable read-only visibility of selected IT asset categories; it must not gain IT asset management rights by implication.
- IT ticketing remains core. GA/ME ticket queues are optional/configurable. IT routes directly to IT Support. Maintenance is separate from helpdesk.
- Do not invent official asset numbering formats or rewrite migration history.
- Record exact commit and tests. Mark tests NOT RUN when no execution evidence exists.
- Endpoint agent, vehicle booking and meeting-room integration are later workstreams unless explicitly reprioritized by the owner.
