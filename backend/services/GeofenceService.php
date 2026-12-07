<?php
declare(strict_types=1);

final class GeofenceService
{
    public function distanceMeters(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadius = 6371000.0;
        $latDelta = deg2rad($lat2 - $lat1);
        $lonDelta = deg2rad($lon2 - $lon1);
        $a = sin($latDelta / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($lonDelta / 2) ** 2;
        return $earthRadius * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }

    public function hasArrived(float $busLat, float $busLon, float $stopLat, float $stopLon, float $radiusMeters = 80.0): bool
    {
        return $this->distanceMeters($busLat, $busLon, $stopLat, $stopLon) <= $radiusMeters;
    }
}
