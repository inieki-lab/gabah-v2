-- 003_add_user_ownership_fkey.sql
-- Explicit foreign key constraint for users.ownership_unit_id
-- Matches the documented relationship in db.ts
-- ON DELETE SET NULL because a user may exist without an ownership unit

ALTER TABLE users
  ADD CONSTRAINT fk_users_ownership
  FOREIGN KEY (ownership_unit_id) REFERENCES ownership_units(id) ON DELETE SET NULL;

-- Also enforce asset_locations_assignment and location-related tables
-- Ensure asset_loan_items has a proper FK to loans
ALTER TABLE asset_loan_items
  ADD CONSTRAINT fk_asset_loan_items_loan
  FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE SET NULL;

-- asset_movements_history can be safe
ALTER TABLE asset_movements_history
  ADD CONSTRAINT fk_asset_movements_history_asset
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE SET NULL;
