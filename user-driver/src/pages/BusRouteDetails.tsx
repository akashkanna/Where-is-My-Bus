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

function formatGpsTime(locationAt: string): string {
  const date = new Date(locationAt);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function BusRouteHeader({ bus, route }: BusRoute) {
  const metadata = [bus.registration_number, bus.bus_name, `${route.stops.length} Stops`]
    .filter((value): value is string => Boolean(value?.trim()));

  return (
    <header className="flex items-center gap-3">
      <Link
        aria-label="Back to bus search"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F1F3F5] text-gray-900 transition hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        to="/#search"
      >
        <Icon className="text-[20px]">arrow_back</Icon>
      </Link>
      <div className="min-w-0">
        <h1 className="break-words text-[17px] font-bold leading-tight text-gray-900">
          Bus {bus.bus_number} <span aria-hidden="true">•</span> {route.name}
        </h1>
        <p className="mt-0.5 break-words text-[12.5px] text-gray-500">{metadata.join(' • ')}</p>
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
  const [manualPeriod, setManualPeriod] = useState<'MORNING' | 'EVENING' | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const selectedPeriod = manualPeriod ?? trip?.service_period ?? 'MORNING';
  const routeStops = busRoute?.route.stops ?? [];
  const stops = selectedPeriod === 'EVENING' ? [...routeStops].reverse() : routeStops;
  const liveStops = trip?.service_period === 'EVENING' ? [...routeStops].reverse() : routeStops;
  const nextLiveStop = trip ? liveStops[trip.passed_count] : null;
  const isViewingLiveSession = Boolean(trip && trip.service_period === selectedPeriod);
  const driverName = trip?.driver_name?.trim() || '';
  const gpsTime = trip?.gps_fresh && trip.location_at ? formatGpsTime(trip.location_at) : '';
  const gpsStatusText = gpsTime ? `GPS updated at ${gpsTime}` : 'Waiting for fresh GPS';
  const summaryHeading = !trip
    ? 'Status: Not Started'
    : nextLiveStop
      ? `Next stop: ${nextLiveStop.stop_name}`
      : 'Status: Trip Completed';

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    setBusRoute(null);
    setManualPeriod(null);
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

            <div aria-label="Trip session" className="mt-3.5 grid grid-cols-2 rounded-full border border-slate-200 bg-slate-100/80 p-1" role="tablist">
              {([
                { id: 'MORNING', label: 'Morning Pickup' },
                { id: 'EVENING', label: 'Evening Drop' },
              ] as const).map((tab) => {
                const isActive = selectedPeriod === tab.id;
                return (
                  <button
                    key={tab.id}
                    aria-selected={isActive}
                    className={`rounded-full py-1.5 text-center text-xs font-semibold transition ${
                      isActive
                        ? 'bg-[#1A64F0] text-white shadow-sm'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                    onClick={() => setManualPeriod(tab.id)}
                    role="tab"
                    type="button"
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="my-3.5 border-t border-slate-100" />

            <section
              aria-label={trip ? 'Live trip' : 'Trip status'}
              aria-live={trip ? 'polite' : undefined}
              className="rounded-xl border border-blue-100 bg-[#EEF4FF] px-3.5 py-3"
              role={trip ? undefined : 'status'}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 break-words text-sm font-bold text-slate-900">{summaryHeading}</p>
                {trip && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#15803D]">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#16A34A]" />
                    On Time
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                {driverName && <span className="min-w-0 truncate">Driver: {driverName}</span>}
                <span className="shrink-0">{gpsStatusText}</span>
              </div>
            </section>

            <StopTimeline
              alertMessage={isViewingLiveSession ? trip?.alert_message : undefined}
              isTripStarted={isViewingLiveSession}
              passedCount={isViewingLiveSession ? trip?.passed_count : undefined}
              stops={stops}
            />
          </article>
        )}
        {busRoute && <BusBoardingControl busId={busRoute.bus.id} key={busRoute.bus.id} />}
      </main>
      <UserBottomNav />
    </div>
  );
}
