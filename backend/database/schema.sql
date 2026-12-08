CREATE DATABASE IF NOT EXISTS bus_tracker
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bus_tracker;

CREATE TABLE organizations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  code VARCHAR(40) NOT NULL UNIQUE,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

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

CREATE TABLE routes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(160) NOT NULL,
  code VARCHAR(40) NOT NULL,
  morning_departure TIME NULL,
  evening_departure TIME NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_routes_org_code (organization_id, code),
  UNIQUE KEY uq_routes_id_org (id, organization_id),
  KEY idx_routes_org_active (organization_id, is_active),
  CONSTRAINT fk_routes_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE buses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  route_id BIGINT UNSIGNED NULL,
  bus_number VARCHAR(40) NOT NULL,
  bus_name VARCHAR(120) NOT NULL,
  bus_type VARCHAR(80) NOT NULL,
  registration_number VARCHAR(40) NULL,
  capacity SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('ACTIVE', 'MAINTENANCE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_buses_org_number (organization_id, bus_number),
  UNIQUE KEY uq_buses_id_org (id, organization_id),
  KEY idx_buses_org_status (organization_id, status),
  KEY idx_buses_route (route_id, organization_id),
  CONSTRAINT fk_buses_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT fk_buses_route FOREIGN KEY (route_id, organization_id) REFERENCES routes(id, organization_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE stops (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(160) NOT NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_stops_id_org (id, organization_id),
  UNIQUE KEY uq_stops_org_name (organization_id, name),
  CONSTRAINT fk_stops_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE route_stops (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  route_id BIGINT UNSIGNED NOT NULL,
  stop_id BIGINT UNSIGNED NOT NULL,
  stop_order SMALLINT UNSIGNED NOT NULL,
  arrival_time TIME NULL,
  departure_time TIME NULL,
  UNIQUE KEY uq_route_stops_order (route_id, stop_order),
  UNIQUE KEY uq_route_stops_stop (route_id, stop_id),
  KEY idx_route_stops_route_org (route_id, organization_id),
  KEY idx_route_stops_stop (stop_id, organization_id),
  CONSTRAINT fk_route_stops_route FOREIGN KEY (route_id, organization_id) REFERENCES routes(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT fk_route_stops_stop FOREIGN KEY (stop_id, organization_id) REFERENCES stops(id, organization_id) ON DELETE CASCADE
) ENGINE=InnoDB;
