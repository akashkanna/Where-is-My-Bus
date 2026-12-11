import { useEffect, useState } from 'react';
import { api, LiveTrip } from '../services/api.ts';

export default function useLiveTrips(): Map<number, LiveTrip> {
  const [trips, setTrips] = useState<LiveTrip[]>([]);

  useEffect(() => {
    let active = true;
    let timer: number;
    const refresh = async () => {
      try {
        const data = await api.liveTrips();
        if (active) setTrips(data);
      } catch {
        if (active) setTrips([]);
      } finally {
        if (active) timer = window.setTimeout(refresh, 5000);
      }
    };
    void refresh();
    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  return new Map(trips.map((trip) => [trip.bus_id, trip]));
}
