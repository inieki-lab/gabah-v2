-- GABAH V2 product boundary: meeting-room booking is not part of the approved product.
-- Retain historical tables and migrations for safe upgrades/audit; disable the module
-- and all related permissions so existing API guards fail closed without deleting data.
-- Migration runner owns the transaction.

INSERT INTO gabah_module_status_audit
  (module_key, previous_is_active, new_is_active, reason, changed_by_user_id)
SELECT module_key, is_active, FALSE,
       'Meeting-room booking is excluded from GABAH V2 product scope',
       'SYSTEM-MIGRATION-109'
FROM gabah_modules
WHERE module_key = 'meeting_rooms'
  AND is_active = TRUE;

UPDATE gabah_modules
SET is_active = FALSE,
    updated_at = NOW(),
    updated_by_user_id = 'SYSTEM-MIGRATION-109'
WHERE module_key = 'meeting_rooms'
  AND is_active = TRUE;

-- Keep permission catalogue rows as inactive historical definitions.
UPDATE gabah_permissions
SET is_active = FALSE
WHERE (
  permission_key LIKE 'meeting_rooms.%'
  OR permission_key LIKE 'room_reservations.%'
  OR permission_key LIKE 'meeting_types.%'
  OR permission_key LIKE 'meeting_facilities.%'
)
AND is_active = TRUE;
