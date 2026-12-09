import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import BusBoardingHeader from '../components/BusBoardingHeader.tsx';
import Icon from '../components/Icon.tsx';
import { UserBottomNav, UserHeader } from '../components/UserNavigation.tsx';
import StopTimeline from '../components/StopTimeline.tsx';
import { api, Bus, RouteDetail } from '../services/api.ts';

type BusRoute = { bus: Bus; route: RouteDetail };

function BusRouteHeader({ bus, route }: BusRoute) {
  const status = bus.status === 'ACTIVE'
    ? { label: 'Active fleet', style: 'bg-emerald-50 text-emerald-700' }
    : bus.status === 'MAINTENANCE'
      ? { label: 'Maintenance', style: 'bg-amber-50 text-amber-800' }
      : { label: 'Inactive', style: 'bg-slate-100 text-slate-600' };

  return (
    <BusBoardingHeader busId={bus.id} notice="Scheduled route information only. Live bus location and ETA are not available.">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="break-words text-xs font-semibold uppercase tracking-wide text-slate-500">Bus {bus.bus_number}</p>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.style}`}>{status.label}</span>
        </div>
        <h1 className="mt-1.5 break-words text-xl font-bold leading-tight text-slate-900 sm:text-3xl">{route.name}</h1>
        <p className="mt-1.5 break-words text-sm text-slate-600">Route code: {route.code} <span aria-hidden="true">·</span> {bus.bus_type}</p>
      </div>
    </BusBoardingHeader>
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <UserHeader />
      <main className="mx-auto w-full max-w-5xl px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-6 md:pb-12">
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
          <article className="mt-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:mt-4 sm:p-6 lg:p-8">
            <BusRouteHeader {...busRoute} key={busRoute.bus.id} />
            <StopTimeline stops={busRoute.route.stops} />
          </article>
        )}
      </main>
      <UserBottomNav active="search" />
    </div>
  );
}
