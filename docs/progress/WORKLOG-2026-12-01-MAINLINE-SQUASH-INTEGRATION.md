# Mainline Squash Integration — 1 December 2026

## Purpose
Prepare a clean integration branch targeting `main` because the older `sync-All-into-foundation` parent has two later commits that reintroduced ticketing-only files and make the historical PR #3 branch conflict with its base.

## Source and verification
- Main parent: `6498199c902deacb2c030154ca7c162079e5e4f5`
- Verified GABAH V2 source tree: `67f449c08aa1ece407be70915ee635f3157944e4` (PR #3 head after PR #4 and PR #40 integration)
- Core/room CI: run #524 passed, 112/112
- Parent core CI: run #525 passed, 112/112
- V2 documentation CI: run #527 passed, 109/109
- Source branch PR chain is retained for audit: PR #3, #4, #30, #38, #39, #40 and their commit histories remain on GitHub.

## Scope applied
- Use the verified V2 source tree as the target tree.
- Retire old Helpdesk/ticket runtime files; the only main-only paths absent from the V2 tree were the legacy ticket API/UI/test files and ticket role-capability file.
- Preserve the historical Hermes execution log from `sync-All-into-foundation` as a progress artifact.
- Keep Humas/Sekdir as ordinary users, dynamic permissions only; no Helpdesk/ticketing in GABAH V2.

## Safety
- This branch is created from `main`; `main` itself is not modified by this operation.
- This is a one-commit squash-style integration snapshot. Original PR branches remain intact for audit/history.
- Exact-head CI on this branch is mandatory before any merge to `main`.
