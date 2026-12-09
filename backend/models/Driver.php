<?php
declare(strict_types=1);

final class Driver
{
    public function __construct(private PDO $db) {}

    public function findForLogin(string $driverId): ?array
    {
        $statement = $this->db->prepare("SELECT d.id, d.organization_id, d.driver_id, d.driver_name, d.password_hash, o.name AS organization_name, 'DRIVER' AS role
            FROM driver_accounts d JOIN organizations o ON o.id = d.organization_id
            WHERE d.driver_id = :driver_id AND d.is_active = 1 AND o.is_active = 1 LIMIT 1");
        $statement->execute(['driver_id' => $driverId]);
        return $statement->fetch() ?: null;
    }

    public function listForOrganization(int $organizationId): array
    {
        $statement = $this->db->prepare('SELECT id, driver_id, driver_name, phone_number FROM driver_accounts
            WHERE organization_id = :organization_id ORDER BY driver_id');
        $statement->execute(['organization_id' => $organizationId]);
        return $statement->fetchAll();
    }

    public function create(int $organizationId, string $driverId, string $name, string $phone, string $passwordHash): int
    {
        $statement = $this->db->prepare('INSERT INTO driver_accounts (organization_id, driver_id, driver_name, phone_number, password_hash)
            VALUES (?, ?, ?, ?, ?)');
        $statement->execute([$organizationId, $driverId, $name, $phone, $passwordHash]);
        return (int) $this->db->lastInsertId();
    }

    public function update(int $organizationId, int $id, string $driverId, string $name, string $phone, ?string $passwordHash): bool
    {
        $this->db->beginTransaction();
        try {
            $account = $this->db->prepare('SELECT driver_id FROM driver_accounts WHERE id = ? AND organization_id = ? FOR UPDATE');
            $account->execute([$id, $organizationId]);
            $current = $account->fetch();
            if (!$current) {
                $this->db->rollBack();
                return false;
            }
            $this->db->prepare('UPDATE driver_accounts SET driver_id = ?, driver_name = ?, phone_number = ?, password_hash = COALESCE(?, password_hash)
                WHERE id = ? AND organization_id = ?')->execute([$driverId, $name, $phone, $passwordHash, $id, $organizationId]);
            if (strcasecmp($current['driver_id'], $driverId) !== 0 || $passwordHash !== null) {
                $this->db->prepare('DELETE FROM bus_live_trips WHERE driver_account_id = ?')->execute([$id]);
            }
            $this->db->commit();
            return true;
        } catch (Throwable $error) {
            $this->db->rollBack();
            throw $error;
        }
    }

    public function delete(int $organizationId, int $id): bool
    {
        $statement = $this->db->prepare('DELETE FROM driver_accounts WHERE id = ? AND organization_id = ?');
        $statement->execute([$id, $organizationId]);
        return $statement->rowCount() === 1;
    }

    public function sessionIsCurrent(array $user): bool
    {
        $account = $this->findForLogin($user['driver_id']);
        return $account && (int) $account['id'] === (int) $user['id']
            && hash_equals(hash('sha256', $account['password_hash']), $_SESSION['driver_credential'] ?? '');
    }

    public function availableBuses(int $organizationId, int $accountId): array
    {
        $statement = $this->db->prepare('SELECT b.id, b.bus_number, b.bus_name, b.bus_type, b.status, b.route_id, r.name AS route_name
            FROM buses b JOIN routes r ON r.id = b.route_id AND r.organization_id = b.organization_id
            LEFT JOIN bus_live_trips t ON t.bus_id = b.id AND t.route_id = b.route_id
            WHERE b.organization_id = ? AND b.status = \'ACTIVE\' AND r.is_active = 1
              AND (t.driver_account_id = ? OR (SELECT COUNT(*) FROM route_stops rs WHERE rs.route_id = r.id AND rs.organization_id = b.organization_id) >= 2)
              AND (t.bus_id IS NULL OR t.driver_account_id = ?)
            ORDER BY b.bus_number');
        $statement->execute([$organizationId, $accountId, $accountId]);
        return $statement->fetchAll();
    }
}
