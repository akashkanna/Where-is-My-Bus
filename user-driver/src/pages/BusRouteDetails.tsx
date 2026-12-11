import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import BusBoardingControl from '../components/BusBoardingControl.tsx';
import Icon from '../components/Icon.tsx';
import { UserBottomNav, UserHeader } from '../components/UserNavigation.tsx';
import StopTimeline from '../components/StopTimeline.tsx';
import { api, Bus, RouteDetail } from '../services/api.ts';
import { busDetailsPath } from '../services/busLinks.ts';
import useLiveTrips from '../hooks/useLiveTrips.ts';

type BusRoute = { bus: Bus; route: RouteDetail };

function isNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
}

async function loadBusByReference(reference: string): Promise<Bus> {
  try {
    return await api.busByRegistrationNumber(reference);
  } catch (registrationError) {
    if (!isNotFound(registrationError)) throw registrationError;
  }

  try {
    return await api.busByNumber(reference);
  } catch (numberError) {
    if (!isNotFound(numberError) || !/^\d+$/.test(reference)) throw numberError;
    const id = Number(reference);
    if (!Number.isSafeInteger(id) || id < 1) throw numberError;
    return api.bus(id);
  }
}

function BusRouteHeader({ bus, route }: BusRoute) {
  const metadata = [bus.registration_number, bus.bus_name, `${route.stops.length} Stops`]
    .filter((value): value is string => Boolean(value?.trim()));

  return (
    <header className="flex items-center gap-3">
      <Link
        aria-label="Back to bus search"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F1F3F5] text-gray-900 hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        to="/#search"
      >
        <Icon>arrow_back</Icon>
      </Link>
      <div className="min-w-0">
        <h1 className="break-words text-base font-bold leading-tight text-gray-900 sm:text-lg">Bus {bus.bus_number} <span aria-hidden="true">•</span> {route.name}</h1>
        <p className="mt-0.5 break-words text-[12.5px] leading-tight text-gray-500">{metadata.join(' • ')}</p>
      </div>
    </header>
  );
}

export default function BusRouteDetails() {
  const { busReference } = useParams();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const legacyByNumberUrl = pathname === '/bus/by-number';
  const routeReference = legacyByNumberUrl ? new URLSearchParams(search).get('number') : busReference;
  const [busRoute, setBusRoute] = useState<BusRoute | null>(null);
  const liveTrips = useLiveTrips();
  const trip = busRoute ? liveTrips.get(busRoute.bus.id) : undefined;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const routeStops = busRoute?.route.stops ?? [];
  const stops = trip?.service_period === 'EVENING' ? [...routeStops].reverse() : routeStops;
  const nextLiveStop = trip ? stops[trip.passed_count] : null;

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    setBusRoute(null);
    setError('');
    setLoading(true);
    const loadBusRoute = async () => {
      if (!routeReference) {
        if (active) {
          setError('This bus could not be found.');
          setLoading(false);
        }
        return;
      }
      try {
        let bus: Bus;
        if (legacyByNumberUrl) {
          bus = await api.busByNumber(routeReference);
        } else {
          bus = await loadBusByReference(routeReference);
        }
        if (!active) return;
        const canonical = busDetailsPath(bus.registration_number, bus.bus_number);
        if (legacyByNumberUrl || canonical !== pathname + search) {
          navigate(canonical, { replace: true });
          return;
        }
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
  }, [legacyByNumberUrl, navigate, pathname, routeReference, search]);

  return (
    <div className="min-h-screen bg-white text-slate-900 md:bg-slate-50">
      <div className="hidden md:block"><UserHeader /></div>
      <main className="mx-auto w-full max-w-3xl px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-2 sm:px-6 sm:pt-5 md:pb-12">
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
            {!trip && (
              <section aria-label="Trip status" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" role="status">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  <Icon className="text-sm">schedule</Icon>Not Started
                </span>
                <p className="text-xs text-slate-600">Waiting for driver to start the trip</p>
              </section>
            )}
            {trip && (
              <section aria-label="Live trip" className="mt-4 space-y-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-950" aria-live="polite">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-xs">{trip.service_period === 'MORNING' ? 'Morning Pickup' : 'Evening Drop'}</span>
                </div>
                <p className="text-xs">{trip.gps_fresh ? 'GPS updated at ' + new Date(trip.location_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Waiting for a fresh GPS update'}</p>
                {nextLiveStop && <p className="break-words text-xs">Next stop: <strong>{nextLiveStop.stop_name}</strong></p>}
                {trip.gps_fresh && trip.speed_mps !== null && <p className="text-xs">Speed: {Math.round(trip.speed_mps * 3.6)} km/h</p>}
                {trip.latitude !== null && trip.longitude !== null && <a className="inline-flex min-h-11 items-center text-xs font-semibold underline" href={`https://www.openstreetmap.org/?mlat=${trip.latitude}&mlon=${trip.longitude}#map=16/${trip.latitude}/${trip.longitude}`} rel="noreferrer" target="_blank">View bus location on map</a>}
              </section>
            )}
            <StopTimeline alertMessage={trip?.alert_message} isTripStarted={Boolean(trip)} passedCount={trip?.passed_count} stops={stops} />
          </article>
        )}
        {busRoute && <BusBoardingControl busId={busRoute.bus.id} key={busRoute.bus.id} />}
      </main>
      <UserBottomNav />
    </div>
  );
}
