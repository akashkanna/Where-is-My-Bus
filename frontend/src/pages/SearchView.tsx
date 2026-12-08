import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { UserBottomNav, UserHeader } from '../components/UserNavigation.tsx';
import { api, Bus, RouteDetail } from '../services/api.ts';

type SearchEntry = { bus: Bus; route: RouteDetail };
type SearchFilter = 'all' | 'bus_number' | 'route_name' | 'route_code';

const RECENT_SEARCHES_KEY = 'bus-search-recent-v1';
const filters: Array<{ value: SearchFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'bus_number', label: 'Bus Number' },
  { value: 'route_name', label: 'Route Name' },
  { value: 'route_code', label: 'Route Code' },
];

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const searchTerm = query.trim().replace(/^bus\s+/i, '');
  const matchAt = searchTerm ? text.toLowerCase().indexOf(searchTerm.toLowerCase()) : -1;
  if (matchAt < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, matchAt)}
      <mark className="rounded bg-amber-100 px-0.5 text-inherit">{text.slice(matchAt, matchAt + searchTerm.length)}</mark>
      {text.slice(matchAt + searchTerm.length)}
    </>
  );
}

function statusStyle(status: Bus['status']) {
  if (status === 'ACTIVE') return { label: 'Active fleet', className: 'bg-emerald-50 text-emerald-700' };
  if (status === 'MAINTENANCE') return { label: 'Maintenance', className: 'bg-amber-50 text-amber-800' };
  return { label: 'Inactive', className: 'bg-slate-100 text-slate-600' };
}

function BusResult({ entry, query, onSelect }: { entry: SearchEntry; query: string; onSelect: () => void }) {
  const firstStop = entry.route.stops[0]?.stop_name || 'Not available';
  const lastStop = entry.route.stops[entry.route.stops.length - 1]?.stop_name || 'Not available';
  const status = statusStyle(entry.bus.status);

  return (
    <button
      aria-label={`Bus ${entry.bus.bus_number}, ${entry.route.name}, route ${entry.route.code}`}
      className="min-h-11 w-full rounded-xl p-3 text-left transition hover:bg-blue-50 focus-visible:bg-blue-50"
      onClick={onSelect}
      type="button"
    >
      <div className="flex items-start gap-3">
        <div className="flex max-w-20 shrink-0 flex-col items-center gap-1 pt-1">
          <Icon className="text-2xl text-blue-700">directions_bus</Icon>
          <span className="max-w-full break-all rounded-full bg-blue-50 px-2 py-0.5 text-center text-xs font-bold text-blue-800"><HighlightMatch query={query} text={entry.bus.bus_number} /></span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-sm font-bold text-slate-900 sm:text-base">
            <HighlightMatch query={query} text={entry.route.name} />
          </h2>
          <p className="mt-1 break-words text-xs text-slate-500 sm:text-sm">
            <span className="font-semibold text-blue-700"><HighlightMatch query={query} text={entry.route.code} /></span>
            <span aria-hidden="true"> · </span>
            {firstStop} <span aria-hidden="true">→</span> {lastStop}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 sm:hidden">
            <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${status.className}`}>{status.label}</span>
            <span className="text-[11px] text-slate-500">No live ETA</span>
          </div>
        </div>
        <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span>
          <span className="text-xs text-slate-500">No live ETA</span>
        </div>
        <Icon className="mt-2 shrink-0 text-slate-400">chevron_right</Icon>
      </div>
    </button>
  );
}

export default function SearchView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const [recentIds, setRecentIds] = useState<number[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>(searchParams.get('filter') === 'route' ? 'route_name' : 'all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    let active = true;
    const loadSearchEntries = async () => {
      setLoading(true);
      setError('');
      try {
        const [buses, routes] = await Promise.all([api.buses(), api.routes()]);
        const activeRouteIds = new Set(routes.filter((route) => route.is_active === 1).map((route) => route.id));
        const routeIds = [...new Set(
          buses
            .map((bus) => bus.route_id)
            .filter((routeId): routeId is number => routeId !== null && activeRouteIds.has(routeId)),
        )];
        const routeDetails = await Promise.all(routeIds.map((routeId) => api.route(routeId)));
        const detailsById = new Map(routeDetails.map((route) => [route.id, route]));
        const searchableEntries = buses.flatMap((bus) => {
          if (bus.route_id === null) return [];
          const route = detailsById.get(bus.route_id);
          if (!route || route.stops.length < 2) return [];
          return [{ bus, route }];
        });
        if (active) setEntries(searchableEntries);
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSearchEntries();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(RECENT_SEARCHES_KEY);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error('Stored recent searches are invalid.');
      setRecentIds(parsed.filter((id): id is number => Number.isSafeInteger(id) && id > 0).slice(0, 5));
    } catch {
      setStorageError('Recent searches could not be loaded from this browser.');
    }
  }, []);

  useEffect(() => {
    const routeFilterSelected = searchParams.get('filter') === 'route';
    setFilter((current) => routeFilterSelected ? 'route_name' : current === 'route_name' ? 'all' : current);
  }, [searchParams]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus({ preventScroll: true });
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    input.scrollIntoView({ behavior, block: 'center' });
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const matchingEntries = useMemo(() => {
    if (!normalizedQuery) return [];
    const busQuery = normalizedQuery.replace(/^bus\s+/, '');
    return entries.filter(({ bus, route }) => {
      if (filter === 'bus_number') return bus.bus_number.toLowerCase().includes(busQuery);
      if (filter === 'route_name') return route.name.toLowerCase().includes(normalizedQuery);
      if (filter === 'route_code') return route.code.toLowerCase().includes(normalizedQuery);
      return bus.bus_number.toLowerCase().includes(busQuery)
        || route.name.toLowerCase().includes(normalizedQuery)
        || route.code.toLowerCase().includes(normalizedQuery);
    });
  }, [entries, filter, normalizedQuery]);

  const recentEntries = recentIds
    .map((id) => entries.find((entry) => entry.bus.id === id))
    .filter((entry): entry is SearchEntry => entry !== undefined);
  const routesToExplore = useMemo(() => {
    const routesById = new Map<number, { route: RouteDetail; busCount: number }>();
    entries.forEach(({ route }) => {
      const current = routesById.get(route.id);
      routesById.set(route.id, { route, busCount: (current?.busCount || 0) + 1 });
    });
    return [...routesById.values()]
      .sort((left, right) => right.busCount - left.busCount || left.route.name.localeCompare(right.route.name))
      .slice(0, 5);
  }, [entries]);

  const rememberAndOpen = (entry: SearchEntry) => {
    const next = [entry.bus.id, ...recentIds.filter((id) => id !== entry.bus.id)].slice(0, 5);
    setRecentIds(next);
    try {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      setStorageError('');
    } catch {
      setStorageError('Recent searches could not be saved in this browser.');
    }
    navigate(`/bus/${entry.bus.id}`);
  };

  const openRouteSearch = (routeName: string) => {
    setFilter('route_name');
    setQuery(routeName);
    inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <UserHeader />
      <main className="mx-auto min-h-[70dvh] max-w-3xl px-4 py-6 pb-28 sm:px-6 sm:py-10 md:pb-10">
        <section>
          <p className="text-sm font-semibold text-blue-700">Bus Search</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Find a bus or route</h1>
          <p className="mt-2 text-sm text-slate-600">Search scheduled services. Live location and ETA are not available.</p>

          <div className="relative mt-5">
            <div className="relative">
              <Icon className="pointer-events-none absolute inset-y-0 left-4 my-auto text-xl text-slate-400">search</Icon>
              <input
                aria-controls={normalizedQuery ? 'bus-search-results' : undefined}
                aria-expanded={normalizedQuery.length > 0}
                aria-label="Search by bus number, route name, or route code"
                autoComplete="off"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-3 pl-12 pr-12 text-base shadow-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by Bus No, Route Name, or Route Code (e.g., 12, Periyar, R-101)"
                ref={inputRef}
                type="text"
                value={query}
              />
              {query && (
                <button
                  aria-label="Clear search"
                  className="absolute inset-y-0 right-1 my-auto grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus({ preventScroll: true });
                  }}
                  type="button"
                >
                  <Icon>close</Icon>
                </button>
              )}
            </div>

            <div aria-label="Search filters" className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {filters.map((item) => (
                <button
                  aria-pressed={filter === item.value}
                  className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium ${filter === item.value ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
                  key={item.value}
                  onClick={() => setFilter(item.value)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {normalizedQuery && (
              <div aria-label="Bus search results" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl" id="bus-search-results" role="region">
                {loading ? (
                  <p className="p-4 text-sm text-slate-500" role="status">Loading buses and routes…</p>
                ) : error ? (
                  <p className="p-4 text-sm text-red-700" role="alert">Could not search buses: {error}</p>
                ) : matchingEntries.length === 0 ? (
                  <div className="p-5">
                    <p className="font-semibold text-slate-800">No buses or routes matching “{query.trim()}”.</p>
                    <p className="mt-1 text-sm text-slate-600">Check the route code or bus number.</p>
                  </div>
                ) : (
                  <ul className="max-h-[60dvh] divide-y divide-slate-100 overflow-y-auto p-1.5" aria-label="Matching buses">
                    {matchingEntries.map((entry) => (
                      <li key={`${entry.bus.id}-${entry.route.id}`}>
                        <BusResult entry={entry} onSelect={() => rememberAndOpen(entry)} query={query} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>

        {!normalizedQuery && (
          <div className="mt-8 space-y-8">
            {recentEntries.length > 0 && (
              <section>
                <h2 className="text-base font-bold text-slate-900">Recent Searches</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {recentEntries.map((entry) => (
                    <button
                      className="min-h-11 max-w-full rounded-full border border-blue-100 bg-blue-50 px-4 text-left text-sm font-medium text-blue-800 hover:bg-blue-100"
                      key={entry.bus.id}
                      onClick={() => rememberAndOpen(entry)}
                      type="button"
                    >
                      Bus {entry.bus.bus_number} · {entry.route.name}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Popular Routes</h2>
                  <p className="mt-1 text-xs text-slate-500">Ranked by current bus assignments.</p>
                </div>
                {loading && <span className="text-xs text-slate-500" role="status">Loading…</span>}
              </div>
              {error && <p className="mt-3 text-sm text-red-700" role="alert">Could not load routes: {error}</p>}
              {!loading && !error && routesToExplore.length === 0 && <p className="mt-3 text-sm text-slate-500">No routes with assigned buses are available.</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {routesToExplore.map(({ route, busCount }) => (
                  <button
                    className="min-h-11 max-w-full rounded-full border border-slate-300 bg-white px-4 text-left text-sm font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                    key={route.id}
                    onClick={() => openRouteSearch(route.name)}
                    type="button"
                  >
                    {route.name}<span className="ml-1 text-xs text-slate-500">({busCount})</span>
                  </button>
                ))}
              </div>
            </section>
            {storageError && <p className="text-xs text-amber-800" role="status">{storageError}</p>}
          </div>
        )}
      </main>
      <UserBottomNav active={filter === 'route_name' && searchParams.get('filter') === 'route' ? 'routes' : 'search'} />
    </div>
  );
}
