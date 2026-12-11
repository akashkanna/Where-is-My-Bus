import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, Bus, LiveTrip, RouteSummary, Stop } from '../services/api.ts';
import { busDetailsPath } from '../services/busLinks.ts';
import Icon from './Icon.tsx';

export type RecentSearch = { busId: number } | { fromId: number; toId: number };

type HomeBusLookupProps = {
  liveTrips: Map<number, LiveTrip>;
  recentSearches: RecentSearch[];
  routesOpen: boolean;
  stops: Stop[];
  onOpenBus: (busId: number) => void;
  onRepeatTrip: (from: Stop, to: Stop) => void;
};

const rowClass = 'flex min-h-12 w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-left hover:border-blue-200 hover:bg-blue-50';

export default function HomeBusLookup({ liveTrips, recentSearches, routesOpen, stops, onOpenBus, onRepeatTrip }: HomeBusLookupProps) {
  const navigate = useNavigate();
  const [buses, setBuses] = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [query, setQuery] = useState('');
  const [lookupOpen, setLookupOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const lookupInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.buses(), api.routes()])
      .then(([loadedBuses, loadedRoutes]) => {
        if (!active) return;
        setBuses(loadedBuses);
        setRoutes(loadedRoutes.filter((route) => route.is_active === 1 && route.stop_count >= 2));
      })
      .catch(() => { if (active) setError('Could not load buses and routes.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const routeById = new Map(routes.map((route) => [route.id, route]));
  const entries = buses.flatMap((bus) => {
    const route = routeById.get(bus.route_id);
    return route ? [{ bus, route }] : [];
  });
  const normalizedQuery = query.trim().toLowerCase();
  const busQuery = normalizedQuery.replace(/^bus\s+/, '');
  const matches = normalizedQuery ? entries.filter(({ bus, route }) =>
    bus.bus_number.toLowerCase().includes(busQuery)
    || route.name.toLowerCase().includes(normalizedQuery)
    || route.code.toLowerCase().includes(normalizedQuery),
  ) : entries;
  const openBus = (bus: Bus) => {
    onOpenBus(bus.id);
    navigate(busDetailsPath(bus.registration_number, bus.bus_number));
  };

  const recentRows = recentSearches.flatMap((search) => {
    if ('busId' in search) {
      const entry = entries.find(({ bus }) => bus.id === search.busId);
      return entry ? [{ key: `bus-${search.busId}`, title: entry.route.name, caption: `Bus ${entry.bus.bus_number}`, action: () => openBus(entry.bus) }] : [];
    }
    const from = stops.find((stop) => stop.id === search.fromId);
    const to = stops.find((stop) => stop.id === search.toId);
    return from && to ? [{ key: `${from.id}-${to.id}`, title: `${from.name} → ${to.name}`, caption: 'Stop search', action: () => onRepeatTrip(from, to) }] : [];
  });
  return (
    <>
      <section aria-label="Bus number and route search">
        <form className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-slate-300 bg-white p-1.5 shadow-sm transition-[border-color,box-shadow] focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100" onSubmit={(event) => {
          event.preventDefault();
          if (normalizedQuery && matches.length === 1) openBus(matches[0].bus);
          else setLookupOpen(true);
        }}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
            <Icon className="text-xl">directions_bus</Icon>
          </span>
          <input
            aria-controls="bus-number-results"
            aria-label="Search by bus number, route name, or route code"
            className="min-h-11 min-w-0 flex-1 bg-transparent !text-base text-slate-900 placeholder:text-slate-500 focus-visible:!outline-none"
            enterKeyHint="search"
            id="bus-number-search"
            onChange={(event) => { setQuery(event.target.value); setLookupOpen(true); }}
            placeholder="Search by bus number"
            ref={lookupInput}
            type="search"
            value={query}
          />
          <button aria-label="Search buses by number or route" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#176ee3] text-white transition-colors hover:bg-blue-800" type="submit">
            <Icon className="text-xl">arrow_forward</Icon>
          </button>
        </form>
        <div className="mt-2 rounded-xl border border-slate-200 bg-white px-3" hidden={!lookupOpen} id="bus-number-results">
          {loading && <p className="py-3 text-sm text-slate-600" role="status">Loading buses and routes…</p>}
          {error && <p className="py-3 text-sm text-red-700" role="alert">{error}</p>}
          {!loading && !error && matches.length === 0 && <p className="py-3 text-sm text-slate-600" role="status">No buses or routes found.</p>}
          {matches.length > 0 && (
            <ul aria-label="Matching buses" className="max-h-64 divide-y divide-slate-200 overflow-y-auto">
              {matches.map(({ bus, route }) => (
                <li className="py-2" key={bus.id}>
                  <Link className="flex min-h-11 items-center justify-between gap-2 rounded-md text-sm font-semibold text-slate-900 hover:text-blue-700" onClick={() => onOpenBus(bus.id)} to={busDetailsPath(bus.registration_number, bus.bus_number)}>
                    <span className="min-w-0 break-words">
                      Bus {bus.bus_number}<span className="block text-xs font-normal text-slate-600">{route.name} · {route.code}</span>
                    </span>
                    {liveTrips.has(bus.id) && <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-900">Active trip</span>}
                    <Icon className="shrink-0 text-slate-500">chevron_right</Icon>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="recent-searches-title">
        <h2 className="mb-2 text-base font-bold text-slate-950" id="recent-searches-title">Recent Searches</h2>
        {recentRows.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-3 text-sm text-slate-600">Your bus and stop searches will appear here.</p>
        ) : (
          <ul className="space-y-2">
            {recentRows.map((row) => (
              <li key={row.key}>
                <button className={rowClass} onClick={row.action} type="button">
                  <Icon className="shrink-0 text-lg text-slate-600">history</Icon>
                  <span className="min-w-0 flex-1 break-words"><span className="block text-sm font-semibold">{row.title}</span><span className="block text-xs text-slate-600">{row.caption}</span></span>
                  <Icon className="shrink-0 text-slate-500">chevron_right</Icon>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="routes-title" hidden={!routesOpen} id="routes">
        <h2 className="mb-2 text-base font-bold text-slate-950" id="routes-title">Routes</h2>
        {loading && <p className="text-sm text-slate-600" role="status">Loading routes…</p>}
        {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        {!loading && !error && routes.length === 0 && <p className="text-sm text-slate-600">No routes with stops are available.</p>}
        <ul className="space-y-2">
          {routes.map((route) => (
            <li key={route.id}>
              <button className={rowClass} onClick={() => { setLookupOpen(true); setQuery(route.name); lookupInput.current?.focus(); }} type="button">
                <Icon className="shrink-0 text-blue-700">route</Icon>
                <span className="min-w-0 flex-1 break-words text-sm font-semibold">{route.name}</span>
                <span className="max-w-[35%] break-all text-xs text-slate-600">{route.code}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
