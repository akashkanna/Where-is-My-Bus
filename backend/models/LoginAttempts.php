<?php
declare(strict_types=1);

final class LoginAttempts
{
    public function __construct(private PDO $db) {}

    public function isRateLimited(string $attemptKey): bool
    {
        $statement = $this->db->prepare('SELECT locked_until > CURRENT_TIMESTAMP FROM admin_login_attempts WHERE attempt_key = :attempt_key LIMIT 1');
        $statement->execute(['attempt_key' => $attemptKey]);
        return (bool) $statement->fetchColumn();
    }

    public function recordFailedLogin(string $attemptKey): void
    {
        $this->db->exec('DELETE FROM admin_login_attempts WHERE window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY)');
        $statement = $this->db->prepare('INSERT INTO admin_login_attempts (attempt_key, failed_attempts, window_started_at) VALUES (:attempt_key, 1, CURRENT_TIMESTAMP) ON DUPLICATE KEY UPDATE locked_until = IF(window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE), NULL, IF(failed_attempts + 1 >= 5, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE), NULL)), failed_attempts = IF(window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE), 1, failed_attempts + 1), window_started_at = IF(window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE), CURRENT_TIMESTAMP, window_started_at)');
        $statement->execute(['attempt_key' => $attemptKey]);
    }

    public function clearFailedLogins(string $attemptKey): void
    {
        $statement = $this->db->prepare('DELETE FROM admin_login_attempts WHERE attempt_key = :attempt_key');
        $statement->execute(['attempt_key' => $attemptKey]);
    }
}
