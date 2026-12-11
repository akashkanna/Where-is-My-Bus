<?php
declare(strict_types=1);

final class Bus
{
    public function __construct(private PDO $db) {}

    public function listForOrganization(int $organizationId): array
    {
        $statement = $this->db->prepare('SELECT b.id, b.bus_number, b.bus_name, b.bus_type, b.registration_number, b.capacity, b.status, b.route_id, r.name AS route_name FROM buses b LEFT JOIN routes r ON r.id = b.route_id AND r.organization_id = b.organization_id WHERE b.organization_id = :organization_id ORDER BY b.bus_number');
        $statement->execute(['organization_id' => $organizationId]);
        return $statement->fetchAll();
    }

    public function findForOrganization(int $organizationId, int|string $reference): ?array
    {
        $lookup = is_int($reference) ? 'b.id' : 'b.bus_number';
        return $this->findForOrganizationBy($organizationId, $lookup . ' = :reference', $reference);
    }

    public function findForOrganizationByRegistrationNumber(int $organizationId, string $registrationNumber): ?array
    {
        return $this->findForOrganizationBy($organizationId, 'LOWER(b.registration_number) = LOWER(:reference)', $registrationNumber);
    }

    private function findForOrganizationBy(int $organizationId, string $condition, int|string $reference): ?array
    {
        $statement = $this->db->prepare('SELECT b.id, b.bus_number, b.bus_name, b.bus_type, b.registration_number, b.capacity, b.status, b.route_id, r.name AS route_name FROM buses b LEFT JOIN routes r ON r.id = b.route_id AND r.organization_id = b.organization_id WHERE b.organization_id = :organization_id AND ' . $condition . ' LIMIT 1');
        $statement->execute(['organization_id' => $organizationId, 'reference' => $reference]);
        return $statement->fetch() ?: null;
    }

    public function create(int $organizationId, array $data): int
    {
        $this->assertRoute($organizationId, $data['route_id']);
        $statement = $this->db->prepare('INSERT INTO buses (organization_id, bus_number, bus_name, bus_type, registration_number, capacity, route_id, status) VALUES (:organization_id, :bus_number, :bus_name, :bus_type, :registration_number, :capacity, :route_id, :status)');
        $statement->execute([
            'organization_id' => $organizationId,
            'bus_number' => $data['bus_number'],
            'bus_name' => $data['bus_name'],
            'bus_type' => $data['bus_type'],
            'registration_number' => $data['registration_number'],
            'capacity' => $data['capacity'],
            'route_id' => $data['route_id'],
            'status' => $data['status'],
        ]);
        return (int) $this->db->lastInsertId();
    }

    public function update(int $organizationId, int $busId, array $data): bool
    {
        $this->assertRoute($organizationId, $data['route_id']);
        $statement = $this->db->prepare('UPDATE buses SET bus_number = :bus_number, bus_name = :bus_name, bus_type = :bus_type, registration_number = :registration_number, capacity = :capacity, route_id = :route_id, status = :status WHERE id = :id AND organization_id = :organization_id');
        $statement->execute([
            'bus_number' => $data['bus_number'],
            'bus_name' => $data['bus_name'],
            'bus_type' => $data['bus_type'],
            'registration_number' => $data['registration_number'],
            'capacity' => $data['capacity'],
            'route_id' => $data['route_id'],
            'status' => $data['status'],
            'id' => $busId,
            'organization_id' => $organizationId,
        ]);
        return $statement->rowCount() > 0 || $this->findForOrganization($organizationId, $busId) !== null;
    }

    public function delete(int $organizationId, int $busId): bool
    {
        $query = 'DELETE FROM buses WHERE id = :id AND organization_id = :organization_id';
        foreach (['trips' => 'bus_id', 'alerts' => 'bus_id'] as $table => $column) {
            if ($this->tableExists($table)) {
                $query .= " AND NOT EXISTS (SELECT 1 FROM {$table} WHERE {$table}.{$column} = buses.id)";
            }
        }
        $statement = $this->db->prepare($query);
        $statement->execute(['id' => $busId, 'organization_id' => $organizationId]);
        return $statement->rowCount() > 0;
    }

    private function assertRoute(int $organizationId, mixed $routeId): void
    {
        if ($routeId === null) {
            return;
        }
        $statement = $this->db->prepare('SELECT 1 FROM routes WHERE id = :id AND organization_id = :organization_id LIMIT 1');
        $statement->execute(['id' => $routeId, 'organization_id' => $organizationId]);
        if (!$statement->fetchColumn()) {
            throw new DomainException('The selected route is outside this organization.');
        }
    }

    private function tableExists(string $table): bool
    {
        $statement = $this->db->prepare('SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = :table_name LIMIT 1');
        $statement->execute(['table_name' => $table]);
        return (bool) $statement->fetchColumn();
    }
}
