# Meeting Room Organizer Self-Service — 1 December 2026

## Branch
- `fix/room-organizer-checkin-v2-20261201`
- Base: `ai/chatgpt/core-ci-doc-alignment-20261130`

## Finding
- The room domain service already authorizes the reservation organizer or an explicitly granted delegated operator.
- The API routes applied a blanket permission gate before reaching the domain service, blocking organizers from checking in/out their own reservations.
- The UI also hid the organizer's own check-in/out controls unless the user had delegated operator permission.

## Changes
- Removed the blanket route-level permission gates; resource-level domain authorization remains authoritative.
- Show check-in/out controls to the reservation organizer as well as delegated operators.
- Added migration 109 for explicit delegated operator permission keys using `ON CONFLICT DO NOTHING` (does not reactivate disabled grants).
- Updated PostgreSQL meeting-room regression fixture to omit delegated check-in/out grants, proving organizer ownership is sufficient.
- Extended static contract checks for route/domain/UI/migration boundary.

## Safety / verification
- Non-organizers still require explicit delegated permission; domain service returns 403 otherwise.
- No production data changed.
- Exact-head CI pending.

## Commits
- `4e3fdc7e1df8afaf6dd84ae6b7fcc013b716b241` server route authorization
- `1fd960d636f84b4f16c2c2caadb7f8f77e34bfdc` organizer UI actions
- `934c2c1828b7104aff1617faee482bf5b4ab99b5` PostgreSQL regression fixture
- `c8992f71cb637714dfee7b6cbd70b3314988ae46` contract verifier
- `b4596e336a274db818381d23081dcb583e11dfe4` migration 109


## Shared identity-security cleanup — 1 December 2026

- Removed the Superadmin test-account impersonation/switch-role UI, client method and backend endpoint. Account administration remains in Administration; employees authenticate as themselves.
