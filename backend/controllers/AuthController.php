<?php
declare(strict_types=1);

final class AuthController
{
    public function __construct(private PDO $db) {}

    public function login(array $data): never
    {
        $adminId = trim((string) ($data['admin_id'] ?? ''));
        $password = (string) ($data['password'] ?? '');
        if (preg_match('/^[A-Za-z0-9._@+-]{3,60}$/', $adminId) !== 1 || $password === '' || strlen($password) > 1024) {
            json_response(['error' => 'A valid Admin ID and password are required'], 422);
        }

        $admins = new Admin($this->db);
        $attemptKey = hash('sha256', strtolower($adminId) . '|' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
        if ($admins->isRateLimited($attemptKey)) {
            json_response(['error' => 'Too many failed sign-in attempts. Try again in 15 minutes.'], 429);
        }
        $admin = $admins->findForLogin($adminId);
        if ($admin === null || !password_verify($password, $admin['password_hash'])) {
            $admins->recordFailedLogin($attemptKey);
            json_response(['error' => 'Invalid Admin ID or password'], 401);
        }
        $admins->clearFailedLogins($attemptKey);

        start_auth_session();
        session_regenerate_id(true);
        unset($admin['password_hash']);
        $_SESSION['user'] = $admin;
        $_SESSION['authenticated_at'] = time();
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        json_response(['user' => $_SESSION['user'], 'csrf_token' => $_SESSION['csrf_token']]);
    }

    public function logout(): never
    {
        start_auth_session();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
        json_response(['message' => 'Logged out']);
    }
}
