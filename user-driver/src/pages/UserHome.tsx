import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import HomeBusLookup, { type RecentSearch } from '../components/HomeBusLookup.tsx';
import Icon from '../components/Icon.tsx';
import { UserBottomNav, UserHeader } from '../components/UserNavigation.tsx';
import useLiveTrips from '../hooks/useLiveTrips.ts';
import { api, BusSearchResult, Stop } from '../services/api.ts';
import { busDetailsPath } from '../services/busLinks.ts';

type StopPickerProps = {
  id: string;
  label: string;
  destination?: boolean;
  value: string;
  selected: Stop | null;
  stops: Stop[];
  onChange: (value: string) => void;
  onSelect: (stop: Stop) => void;
};

function StopPicker({ id, label, destination, value, selected, stops, onChange, onSelect }: StopPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = `${id}-options`;
  const filteredStops = stops.filter((stop) => stop.name.toLowerCase().includes(value.trim().toLowerCase()));

  const selectStop = (stop: Stop) => {
    onSelect(stop);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => filteredStops.length === 0 ? -1 : (index + 1) % filteredStops.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => filteredStops.length === 0 ? -1 : index <= 0 ? filteredStops.length - 1 : index - 1);
    } else if (event.key === 'Enter' && isOpen && activeIndex >= 0 && filteredStops[activeIndex]) {
      event.preventDefault();
      selectStop(filteredStops[activeIndex]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div
      className="relative block text-sm font-medium text-slate-700"
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
          setActiveIndex(-1);
        }
      }}
    >
      <div className="relative rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-12 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
        <Icon className={`absolute left-3 top-1/2 -translate-y-1/2 text-lg ${destination ? 'text-emerald-700' : 'text-blue-700'}`}>{destination ? 'location_on' : 'my_location'}</Icon>
        <label className="block text-xs leading-4 text-slate-600" htmlFor={id}>{label}</label>
        <input
          aria-activedescendant={isOpen && activeIndex >= 0 ? `${id}-option-${filteredStops[activeIndex]?.id}` : undefined}
          aria-autocomplete="list"
          aria-controls={isOpen ? listId : undefined}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          autoComplete="off"
          className="!min-h-0 w-full bg-transparent !text-base !font-semibold leading-6 text-slate-900 placeholder:font-normal placeholder:text-slate-500 focus-visible:!outline-none"
          id={id}
          onChange={(event) => {
            onChange(event.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onClick={() => setIsOpen(true)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search a bus stop"
          ref={inputRef}
          role="combobox"
          value={value}
        />
        {value && (
          <button
            aria-label={`Clear ${label.toLowerCase()}`}
            className="absolute right-0.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-offset-0"
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
              setIsOpen(false);
              setActiveIndex(-1);
            }}
            type="button"
          >
            <Icon className="text-xl">close</Icon>
          </button>
        )}
      </div>
      {isOpen && (
        <ul className="absolute z-30 mt-2 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl" id={listId} role="listbox">
          {filteredStops.length === 0 ? (
            <li className="px-3 py-2.5 text-sm font-normal text-slate-500" role="presentation">No matching bus stops.</li>
          ) : filteredStops.map((stop, index) => (
            <li
              aria-selected={selected?.id === stop.id}
              className={`flex min-h-11 cursor-pointer items-center rounded-lg px-3 py-2.5 text-sm font-medium ${activeIndex === index ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-50'}`}
              id={`${id}-option-${stop.id}`}
              key={stop.id}
              onClick={() => selectStop(stop)}
              onMouseDown={(event) => event.preventDefault()}
              role="option"
            >
              {stop.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const recentSearchesKey = 'bus-home-recent-v1';

function readRecentSearches(): RecentSearch[] {
  try {
    const saved = window.localStorage.getItem(recentSearchesKey);
    const parsed: unknown = JSON.parse(saved ?? window.localStorage.getItem('bus-search-recent-v1') ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry): RecentSearch[] => {
      if (Number.isSafeInteger(entry) && entry > 0) return [{ busId: entry }];
      if (Number.isSafeInteger(entry?.busId) && entry.busId > 0) return [{ busId: entry.busId }];
      if (Number.isSafeInteger(entry?.fromId) && Number.isSafeInteger(entry?.toId) && entry.fromId > 0 && entry.toId > 0 && entry.fromId !== entry.toId) {
        return [{ fromId: entry.fromId, toId: entry.toId }];
      }
      return [];
    }).slice(0, 5);
  } catch {
    return [];
  }
}

export default function UserHome() {
  const liveTrips = useLiveTrips();
  const { hash } = useLocation();
  const [stops, setStops] = useState<Stop[]>([]);
  const [stopsLoading, setStopsLoading] = useState(true);
  const [stopsError, setStopsError] = useState('');
  const [stopsRetryCount, setStopsRetryCount] = useState(0);
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [from, setFrom] = useState<Stop | null>(null);
  const [to, setTo] = useState<Stop | null>(null);
  const [results, setResults] = useState<BusSearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const recentSearchesRef = useRef(recentSearches);
  const searchRequest = useRef(0);

  useEffect(() => {
    if (hash === '#routes' || hash === '#search') document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
    else if (!hash) window.scrollTo({ top: 0 });
  }, [hash]);

  useEffect(() => {
    if (results !== null) document.getElementById('results')?.scrollIntoView({ block: 'start' });
  }, [results]);

  const remember = (search: RecentSearch) => {
    const key = JSON.stringify(search);
    const next = [search, ...recentSearchesRef.current.filter((entry) => JSON.stringify(entry) !== key)].slice(0, 5);
    recentSearchesRef.current = next;
    setRecentSearches(next);
    try { window.localStorage.setItem(recentSearchesKey, JSON.stringify(next)); } catch { /* Keep history for this visit. */ }
  };

  useEffect(() => {
    let active = true;
    setStopsLoading(true);
    setStopsError('');
    api.stops()
      .then((loadedStops: Stop[]) => { if (active) setStops(loadedStops); })
      .catch((error) => { if (active) setStopsError(error instanceof Error ? error.message : 'Unexpected error'); })
      .finally(() => { if (active) setStopsLoading(false); });
    return () => { active = false; };
  }, [stopsRetryCount]);

  const swap = () => {
    setFrom(to);
    setTo(from);
    setFromText(toText);
    setToText(fromText);
    setResults(null);
    setSearchError('');
  };

  const findBuses = async (start: Stop | null, end: Stop | null) => {
    const request = ++searchRequest.current;
    setSearchError('');
    setResults(null);
    if (!start || !end) {
      setSearchError('Choose a starting point and destination from the stop list.');
      return;
    }
    if (start.id === end.id) {
      setSearchError('Starting point and destination must be different.');
      return;
    }
    setSearching(true);
    try {
      const found = await api.search(start.id, end.id);
      if (request !== searchRequest.current) return;
      setResults(found);
      remember({ fromId: start.id, toId: end.id });
    } catch (error) {
      if (request === searchRequest.current) setSearchError(`Could not search buses: ${error.message}`);
    } finally {
      if (request === searchRequest.current) setSearching(false);
    }
  };

  const repeatTrip = (start: Stop, end: Stop) => {
    if (searching) return;
    setFrom(start);
    setTo(end);
    setFromText(start.name);
    setToText(end.name);
    void findBuses(start, end);
  };

  const updateText = (value: string, side: 'from' | 'to') => {
    searchRequest.current += 1;
    setSearching(false);
    if (side === 'from') {
      setFromText(value);
      setFrom(stops.find((stop) => stop.name === value) || null);
    } else {
      setToText(value);
      setTo(stops.find((stop) => stop.name === value) || null);
    }
    setResults(null);
    setSearchError('');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 md:bg-slate-50">
      <div className="hidden md:block"><UserHeader /></div>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 sm:gap-6 sm:px-6 sm:pt-7 md:pb-10">
        <section className="rounded-2xl border border-slate-200 bg-slate-100 p-4 shadow-sm sm:p-5" id="search">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">Where is my Bus?</h1>
            <span className="text-xs font-semibold text-slate-600">Schedules</span>
          </div>
          <form className="grid gap-3" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void findBuses(from, to); }}>
            <div className="relative grid gap-3">
              <StopPicker id="starting-point" label="From Stop" onChange={(value) => updateText(value, 'from')} onSelect={(stop) => updateText(stop.name, 'from')} selected={from} stops={stops} value={fromText} />
              <StopPicker destination id="ending-point" label="To Stop" onChange={(value) => updateText(value, 'to')} onSelect={(stop) => updateText(stop.name, 'to')} selected={to} stops={stops} value={toText} />
              <button aria-label="Swap starting point and destination" className="absolute right-14 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white text-blue-700 shadow-sm hover:bg-blue-50 disabled:text-slate-400" disabled={(!fromText && !toText) || searching} onClick={swap} type="button">
                <Icon className="text-lg">swap_vert</Icon>
              </button>
            </div>
            <button className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#176ee3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-70" disabled={searching || stopsLoading} type="submit">
              <Icon className="text-lg">search</Icon>{searching ? 'Searching…' : 'Find Bus'}
            </button>
          </form>
          {stopsLoading && <p className="mt-4 text-sm text-slate-500" role="status">Loading bus stops…</p>}
          {stopsError && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              <p>Could not load bus stops: {stopsError}</p>
              <button
                className="min-h-11 rounded-lg border border-red-200 bg-white px-4 font-semibold text-red-800 hover:bg-red-100 disabled:opacity-70"
                disabled={stopsLoading}
                onClick={() => {
                  setStopsLoading(true);
                  setStopsRetryCount((count) => count + 1);
                }}
                type="button"
              >
                {stopsLoading ? 'Retrying…' : 'Retry'}
              </button>
            </div>
          )}
          {!stopsLoading && !stopsError && stops.length === 0 && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">No bus stops are available yet.</p>}
          {searchError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{searchError}</p>}
        </section>

        {results !== null && (
          <section aria-live="polite" id="results">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div><h2 className="text-xl font-bold">Available buses</h2><p className="mt-1 text-sm text-slate-600">{from?.name} <span aria-hidden="true">→</span> {to?.name}</p></div>
              <span className="text-sm text-slate-500">{results.length} {results.length === 1 ? 'bus' : 'buses'} found</span>
            </div>
            {results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
                <h3 className="font-semibold text-slate-800">No buses found for this journey</h3>
                <p className="mt-2 text-sm text-slate-600">Try different stops or check back after routes are added.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {results.map((match) => (
                  <li key={`${match.bus.id}-${match.route.id}`}>
                    <Link
                      className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50 sm:gap-4 sm:p-4"
                      onClick={() => remember({ busId: match.bus.id })}
                      state={{ fromStopId: from?.id, toStopId: to?.id }}
                      to={busDetailsPath(match.bus.registration_number, match.bus.bus_number)}
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon className="text-xl">directions_bus</Icon></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h3 className="min-w-0 break-words text-sm font-bold text-slate-900">Bus {match.bus.bus_number}</h3>
                          <span className="min-w-0 break-words text-xs text-slate-600">{match.bus.bus_name} · {match.bus.bus_type}</span>
                        </div>
                        <p className="mt-0.5 break-words text-sm text-slate-600">{match.route.name}</p>
                        {liveTrips.has(match.bus.id) && <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">Active trip</span>}
                      </div>
                      <Icon className="shrink-0 text-xl text-slate-500 group-hover:text-blue-700">chevron_right</Icon>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        <HomeBusLookup
          liveTrips={liveTrips}
          onOpenBus={(busId) => remember({ busId })}
          onRepeatTrip={repeatTrip}
          recentSearches={recentSearches}
          routesOpen={hash === '#routes'}
          stops={stops}
        />
      </main>
      <UserBottomNav active={hash === '#routes' ? 'routes' : 'home'} />
    </div>
  );
}
