<?php
declare(strict_types=1);

final class Route
{
    public function __construct(private PDO $db) {}

    public function listForOrganization(int $organizationId): array
    {
        $statement = $this->db->prepare('SELECT r.id, r.name, r.code, r.morning_departure, r.evening_departure, r.is_active, COUNT(rs.id) AS stop_count FROM routes r LEFT JOIN route_stops rs ON rs.route_id = r.id WHERE r.organization_id = :organization_id GROUP BY r.id ORDER BY r.name');
        $statement->execute(['organization_id' => $organizationId]);
        return $statement->fetchAll();
    }

    public function findWithStops(int $organizationId, int $routeId): ?array
    {
        $statement = $this->db->prepare('SELECT r.id, r.name, r.code, r.morning_departure, r.evening_departure, s.id AS stop_id, s.name AS stop_name, s.latitude, s.longitude, rs.stop_order, rs.morning_time, rs.evening_time FROM routes r LEFT JOIN route_stops rs ON rs.route_id = r.id LEFT JOIN stops s ON s.id = rs.stop_id WHERE r.organization_id = :organization_id AND r.id = :route_id ORDER BY rs.stop_order');
        $statement->execute(['organization_id' => $organizationId, 'route_id' => $routeId]);
        $rows = $statement->fetchAll();
        if ($rows === []) {
            return null;
        }
        $route = array_intersect_key($rows[0], array_flip(['id', 'name', 'code', 'morning_departure', 'evening_departure']));
        $route['stops'] = array_values(array_filter(array_map(static function (array $row): ?array {
            if ($row['stop_id'] === null) {
                return null;
            }
            return array_intersect_key($row, array_flip(['stop_id', 'stop_name', 'latitude', 'longitude', 'stop_order', 'morning_time', 'evening_time']));
        }, $rows)));
        return $route;
    }

    public function save(int $organizationId, array $data, ?int $routeId = null): int
    {
        $this->db->beginTransaction();
        try {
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
                $statement = $this->db->prepare('UPDATE routes SET name = :name, code = :code, morning_departure = :morning_departure, evening_departure = :evening_departure WHERE id = :id AND organization_id = :organization_id');
                $statement->execute([
                    'name' => $data['name'],
                    'code' => $data['code'],
                    'morning_departure' => $data['morning_departure'],
                    'evening_departure' => $data['evening_departure'],
                    'id' => $routeId,
                    'organization_id' => $organizationId,
                ]);
                $removeStops = $this->db->prepare('DELETE FROM route_stops WHERE route_id = :route_id');
                $removeStops->execute(['route_id' => $routeId]);
            }

            $findStop = $this->db->prepare('SELECT id FROM stops WHERE id = :id AND organization_id = :organization_id');
            $createStop = $this->db->prepare('INSERT INTO stops (organization_id, name, latitude, longitude) VALUES (:organization_id, :name, :latitude, :longitude)');
            $addRouteStop = $this->db->prepare('INSERT INTO route_stops (organization_id, route_id, stop_id, stop_order, morning_time, evening_time) VALUES (:organization_id, :route_id, :stop_id, :stop_order, :morning_time, :evening_time)');

            foreach ($data['stops'] as $index => $stop) {
                if (isset($stop['stop_id'])) {
                    $findStop->execute(['id' => $stop['stop_id'], 'organization_id' => $organizationId]);
                    $stopId = $findStop->fetchColumn();
                    if ($stopId === false) {
                        throw new DomainException('A selected stop is outside this organization.');
                    }
                } else {
                    $createStop->execute([
                        'organization_id' => $organizationId,
                        'name' => $stop['name'],
                        'latitude' => $stop['latitude'],
                        'longitude' => $stop['longitude'],
                    ]);
                    $stopId = (int) $this->db->lastInsertId();
                }
                $addRouteStop->execute([
                    'organization_id' => $organizationId,
                    'route_id' => $routeId,
                    'stop_id' => $stopId,
                    'stop_order' => $index + 1,
                    'morning_time' => $stop['morning_time'] ?? null,
                    'evening_time' => $stop['evening_time'] ?? null,
                ]);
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
        $statement = $this->db->prepare('DELETE FROM routes WHERE id = :id AND organization_id = :organization_id AND NOT EXISTS (SELECT 1 FROM trips WHERE trips.route_id = routes.id) AND NOT EXISTS (SELECT 1 FROM buses WHERE buses.route_id = routes.id) AND NOT EXISTS (SELECT 1 FROM alerts WHERE alerts.route_id = routes.id)');
        $statement->execute(['id' => $routeId, 'organization_id' => $organizationId]);
        return $statement->rowCount() > 0;
    }
}
