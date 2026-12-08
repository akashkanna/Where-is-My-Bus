<?php
declare(strict_types=1);

final class BusController
{
    public function __construct(private PDO $db) {}

    public function index(array $user): never
    {
        $driverId = ($user['role'] ?? '') === 'DRIVER' ? (int) $user['id'] : null;
        json_response(['data' => (new Bus($this->db))->listForOrganization((int) $user['organization_id'], $driverId)]);
    }

    public function show(array $user, int $busId): never
    {
        $bus = (new Bus($this->db))->findForOrganization((int) $user['organization_id'], $busId);
        if ($bus === null || (($user['role'] ?? '') === 'DRIVER' && (int) $bus['driver_user_id'] !== (int) $user['id'])) {
            json_response(['error' => 'Bus not found'], 404);
        }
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
        $driverName = array_key_exists('driver_name', $data) ? trim((string) $data['driver_name']) : null;
        if ($driverName !== null && ($driverName === '' || preg_match('/^.{1,160}$/us', $driverName) !== 1)) {
            json_response(['error' => 'driver_name must be between 1 and 160 characters'], 422);
        }
        $updated = $model->update($organizationId, $busId, $this->validatedData($data));
        if (!$updated) {
            json_response(['error' => 'Bus not found or no changes were made'], 404);
        }
        if ($driverName !== null && !$model->updateDriverName($organizationId, $busId, $driverName)) {
            json_response(['error' => 'Bus has no assigned driver to update'], 409);
        }
        json_response(['message' => 'Bus updated']);
    }

    public function delete(array $user, int $busId): never
    {
        if (!(new Bus($this->db))->delete((int) $user['organization_id'], $busId)) {
            json_response(['error' => 'Bus not found or is assigned to a trip'], 409);
        }
        json_response(['message' => 'Bus deleted']);
    }

    private function validatedData(array $data): array
    {
        $number = trim((string) ($data['bus_number'] ?? ''));
        $capacity = filter_var($data['capacity'] ?? 0, FILTER_VALIDATE_INT);
        $status = strtoupper((string) ($data['status'] ?? 'ACTIVE'));
        if ($number === '' || $capacity === false || $capacity < 0 || !in_array($status, ['ACTIVE', 'MAINTENANCE', 'INACTIVE'], true)) {
            json_response(['error' => 'Valid bus_number, non-negative capacity, and status are required'], 422);
        }
        return [
            'bus_number' => $number,
            'capacity' => $capacity,
            'route_id' => $data['route_id'] ?? null,
            'driver_user_id' => $data['driver_user_id'] ?? null,
            'status' => $status,
        ];
    }
}
