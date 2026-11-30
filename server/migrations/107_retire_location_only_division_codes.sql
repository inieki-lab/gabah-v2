-- GABAH V2: RPC/SC and PIBC are office locations, not divisions or asset-owner domains.
-- Keep the legacy division rows for existing foreign keys and historical references.
-- Do not delete or remap users, org units, assets, or ownership history.
BEGIN;

UPDATE divisions
SET
  name = CASE
    WHEN code = 'SC' THEN 'RPC/SC (legacy location reference)'
    WHEN code = 'PIBC' THEN 'PIBC (legacy location reference)'
    ELSE name
  END,
  is_active = FALSE
WHERE code IN ('SC', 'PIBC');

-- These seeded unit rows are location placeholders or an unmapped legacy ME
-- row, not verified organizational units. Keep them for historical user
-- references but prevent new assignments until HR approves a real unit mapping.
UPDATE org_units
SET is_active = FALSE
WHERE id IN ('UNIT-SC', 'UNIT-PIBC', 'UNIT-PIBC-ME', 'UNIT-PANGSUB');

COMMIT;
