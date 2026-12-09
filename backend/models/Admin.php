<?php
declare(strict_types=1);

final class Admin
{
    public function __construct(private PDO $db) {}

    public function findForLogin(string $adminId): ?array
    {
        $statement = $this->db->prepare('SELECT a.id, a.organization_id, a.admin_id, a.password_hash, o.name AS organization_name, \'ADMIN\' AS role FROM admins a JOIN organizations o ON o.id = a.organization_id WHERE a.admin_id = :admin_id AND a.is_active = 1 AND o.is_active = 1 LIMIT 1');
        $statement->execute(['admin_id' => $adminId]);
        $admin = $statement->fetch();
        if ($admin === false) {
            return null;
        }
        $admin['id'] = (int) $admin['id'];
        $admin['organization_id'] = (int) $admin['organization_id'];
        return $admin;
    }
}
