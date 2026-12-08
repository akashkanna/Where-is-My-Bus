<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Route.php';
require_once __DIR__ . '/../controllers/RouteController.php';

api_run(static function (): void {
    $db = Database::connection();
    $user = request_organization($db);
    $controller = new RouteController($db);
    $routeId = isset($_GET['id']) ? filter_var($_GET['id'], FILTER_VALIDATE_INT) : null;
    if (isset($_GET['id']) && $routeId === false) {
        json_response(['error' => 'Invalid route id'], 400);
    }
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'GET' && $routeId !== null) {
        $controller->show($user, $routeId);
    }
    if ($method === 'GET') {
        $controller->index($user);
    }
    if ($method === 'POST') {
        require_roles('ADMIN');
        $controller->save($user, request_data());
    }
    if ($method === 'PUT' && $routeId !== null) {
        require_roles('ADMIN');
        $controller->save($user, request_data(), $routeId);
    }
    if ($method === 'DELETE' && $routeId !== null) {
        require_roles('ADMIN');
        $controller->delete($user, $routeId);
    }
    json_response(['error' => 'Method not allowed'], 405);
});
