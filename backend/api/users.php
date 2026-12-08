<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

api_run(static function (): void {
    $account = require_auth();
    $db = Database::connection();
    $organizationId = (int) $account['organization_id'];
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        require_roles('ADMIN');
        $statement = $db->prepare('SELECT p.id, p.full_name AS name, p.mobile, b.bus_number AS bus FROM user_profiles p LEFT JOIN buses b ON b.id = p.bus_id AND b.organization_id = p.organization_id WHERE p.organization_id = :organization_id ORDER BY p.full_name');
        $statement->execute(['organization_id' => $organizationId]);
        json_response(['data' => $statement->fetchAll()]);
    }

    if ($method === 'POST') {
        require_roles('ADMIN');
        $data = request_data();
        $name = trim((string) ($data['name'] ?? ''));
        $mobile = trim((string) ($data['mobile'] ?? ''));
        $busNumber = trim((string) ($data['bus'] ?? ''));
        if ($name === '' || preg_match('/^.{1,160}$/us', $name) !== 1 || !preg_match('/^\+?[0-9][0-9 ()-]{6,22}$/', $mobile) || $busNumber === '') {
            json_response(['error' => 'A valid name, mobile number, and bus are required'], 422);
        }
        $busQuery = $db->prepare('SELECT id FROM buses WHERE organization_id = :organization_id AND bus_number = :bus_number LIMIT 1');
        $busQuery->execute(['organization_id' => $organizationId, 'bus_number' => $busNumber]);
        $busId = $busQuery->fetchColumn();
        if ($busId === false) {
            json_response(['error' => 'Assigned bus was not found in this organization'], 422);
        }
        $insert = $db->prepare('INSERT INTO user_profiles (organization_id, bus_id, full_name, mobile) VALUES (:organization_id, :bus_id, :full_name, :mobile)');
        $insert->execute(['organization_id' => $organizationId, 'bus_id' => $busId, 'full_name' => $name, 'mobile' => $mobile]);
        json_response(['data' => ['id' => (int) $db->lastInsertId(), 'name' => $name, 'mobile' => $mobile, 'bus' => $busNumber]], 201);
    }

    json_response(['error' => 'Method not allowed'], 405);
});
