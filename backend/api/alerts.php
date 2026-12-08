<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Alert.php';
require_once __DIR__ . '/../controllers/AlertController.php';

api_run(static function (): void {
    $user = require_auth();
    $controller = new AlertController(Database::connection());
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'GET') {
        require_roles('ADMIN', 'USER', 'DRIVER');
        $controller->index($user);
    }
    if ($method === 'POST') {
        require_roles('ADMIN', 'DRIVER');
        $controller->create($user, request_data());
    }
    json_response(['error' => 'Method not allowed'], 405);
});
