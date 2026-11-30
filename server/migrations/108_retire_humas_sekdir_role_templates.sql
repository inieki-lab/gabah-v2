-- Retire legacy Humas and Sekretariat Direksi role templates.
-- Their historical names remain in older migrations for audit/replay history only.
-- No department, title or function label may act as an implicit authorization role.
-- Remove active assignments and deactivate templates; preserve catalogue/audit history.
-- Migration runner owns the transaction.

DELETE FROM gabah_user_roles ur
USING gabah_roles r
WHERE ur.role_id = r.id
  AND r.role_key IN ('humas', 'sekretaris_direksi');

UPDATE gabah_roles
SET is_active = FALSE, updated_at = NOW()
WHERE role_key IN ('humas', 'sekretaris_direksi');
