<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Driver.php';

api_run(static function (): void {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $admin = require_roles('ADMIN');
    $drivers = new Driver(Database::connection());
    $organizationId = (int) $admin['organization_id'];
    if ($method === 'GET') {
        json_response(['data' => $drivers->listForOrganization($organizationId)]);
    }
    if (!in_array($method, ['POST', 'PUT', 'DELETE'], true)) {
        json_response(['error' => 'Method not allowed'], 405);
    }
    $accountId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($method !== 'POST' && $accountId === false) json_response(['error' => 'A driver account is required'], 400);
    if ($method === 'DELETE') {
        if (!$drivers->delete($organizationId, $accountId)) json_response(['error' => 'Driver not found'], 404);
        json_response(['message' => 'Driver deleted']);
    }

    $data = request_data();
    $driverId = is_string($data['driver_id'] ?? null) ? trim($data['driver_id']) : '';
    $name = is_string($data['driver_name'] ?? null) ? trim($data['driver_name']) : '';
    $phone = is_string($data['phone_number'] ?? null) ? trim($data['phone_number']) : '';
    $password = $data['password'] ?? null;
    if (preg_match('/^[A-Za-z0-9._@+-]{3,60}$/', $driverId) !== 1) {
        json_response(['error' => 'Enter a Driver ID with 3–60 letters, numbers or . _ @ + -'], 422);
    }
    if (preg_match('/^[^\p{Cc}]{1,120}$/u', $name) !== 1) json_response(['error' => 'Enter a driver name of up to 120 characters'], 422);
    if (preg_match('/^\+?[0-9 ()\-.]{7,32}$/', $phone) !== 1 || preg_match('/^[0-9]{7,15}$/', preg_replace('/[^0-9]/', '', $phone)) !== 1) {
        json_response(['error' => 'Enter a valid phone number with 7–15 digits'], 422);
    }
    $keepPassword = $method === 'PUT' && ($password === null || $password === '');
    if (!$keepPassword && (!is_string($password) || strlen($password) < 12 || strlen($password) > 72 || str_contains($password, "\0"))) {
        json_response(['error' => 'Enter a password that is 12–72 bytes long'], 422);
    }
    try {
        $hash = $keepPassword ? null : password_hash($password, PASSWORD_DEFAULT);
        if ($method === 'PUT') {
            if (!$drivers->update($organizationId, $accountId, $driverId, $name, $phone, $hash)) json_response(['error' => 'Driver not found'], 404);
            json_response(['id' => $accountId]);
        }
        $id = $drivers->create($organizationId, $driverId, $name, $phone, $hash);
    } catch (PDOException $error) {
        if ((int) ($error->errorInfo[1] ?? 0) === 1062) {
            json_response(['error' => 'This Driver ID is already in use'], 409);
        }
        throw $error;
    }
    json_response(['id' => $id], 201);
});
