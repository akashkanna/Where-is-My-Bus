<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

$organizationCode = trim((string) (getenv('ADMIN_ORGANIZATION_CODE') ?: ''));
$adminId = trim((string) (getenv('ADMIN_ID') ?: ''));
$password = (string) (getenv('ADMIN_PASSWORD') ?: '');

if ($organizationCode === '' || preg_match('/^[A-Za-z0-9._@+-]{3,60}$/', $adminId) !== 1 || strlen($password) < 12 || strlen($password) > 1024) {
    fwrite(STDERR, "Set ADMIN_ORGANIZATION_CODE, ADMIN_ID, and ADMIN_PASSWORD (at least 12 characters).\n");
    exit(2);
}

$db = Database::connection();
$organizationQuery = $db->prepare('SELECT id FROM organizations WHERE code = :code AND is_active = 1 LIMIT 1');
$organizationQuery->execute(['code' => $organizationCode]);
$organizationId = $organizationQuery->fetchColumn();
if ($organizationId === false) {
    fwrite(STDERR, "No active organization matches ADMIN_ORGANIZATION_CODE.\n");
    exit(1);
}

$passwordHash = password_hash($password, PASSWORD_DEFAULT);
$statement = $db->prepare('INSERT INTO admins (organization_id, admin_id, password_hash) VALUES (:organization_id, :admin_id, :password_hash) ON DUPLICATE KEY UPDATE organization_id = VALUES(organization_id), password_hash = VALUES(password_hash), is_active = 1');
$statement->execute([
    'organization_id' => (int) $organizationId,
    'admin_id' => $adminId,
    'password_hash' => $passwordHash,
]);

fwrite(STDOUT, "Administrator credentials saved for {$adminId}.\n");
