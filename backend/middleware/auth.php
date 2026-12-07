<?php
declare(strict_types=1);

function start_auth_session(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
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
    return isset($_SESSION['user']) && is_array($_SESSION['user']) ? $_SESSION['user'] : null;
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
    return $user;
}
