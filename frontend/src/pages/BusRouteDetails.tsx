import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { UserBottomNav, UserHeader } from '../components/UserNavigation.tsx';
import StopTimeline from '../components/StopTimeline.tsx';
import { api, Bus, RouteDetail } from '../services/api.ts';

type BusRoute = { bus: Bus; route: RouteDetail };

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
      <main className="mx-auto min-h-[70dvh] max-w-3xl px-4 py-6 pb-28 sm:px-6 sm:py-10 md:pb-10">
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
          <article className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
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
        )}
      </main>
      <UserBottomNav active="search" />
    </div>
  );
}
