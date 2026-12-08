<?php
declare(strict_types=1);

final class Trip
{
    public function __construct(private PDO $db) {}

    public function activeForOrganization(int $organizationId, string $shift = 'MORNING'): array
    {
        $statement = $this->db->prepare('SELECT t.id, t.status, t.shift, t.started_at, t.current_latitude, t.current_longitude, t.last_location_at, r.name AS route_name, b.bus_number, u.full_name AS driver_name FROM trips t JOIN routes r ON r.id = t.route_id JOIN buses b ON b.id = t.bus_id JOIN users u ON u.id = t.driver_user_id WHERE t.organization_id = :organization_id AND t.status = \'ACTIVE\' AND t.shift = :shift ORDER BY t.started_at DESC');
        $statement->execute(['organization_id' => $organizationId, 'shift' => $shift]);
        return $statement->fetchAll();
    }

    public function todayForDriver(int $organizationId, int $driverId, string $shift): array
    {
        $statement = $this->db->prepare('SELECT t.id AS trip_id, t.status, t.shift, t.started_at, t.ended_at, r.id AS route_id, r.name AS route_name, b.id AS bus_id, b.bus_number, (SELECT COUNT(*) FROM route_stops rs WHERE rs.route_id = r.id AND rs.organization_id = r.organization_id) AS stop_count FROM trips t JOIN routes r ON r.id = t.route_id AND r.organization_id = t.organization_id JOIN buses b ON b.id = t.bus_id AND b.organization_id = t.organization_id WHERE t.organization_id = :organization_id AND t.driver_user_id = :driver_id AND t.shift = :shift AND t.status IN (\'SCHEDULED\', \'ACTIVE\', \'COMPLETED\') AND DATE(COALESCE(t.started_at, t.created_at)) = CURRENT_DATE ORDER BY FIELD(t.status, \'ACTIVE\', \'SCHEDULED\', \'COMPLETED\'), t.created_at');
        $statement->execute(['organization_id' => $organizationId, 'driver_id' => $driverId, 'shift' => $shift]);
        return $statement->fetchAll();
    }

    public function updateLocation(int $organizationId, int $tripId, int $driverId, float $latitude, float $longitude): bool
    {
        $statement = $this->db->prepare('UPDATE trips SET current_latitude = :latitude, current_longitude = :longitude, last_location_at = CURRENT_TIMESTAMP WHERE id = :id AND organization_id = :organization_id AND driver_user_id = :driver_id AND status = \'ACTIVE\'');
        $statement->execute(['latitude' => $latitude, 'longitude' => $longitude, 'id' => $tripId, 'organization_id' => $organizationId, 'driver_id' => $driverId]);
        return $statement->rowCount() > 0;
    }

    public function start(int $organizationId, int $tripId, int $driverId): bool
    {
        $statement = $this->db->prepare('UPDATE trips SET status = \'ACTIVE\', started_at = CURRENT_TIMESTAMP WHERE id = :id AND organization_id = :organization_id AND driver_user_id = :driver_id AND status = \'SCHEDULED\'');
        $statement->execute(['id' => $tripId, 'organization_id' => $organizationId, 'driver_id' => $driverId]);
        return $statement->rowCount() > 0;
    }

    public function end(int $organizationId, int $tripId, int $driverId): bool
    {
        $statement = $this->db->prepare('UPDATE trips SET status = \'COMPLETED\', ended_at = CURRENT_TIMESTAMP WHERE id = :id AND organization_id = :organization_id AND driver_user_id = :driver_id AND status = \'ACTIVE\'');
        $statement->execute(['id' => $tripId, 'organization_id' => $organizationId, 'driver_id' => $driverId]);
        return $statement->rowCount() > 0;
    }
}
