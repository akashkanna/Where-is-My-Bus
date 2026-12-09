<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Driver.php';
require_once __DIR__ . '/../models/Route.php';
require_once __DIR__ . '/../models/LiveTrip.php';

api_run(static function (): void {
    $db = Database::connection();
    $trips = new LiveTrip($db);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = $_GET['action'] ?? '';
    if ($method === 'GET' && $action === '') {
        $public = request_organization($db);
        header('Cache-Control: no-store');
        json_response(['data' => $trips->publicList((int) $public['organization_id'])]);
    }

    $driver = require_roles('DRIVER');
    $drivers = new Driver($db);
    if (!$drivers->sessionIsCurrent($driver)) json_response(['error' => 'This driver account is unavailable. Sign in again.'], 401);
    $id = (int) $driver['id'];
    $organizationId = (int) $driver['organization_id'];
    if ($method === 'GET' && $action === 'mine') {
        $trip = $trips->forDriver($id);
        $busId = $trip['bus_id'] ?? filter_var($_GET['bus_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $buses = $drivers->availableBuses($organizationId, $id);
        $bus = null;
        foreach ($buses as $candidate) {
            if ((int) $candidate['id'] === $busId) {
                $bus = $candidate;
                break;
            }
        }
        if (isset($_GET['bus_id']) && $bus === null && !$trip) json_response(['error' => 'This bus is no longer available. Choose another bus.'], 409);
        $route = $bus ? (new Route($db))->findWithStops($organizationId, (int) $bus['route_id']) : null;
        header('Cache-Control: no-store');
        json_response(['data' => ['buses' => $buses, 'bus' => $bus, 'route' => $route, 'trip' => $trip]]);
    }
    if ($method !== 'POST' || !in_array($action, ['start', 'location', 'progress', 'alert', 'end'], true)) {
        json_response(['error' => 'Unknown action or method'], 404);
    }
    try {
        json_response(['data' => $trips->write($driver, $action, request_data())]);
    } catch (PDOException $error) {
        if ($action === 'start' && (int) ($error->errorInfo[1] ?? 0) === 1062) {
            json_response(['error' => 'This bus already has a live trip'], 409);
        }
        throw $error;
    }
});
