<?php
declare(strict_types=1);

final class Stop
{
    public function __construct(private PDO $db) {}

    public function listForOrganization(int $organizationId): array
    {
        $statement = $this->db->prepare('SELECT id, name, latitude, longitude FROM stops WHERE organization_id = :organization_id ORDER BY name');
        $statement->execute(['organization_id' => $organizationId]);
        return $statement->fetchAll();
    }

    public function create(int $organizationId, array $data): int
    {
        $this->assertUniqueName($organizationId, $data['name']);
        $statement = $this->db->prepare('INSERT INTO stops (organization_id, name, latitude, longitude) VALUES (:organization_id, :name, :latitude, :longitude)');
        $this->executeWrite($statement, [
            'organization_id' => $organizationId,
            'name' => $data['name'],
            'latitude' => $data['latitude'],
            'longitude' => $data['longitude'],
        ]);
        return (int) $this->db->lastInsertId();
    }

    public function update(int $organizationId, int $stopId, array $data): bool
    {
        $this->assertUniqueName($organizationId, $data['name'], $stopId);
        $statement = $this->db->prepare('UPDATE stops SET name = :name, latitude = :latitude, longitude = :longitude WHERE id = :id AND organization_id = :organization_id');
        $this->executeWrite($statement, [
            'name' => $data['name'],
            'latitude' => $data['latitude'],
            'longitude' => $data['longitude'],
            'id' => $stopId,
            'organization_id' => $organizationId,
        ]);
        return $statement->rowCount() > 0 || $this->find($organizationId, $stopId) !== null;
    }

    public function delete(int $organizationId, int $stopId): bool
    {
        $query = 'DELETE FROM stops WHERE id = :id AND organization_id = :organization_id AND NOT EXISTS (SELECT 1 FROM route_stops WHERE route_stops.stop_id = stops.id AND route_stops.organization_id = stops.organization_id)';
        $exists = $this->db->prepare('SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = :table_name LIMIT 1');
        $exists->execute(['table_name' => 'trip_stop_logs']);
        if ($exists->fetchColumn()) {
            $query .= ' AND NOT EXISTS (SELECT 1 FROM trip_stop_logs WHERE trip_stop_logs.stop_id = stops.id)';
        }
        $statement = $this->db->prepare($query);
        $statement->execute(['id' => $stopId, 'organization_id' => $organizationId]);
        return $statement->rowCount() > 0;
    }

    public function exists(int $organizationId, int $stopId): bool
    {
        return $this->find($organizationId, $stopId) !== null;
    }

    public function routesForStop(int $organizationId, int $stopId): array
    {
        $statement = $this->db->prepare('SELECT r.code, r.name FROM route_stops rs JOIN routes r ON r.id = rs.route_id AND r.organization_id = rs.organization_id WHERE rs.organization_id = :organization_id AND rs.stop_id = :stop_id ORDER BY r.name');
        $statement->execute(['organization_id' => $organizationId, 'stop_id' => $stopId]);
        return array_map(
            static fn (array $route): string => $route['code'] . ' (' . $route['name'] . ')',
            $statement->fetchAll()
        );
    }

    private function executeWrite(PDOStatement $statement, array $parameters): void
    {
        try {
            $statement->execute($parameters);
        } catch (PDOException $exception) {
            if (($exception->errorInfo[1] ?? null) === 1062) {
                throw new DomainException('A stop with this name already exists.', 0, $exception);
            }
            throw $exception;
        }
    }

    private function find(int $organizationId, int $stopId): ?array
    {
        $statement = $this->db->prepare('SELECT id FROM stops WHERE id = :id AND organization_id = :organization_id LIMIT 1');
        $statement->execute(['id' => $stopId, 'organization_id' => $organizationId]);
        return $statement->fetch() ?: null;
    }

    private function assertUniqueName(int $organizationId, string $name, ?int $exceptId = null): void
    {
        $query = 'SELECT 1 FROM stops WHERE organization_id = :organization_id AND name = :name';
        $parameters = ['organization_id' => $organizationId, 'name' => $name];
        if ($exceptId !== null) {
            $query .= ' AND id <> :id';
            $parameters['id'] = $exceptId;
        }
        $query .= ' LIMIT 1';
        $statement = $this->db->prepare($query);
        $statement->execute($parameters);
        if ($statement->fetchColumn()) {
            throw new DomainException('A stop with this name already exists.');
        }
    }
}
