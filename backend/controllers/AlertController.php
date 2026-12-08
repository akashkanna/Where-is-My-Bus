<?php
declare(strict_types=1);

final class AlertController
{
    public function __construct(private PDO $db) {}

    public function index(array $user): never
    {
        json_response(['data' => (new Alert($this->db))->listActive((int) $user['organization_id'])]);
    }

    public function create(array $user, array $data): never
    {
        $types = ['DELAY', 'BREAKDOWN', 'ARRIVAL', 'INFO'];
        $type = strtoupper((string) ($data['alert_type'] ?? ''));
        $title = trim((string) ($data['title'] ?? ''));
        $message = trim((string) ($data['message'] ?? ''));
        if (!in_array($type, $types, true) || $title === '' || $message === '') {
            json_response(['error' => 'Valid alert_type, title, and message are required'], 422);
        }
        if (($user['role'] ?? '') === 'DRIVER') {
            $busId = filter_var($data['bus_id'] ?? null, FILTER_VALIDATE_INT);
            if ($busId === false || $busId === null) {
                json_response(['error' => 'A valid assigned bus_id is required for driver alerts'], 422);
            }
            $assignedBus = $this->db->prepare('SELECT 1 FROM buses WHERE id = :bus_id AND organization_id = :organization_id AND driver_user_id = :driver_id LIMIT 1');
            $assignedBus->execute(['bus_id' => $busId, 'organization_id' => (int) $user['organization_id'], 'driver_id' => (int) $user['id']]);
            if (!$assignedBus->fetchColumn()) {
                json_response(['error' => 'Drivers may only publish alerts for their assigned bus'], 403);
            }
            $data['bus_id'] = $busId;
        }
        $id = (new Alert($this->db))->create((int) $user['organization_id'], (int) $user['id'], $data + [
            'alert_type' => $type, 'title' => $title, 'message' => $message,
        ]);
        json_response(['id' => $id], 201);
    }
}
