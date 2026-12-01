# Dynamic RBAC — GABAH V2

**Authoritative V2 specification:** docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md

This root-level entry is a navigation pointer only. It is not a separate RBAC design or permission catalogue.

## Non-negotiable model
- Operational roles are administrator-created and stored as data. Their number and names are not fixed in application code.
- User identity/profile, organizational unit, job level, role assignments, permissions, data scopes, physical locations, and module lifecycle are separate dimensions.
- Humas, Sekretariat Direksi, IT, GA, Auditor, ME, Finance, and other business functions are not hardcoded primary roles. Any needed capability is granted through configurable Dynamic RBAC.
- Server-side authorization is authoritative and deny-by-default. Menu visibility is only a presentation layer.
- Module activation is independent from user permissions; an inactive module must reject its APIs.
- IT Helpdesk, ticket queues, ticket intake, ticket workflows, and ticket SLAs are outside GABAH V2.
- Optional modules such as meeting-room booking and vehicle borrowing must be lifecycle-controlled and permission-driven.

## Implementation evidence
Use docs/IMPLEMENTATION-TRUTH-REGISTER.md, docs/progress worklogs, current source, migrations, and exact-head CI for implementation status. Do not copy stale permission examples or historical role names into new code.

## Required review chain
For every RBAC change inspect: role/assignment API, permission catalogue and scopes, server route, domain service, persistence/migration, frontend menu/action gates, negative authorization tests, and audit behavior.

Last aligned: 1 December 2026.
