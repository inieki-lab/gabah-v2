-- Retire legacy Humas and Sekretariat Direksi role templates.
-- Their historical names remain in older migrations for audit/replay history only.
-- No department, title or function label may act as an implicit authorization role.
-- Remove active assignments first because gabah_user_roles protects referenced roles.
-- Older migration files remain immutable; this migration is the final catalogue state.
-- Migration runner owns the transaction.

DELETE FROM gabah_user_roles ur
USING gabah_roles r
WHERE ur.role_id = r.id
  AND r.role_key IN ('humas', 'sekretaris_direksi');

DELETE FROM gabah_roles
WHERE role_key IN ('humas', 'sekretaris_direksi');
