import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { UserBottomNav, UserHeader } from '../components/UserNavigation.tsx';
import StopTimeline from '../components/StopTimeline.tsx';
import { api, Bus, RouteDetail } from '../services/api.ts';

type BusRoute = { bus: Bus; route: RouteDetail };

function BoardingPanel({ busId }: { busId: number }) {
  const storageKey = `bus-tracker:boarded:${busId}`;
  const [onBoard, setOnBoard] = useState(() => {
    try {
      return window.localStorage.getItem(storageKey) === 'yes';
    } catch {
      return false;
    }
  });

  const toggleBoarding = () => {
    const next = !onBoard;
    setOnBoard(next);
    try {
      if (next) window.localStorage.setItem(storageKey, 'yes');
      else window.localStorage.removeItem(storageKey);
    } catch {
      // The switch still works for this visit if browser storage is unavailable.
    }
  };

  return (
    <details className="group fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-[env(safe-area-inset-right)] z-30 w-[calc(100vw-2rem)] max-w-[18rem] md:bottom-4 lg:static lg:w-full">
      <summary className="ml-auto flex min-h-16 w-[4.5rem] cursor-pointer list-none flex-col items-center justify-center gap-1 rounded-l-2xl bg-blue-700 px-2 py-2 text-center text-xs font-semibold text-white shadow-md hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 group-open:bg-blue-900 lg:rounded-2xl [&::-webkit-details-marker]:hidden">
        <span className="flex group-open:hidden"><Icon className="text-xl">directions_bus</Icon></span>
        <span className="hidden group-open:flex"><Icon className="text-xl">close</Icon></span>
        <span>Inside bus</span>
      </summary>
      <div className="absolute inset-x-0 bottom-full mb-2 mr-4 lg:static lg:mb-0 lg:mr-0 lg:mt-2">
        <button
          aria-checked={onBoard}
          aria-describedby="boarding-toggle-hint"
          aria-label="I'm inside this bus"
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-lg hover:border-blue-300 lg:shadow-sm"
          onClick={toggleBoarding}
          role="switch"
          type="button"
        >
          <span>
            <span className="block text-sm font-semibold text-slate-900">I’m inside this bus</span>
            <span className="mt-0.5 block text-xs text-slate-600" id="boarding-toggle-hint">{onBoard ? 'Turn off when you get off.' : 'Mark when you board.'}</span>
          </span>
          <span aria-hidden="true" className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-700">
            <span className={`flex h-6 w-10 items-center rounded-full p-0.5 ${onBoard ? 'bg-blue-700' : 'bg-slate-500'}`}>
              <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${onBoard ? 'translate-x-4' : ''}`} />
            </span>
            <span className="w-5">{onBoard ? 'Yes' : 'No'}</span>
          </span>
        </button>
      </div>
    </details>
  );
}

export default function BusRouteDetails() {
  const { busId } = useParams();
  const [busRoute, setBusRoute] = useState<BusRoute | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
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

  const status = busRoute?.bus.status === 'ACTIVE'
    ? { label: 'Active fleet', style: 'bg-emerald-50 text-emerald-700' }
    : busRoute?.bus.status === 'MAINTENANCE'
      ? { label: 'Maintenance', style: 'bg-amber-50 text-amber-800' }
      : { label: 'Inactive', style: 'bg-slate-100 text-slate-600' };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <UserHeader />
      <main className="mx-auto min-h-[70dvh] max-w-3xl px-4 py-6 sm:px-6 sm:py-10 lg:max-w-6xl">
        <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-blue-700 hover:text-blue-900" to="/search">
          <Icon>arrow_back</Icon>Back to bus search
        </Link>
        {loading && <p className="mt-6 text-sm text-slate-500" role="status">Loading route details…</p>}
        {!loading && error && (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5" role="alert">
            <h1 className="font-semibold text-slate-900">Route unavailable</h1>
            <p className="mt-2 text-sm text-slate-600">{error}</p>
            <Link className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800" to="/search">Search buses</Link>
          </div>
        )}
        {busRoute && (
          <div className="mt-4 grid items-start gap-5 pb-[calc(12.5rem+env(safe-area-inset-bottom))] md:pb-28 lg:grid-cols-[minmax(0,1fr)_18rem] lg:pb-0">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <header className="border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bus {busRoute.bus.bus_number}</p>
                    <h1 className="mt-1 break-words text-xl font-bold text-slate-900 sm:text-2xl">{busRoute.route.name}</h1>
                    <p className="mt-1 text-sm text-slate-600">Route code: {busRoute.route.code} <span aria-hidden="true">·</span> {busRoute.bus.bus_type}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}>{status.label}</span>
                </div>
                <p className="mt-4 flex items-start gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-sm text-blue-900">
                  <Icon className="mt-0.5 shrink-0">info</Icon>
                  <span>Scheduled route information only. Live bus location and ETA are not available.</span>
                </p>
              </header>
              <StopTimeline stops={busRoute.route.stops} />
            </article>
            <BoardingPanel busId={busRoute.bus.id} key={busRoute.bus.id} />
          </div>
        )}
      </main>
      <UserBottomNav active="search" />
    </div>
  );
}
