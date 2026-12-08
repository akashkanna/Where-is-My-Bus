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

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  mobile VARCHAR(24) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'USER', 'DRIVER') NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_org_mobile (organization_id, mobile),
  UNIQUE KEY uq_users_id_org (id, organization_id),
  KEY idx_users_org_role (organization_id, role),
  CONSTRAINT fk_users_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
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
  driver_user_id BIGINT UNSIGNED NULL,
  bus_number VARCHAR(40) NOT NULL,
  capacity SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('ACTIVE', 'MAINTENANCE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_buses_org_number (organization_id, bus_number),
  UNIQUE KEY uq_buses_id_org (id, organization_id),
  KEY idx_buses_org_status (organization_id, status),
  KEY idx_buses_route (route_id, organization_id),
  KEY idx_buses_driver (driver_user_id, organization_id),
  CONSTRAINT fk_buses_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT fk_buses_route FOREIGN KEY (route_id, organization_id) REFERENCES routes(id, organization_id) ON DELETE RESTRICT,
  CONSTRAINT fk_buses_driver FOREIGN KEY (driver_user_id, organization_id) REFERENCES users(id, organization_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE stops (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(160) NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_stops_id_org (id, organization_id),
  KEY idx_stops_org_name (organization_id, name),
  CONSTRAINT fk_stops_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE route_stops (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  route_id BIGINT UNSIGNED NOT NULL,
  stop_id BIGINT UNSIGNED NOT NULL,
  stop_order SMALLINT UNSIGNED NOT NULL,
  morning_time TIME NULL,
  evening_time TIME NULL,
  UNIQUE KEY uq_route_stops_order (route_id, stop_order),
  UNIQUE KEY uq_route_stops_stop (route_id, stop_id),
  KEY idx_route_stops_route_org (route_id, organization_id),
  KEY idx_route_stops_stop (stop_id, organization_id),
  CONSTRAINT fk_route_stops_route FOREIGN KEY (route_id, organization_id) REFERENCES routes(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT fk_route_stops_stop FOREIGN KEY (stop_id, organization_id) REFERENCES stops(id, organization_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE trips (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  route_id BIGINT UNSIGNED NOT NULL,
  bus_id BIGINT UNSIGNED NOT NULL,
  driver_user_id BIGINT UNSIGNED NOT NULL,
  shift ENUM('MORNING', 'EVENING') NOT NULL DEFAULT 'MORNING',
  status ENUM('SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
  started_at DATETIME NULL,
  ended_at DATETIME NULL,
  current_latitude DECIMAL(10,7) NULL,
  current_longitude DECIMAL(10,7) NULL,
  last_location_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_trips_id_org (id, organization_id),
  KEY idx_trips_org_status (organization_id, status),
  KEY idx_trips_route_org (route_id, organization_id),
  KEY idx_trips_bus_status (bus_id, organization_id, status),
  KEY idx_trips_driver_status (driver_user_id, organization_id, status),
  CONSTRAINT fk_trips_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT fk_trips_route FOREIGN KEY (route_id, organization_id) REFERENCES routes(id, organization_id) ON DELETE RESTRICT,
  CONSTRAINT fk_trips_bus FOREIGN KEY (bus_id, organization_id) REFERENCES buses(id, organization_id) ON DELETE RESTRICT,
  CONSTRAINT fk_trips_driver FOREIGN KEY (driver_user_id, organization_id) REFERENCES users(id, organization_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE trip_stop_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  trip_id BIGINT UNSIGNED NOT NULL,
  stop_id BIGINT UNSIGNED NOT NULL,
  scheduled_at DATETIME NULL,
  arrived_at DATETIME NULL,
  departed_at DATETIME NULL,
  distance_meters DECIMAL(10,2) NULL,
  KEY idx_trip_stop_logs_trip (trip_id, organization_id),
  KEY idx_trip_stop_logs_stop (stop_id, organization_id),
  KEY idx_trip_stop_logs_arrival (trip_id, arrived_at),
  CONSTRAINT fk_trip_stop_logs_trip FOREIGN KEY (trip_id, organization_id) REFERENCES trips(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_stop_logs_stop FOREIGN KEY (stop_id, organization_id) REFERENCES stops(id, organization_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE alerts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  route_id BIGINT UNSIGNED NULL,
  bus_id BIGINT UNSIGNED NULL,
  created_by BIGINT UNSIGNED NULL,
  alert_type ENUM('DELAY', 'BREAKDOWN', 'ARRIVAL', 'INFO') NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  starts_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_alerts_org_active (organization_id, starts_at, expires_at),
  KEY idx_alerts_route (route_id, organization_id),
  KEY idx_alerts_bus (bus_id, organization_id),
  CONSTRAINT fk_alerts_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT fk_alerts_route FOREIGN KEY (route_id, organization_id) REFERENCES routes(id, organization_id) ON DELETE RESTRICT,
  CONSTRAINT fk_alerts_bus FOREIGN KEY (bus_id, organization_id) REFERENCES buses(id, organization_id) ON DELETE RESTRICT,
  CONSTRAINT fk_alerts_creator FOREIGN KEY (created_by, organization_id) REFERENCES users(id, organization_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE user_profiles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organization_id BIGINT UNSIGNED NOT NULL,
  bus_id BIGINT UNSIGNED NULL,
  full_name VARCHAR(160) NOT NULL,
  mobile VARCHAR(24) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_profiles_org_mobile (organization_id, mobile),
  KEY idx_user_profiles_org_bus (organization_id, bus_id),
  CONSTRAINT fk_user_profiles_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_profiles_bus FOREIGN KEY (bus_id, organization_id) REFERENCES buses(id, organization_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE organization_settings (
  organization_id BIGINT UNSIGNED PRIMARY KEY,
  organization_name VARCHAR(160) NOT NULL,
  refresh_interval_seconds SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  announcements_enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_organization_settings_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;
