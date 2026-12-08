<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

api_run(static function (): void {
    $user = require_auth();
    $db = Database::connection();
    $organizationId = (int) $user['organization_id'];
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        require_roles('ADMIN', 'USER');
        $statement = $db->prepare('SELECT o.name, COALESCE(s.refresh_interval_seconds, 15) AS refresh, COALESCE(s.announcements_enabled, 1) AS alerts FROM organizations o LEFT JOIN organization_settings s ON s.organization_id = o.id WHERE o.id = :organization_id LIMIT 1');
        $statement->execute(['organization_id' => $organizationId]);
        $settings = $statement->fetch();
        if ($settings === false) {
            json_response(['error' => 'Organization not found'], 404);
        }
        $settings['refresh'] = (int) $settings['refresh'];
        $settings['alerts'] = (bool) $settings['alerts'];
        json_response(['data' => $settings]);
    }

    if ($method === 'PUT') {
        require_roles('ADMIN');
        $data = request_data();
        $name = trim((string) ($data['name'] ?? ''));
        $refresh = filter_var($data['refresh'] ?? null, FILTER_VALIDATE_INT);
        $alerts = filter_var($data['alerts'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($name === '' || preg_match('/^.{1,160}$/us', $name) !== 1 || $refresh === false || $refresh < 1 || $refresh > 3600 || $alerts === null) {
            json_response(['error' => 'Valid organization name, refresh interval (1–3600), and alerts flag are required'], 422);
        }
        $db->beginTransaction();
        try {
            $organization = $db->prepare('UPDATE organizations SET name = :name WHERE id = :organization_id');
            $organization->execute(['name' => $name, 'organization_id' => $organizationId]);
            $upsert = $db->prepare('INSERT INTO organization_settings (organization_id, organization_name, refresh_interval_seconds, announcements_enabled) VALUES (:organization_id, :name, :refresh, :alerts) ON DUPLICATE KEY UPDATE organization_name = VALUES(organization_name), refresh_interval_seconds = VALUES(refresh_interval_seconds), announcements_enabled = VALUES(announcements_enabled)');
            $upsert->execute(['organization_id' => $organizationId, 'name' => $name, 'refresh' => $refresh, 'alerts' => (int) $alerts]);
            $db->commit();
        } catch (Throwable $exception) {
            $db->rollBack();
            throw $exception;
        }
        json_response(['data' => ['name' => $name, 'refresh' => $refresh, 'alerts' => $alerts]]);
    }

    json_response(['error' => 'Method not allowed'], 405);
});
