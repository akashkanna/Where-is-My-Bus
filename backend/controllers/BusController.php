<?php
declare(strict_types=1);

final class BusController
{
    public function __construct(private PDO $db) {}

    public function index(array $user): never
    {
        $buses = (new Bus($this->db))->listForOrganization((int) $user['organization_id']);
        foreach ($buses as &$bus) {
            $bus['id'] = (int) $bus['id'];
            $bus['capacity'] = (int) $bus['capacity'];
            $bus['route_id'] = $bus['route_id'] === null ? null : (int) $bus['route_id'];
        }
        unset($bus);
        json_response(['data' => $buses]);
    }

    public function show(array $user, int|string $reference): never
    {
        $bus = (new Bus($this->db))->findForOrganization((int) $user['organization_id'], $reference);
        if ($bus === null) {
            json_response(['error' => 'Bus not found'], 404);
        }
        $bus['id'] = (int) $bus['id'];
        $bus['capacity'] = (int) $bus['capacity'];
        $bus['route_id'] = $bus['route_id'] === null ? null : (int) $bus['route_id'];
        json_response(['data' => $bus]);
    }

    public function showByRegistrationNumber(array $user, string $registrationNumber): never
    {
        $bus = (new Bus($this->db))->findForOrganizationByRegistrationNumber((int) $user['organization_id'], $registrationNumber);
        if ($bus === null) {
            json_response(['error' => 'Bus not found'], 404);
        }
        $bus['id'] = (int) $bus['id'];
        $bus['capacity'] = (int) $bus['capacity'];
        $bus['route_id'] = $bus['route_id'] === null ? null : (int) $bus['route_id'];
        json_response(['data' => $bus]);
    }

    public function create(array $user, array $data): never
    {
        $data = $this->validatedData($data);
        $id = (new Bus($this->db))->create((int) $user['organization_id'], $data);
        json_response(['id' => $id], 201);
    }

    public function update(array $user, int $busId, array $data): never
    {
        $model = new Bus($this->db);
        $organizationId = (int) $user['organization_id'];
        $updated = $model->update($organizationId, $busId, $this->validatedData($data));
        if (!$updated) {
            json_response(['error' => 'Bus not found or no changes were made'], 404);
        }
        json_response(['message' => 'Bus updated']);
    }

    public function delete(array $user, int $busId): never
    {
        if (!(new Bus($this->db))->delete((int) $user['organization_id'], $busId)) {
            json_response(['error' => 'Bus not found or referenced by existing records'], 409);
        }
        json_response(['message' => 'Bus deleted']);
    }

    private function validatedData(array $data): array
    {
        $number = trim((string) ($data['bus_number'] ?? ''));
        $name = trim((string) ($data['bus_name'] ?? ''));
        $type = trim((string) ($data['bus_type'] ?? ''));
        $registrationNumber = trim((string) ($data['registration_number'] ?? ''));
        $capacity = filter_var($data['capacity'] ?? 0, FILTER_VALIDATE_INT);
        $status = strtoupper((string) ($data['status'] ?? 'ACTIVE'));
        $routeId = $data['route_id'] ?? null;
        if ($routeId === '') {
            $routeId = null;
        }
        if ($number === '' || strlen($number) > 40 || $name === '' || strlen($name) > 120 || $type === '' || strlen($type) > 80
            || strlen($registrationNumber) > 40 || $capacity === false || $capacity < 0
            || ($routeId !== null && filter_var($routeId, FILTER_VALIDATE_INT) === false)
            || !in_array($status, ['ACTIVE', 'MAINTENANCE', 'INACTIVE'], true)) {
            json_response(['error' => 'Provide a bus number, name, type, valid route, non-negative capacity, and status'], 422);
        }
        return [
            'bus_number' => $number,
            'bus_name' => $name,
            'bus_type' => $type,
            'registration_number' => $registrationNumber === '' ? null : $registrationNumber,
            'capacity' => $capacity,
            'route_id' => $routeId === null ? null : (int) $routeId,
            'status' => $status,
        ];
    }
}
