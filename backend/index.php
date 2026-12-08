<?php
declare(strict_types=1);

require_once __DIR__ . '/config/cors.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_response(['error' => 'Method not allowed'], 405);
}

json_response([
    'name' => 'Bus Tracker API',
    'status' => 'ok',
    'version' => '1.0.0',
    'endpoints' => ['/api/auth.php', '/api/buses.php', '/api/routes.php', '/api/stops.php', '/api/search.php'],
]);
