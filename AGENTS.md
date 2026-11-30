# GABAH V2 — Agent Instructions

Before making changes, read:
1. `README.md`
2. `docs/GABAH-DOCUMENTATION-CONTROL.md`
3. `docs/AI-CHANGE-GUARDRAILS.md`
4. `docs/PROJECT-CONTEXT.md`
5. `docs/IMPLEMENTATION-TRUTH-REGISTER.md`
6. The relevant requirements, business rules, architecture, migrations and tests.

## Required workflow
- GitHub repository `inieki-lab/gabah-v2` is the source of truth. Keep the user's local working copy at `/home/ekky/projapps/gabah-v2` synchronized with committed GitHub work.
- Work on a task branch. Never commit directly to `main`; submit a Pull Request and do not merge without explicit owner approval.
- Inspect the exact implementation and callers before editing. Preserve existing data and migration history.
- Do not claim a feature is implemented or tested based only on documentation, comments, build output or a commit message.
- Run the relevant automated tests and report exact commands/results. If execution is unavailable, mark NOT RUN and do not imply PASS.
- Update the relevant active specifications and dated WORKLOG in the same PR.
- Keep IT helpdesk ticketing core; GA/ME queues are optional and assignment/scope-driven. Keep role, job level, org unit, location, asset owner and asset location distinct.
- Do not invent corporate asset-numbering formats. Do not introduce destructive migrations or bulk data changes without explicit approval and rollback evidence.
- Endpoint agent, room-booking integration and vehicle booking are later workstreams; do not divert core stabilization into them.
