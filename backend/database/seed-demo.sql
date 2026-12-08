USE bus_tracker;

INSERT INTO organizations (name, code, is_active)
VALUES ('Thiagarajar College', 'TCE-2026', 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), is_active = VALUES(is_active);
SET @org_id = (SELECT id FROM organizations WHERE code = 'TCE-2026' LIMIT 1);

INSERT INTO routes (organization_id, name, code, morning_departure, evening_departure)
VALUES
  (@org_id, 'Periyar Bus Stand → College Campus', 'ROUTE-12', NULL, NULL),
  (@org_id, 'Mattuthavani → Campus', 'ROUTE-07', NULL, NULL),
  (@org_id, 'Thirumangalam → Campus', 'ROUTE-18', NULL, NULL),
  (@org_id, 'Goripalayam → Campus', 'ROUTE-04', NULL, NULL),
  (@org_id, 'Othakadai → Campus', 'ROUTE-15', NULL, NULL)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO stops (organization_id, name, latitude, longitude)
SELECT @org_id, seed.name, seed.latitude, seed.longitude
FROM (
  SELECT 'Periyar Bus Stand' AS name, 9.9180000 AS latitude, 78.1190000 AS longitude UNION ALL
  SELECT 'Palanganatham', 9.9070000, 78.1130000 UNION ALL
  SELECT 'Bypass Road', 9.9000000, 78.1050000 UNION ALL
  SELECT 'Kalavasal', 9.9250000, 78.1050000 UNION ALL
  SELECT 'Arappalayam', 9.9320000, 78.1120000 UNION ALL
  SELECT 'Main Campus', 9.9100000, 78.1400000 UNION ALL
  SELECT 'Mattuthavani', 9.9450000, 78.1500000 UNION ALL
  SELECT 'KK Nagar', 9.9300000, 78.1450000 UNION ALL
  SELECT 'Anna Bus Stand', 9.9200000, 78.1300000 UNION ALL
  SELECT 'Thirumangalam', 9.8250000, 77.9870000 UNION ALL
  SELECT 'Kappalur', 9.8500000, 78.0200000 UNION ALL
  SELECT 'Thirunagar', 9.8750000, 78.0800000 UNION ALL
  SELECT 'Goripalayam', 9.9250000, 78.1300000 UNION ALL
  SELECT 'Simmakkal', 9.9200000, 78.1200000 UNION ALL
  SELECT 'Teppakulam', 9.9100000, 78.1300000 UNION ALL
  SELECT 'Othakadai', 9.9600000, 78.2000000 UNION ALL
  SELECT 'Y. Othakadai', 9.9500000, 78.1800000 UNION ALL
  SELECT 'Narimedu', 9.9400000, 78.1400000
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM stops existing
  WHERE existing.organization_id = @org_id AND existing.name = seed.name
);

INSERT INTO route_stops (organization_id, route_id, stop_id, stop_order)
SELECT @org_id, r.id, s.id, seed.stop_order
FROM (
  SELECT 'ROUTE-12' AS route_code, 'Periyar Bus Stand' AS stop_name, 1 AS stop_order UNION ALL
  SELECT 'ROUTE-12', 'Palanganatham', 2 UNION ALL SELECT 'ROUTE-12', 'Bypass Road', 3 UNION ALL
  SELECT 'ROUTE-12', 'Kalavasal', 4 UNION ALL SELECT 'ROUTE-12', 'Arappalayam', 5 UNION ALL SELECT 'ROUTE-12', 'Main Campus', 6 UNION ALL
  SELECT 'ROUTE-07', 'Mattuthavani', 1 UNION ALL SELECT 'ROUTE-07', 'KK Nagar', 2 UNION ALL SELECT 'ROUTE-07', 'Anna Bus Stand', 3 UNION ALL SELECT 'ROUTE-07', 'Main Campus', 4 UNION ALL
  SELECT 'ROUTE-18', 'Thirumangalam', 1 UNION ALL SELECT 'ROUTE-18', 'Kappalur', 2 UNION ALL SELECT 'ROUTE-18', 'Thirunagar', 3 UNION ALL SELECT 'ROUTE-18', 'Main Campus', 4 UNION ALL
  SELECT 'ROUTE-04', 'Goripalayam', 1 UNION ALL SELECT 'ROUTE-04', 'Simmakkal', 2 UNION ALL SELECT 'ROUTE-04', 'Teppakulam', 3 UNION ALL SELECT 'ROUTE-04', 'Main Campus', 4 UNION ALL
  SELECT 'ROUTE-15', 'Othakadai', 1 UNION ALL SELECT 'ROUTE-15', 'Y. Othakadai', 2 UNION ALL SELECT 'ROUTE-15', 'Narimedu', 3 UNION ALL SELECT 'ROUTE-15', 'Main Campus', 4
) AS seed
JOIN routes r ON r.organization_id = @org_id AND r.code = seed.route_code
JOIN stops s ON s.organization_id = @org_id AND s.name = seed.stop_name
WHERE NOT EXISTS (
  SELECT 1 FROM route_stops existing
  WHERE existing.organization_id = @org_id AND existing.route_id = r.id AND existing.stop_id = s.id
);

INSERT INTO buses (organization_id, route_id, bus_number, bus_name, bus_type, capacity, status)
SELECT @org_id, r.id, seed.bus_number, seed.bus_name, seed.bus_type, 40, 'ACTIVE'
FROM (
  SELECT '12' AS bus_number, 'Periyar route bus' AS bus_name, 'Standard' AS bus_type, 'ROUTE-12' AS route_code UNION ALL
  SELECT '07', 'Mattuthavani route bus', 'Standard', 'ROUTE-07' UNION ALL
  SELECT '18', 'Thirumangalam route bus', 'Standard', 'ROUTE-18' UNION ALL
  SELECT '04', 'Goripalayam route bus', 'Standard', 'ROUTE-04' UNION ALL
  SELECT '15', 'Othakadai route bus', 'Standard', 'ROUTE-15'
) AS seed
JOIN routes r ON r.organization_id = @org_id AND r.code = seed.route_code
ON DUPLICATE KEY UPDATE route_id = VALUES(route_id), bus_name = VALUES(bus_name), bus_type = VALUES(bus_type), capacity = VALUES(capacity), status = VALUES(status);
