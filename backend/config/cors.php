<?php
declare(strict_types=1);

$allowedOrigin = getenv('FRONTEND_ORIGIN') ?: 'http://127.0.0.1:5173';
$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';

header('Content-Type: application/json; charset=utf-8');
header('Vary: Origin');
if ($requestOrigin !== '' && hash_equals($allowedOrigin, $requestOrigin)) {
    header('Access-Control-Allow-Origin: ' . $requestOrigin);
    header('Access-Control-Allow-Credentials: true');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-CSRF-Token');
header('Access-Control-Max-Age: 86400');
header('X-Content-Type-Options: nosniff');

function json_response(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

function request_data(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }

    try {
        $data = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        json_response(['error' => 'Request body must be valid JSON'], 400);
    }

    if (!is_array($data)) {
        json_response(['error' => 'Request body must be a JSON object'], 400);
    }
    return $data;
}

function api_run(callable $handler): never
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }

    try {
        $handler();
    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            json_response(['error' => 'The requested change conflicts with existing records'], 409);
        }
        error_log((string) $exception);
        json_response(['error' => 'Database operation failed. Check the backend database connection and schema.'], 500);
    } catch (DomainException $exception) {
        json_response(['error' => $exception->getMessage()], 422);
    } catch (Throwable $exception) {
        error_log((string) $exception);
        json_response(['error' => 'Internal server error'], 500);
    }
    json_response(['error' => 'No response produced'], 500);
}
