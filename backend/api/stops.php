<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Stop.php';
require_once __DIR__ . '/../controllers/StopController.php';

api_run(static function (): void {
    $db = Database::connection();
    $user = request_organization($db);
    $controller = new StopController($db);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $stopId = isset($_GET['id']) ? filter_var($_GET['id'], FILTER_VALIDATE_INT) : null;
    if (isset($_GET['id']) && ($stopId === false || $stopId < 1)) {
        json_response(['error' => 'Invalid stop id'], 400);
    }
    if ($method === 'GET') {
        $controller->index($user);
    }
    if ($method === 'POST' && $stopId === null) {
        require_roles('ADMIN');
        $controller->create($user, request_data());
    }
    if ($method === 'PUT' && $stopId !== null) {
        require_roles('ADMIN');
        $controller->update($user, $stopId, request_data());
    }
    if ($method === 'DELETE' && $stopId !== null) {
        require_roles('ADMIN');
        $controller->delete($user, $stopId);
    }
    json_response(['error' => 'Method not allowed'], 405);
});
