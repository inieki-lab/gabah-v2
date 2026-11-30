-- 008_add_authorization_indexes.sql
-- Indexes for authorization query patterns

-- users: account status
CREATE INDEX idx_users_account_status ON users(account_status) WHERE account_status = 'active';
CREATE INDEX idx_users_is_active ON users(is_active) WHERE is_active = true;

-- roles: active + archived
CREATE INDEX idx_roles_is_active ON roles(is_active) WHERE is_active = true;
CREATE INDEX idx_roles_is_archived ON roles(is_archived) WHERE is_archived = true;

-- user_roles: user and role lookup
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_role_id ON user_roles(role_id);

-- role_permissions: role and permission lookup
CREATE INDEX idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX idx_role_permissions_permission_id ON role_permissions(permission_id);

-- menu_items: hierarchical queries
CREATE INDEX idx_menu_items_parent_id ON menu_items(parent_id);
CREATE INDEX idx_menu_items_module_id ON menu_items(module_id);

-- menu_items_assignment: visibility checks
CREATE INDEX idx_menu_items_assignment_menu_id ON menu_items_assignment(menu_item_id);
CREATE INDEX idx_menu_items_assignment_role_id ON menu_items_assignment(role_id);

-- data_scopes: user and resource scope
CREATE INDEX idx_data_scopes_user_id ON data_scopes(user_id);
CREATE INDEX idx_data_scopes_resource_type ON data_scopes(resource_type);

-- location_scopes: user and location lookup
CREATE INDEX idx_location_scopes_user_id ON location_scopes(user_id);
CREATE INDEX idx_location_scopes_location_id ON location_scopes(location_id);

-- client_sessions: cleanup + lookup
CREATE INDEX idx_client_sessions_user_id ON client_sessions(user_id);
CREATE INDEX idx_client_sessions_revoked_at ON client_sessions(revoked_at) WHERE is_active = true;

-- audit_logs: time-range and user lookup
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
