<?php
declare(strict_types=1);

final class Organization
{
    public function __construct(private PDO $db) {}

    public function findActiveByCode(string $code): ?array
    {
        $statement = $this->db->prepare('SELECT id, name, code FROM organizations WHERE code = :code AND is_active = 1 LIMIT 1');
        $statement->execute(['code' => $code]);
        return $statement->fetch() ?: null;
    }
}
