ALTER TABLE driver_accounts
  ADD COLUMN driver_name VARCHAR(120) NULL AFTER driver_id,
  ADD COLUMN phone_number VARCHAR(32) NULL AFTER driver_name;
