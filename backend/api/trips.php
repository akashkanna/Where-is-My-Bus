<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Trip.php';
require_once __DIR__ . '/../controllers/TripController.php';

api_run(static function (): void {
    $user = require_auth();
    $controller = new TripController(Database::connection());
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'GET' && ($_GET['action'] ?? '') === 'assigned') {
        require_roles('DRIVER');
        $shift = strtoupper((string) ($_GET['shift'] ?? 'MORNING'));
        if (!in_array($shift, ['MORNING', 'EVENING'], true)) {
            json_response(['error' => 'shift must be morning or evening'], 422);
        }
        $controller->assigned($user, $shift);
    }
    if ($method === 'GET' && ($_GET['action'] ?? 'active') === 'active') {
        require_roles('ADMIN', 'USER');
        $shift = strtoupper((string) ($_GET['shift'] ?? 'MORNING'));
        if (!in_array($shift, ['MORNING', 'EVENING'], true)) {
            json_response(['error' => 'shift must be morning or evening'], 422);
        }
        $controller->active($user, $shift);
    }
    if ($method === 'POST' && ($_GET['action'] ?? '') === 'location') {
        require_roles('DRIVER');
        $controller->location($user, request_data());
    }
    if ($method === 'POST' && in_array($_GET['action'] ?? '', ['start', 'end'], true)) {
        require_roles('DRIVER');
        $controller->transition($user, request_data() + ['action' => $_GET['action']]);
    }
    json_response(['error' => 'Unknown action or method'], 404);
});
