-- Add explicit Dynamic RBAC capabilities for delegated meeting-room check-in/out.
-- Reservation organizers are separately authorized at resource level by the domain
-- service; these permissions are for additional operators assigned by Superadmin.
-- Migration runner owns the transaction.

INSERT INTO gabah_permissions (permission_key, module, action, description)
VALUES
  ('room_reservations.checkin', 'room_reservations', 'checkin', 'Melakukan check-in reservasi ruang rapat sesuai penugasan'),
  ('room_reservations.checkout', 'room_reservations', 'checkout', 'Melakukan check-out reservasi ruang rapat sesuai penugasan')
ON CONFLICT (permission_key) DO UPDATE
SET module = EXCLUDED.module,
    action = EXCLUDED.action,
    description = EXCLUDED.description,
    is_active = TRUE;
