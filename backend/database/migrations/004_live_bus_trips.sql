CREATE TABLE IF NOT EXISTS bus_live_trips (
  bus_id BIGINT UNSIGNED PRIMARY KEY,
  driver_account_id BIGINT UNSIGNED NOT NULL UNIQUE,
  route_id BIGINT UNSIGNED NOT NULL,
  trip_key CHAR(32) NOT NULL UNIQUE,
  service_period ENUM('MORNING', 'EVENING') NOT NULL,
  passed_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
  accuracy_m DECIMAL(10,2) NOT NULL,
  speed_mps DECIMAL(7,2) NULL,
  location_at DATETIME(3) NOT NULL,
  started_at DATETIME(3) NOT NULL,
  alert_message VARCHAR(200) NULL,
  alert_at DATETIME(3) NULL,
  CONSTRAINT fk_live_trip_bus FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
  CONSTRAINT fk_live_trip_driver FOREIGN KEY (driver_account_id) REFERENCES driver_accounts(id) ON DELETE CASCADE,
  CONSTRAINT fk_live_trip_route FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE
) ENGINE=InnoDB;
