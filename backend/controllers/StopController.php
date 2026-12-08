<?php
declare(strict_types=1);

final class StopController
{
    public function __construct(private PDO $db) {}

    public function index(array $user): never
    {
        $stops = (new Stop($this->db))->listForOrganization((int) $user['organization_id']);
        foreach ($stops as &$stop) {
            $stop['id'] = (int) $stop['id'];
            $stop['latitude'] = $stop['latitude'] === null ? null : (float) $stop['latitude'];
            $stop['longitude'] = $stop['longitude'] === null ? null : (float) $stop['longitude'];
        }
        unset($stop);
        $query = trim((string) ($_GET['q'] ?? ''));
        if ($query !== '') {
            $stops = array_values(array_filter($stops, static fn (array $stop): bool => stripos($stop['name'], $query) !== false));
        }
        json_response(['data' => $stops]);
    }

    public function create(array $user, array $data): never
    {
        $validated = $this->validatedData($data);
        $id = (new Stop($this->db))->create((int) $user['organization_id'], $validated);
        json_response(['id' => $id], 201);
    }

    public function update(array $user, int $stopId, array $data): never
    {
        if (!(new Stop($this->db))->update((int) $user['organization_id'], $stopId, $this->validatedData($data))) {
            json_response(['error' => 'Stop not found'], 404);
        }
        json_response(['message' => 'Stop updated']);
    }

    public function delete(array $user, int $stopId): never
    {
        if (!(new Stop($this->db))->delete((int) $user['organization_id'], $stopId)) {
            json_response(['error' => 'Stop not found or assigned to a route'], 409);
        }
        json_response(['message' => 'Stop deleted']);
    }

    private function validatedData(array $data): array
    {
        $name = trim((string) ($data['name'] ?? ''));
        $latitude = $this->coordinate($data['latitude'] ?? null, -90, 90);
        $longitude = $this->coordinate($data['longitude'] ?? null, -180, 180);
        if ($name === '' || strlen($name) > 160 || (($latitude === null) !== ($longitude === null))) {
            json_response(['error' => 'Provide a stop name and either both coordinates or neither'], 422);
        }
        return ['name' => $name, 'latitude' => $latitude, 'longitude' => $longitude];
    }

    private function coordinate(mixed $value, float $minimum, float $maximum): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }
        $coordinate = filter_var($value, FILTER_VALIDATE_FLOAT);
        if ($coordinate === false || $coordinate < $minimum || $coordinate > $maximum) {
            json_response(['error' => 'Stop coordinates are outside the valid range'], 422);
        }
        return $coordinate;
    }
}
