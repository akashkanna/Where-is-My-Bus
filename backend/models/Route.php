<?php
declare(strict_types=1);

final class Route
{
    private ?bool $legacyScheduleColumns = null;

    public function __construct(private PDO $db) {}

    public function listForOrganization(int $organizationId): array
    {
        $statement = $this->db->prepare('SELECT r.id, r.name, r.code, r.morning_departure, r.evening_departure, r.is_active, COUNT(rs.id) AS stop_count FROM routes r LEFT JOIN route_stops rs ON rs.route_id = r.id AND rs.organization_id = r.organization_id WHERE r.organization_id = :organization_id GROUP BY r.id ORDER BY r.name');
        $statement->execute(['organization_id' => $organizationId]);
        $routes = $statement->fetchAll();
        foreach ($routes as &$route) {
            $route['id'] = (int) $route['id'];
            $route['is_active'] = (int) $route['is_active'];
            $route['stop_count'] = (int) $route['stop_count'];
        }
        unset($route);
        return $routes;
    }

    public function findWithStops(int $organizationId, int $routeId): ?array
    {
        $legacyScheduleColumns = $this->hasLegacyScheduleColumns();
        $legacySchedule = $legacyScheduleColumns
            ? 'rs.morning_time AS legacy_morning_time, rs.evening_time AS legacy_evening_time'
            : 'NULL AS legacy_morning_time, NULL AS legacy_evening_time';
        $statement = $this->db->prepare('SELECT r.id, r.name, r.code, r.morning_departure, r.evening_departure, s.id AS stop_id, s.name AS stop_name, s.latitude, s.longitude, rs.stop_order, rs.arrival_time, rs.departure_time, ' . $legacySchedule . ' FROM routes r LEFT JOIN route_stops rs ON rs.route_id = r.id AND rs.organization_id = r.organization_id LEFT JOIN stops s ON s.id = rs.stop_id AND s.organization_id = rs.organization_id WHERE r.organization_id = :organization_id AND r.id = :route_id ORDER BY rs.stop_order');
        $statement->execute(['organization_id' => $organizationId, 'route_id' => $routeId]);
        $rows = $statement->fetchAll();
        if ($rows === []) {
            return null;
        }
        $route = array_intersect_key($rows[0], array_flip(['id', 'name', 'code', 'morning_departure', 'evening_departure']));
        $route['id'] = (int) $route['id'];
        $route['stops'] = array_values(array_filter(array_map(static function (array $row): ?array {
            if ($row['stop_id'] === null) {
                return null;
            }
            $stop = array_intersect_key($row, array_flip(['stop_id', 'stop_name', 'latitude', 'longitude', 'stop_order', 'arrival_time', 'departure_time', 'legacy_morning_time', 'legacy_evening_time']));
            $stop['stop_id'] = (int) $stop['stop_id'];
            $stop['stop_order'] = (int) $stop['stop_order'];
            $stop['latitude'] = $stop['latitude'] === null ? null : (float) $stop['latitude'];
            $stop['longitude'] = $stop['longitude'] === null ? null : (float) $stop['longitude'];
            return $stop;
        }, $rows)));
        return $route;
    }

    public function save(int $organizationId, array $data, ?int $routeId = null): int
    {
        $this->db->beginTransaction();
        try {
            $legacySchedules = [];
            $legacyScheduleColumns = $this->hasLegacyScheduleColumns();
            if ($routeId === null) {
                $statement = $this->db->prepare('INSERT INTO routes (organization_id, name, code, morning_departure, evening_departure) VALUES (:organization_id, :name, :code, :morning_departure, :evening_departure)');
                $statement->execute([
                    'organization_id' => $organizationId,
                    'name' => $data['name'],
                    'code' => $data['code'],
                    'morning_departure' => $data['morning_departure'],
                    'evening_departure' => $data['evening_departure'],
                ]);
                $routeId = (int) $this->db->lastInsertId();
            } else {
                $exists = $this->db->prepare('SELECT 1 FROM routes WHERE id = :id AND organization_id = :organization_id');
                $exists->execute(['id' => $routeId, 'organization_id' => $organizationId]);
                if (!$exists->fetchColumn()) {
                    $this->db->rollBack();
                    return 0;
                }
                if ($legacyScheduleColumns) {
                    $existingSchedules = $this->db->prepare('SELECT stop_id, morning_time, evening_time FROM route_stops WHERE route_id = :route_id AND organization_id = :organization_id');
                    $existingSchedules->execute(['route_id' => $routeId, 'organization_id' => $organizationId]);
                    foreach ($existingSchedules->fetchAll() as $schedule) {
                        $legacySchedules[(string) $schedule['stop_id']] = [
                            'morning_time' => $schedule['morning_time'],
                            'evening_time' => $schedule['evening_time'],
                        ];
                    }
                }
                $statement = $this->db->prepare('UPDATE routes SET name = :name, code = :code, morning_departure = :morning_departure, evening_departure = :evening_departure WHERE id = :id AND organization_id = :organization_id');
                $statement->execute([
                    'name' => $data['name'],
                    'code' => $data['code'],
                    'morning_departure' => $data['morning_departure'],
                    'evening_departure' => $data['evening_departure'],
                    'id' => $routeId,
                    'organization_id' => $organizationId,
                ]);
                $removeStops = $this->db->prepare('DELETE FROM route_stops WHERE route_id = :route_id AND organization_id = :organization_id');
                $removeStops->execute(['route_id' => $routeId, 'organization_id' => $organizationId]);
            }

            $findStop = $this->db->prepare('SELECT id FROM stops WHERE id = :id AND organization_id = :organization_id');
            $insertColumns = 'organization_id, route_id, stop_id, stop_order, arrival_time, departure_time';
            $insertValues = ':organization_id, :route_id, :stop_id, :stop_order, :arrival_time, :departure_time';
            if ($legacyScheduleColumns) {
                $insertColumns .= ', morning_time, evening_time';
                $insertValues .= ', :morning_time, :evening_time';
            }
            $addRouteStop = $this->db->prepare('INSERT INTO route_stops (' . $insertColumns . ') VALUES (' . $insertValues . ')');

            foreach ($data['stops'] as $index => $stop) {
                $findStop->execute(['id' => $stop['stop_id'], 'organization_id' => $organizationId]);
                $stopId = $findStop->fetchColumn();
                if ($stopId === false) {
                    throw new DomainException('A selected stop is outside this organization.');
                }
                $parameters = [
                    'organization_id' => $organizationId,
                    'route_id' => $routeId,
                    'stop_id' => $stopId,
                    'stop_order' => $index + 1,
                    'arrival_time' => $stop['arrival_time'] ?? null,
                    'departure_time' => $stop['departure_time'] ?? null,
                ];
                if ($legacyScheduleColumns) {
                    $schedule = $legacySchedules[(string) $stopId] ?? ['morning_time' => null, 'evening_time' => null];
                    $parameters['morning_time'] = $schedule['morning_time'];
                    $parameters['evening_time'] = $schedule['evening_time'];
                }
                $addRouteStop->execute($parameters);
            }
            $this->db->commit();
            return $routeId;
        } catch (Throwable $exception) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $exception;
        }
    }

    public function delete(int $organizationId, int $routeId): bool
    {
        $query = 'DELETE FROM routes WHERE id = :id AND organization_id = :organization_id AND NOT EXISTS (SELECT 1 FROM buses WHERE buses.route_id = routes.id)';
        foreach (['trips', 'alerts'] as $table) {
            $exists = $this->db->prepare('SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = :table_name LIMIT 1');
            $exists->execute(['table_name' => $table]);
            if ($exists->fetchColumn()) {
                $query .= " AND NOT EXISTS (SELECT 1 FROM {$table} WHERE {$table}.route_id = routes.id)";
            }
        }
        $statement = $this->db->prepare($query);
        $statement->execute(['id' => $routeId, 'organization_id' => $organizationId]);
        return $statement->rowCount() > 0;
    }

    private function hasLegacyScheduleColumns(): bool
    {
        if ($this->legacyScheduleColumns !== null) {
            return $this->legacyScheduleColumns;
        }
        $statement = $this->db->prepare('SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = :table_name AND column_name IN (\'morning_time\', \'evening_time\')');
        $statement->execute(['table_name' => 'route_stops']);
        $this->legacyScheduleColumns = (int) $statement->fetchColumn() === 2;
        return $this->legacyScheduleColumns;
    }
}
