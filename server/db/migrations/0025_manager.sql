-- Who each person reports to, so the organization can be shown as a tree. Deleting a manager leaves their
-- reports without one. The foreign key does not see row-level security: the service checks the tenant.

-- +goose Up
ALTER TABLE access.users ADD COLUMN manager_id uuid REFERENCES access.users (id) ON DELETE SET NULL;
CREATE INDEX users_manager ON access.users (manager_id);

-- +goose Down
ALTER TABLE access.users DROP COLUMN manager_id;
