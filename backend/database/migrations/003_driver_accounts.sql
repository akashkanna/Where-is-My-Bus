CREATE TABLE IF NOT EXISTS driver_accounts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  driver_id VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  bus_id BIGINT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_driver_accounts_driver_id (driver_id),
  KEY idx_driver_accounts_org (organization_id),
  KEY idx_driver_accounts_bus (bus_id),
  CONSTRAINT fk_driver_accounts_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT fk_driver_accounts_bus FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE SET NULL
) ENGINE=InnoDB;
