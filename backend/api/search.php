<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Route.php';

api_run(static function (): void {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
        json_response(['error' => 'Method not allowed'], 405);
    }
    $fromId = filter_var($_GET['from'] ?? null, FILTER_VALIDATE_INT);
    $toId = filter_var($_GET['to'] ?? null, FILTER_VALIDATE_INT);
    if ($fromId === false || $toId === false || $fromId < 1 || $toId < 1) {
        json_response(['error' => 'Valid from and to stop IDs are required'], 422);
    }
    if ($fromId === $toId) {
        json_response(['error' => 'Starting point and destination must be different'], 422);
    }

    $db = Database::connection();
    $user = request_organization($db);
    $statement = $db->prepare('SELECT r.id AS route_id, r.name AS route_name, b.id AS bus_id, b.bus_number, b.bus_name, b.bus_type, b.registration_number, b.status, source.stop_order AS start_order, destination.stop_order AS end_order FROM route_stops source JOIN route_stops destination ON destination.route_id = source.route_id AND destination.organization_id = source.organization_id JOIN routes r ON r.id = source.route_id AND r.organization_id = source.organization_id JOIN buses b ON b.route_id = r.id AND b.organization_id = r.organization_id WHERE source.organization_id = :organization_id AND source.stop_id = :from_id AND destination.stop_id = :to_id AND destination.stop_order > source.stop_order AND b.status = \'ACTIVE\' ORDER BY r.name, b.bus_number');
    $statement->execute([
        'organization_id' => (int) $user['organization_id'],
        'from_id' => $fromId,
        'to_id' => $toId,
    ]);

    $routeModel = new Route($db);
    $results = [];
    foreach ($statement->fetchAll() as $match) {
        $route = $routeModel->findWithStops((int) $user['organization_id'], (int) $match['route_id']);
        if ($route === null) {
            continue;
        }
        $route['stops'] = array_values(array_filter(
            $route['stops'],
            static fn (array $stop): bool => (int) $stop['stop_order'] >= (int) $match['start_order']
                && (int) $stop['stop_order'] <= (int) $match['end_order']
        ));
        $results[] = [
            'bus' => [
                'id' => (int) $match['bus_id'],
                'bus_number' => $match['bus_number'],
                'bus_name' => $match['bus_name'],
                'bus_type' => $match['bus_type'],
                'registration_number' => $match['registration_number'],
                'status' => $match['status'],
            ],
            'route' => [
                'id' => (int) $match['route_id'],
                'name' => $match['route_name'],
                'stops' => $route['stops'],
            ],
        ];
    }
    json_response(['data' => $results]);
});
