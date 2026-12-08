import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { api, BusSearchResult, RouteStop, Stop } from '../services/api.ts';

function formatTime(value: string | null) {
  if (!value) return 'Not Available';
  const [hoursText, minutes] = value.split(':');
  const hours = Number(hoursText);
  if (!Number.isInteger(hours) || hours < 0 || hours > 23 || !minutes) return 'Not Available';
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

function StopTimeline({ stops }: { stops: RouteStop[] }) {
  return (
    <ol className="mt-6">
      {stops.map((stop, index) => {
        const isStart = index === 0;
        const isEnd = index === stops.length - 1;
        return (
          <li className="relative flex min-h-24 gap-4 pb-7 last:min-h-0 last:pb-0" key={stop.stop_id}>
            {!isEnd && <span aria-hidden="true" className="absolute left-[13px] top-7 h-full w-px bg-blue-200" />}
            <span className={`relative z-10 mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold ${isStart || isEnd ? 'border-blue-700 bg-blue-700 text-white' : 'border-blue-300 bg-white text-blue-700'}`}>{index + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-slate-900">{stop.stop_name}</h3>
                {isStart && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Start</span>}
                {isEnd && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700">End</span>}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
                <span>Arrival: <strong className="font-medium text-slate-800">{formatTime(stop.arrival_time)}</strong></span>
                <span>Departure: <strong className="font-medium text-slate-800">{formatTime(stop.departure_time)}</strong></span>
              </div>
              {(stop.legacy_morning_time || stop.legacy_evening_time) && (
                <p className="mt-1 text-xs text-slate-500">
                  Existing schedule: Morning {formatTime(stop.legacy_morning_time)} · Evening {formatTime(stop.legacy_evening_time)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function UserHome() {
  const [stops, setStops] = useState<Stop[]>([]);
  const [stopsLoading, setStopsLoading] = useState(true);
  const [stopsError, setStopsError] = useState('');
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [from, setFrom] = useState<Stop | null>(null);
  const [to, setTo] = useState<Stop | null>(null);
  const [results, setResults] = useState<BusSearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    let active = true;
    api.stops()
      .then((loadedStops: Stop[]) => { if (active) setStops(loadedStops); })
      .catch((error) => { if (active) setStopsError(error.message); })
      .finally(() => { if (active) setStopsLoading(false); });
    return () => { active = false; };
  }, []);

  const stopNames = useMemo(() => [...new Set(stops.map((stop) => stop.name))], [stops]);
  const swap = () => {
    setFrom(to);
    setTo(from);
    setFromText(to?.name || '');
    setToText(from?.name || '');
    setResults(null);
    setSearchError('');
  };

  const findBuses = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchError('');
    setResults(null);
    if (!from || !to) {
      setSearchError('Choose a starting point and destination from the stop list.');
      return;
    }
    if (from.id === to.id) {
      setSearchError('Starting point and destination must be different.');
      return;
    }
    setSearching(true);
    try {
      setResults(await api.search(from.id, to.id));
    } catch (error) {
      setSearchError(`Could not search buses: ${error.message}`);
    } finally {
      setSearching(false);
    }
  };

  const updateText = (value: string, side: 'from' | 'to') => {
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link className="flex items-center gap-3" to="/">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-700 text-white"><Icon filled>directions_bus</Icon></span>
            <span className="text-lg font-bold tracking-tight sm:text-xl">Where Is My Bus</span>
          </Link>
          <nav aria-label="Main navigation" className="flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs sm:w-auto sm:justify-end sm:border-0 sm:pt-0 sm:text-sm">
            <Link className="font-medium text-slate-600 hover:text-blue-700" to="/">Home</Link>
            <a className="font-medium text-slate-600 hover:text-blue-700" href="#search">Search Buses</a>
            <a className="font-medium text-slate-600 hover:text-blue-700" href="#results">Route Details</a>
            <Link className="rounded-lg border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50" to="/admin/login">Admin</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
        <section className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">Bus routes made simple</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Where is my bus?</h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-slate-600">Choose your starting point and destination to find buses and their stops.</p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" id="search">
          <form className="grid gap-4 sm:grid-cols-[1fr_auto_1fr]" onSubmit={findBuses}>
            <label className="block text-sm font-medium text-slate-700">
              Starting Point
              <input
                autoComplete="off"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                list="known-stops"
                onChange={(event) => updateText(event.target.value, 'from')}
                placeholder="Search a bus stop"
                required
                value={fromText}
              />
            </label>
            <button aria-label="Swap starting point and destination" className="mt-6 grid h-11 w-11 place-items-center justify-self-center rounded-full border border-slate-300 text-blue-700 hover:bg-blue-50 sm:mt-7" disabled={!from && !to} onClick={swap} type="button"><Icon>swap_horiz</Icon></button>
            <label className="block text-sm font-medium text-slate-700">
              Ending Point
              <input
                autoComplete="off"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                list="known-stops"
                onChange={(event) => updateText(event.target.value, 'to')}
                placeholder="Search a bus stop"
                required
                value={toText}
              />
            </label>
            <datalist id="known-stops">{stopNames.map((name) => <option key={name} value={name} />)}</datalist>
            <button className="flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-70 sm:col-span-3" disabled={searching || stopsLoading} type="submit">
              {searching ? 'Searching…' : 'Find Buses'}
            </button>
          </form>
          {stopsLoading && <p className="mt-4 text-sm text-slate-500" role="status">Loading bus stops…</p>}
          {stopsError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">Could not load bus stops: {stopsError}</p>}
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
              <div className="space-y-4">
                {results.map((match) => (
                  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" key={`${match.bus.id}-${match.route.id}`}>
                    <header className="border-b border-slate-100 pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bus {match.bus.bus_number}</p>
                          <h3 className="mt-1 text-lg font-bold text-slate-900">{match.bus.bus_name}</h3>
                          <p className="mt-1 text-sm text-slate-600">{match.bus.bus_type} <span aria-hidden="true">·</span> {match.route.name}</p>
                        </div>
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{match.bus.status}</span>
                      </div>
                    </header>
                    <StopTimeline stops={match.route.stops} />
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">Route and schedule information is supplied by the transport administrator. No live GPS tracking is provided.</footer>
    </div>
  );
}
