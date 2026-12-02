-- GABAH V2 product boundary: disable legacy Helpdesk/ticketing capabilities.
-- Preserve legacy ticket records and historical migrations for retention/audit.
-- No ticket data or historical migration ledger is deleted or rewritten.

BEGIN;

INSERT INTO gabah_module_status_audit
  (module_key, previous_is_active, new_is_active, reason, changed_by_user_id)
SELECT module_key, is_active, FALSE,
       'IT Helpdesk/ticketing is excluded from GABAH V2 product scope',
       'SYSTEM-MIGRATION-106'
FROM gabah_modules
WHERE module_key = 'tickets'
  AND is_active = TRUE;

UPDATE gabah_modules
SET is_active = FALSE,
    updated_at = NOW(),
    updated_by_user_id = 'SYSTEM-MIGRATION-106'
WHERE module_key = 'tickets'
  AND is_active = TRUE;

-- Keep permission definitions for historical reference, but make them
-- unavailable to effective RBAC resolution and new role assignments.
UPDATE gabah_permissions
SET is_active = FALSE
WHERE permission_key LIKE 'tickets.%'
  AND is_active = TRUE;

-- Retire only ticket-specific templates. The PIBC ME unit remains available
-- for separately configured maintenance responsibilities.
UPDATE gabah_roles
SET is_active = FALSE
WHERE role_key IN ('admin_tiket_me', 'pemohon_tiket_me')
  AND is_active = TRUE;

INSERT INTO gabah_notification_rule_audit
  (rule_id, previous_is_active, new_is_active, changed_by_user_id)
SELECT rule_id, is_active, FALSE, 'SYSTEM-MIGRATION-106'
FROM gabah_notification_rule_settings
WHERE rule_id = 'rule-sla'
  AND is_active = TRUE;

UPDATE gabah_notification_rule_settings
SET is_active = FALSE,
    updated_at = NOW(),
    updated_by_user_id = 'SYSTEM-MIGRATION-106'
WHERE rule_id = 'rule-sla'
  AND is_active = TRUE;

COMMIT;
