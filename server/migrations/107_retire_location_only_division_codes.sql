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

COMMIT;
