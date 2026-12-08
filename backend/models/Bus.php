<?php
declare(strict_types=1);

final class Bus
{
    public function __construct(private PDO $db) {}

    public function listForOrganization(int $organizationId, ?int $driverId = null): array
    {
        $query = 'SELECT b.id, b.bus_number, b.capacity, b.status, b.route_id, b.driver_user_id, r.name AS route_name, u.full_name AS driver_name FROM buses b LEFT JOIN routes r ON r.id = b.route_id AND r.organization_id = b.organization_id LEFT JOIN users u ON u.id = b.driver_user_id AND u.organization_id = b.organization_id WHERE b.organization_id = :organization_id';
        $parameters = ['organization_id' => $organizationId];
        if ($driverId !== null) {
            $query .= ' AND b.driver_user_id = :driver_id';
            $parameters['driver_id'] = $driverId;
        }
        $statement = $this->db->prepare($query . ' ORDER BY b.bus_number');
        $statement->execute($parameters);
        return $statement->fetchAll();
    }

    public function findForOrganization(int $organizationId, int $busId): ?array
    {
        $statement = $this->db->prepare('SELECT b.id, b.bus_number, b.capacity, b.status, b.route_id, b.driver_user_id, r.name AS route_name, u.full_name AS driver_name FROM buses b LEFT JOIN routes r ON r.id = b.route_id AND r.organization_id = b.organization_id LEFT JOIN users u ON u.id = b.driver_user_id AND u.organization_id = b.organization_id WHERE b.organization_id = :organization_id AND b.id = :id LIMIT 1');
        $statement->execute(['organization_id' => $organizationId, 'id' => $busId]);
        return $statement->fetch() ?: null;
    }

    public function create(int $organizationId, array $data): int
    {
        $this->assertOrganizationReferences($organizationId, $data['route_id'] ?? null, $data['driver_user_id'] ?? null);
        $statement = $this->db->prepare('INSERT INTO buses (organization_id, bus_number, capacity, route_id, driver_user_id) VALUES (:organization_id, :bus_number, :capacity, :route_id, :driver_user_id)');
        $statement->execute([
            'organization_id' => $organizationId,
            'bus_number' => $data['bus_number'],
            'capacity' => $data['capacity'] ?? 0,
            'route_id' => $data['route_id'] ?? null,
            'driver_user_id' => $data['driver_user_id'] ?? null,
        ]);
        return (int) $this->db->lastInsertId();
    }

    public function update(int $organizationId, int $busId, array $data): bool
    {
        $this->assertOrganizationReferences($organizationId, $data['route_id'] ?? null, $data['driver_user_id'] ?? null);
        $statement = $this->db->prepare('UPDATE buses SET bus_number = :bus_number, capacity = :capacity, route_id = :route_id, driver_user_id = :driver_user_id, status = :status WHERE id = :id AND organization_id = :organization_id');
        $statement->execute([
            'bus_number' => $data['bus_number'],
            'capacity' => $data['capacity'],
            'route_id' => $data['route_id'],
            'driver_user_id' => $data['driver_user_id'],
            'status' => $data['status'],
            'id' => $busId,
            'organization_id' => $organizationId,
        ]);
        return $statement->rowCount() > 0 || $this->findForOrganization($organizationId, $busId) !== null;
    }

    public function updateDriverName(int $organizationId, int $busId, string $driverName): bool
    {
        $statement = $this->db->prepare('UPDATE users u JOIN buses b ON b.driver_user_id = u.id AND b.organization_id = u.organization_id SET u.full_name = :driver_name WHERE b.id = :bus_id AND b.organization_id = :organization_id AND u.role = \'DRIVER\'');
        $statement->execute(['driver_name' => $driverName, 'bus_id' => $busId, 'organization_id' => $organizationId]);
        if ($statement->rowCount() > 0) {
            return true;
        }
        $check = $this->db->prepare('SELECT 1 FROM buses b JOIN users u ON u.id = b.driver_user_id AND u.organization_id = b.organization_id WHERE b.id = :bus_id AND b.organization_id = :organization_id AND u.role = \'DRIVER\' AND u.full_name = :driver_name LIMIT 1');
        $check->execute(['bus_id' => $busId, 'organization_id' => $organizationId, 'driver_name' => $driverName]);
        return (bool) $check->fetchColumn();
    }

    public function delete(int $organizationId, int $busId): bool
    {
        $statement = $this->db->prepare('DELETE FROM buses WHERE id = :id AND organization_id = :organization_id AND NOT EXISTS (SELECT 1 FROM trips WHERE trips.bus_id = buses.id) AND NOT EXISTS (SELECT 1 FROM alerts WHERE alerts.bus_id = buses.id)');
        $statement->execute(['id' => $busId, 'organization_id' => $organizationId]);
        return $statement->rowCount() > 0;
    }

    private function assertOrganizationReferences(int $organizationId, mixed $routeId, mixed $driverId): void
    {
        foreach ([['routes', $routeId], ['users', $driverId]] as [$table, $id]) {
            if ($id === null || $id === '') {
                continue;
            }
            if (!in_array($table, ['routes', 'users'], true)) {
                throw new LogicException('Unsupported reference table.');
            }
            $statement = $this->db->prepare("SELECT 1 FROM {$table} WHERE id = :id AND organization_id = :organization_id LIMIT 1");
            $statement->execute(['id' => $id, 'organization_id' => $organizationId]);
            if (!$statement->fetchColumn()) {
                throw new DomainException('The selected bus route or driver is outside this organization.');
            }
        }
    }
}
