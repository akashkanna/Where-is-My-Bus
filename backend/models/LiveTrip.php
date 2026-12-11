<?php
declare(strict_types=1);

final class LiveTrip
{
    private const FIELDS = "t.bus_id, d.driver_name, t.service_period, t.passed_count, t.alert_message,
        DATE_FORMAT(t.location_at, '%Y-%m-%dT%H:%i:%sZ') AS location_at,
        DATE_FORMAT(t.alert_at, '%Y-%m-%dT%H:%i:%sZ') AS alert_at,
        t.latitude, t.longitude, t.accuracy_m, t.speed_mps,
        t.location_at >= UTC_TIMESTAMP(3) - INTERVAL 90 SECOND AS gps_fresh";

    public function __construct(private PDO $db) {}

    public function publicList(int $organizationId): array
    {
        $statement = $this->db->prepare('SELECT ' . self::FIELDS . ' FROM bus_live_trips t
            JOIN buses b ON b.id = t.bus_id AND b.route_id = t.route_id AND b.status = \'ACTIVE\'
            JOIN routes r ON r.id = t.route_id AND r.is_active = 1
            JOIN driver_accounts d ON d.id = t.driver_account_id AND d.is_active = 1
            WHERE b.organization_id = ? AND d.organization_id = b.organization_id');
        $statement->execute([$organizationId]);
        return array_map(self::normalize(...), $statement->fetchAll());
    }

    public function forDriver(int $driverId): ?array
    {
        $statement = $this->db->prepare('SELECT ' . self::FIELDS . ', t.trip_key, t.route_id FROM bus_live_trips t
            JOIN buses b ON b.id = t.bus_id AND b.route_id = t.route_id AND b.status = \'ACTIVE\'
            JOIN routes r ON r.id = t.route_id AND r.is_active = 1
            JOIN driver_accounts d ON d.id = t.driver_account_id AND d.is_active = 1
            WHERE t.driver_account_id = ? AND d.organization_id = b.organization_id');
        $statement->execute([$driverId]);
        $trip = $statement->fetch();
        return $trip ? self::normalize($trip) : null;
    }

    private static function normalize(array $trip): array
    {
        $trip['bus_id'] = (int) $trip['bus_id'];
        $trip['passed_count'] = (int) $trip['passed_count'];
        $trip['gps_fresh'] = (bool) $trip['gps_fresh'];
        foreach (['latitude', 'longitude', 'accuracy_m', 'speed_mps'] as $field) {
            $trip[$field] = $trip['gps_fresh'] && $trip[$field] !== null ? (float) $trip[$field] : null;
        }
        return $trip;
    }

    public function write(array $user, string $action, array $data): ?array
    {
        $id = (int) $user['id'];
        $this->db->beginTransaction();
        try {
            $statement = $this->db->prepare('SELECT d.password_hash, d.driver_id
                FROM driver_accounts d JOIN organizations o ON o.id = d.organization_id AND o.is_active = 1
                WHERE d.id = ? AND d.organization_id = ? AND d.is_active = 1 FOR UPDATE');
            $statement->execute([$id, $user['organization_id']]);
            $account = $statement->fetch();
            if (!$account || strcasecmp($account['driver_id'], $user['driver_id']) !== 0
                || !hash_equals(hash('sha256', $account['password_hash']), $_SESSION['driver_credential'] ?? '')) {
                throw new DomainException('This driver account is unavailable. Sign in again.');
            }

            $current = $this->forDriver($id);
            if ($action === 'start') {
                $busId = $data['bus_id'] ?? null;
                if (!is_int($busId) || $busId < 1) throw new DomainException('Select a bus to start the trip.');
                if ($current && $current['bus_id'] !== $busId) throw new DomainException('End your current trip before choosing another bus.');
                if (!$current) $this->start($id, (int) $user['organization_id'], $busId, $data);
            } else {
                $key = $data['trip_key'] ?? null;
                if (!is_string($key) || !$current || !hash_equals($current['trip_key'], $key)) {
                    throw new DomainException('This trip has ended. Refresh to select a bus.');
                }
                $this->change($id, $action, $data, $current);
            }
            $trip = $this->forDriver($id);
            $this->db->commit();
            return $trip;
        } catch (Throwable $error) {
            $this->db->rollBack();
            throw $error;
        }
    }

    private function start(int $id, int $organizationId, int $busId, array $data): void
    {
        $statement = $this->db->prepare('SELECT b.route_id FROM buses b JOIN routes r ON r.id = b.route_id AND r.organization_id = b.organization_id
            WHERE b.id = ? AND b.organization_id = ? AND b.status = \'ACTIVE\' AND r.is_active = 1
              AND (SELECT COUNT(*) FROM route_stops rs WHERE rs.route_id = r.id AND rs.organization_id = b.organization_id) >= 2 FOR UPDATE');
        $statement->execute([$busId, $organizationId]);
        $routeId = $statement->fetchColumn();
        if ($routeId === false) {
            throw new DomainException('An available bus with an active route and at least two stops is required.');
        }
        $period = $data['service_period'] ?? null;
        if (!in_array($period, ['MORNING', 'EVENING'], true)) throw new DomainException('Select Morning Pickup or Evening Drop.');
        $location = $this->location($data);

        // Remove any trip invalidated by a route change before starting the replacement.
        $this->db->prepare('DELETE FROM bus_live_trips WHERE driver_account_id = ? OR (bus_id = ? AND route_id <> ?)')
            ->execute([$id, $busId, $routeId]);
        $statement = $this->db->prepare('INSERT INTO bus_live_trips (driver_account_id, bus_id, route_id, trip_key, service_period,
            latitude, longitude, accuracy_m, speed_mps, started_at, location_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))');
        $statement->execute([$id, $busId, $routeId, bin2hex(random_bytes(16)), $period, ...$location]);
    }

    private function change(int $id, string $action, array $data, array $trip): void
    {
        if ($action === 'end') {
            $this->db->prepare('DELETE FROM bus_live_trips WHERE driver_account_id = ?')->execute([$id]);
        } elseif ($action === 'location') {
            $location = $this->location($data);
            $passedCount = $this->gpsProgress($trip, $location);
            $this->db->prepare('UPDATE bus_live_trips SET latitude = ?, longitude = ?, accuracy_m = ?, speed_mps = ?, passed_count = ?, location_at = UTC_TIMESTAMP(3) WHERE driver_account_id = ?')
                ->execute([...$location, $passedCount, $id]);
        } elseif ($action === 'progress') {
            $stops = $this->db->prepare('SELECT COUNT(*) FROM route_stops WHERE route_id = ?');
            $stops->execute([$trip['route_id']]);
            $stopCount = (int) $stops->fetchColumn();
            $count = $data['passed_count'] ?? null;
            if (!is_int($count) || $count < 0 || $count >= $stopCount) throw new DomainException('There is no next stop to mark.');
            $this->db->prepare('UPDATE bus_live_trips SET passed_count = passed_count + 1 WHERE driver_account_id = ? AND passed_count = ?')
                ->execute([$id, $count]);
        } elseif ($action === 'alert') {
            $message = is_string($data['message'] ?? null) ? trim($data['message']) : '';
            if ($message === '' || strlen($message) > 200) throw new DomainException('Enter an alert of up to 200 bytes.');
            $this->db->prepare('UPDATE bus_live_trips SET alert_message = ?, alert_at = UTC_TIMESTAMP(3) WHERE driver_account_id = ?')->execute([$message, $id]);
        }
    }

    private function gpsProgress(array $trip, array $location): int
    {
        [$latitude, $longitude, $accuracy] = $location;
        $passedCount = $trip['passed_count'];
        if ($accuracy > 50) return $passedCount;

        $statement = $this->db->prepare('SELECT s.latitude, s.longitude FROM route_stops rs
            JOIN stops s ON s.id = rs.stop_id AND s.organization_id = rs.organization_id
            WHERE rs.route_id = ? ORDER BY rs.stop_order');
        $statement->execute([$trip['route_id']]);
        $stops = $statement->fetchAll();
        if ($trip['service_period'] === 'EVENING') $stops = array_reverse($stops);

        $previous = [0.0, 0.0];
        if ($trip['latitude'] !== null && $trip['longitude'] !== null && $trip['accuracy_m'] <= 50) {
            $previous = self::offsetMeters($latitude, $longitude, $trip['latitude'], $trip['longitude']);
        }
        $pathLength = hypot(...$previous);
        $useSegment = $pathLength > 0 && $pathLength <= 1000;
        $lastFraction = INF;
        for ($index = $passedCount; $index < count($stops); $index++) {
            $stop = $stops[$index];
            if ($stop['latitude'] === null || $stop['longitude'] === null) continue;
            [$east, $north] = self::offsetMeters($latitude, $longitude, (float) $stop['latitude'], (float) $stop['longitude']);
            // Fraction along the segment from the latest fix back to the previous fix.
            $fraction = $useSegment ? max(0, min(1, ($east * $previous[0] + $north * $previous[1]) / ($pathLength ** 2))) : 0;
            $distance = hypot($east - $fraction * $previous[0], $north - $fraction * $previous[1]);
            if ($distance > 60 || $fraction >= $lastFraction) break;

            $passedCount = $index + 1;
            $lastFraction = $fraction;
        }
        return $passedCount;
    }

    private static function offsetMeters(float $latitude, float $longitude, float $pointLatitude, float $pointLongitude): array
    {
        $longitudeDelta = fmod($pointLongitude - $longitude + 540, 360) - 180;
        return [$longitudeDelta * 111195 * cos(deg2rad($latitude)), ($pointLatitude - $latitude) * 111195];
    }

    private function location(array $data): array
    {
        $location = [];
        foreach (['latitude' => [-90, 90], 'longitude' => [-180, 180], 'accuracy_m' => [0, 100000], 'speed_mps' => [0, 1000]] as $field => [$min, $max]) {
            $value = $data[$field] ?? null;
            if ($field === 'speed_mps' && $value === null) {
                $location[] = null;
                continue;
            }
            if ((!is_int($value) && !is_float($value)) || !is_finite($value) || $value < $min || $value > $max) {
                throw new DomainException('A valid device location is required.');
            }
            $location[] = $value;
        }
        return $location;
    }
}
