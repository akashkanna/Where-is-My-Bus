<?php
declare(strict_types=1);

final class EtaService
{
    public function estimateMinutes(float $distanceMeters, float $averageSpeedKmh = 25.0): int
    {
        if ($distanceMeters < 0 || $averageSpeedKmh <= 0) {
            throw new InvalidArgumentException('Distance must be non-negative and speed must be positive.');
        }
        return (int) ceil(($distanceMeters / 1000) / $averageSpeedKmh * 60);
    }

    public function delayMinutes(DateTimeInterface $scheduled, DateTimeInterface $estimated): int
    {
        return (int) round(($estimated->getTimestamp() - $scheduled->getTimestamp()) / 60);
    }
}
