USE bus_tracker;

CREATE TABLE admins (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  admin_id VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_admins_admin_id (admin_id),
  KEY idx_admins_organization (organization_id),
  CONSTRAINT fk_admins_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE admin_login_attempts (
  attempt_key CHAR(64) PRIMARY KEY,
  failed_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  window_started_at DATETIME NOT NULL,
  locked_until DATETIME NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO admins (organization_id, admin_id, password_hash, is_active)
SELECT organization_id, CONCAT('admin-', id), password_hash, is_active
FROM users
WHERE role = 'ADMIN';

ALTER TABLE buses
  ADD COLUMN bus_name VARCHAR(120) NOT NULL DEFAULT '' AFTER bus_number,
  ADD COLUMN bus_type VARCHAR(80) NOT NULL DEFAULT '' AFTER bus_name,
  ADD COLUMN registration_number VARCHAR(40) NULL AFTER bus_type;

UPDATE buses SET bus_name = 'Not Available' WHERE bus_name = '';
UPDATE buses SET bus_type = 'Not Available' WHERE bus_type = '';

ALTER TABLE stops
  MODIFY latitude DECIMAL(10,7) NULL,
  MODIFY longitude DECIMAL(10,7) NULL;

ALTER TABLE route_stops
  ADD COLUMN arrival_time TIME NULL AFTER stop_order,
  ADD COLUMN departure_time TIME NULL AFTER arrival_time;
