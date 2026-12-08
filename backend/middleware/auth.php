<?php
declare(strict_types=1);

function start_auth_session(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        session_set_cookie_params([
            'httponly' => true,
            'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function current_user(): ?array
{
    start_auth_session();
    if (!isset($_SESSION['user'], $_SESSION['authenticated_at']) || !is_array($_SESSION['user'])) {
        return null;
    }
    if (time() - (int) $_SESSION['authenticated_at'] > 28800) {
        $_SESSION = [];
        session_destroy();
        return null;
    }
    return $_SESSION['user'];
}

function require_auth(): array
{
    $user = current_user();
    if ($user === null) {
        json_response(['error' => 'Authentication required'], 401);
    }
    return $user;
}

function require_roles(string ...$roles): array
{
    $user = require_auth();
    if (!in_array($user['role'] ?? '', $roles, true)) {
        json_response(['error' => 'Insufficient permissions'], 403);
    }
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD', 'OPTIONS'], true)) {
        $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        $expected = $_SESSION['csrf_token'] ?? '';
        if (!is_string($expected) || $expected === '' || !is_string($provided) || !hash_equals($expected, $provided)) {
            json_response(['error' => 'Invalid or missing CSRF token'], 403);
        }
    }
    return $user;
}

function request_organization(PDO $db): array
{
    $user = current_user();
    if ($user !== null && ($user['role'] ?? '') === 'ADMIN') {
        return $user;
    }

    $code = trim((string) (getenv('PUBLIC_ORGANIZATION_CODE') ?: ''));
    if ($code !== '') {
        $statement = $db->prepare('SELECT id, name FROM organizations WHERE code = :code AND is_active = 1 LIMIT 1');
        $statement->execute(['code' => $code]);
        $organization = $statement->fetch();
        if ($organization === false) {
            json_response(['error' => 'The configured public organization is unavailable'], 503);
        }
    } else {
        $statement = $db->query('SELECT id, name FROM organizations WHERE is_active = 1 ORDER BY id LIMIT 2');
        $organizations = $statement->fetchAll();
        if (count($organizations) !== 1) {
            json_response(['error' => 'Configure PUBLIC_ORGANIZATION_CODE when zero or multiple organizations are active'], 503);
        }
        $organization = $organizations[0];
    }

    return [
        'organization_id' => (int) $organization['id'],
        'organization_name' => $organization['name'],
        'role' => 'PUBLIC',
    ];
}
