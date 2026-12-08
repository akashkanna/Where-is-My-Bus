<?php
declare(strict_types=1);

final class TripController
{
    public function __construct(private PDO $db) {}

    public function active(array $user, string $shift = 'MORNING'): never
    {
        json_response(['data' => (new Trip($this->db))->activeForOrganization((int) $user['organization_id'], $shift)]);
    }

    public function assigned(array $user, string $shift): never
    {
        json_response(['data' => (new Trip($this->db))->todayForDriver((int) $user['organization_id'], (int) $user['id'], $shift)]);
    }

    public function transition(array $user, array $data): never
    {
        $tripId = filter_var($data['trip_id'] ?? null, FILTER_VALIDATE_INT);
        $action = (string) ($data['action'] ?? '');
        if ($tripId === false || $tripId === null || !in_array($action, ['start', 'end'], true)) {
            json_response(['error' => 'A valid trip_id and action (start or end) are required'], 422);
        }

        $trip = new Trip($this->db);
        $changed = $action === 'start'
            ? $trip->start((int) $user['organization_id'], $tripId, (int) $user['id'])
            : $trip->end((int) $user['organization_id'], $tripId, (int) $user['id']);
        if (!$changed) {
            json_response(['error' => 'Trip not found or cannot be changed from its current state'], 409);
        }
        json_response(['message' => 'Trip ' . ($action === 'start' ? 'started' : 'ended')]);
    }

    public function location(array $user, array $data): never
    {
        $tripId = filter_var($data['trip_id'] ?? null, FILTER_VALIDATE_INT);
        $latitude = filter_var($data['latitude'] ?? null, FILTER_VALIDATE_FLOAT);
        $longitude = filter_var($data['longitude'] ?? null, FILTER_VALIDATE_FLOAT);
        if ($tripId === false || $tripId === null || $latitude === false || $longitude === false
            || $latitude < -90 || $latitude > 90 || $longitude < -180 || $longitude > 180) {
            json_response(['error' => 'Valid trip_id, latitude, and longitude are required'], 422);
        }
        $updated = (new Trip($this->db))->updateLocation((int) $user['organization_id'], $tripId, (int) $user['id'], (float) $latitude, (float) $longitude);
        if (!$updated) {
            json_response(['error' => 'Active trip not found for this driver'], 404);
        }
        json_response(['message' => 'Location updated']);
    }
}
