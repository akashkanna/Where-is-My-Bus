<?php
declare(strict_types=1);

final class Alert
{
    public function __construct(private PDO $db) {}

    public function listActive(int $organizationId): array
    {
        $statement = $this->db->prepare('SELECT id, route_id, bus_id, alert_type, title, message, starts_at, expires_at FROM alerts WHERE organization_id = :organization_id AND starts_at <= CURRENT_TIMESTAMP AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP) ORDER BY starts_at DESC');
        $statement->execute(['organization_id' => $organizationId]);
        return $statement->fetchAll();
    }

    public function create(int $organizationId, int $createdBy, array $data): int
    {
        $statement = $this->db->prepare('INSERT INTO alerts (organization_id, route_id, bus_id, created_by, alert_type, title, message, expires_at) VALUES (:organization_id, :route_id, :bus_id, :created_by, :alert_type, :title, :message, :expires_at)');
        $statement->execute([
            'organization_id' => $organizationId,
            'route_id' => $data['route_id'] ?? null,
            'bus_id' => $data['bus_id'] ?? null,
            'created_by' => $createdBy,
            'alert_type' => $data['alert_type'],
            'title' => $data['title'],
            'message' => $data['message'],
            'expires_at' => $data['expires_at'] ?? null,
        ]);
        return (int) $this->db->lastInsertId();
    }
}
