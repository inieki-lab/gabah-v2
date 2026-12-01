-- GABAH V2 product boundary: retire meeting-room booking from the module registry.
-- Preserve historical room records, tables, migrations, and permission assignments for audit.
-- New room permissions are disabled so no dynamic role or wildcard grant can reactivate the feature.

BEGIN;

INSERT INTO gabah_module_status_audit
  (module_key, previous_is_active, new_is_active, reason, changed_by_user_id)
SELECT module_key, is_active, FALSE,
       'Meeting-room booking is a separate application and excluded from GABAH V2',
       'SYSTEM-MIGRATION-110'
FROM gabah_modules
WHERE module_key = 'meeting_rooms'
  AND is_active = TRUE;

UPDATE gabah_modules
SET is_active = FALSE,
    updated_at = NOW(),
    updated_by_user_id = 'SYSTEM-MIGRATION-110'
WHERE module_key = 'meeting_rooms'
  AND is_active = TRUE;

-- Keep permission definitions and historical role assignments for audit,
-- but remove them from effective authorization and future role configuration.
UPDATE gabah_permissions
SET is_active = FALSE
WHERE (
    module IN ('room_reservations', 'meeting_rooms', 'meeting_types', 'meeting_facilities')
    OR permission_key LIKE 'room_reservations.%'
    OR permission_key LIKE 'meeting_rooms.%'
    OR permission_key LIKE 'meeting_types.%'
    OR permission_key LIKE 'meeting_facilities.%'
  )
  AND is_active = TRUE;

COMMIT;
