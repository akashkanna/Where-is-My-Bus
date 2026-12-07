<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Organization.php';
require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../controllers/AuthController.php';

api_run(static function (): void {
    $controller = new AuthController(Database::connection());
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $data = request_data();
    if ($method === 'POST' && ($_GET['action'] ?? '') === 'verify-organization') {
        $controller->verifyOrganization($data);
    }
    if ($method === 'POST' && ($_GET['action'] ?? '') === 'login') {
        $controller->login($data);
    }
    if ($method === 'POST' && ($_GET['action'] ?? '') === 'logout') {
        require_auth();
        $controller->logout();
    }
    if ($method === 'GET' && ($_GET['action'] ?? '') === 'me') {
        json_response(['user' => require_auth()]);
    }
    json_response(['error' => 'Unknown action or method'], 404);
});
