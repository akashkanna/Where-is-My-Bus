<?php
declare(strict_types=1);

final class AuthController
{
    public function __construct(private PDO $db) {}

    public function verifyOrganization(array $data): never
    {
        $code = trim((string) ($data['organization_code'] ?? ''));
        if ($code === '') {
            json_response(['error' => 'organization_code is required'], 422);
        }
        $organization = (new Organization($this->db))->findActiveByCode($code);
        if ($organization === null) {
            json_response(['error' => 'Organization not found'], 404);
        }
        json_response(['organization' => $organization]);
    }

    public function login(array $data): never
    {
        $code = trim((string) ($data['organization_code'] ?? ''));
        $mobile = trim((string) ($data['mobile'] ?? ''));
        $otp = (string) ($data['otp'] ?? '');
        $password = (string) ($data['password'] ?? '');
        $role = strtoupper(trim((string) ($data['role'] ?? '')));
        if ($code === '' || $mobile === '' || ($otp === '' && $password === '') || !in_array($role, ['ADMIN', 'USER', 'DRIVER'], true)) {
            json_response(['error' => 'Valid organization_code, mobile, role, and OTP or password are required'], 422);
        }
        if ($otp !== '') {
            $expectedOtp = getenv('AUTH_OTP_CODE');
            if ($expectedOtp === false || $expectedOtp === '') {
                json_response(['error' => 'OTP verification is not configured on this server'], 503);
            }
            if (!hash_equals($expectedOtp, $otp)) {
                json_response(['error' => 'Invalid organization code or OTP'], 401);
            }
        }

        $organization = (new Organization($this->db))->findActiveByCode($code);
        $user = $organization === null ? null : (new User($this->db))->findForLogin((int) $organization['id'], $mobile);
        if ($user === null || ($otp === '' && !password_verify($password, $user['password_hash']))) {
            json_response(['error' => 'Invalid organization code or credentials'], 401);
        }
        if ($role !== $user['role']) {
            json_response(['error' => 'Selected role does not match this account'], 403);
        }

        start_auth_session();
        session_regenerate_id(true);
        unset($user['password_hash']);
        $_SESSION['user'] = $user + ['organization_name' => $organization['name']];
        json_response(['user' => $_SESSION['user']]);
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
