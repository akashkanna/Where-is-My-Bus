<?php
declare(strict_types=1);

final class RouteController
{
    public function __construct(private PDO $db) {}

    public function index(array $user): never
    {
        json_response(['data' => (new Route($this->db))->listForOrganization((int) $user['organization_id'])]);
    }

    public function show(array $user, int $routeId): never
    {
        $route = (new Route($this->db))->findWithStops((int) $user['organization_id'], $routeId);
        if ($route === null) {
            json_response(['error' => 'Route not found'], 404);
        }
        json_response(['data' => $route]);
    }

    public function save(array $user, array $data, ?int $routeId = null): never
    {
        $data = $this->validatedData($data);
        $id = (new Route($this->db))->save((int) $user['organization_id'], $data, $routeId);
        if ($id === 0) {
            json_response(['error' => 'Route not found'], 404);
        }
        json_response(['id' => $id], $routeId === null ? 201 : 200);
    }

    public function delete(array $user, int $routeId): never
    {
        if (!(new Route($this->db))->delete((int) $user['organization_id'], $routeId)) {
            json_response(['error' => 'Route not found or is assigned to a trip'], 409);
        }
        json_response(['message' => 'Route deleted']);
    }

    private function validatedData(array $data): array
    {
        $name = trim((string) ($data['name'] ?? ''));
        $code = trim((string) ($data['code'] ?? ''));
        $stops = $data['stops'] ?? null;
        if ($name === '' || $code === '' || !is_array($stops) || count($stops) < 2) {
            json_response(['error' => 'name, code, and at least two ordered stops are required'], 422);
        }
        foreach ($stops as $stop) {
            if (!is_array($stop)) {
                json_response(['error' => 'Each stop must be an object'], 422);
            }
            if (isset($stop['stop_id'])) {
                if (filter_var($stop['stop_id'], FILTER_VALIDATE_INT) === false) {
                    json_response(['error' => 'stop_id must be an integer'], 422);
                }
                continue;
            }
            $latitude = filter_var($stop['latitude'] ?? null, FILTER_VALIDATE_FLOAT);
            $longitude = filter_var($stop['longitude'] ?? null, FILTER_VALIDATE_FLOAT);
            if (trim((string) ($stop['name'] ?? '')) === '' || $latitude === false || $longitude === false
                || $latitude < -90 || $latitude > 90 || $longitude < -180 || $longitude > 180) {
                json_response(['error' => 'New stops require a name and valid latitude/longitude'], 422);
            }
        }
        return [
            'name' => $name,
            'code' => $code,
            'morning_departure' => $data['morning_departure'] ?? null,
            'evening_departure' => $data['evening_departure'] ?? null,
            'stops' => $stops,
        ];
    }
}
