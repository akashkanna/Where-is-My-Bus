<?php
declare(strict_types=1);

final class Stop
{
    public function __construct(private PDO $db) {}

    public function listForOrganization(int $organizationId): array
    {
        $statement = $this->db->prepare('SELECT id, name, latitude, longitude FROM stops WHERE organization_id = :organization_id ORDER BY name');
        $statement->execute(['organization_id' => $organizationId]);
        return $statement->fetchAll();
    }
}
