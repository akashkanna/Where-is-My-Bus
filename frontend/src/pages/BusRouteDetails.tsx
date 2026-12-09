import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import BusBoardingHeader from '../components/BusBoardingHeader.tsx';
import Icon from '../components/Icon.tsx';
import { UserBottomNav, UserHeader } from '../components/UserNavigation.tsx';
import StopTimeline, { formatTime } from '../components/StopTimeline.tsx';
import { api, Bus, RouteDetail } from '../services/api.ts';
import useLiveTrips from '../hooks/useLiveTrips.ts';

type BusRoute = { bus: Bus; route: RouteDetail };

function BusRouteHeader({ bus, route }: BusRoute) {
  const status = bus.status === 'ACTIVE'
    ? { label: 'In service', style: 'bg-slate-100 text-slate-600' }
    : bus.status === 'MAINTENANCE'
      ? { label: 'Maintenance', style: 'bg-amber-50 text-amber-800' }
      : { label: 'Inactive', style: 'bg-slate-100 text-slate-600' };

  return (
    <BusBoardingHeader busId={bus.id}>
      <div className="min-w-0">
        <h1 className="break-words text-lg font-bold leading-tight text-slate-950 sm:text-2xl">Bus {bus.bus_number} <span aria-hidden="true">·</span> {route.name}</h1>
        <p className="mt-1 break-words text-xs text-slate-600 sm:text-sm">{route.stops.length} stops <span aria-hidden="true">·</span> Route {route.code} <span aria-hidden="true">·</span> {bus.bus_type}</p>
        <div className="mt-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.style}`}>{status.label}</span>
        </div>
      </div>
    </BusBoardingHeader>
  );
}

export default function BusRouteDetails() {
  const { busId } = useParams();
  const trip = useLiveTrips().get(Number(busId));
  const journey = useLocation().state as { fromStopId?: number; toStopId?: number } | null;
  const [busRoute, setBusRoute] = useState<BusRoute | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const stops = busRoute?.route.stops ?? [];
  const nextLiveStop = trip ? stops[trip.service_period === 'MORNING' ? trip.passed_count : stops.length - 1 - trip.passed_count] : null;

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    setBusRoute(null);
    setError('');
    setLoading(true);
    const loadBusRoute = async () => {
      const id = Number(busId);
      if (!Number.isSafeInteger(id) || id < 1) {
        if (active) {
          setError('This bus could not be found.');
          setLoading(false);
        }
        return;
      }
      try {
        const bus = await api.bus(id);
        if (bus.route_id === null) {
          if (active) setError('This bus is not assigned to a route.');
          return;
        }
        const route = await api.route(bus.route_id);
        if (route.stops.length < 2) {
          if (active) setError('This route does not have enough stops to show its schedule.');
          return;
        }
        if (active) setBusRoute({ bus, route });
      } catch (loadError) {
        if (active) setError(`Could not load this bus route: ${loadError.message}`);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadBusRoute();
    return () => { active = false; };
  }, [busId]);

  return (
    <div className="min-h-screen bg-white text-slate-900 md:bg-slate-50">
      <div className="hidden md:block"><UserHeader /></div>
      <main className="mx-auto w-full max-w-3xl px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-2 sm:px-6 sm:pt-5 md:pb-12">
        <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-blue-700 hover:text-blue-900" to="/#search">
          <Icon>arrow_back</Icon>Back to bus search
        </Link>
        {loading && <p className="mt-6 text-sm text-slate-500" role="status">Loading route details…</p>}
        {!loading && error && (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5" role="alert">
            <h1 className="font-semibold text-slate-900">Route unavailable</h1>
            <p className="mt-2 text-sm text-slate-600">{error}</p>
            <Link className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800" to="/#search">Search buses</Link>
          </div>
        )}
        {busRoute && (
          <article className="mt-1 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:mt-3 sm:p-6">
            <BusRouteHeader {...busRoute} key={busRoute.bus.id} />
            {trip && (
              <section aria-label="Live trip" className="mt-4 space-y-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-950" aria-live="polite">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5 font-bold"><Icon>my_location</Icon>Active trip</span>
                  <span className="text-xs">{trip.service_period === 'MORNING' ? 'Morning Pickup' : 'Evening Drop'}</span>
                </div>
                <p className="text-xs">{trip.gps_fresh ? 'GPS updated at ' + new Date(trip.location_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Waiting for a fresh GPS update'}</p>
                {nextLiveStop && <p className="break-words text-xs">Next stop: <strong>{nextLiveStop.stop_name}</strong></p>}
                {trip.gps_fresh && trip.speed_mps !== null && <p className="text-xs">Speed: {Math.round(trip.speed_mps * 3.6)} km/h</p>}
                {trip.latitude !== null && trip.longitude !== null && <a className="inline-flex min-h-11 items-center text-xs font-semibold underline" href={`https://www.openstreetmap.org/?mlat=${trip.latitude}&mlon=${trip.longitude}#map=16/${trip.latitude}/${trip.longitude}`} rel="noreferrer" target="_blank">View bus location on map</a>}
                {trip.alert_message && <p className="break-words rounded-lg bg-white px-2.5 py-2 text-sm font-semibold text-slate-900">Driver alert: {trip.alert_message}</p>}
              </section>
            )}
            <section aria-labelledby="route-schedule-title" className="mt-4 rounded-xl bg-blue-50 px-3 py-2.5 sm:px-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 className="text-sm font-bold text-blue-950" id="route-schedule-title">Route schedule</h2>
                <p className="text-xs text-blue-900">Scheduled times</p>
              </div>
              {(busRoute.route.morning_departure || busRoute.route.evening_departure) && (
                <dl className="mt-2 flex flex-wrap gap-2 text-xs text-slate-700">
                  {busRoute.route.morning_departure && <div className="flex flex-wrap gap-x-1.5 rounded-lg bg-white px-2.5 py-1.5"><dt>Morning departure</dt><dd className="font-semibold text-slate-950">{formatTime(busRoute.route.morning_departure)}</dd></div>}
                  {busRoute.route.evening_departure && <div className="flex flex-wrap gap-x-1.5 rounded-lg bg-white px-2.5 py-1.5"><dt>Evening departure</dt><dd className="font-semibold text-slate-950">{formatTime(busRoute.route.evening_departure)}</dd></div>}
                </dl>
              )}
            </section>
            <StopTimeline fromStopId={journey?.fromStopId} stops={busRoute.route.stops} toStopId={journey?.toStopId} />
          </article>
        )}
      </main>
      <UserBottomNav />
    </div>
  );
}
