-- Last line of defence behind UsersService: whatever the application does, a
-- super administrator cannot be deleted, demoted or suspended. To retire one on
-- purpose, disable the trigger by hand.
CREATE FUNCTION protect_super_admin() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'TRUNCATE' THEN
    IF EXISTS (SELECT 1 FROM "User" WHERE role = 'SUPER_ADMIN') THEN
      RAISE EXCEPTION 'The super administrator account is protected';
    END IF;
    RETURN NULL;
  END IF;
  IF OLD.role = 'SUPER_ADMIN' THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'The super administrator account is protected';
    END IF;
    IF NEW.role <> 'SUPER_ADMIN' OR NOT NEW.active THEN
      RAISE EXCEPTION 'The super administrator account is protected';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER protect_super_admin_row
BEFORE UPDATE OR DELETE ON "User"
FOR EACH ROW EXECUTE FUNCTION protect_super_admin();

CREATE TRIGGER protect_super_admin_truncate
BEFORE TRUNCATE ON "User"
FOR EACH STATEMENT EXECUTE FUNCTION protect_super_admin();
