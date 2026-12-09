<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Admin.php';
require_once __DIR__ . '/../models/Driver.php';
require_once __DIR__ . '/../models/LoginAttempts.php';
require_once __DIR__ . '/../controllers/AuthController.php';

api_run(static function (): void {
    $controller = new AuthController(Database::connection());
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = $_GET['action'] ?? '';
    if ($method === 'POST' && ($action === 'login' || $action === 'driver-login')) {
        $controller->login(request_data(), $action === 'driver-login');
    }
    if ($method === 'POST' && $action === 'logout') {
        $user = require_roles('ADMIN', 'DRIVER');
        $db = Database::connection();
        if ($user['role'] === 'DRIVER' && (new Driver($db))->sessionIsCurrent($user)) {
            $db->prepare('DELETE FROM bus_live_trips WHERE driver_account_id = ?')->execute([$user['id']]);
        }
        $controller->logout();
    }
    if ($method === 'GET' && $action === 'me') {
        $user = current_user();
        if (($user['role'] ?? '') === 'DRIVER' && !(new Driver(Database::connection()))->sessionIsCurrent($user)) {
            $user = null;
        }
        if ($user === null) {
            json_response(['user' => null, 'csrf_token' => '']);
        }
        if (!in_array($user['role'] ?? '', ['ADMIN', 'DRIVER'], true)) {
            json_response(['error' => 'Insufficient permissions'], 403);
        }
        json_response(['user' => $user, 'csrf_token' => $_SESSION['csrf_token']]);
    }
    json_response(['error' => 'Unknown action or method'], 404);
});
