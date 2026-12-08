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
        foreach (['morning_departure', 'evening_departure'] as $timeField) {
            $time = $data[$timeField] ?? null;
            if ($time !== null && $time !== '' && preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', (string) $time) !== 1) {
                json_response(['error' => "{$timeField} must be a valid time"], 422);
            }
        }
        foreach ($stops as $stop) {
            if (!is_array($stop)) {
                json_response(['error' => 'Each stop must be an object'], 422);
            }
            if (!isset($stop['stop_id']) || filter_var($stop['stop_id'], FILTER_VALIDATE_INT) === false) {
                json_response(['error' => 'Each route stop must reference a valid stop_id'], 422);
            }
            foreach (['arrival_time', 'departure_time'] as $timeField) {
                $time = $stop[$timeField] ?? null;
                if ($time !== null && $time !== '' && preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', (string) $time) !== 1) {
                    json_response(['error' => "{$timeField} must be a valid time"], 422);
                }
            }
        }
        $stopIds = array_map(static fn (array $stop): int => (int) $stop['stop_id'], $stops);
        if (count(array_unique($stopIds)) !== count($stopIds)) {
            json_response(['error' => 'A stop may only appear once on a route'], 422);
        }
        if (strlen($name) > 160 || strlen($code) > 40) {
            json_response(['error' => 'Route name or code is too long'], 422);
        }
        return [
            'name' => $name,
            'code' => $code,
            'morning_departure' => ($data['morning_departure'] ?? '') === '' ? null : $data['morning_departure'],
            'evening_departure' => ($data['evening_departure'] ?? '') === '' ? null : $data['evening_departure'],
            'stops' => $stops,
        ];
    }
}
