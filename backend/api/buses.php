<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../models/Bus.php';
require_once __DIR__ . '/../controllers/BusController.php';

api_run(static function (): void {
    $db = Database::connection();
    $user = request_organization($db);
    $controller = new BusController($db);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $busId = isset($_GET['id']) ? filter_var($_GET['id'], FILTER_VALIDATE_INT) : null;
    if (isset($_GET['id']) && $busId === false) {
        json_response(['error' => 'Invalid bus id'], 400);
    }
    if ($method === 'GET') {
        if (isset($_GET['registration_number'])) {
            $registrationNumber = is_string($_GET['registration_number']) ? trim($_GET['registration_number']) : '';
            if ($busId !== null || isset($_GET['number']) || $registrationNumber === '' || strlen($registrationNumber) > 40) {
                json_response(['error' => 'Invalid bus registration lookup'], 400);
            }
            $controller->showByRegistrationNumber($user, $registrationNumber);
        }
        if (isset($_GET['number'])) {
            $number = is_string($_GET['number']) ? trim($_GET['number']) : '';
            if ($busId !== null || $number === '' || strlen($number) > 40) {
                json_response(['error' => 'Invalid bus number lookup'], 400);
            }
            $controller->show($user, $number);
        }
        if ($busId !== null) {
            $controller->show($user, $busId);
        }
        $controller->index($user);
    }
    if ($method === 'POST') {
        require_roles('ADMIN');
        $controller->create($user, request_data());
    }
    if ($method === 'PUT' && $busId !== null) {
        require_roles('ADMIN');
        $controller->update($user, $busId, request_data());
    }
    if ($method === 'DELETE' && $busId !== null) {
        require_roles('ADMIN');
        $controller->delete($user, $busId);
    }
    json_response(['error' => 'Method not allowed'], 405);
});
