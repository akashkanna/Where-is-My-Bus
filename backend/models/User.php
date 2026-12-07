<?php
declare(strict_types=1);

final class User
{
    public function __construct(private PDO $db) {}

    public function findForLogin(int $organizationId, string $mobile): ?array
    {
        $statement = $this->db->prepare('SELECT id, organization_id, full_name, mobile, password_hash, role FROM users WHERE organization_id = :organization_id AND mobile = :mobile AND is_active = 1 LIMIT 1');
        $statement->execute(['organization_id' => $organizationId, 'mobile' => $mobile]);
        return $statement->fetch() ?: null;
    }
}
