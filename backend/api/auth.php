<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Admin.php';
require_once __DIR__ . '/../controllers/AuthController.php';

api_run(static function (): void {
    $controller = new AuthController(Database::connection());
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $data = request_data();
    if ($method === 'POST' && ($_GET['action'] ?? '') === 'login') {
        $controller->login($data);
    }
    if ($method === 'POST' && ($_GET['action'] ?? '') === 'logout') {
        require_roles('ADMIN');
        $controller->logout();
    }
    if ($method === 'GET' && ($_GET['action'] ?? '') === 'me') {
        $user = current_user();
        if ($user === null) {
            json_response(['user' => null, 'csrf_token' => '']);
        }
        if (($user['role'] ?? '') !== 'ADMIN') {
            json_response(['error' => 'Insufficient permissions'], 403);
        }
        json_response(['user' => $user, 'csrf_token' => $_SESSION['csrf_token']]);
    }
    json_response(['error' => 'Unknown action or method'], 404);
});
