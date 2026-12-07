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
        $id = (new Alert($this->db))->create((int) $user['organization_id'], (int) $user['id'], $data + [
            'alert_type' => $type, 'title' => $title, 'message' => $message,
        ]);
        json_response(['id' => $id], 201);
    }
}
