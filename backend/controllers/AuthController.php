<?php
declare(strict_types=1);

final class AuthController
{
    public function __construct(private PDO $db) {}

    public function login(array $data, bool $driverLogin): never
    {
        $idField = $driverLogin ? 'driver_id' : 'admin_id';
        $idLabel = $driverLogin ? 'Driver ID' : 'Admin ID';
        $loginId = is_string($data[$idField] ?? null) ? trim($data[$idField]) : '';
        $password = $data['password'] ?? null;
        if (preg_match('/^[A-Za-z0-9._@+-]{3,60}$/', $loginId) !== 1 || !is_string($password)
            || $password === '' || strlen($password) > ($driverLogin ? 72 : 1024) || str_contains($password, "\0")) {
            json_response(['error' => "A valid {$idLabel} and password are required"], 422);
        }

        $attempts = new LoginAttempts($this->db);
        $attemptKey = hash('sha256', ($driverLogin ? 'driver|' : '') . strtolower($loginId) . '|' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
        if ($attempts->isRateLimited($attemptKey)) {
            json_response(['error' => 'Too many failed sign-in attempts. Try again in 15 minutes.'], 429);
        }
        $user = $driverLogin ? (new Driver($this->db))->findForLogin($loginId) : (new Admin($this->db))->findForLogin($loginId);
        if ($user === null || !password_verify($password, $user['password_hash'])) {
            $attempts->recordFailedLogin($attemptKey);
            json_response(['error' => "Invalid {$idLabel} or password"], 401);
        }
        $attempts->clearFailedLogins($attemptKey);

        start_auth_session();
        session_regenerate_id(true);
        $_SESSION = [];
        if ($driverLogin) $_SESSION['driver_credential'] = hash('sha256', $user['password_hash']);
        unset($user['password_hash']);
        $user['id'] = (int) $user['id'];
        $user['organization_id'] = (int) $user['organization_id'];
        $_SESSION['user'] = $user;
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
