from django.db import migrations

FORWARD = """
-- Change requests: content is fixed at proposal time; a request is decided once
-- (proposed -> approved|rejected|withdrawn) and never changes or disappears afterwards.
CREATE FUNCTION organization_change_request_guard() RETURNS trigger AS $$
BEGIN
    IF TG_OP IN ('DELETE', 'TRUNCATE') THEN
        RAISE EXCEPTION 'organization change requests are append-only (% blocked)', TG_OP
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF OLD.status <> 'proposed' THEN
        RAISE EXCEPTION 'a decided organization change request cannot be modified'
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF (NEW.id, NEW.kind, NEW.target_unit_id, NEW.payload::text, NEW.proposed_by_id,
        NEW.effective_from, NEW.created_at)
       IS DISTINCT FROM
       (OLD.id, OLD.kind, OLD.target_unit_id, OLD.payload::text, OLD.proposed_by_id,
        OLD.effective_from, OLD.created_at) THEN
        RAISE EXCEPTION 'organization change request content is immutable'
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER organization_change_request_guard_row
    BEFORE UPDATE OR DELETE ON organization_organizationchangerequest
    FOR EACH ROW EXECUTE FUNCTION organization_change_request_guard();
CREATE TRIGGER organization_change_request_guard_truncate
    BEFORE TRUNCATE ON organization_organizationchangerequest
    FOR EACH STATEMENT EXECUTE FUNCTION organization_change_request_guard();

-- Versions: the link to the approving request is part of the immutable history as well.
CREATE OR REPLACE FUNCTION organization_version_guard() RETURNS trigger AS $$
BEGIN
    IF TG_OP IN ('DELETE', 'TRUNCATE') THEN
        RAISE EXCEPTION 'organization history is append-only (% blocked)', TG_OP
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF (NEW.id, NEW.unit_id, NEW.name, NEW.unit_type, NEW.parent_unit_id,
        NEW.valid_from, NEW.created_at, NEW.change_request_id)
       IS DISTINCT FROM
       (OLD.id, OLD.unit_id, OLD.name, OLD.unit_type, OLD.parent_unit_id,
        OLD.valid_from, OLD.created_at, OLD.change_request_id) THEN
        RAISE EXCEPTION 'organization history is append-only (only valid_to may be set)'
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF OLD.valid_to IS NOT NULL AND NEW.valid_to IS DISTINCT FROM OLD.valid_to THEN
        RAISE EXCEPTION 'organization history is append-only (valid_to is already set)'
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
"""

REVERSE = """
CREATE OR REPLACE FUNCTION organization_version_guard() RETURNS trigger AS $$
BEGIN
    IF TG_OP IN ('DELETE', 'TRUNCATE') THEN
        RAISE EXCEPTION 'organization history is append-only (% blocked)', TG_OP
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF (NEW.id, NEW.unit_id, NEW.name, NEW.unit_type, NEW.parent_unit_id,
        NEW.valid_from, NEW.created_at)
       IS DISTINCT FROM
       (OLD.id, OLD.unit_id, OLD.name, OLD.unit_type, OLD.parent_unit_id,
        OLD.valid_from, OLD.created_at) THEN
        RAISE EXCEPTION 'organization history is append-only (only valid_to may be set)'
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF OLD.valid_to IS NOT NULL AND NEW.valid_to IS DISTINCT FROM OLD.valid_to THEN
        RAISE EXCEPTION 'organization history is append-only (valid_to is already set)'
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS organization_change_request_guard_truncate
    ON organization_organizationchangerequest;
DROP TRIGGER IF EXISTS organization_change_request_guard_row
    ON organization_organizationchangerequest;
DROP FUNCTION IF EXISTS organization_change_request_guard();
"""


class Migration(migrations.Migration):
    dependencies = [("organization", "0003_change_request")]
    operations = [migrations.RunSQL(FORWARD, REVERSE)]
