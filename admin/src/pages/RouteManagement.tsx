import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { api, RouteStop, RouteSummary, Stop } from '../../../user-driver/src/services/api.ts';
import { useTransit } from '../../../user-driver/src/context/TransitContext.tsx';

type RouteStopForm = { stop_id: number; stop_name: string; arrival_time: string; departure_time: string };
type RouteForm = {
  id: number | null;
  name: string;
  code: string;
  morning_departure: string;
  evening_departure: string;
  stops: RouteStopForm[];
};

const blankRoute = (): RouteForm => ({
  id: null,
  name: '',
  code: '',
  morning_departure: '',
  evening_departure: '',
  stops: [],
});

export default function RouteManagement() {
  const { notify } = useTransit();
  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [stops, setStops] = useState<Stop[]>([]);
  const [route, setRoute] = useState<RouteForm>(blankRoute);
  const [pendingStopId, setPendingStopId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [loadedRoutes, loadedStops] = await Promise.all([api.routes(), api.stops()]);
      setRoutes(loadedRoutes);
      setStops(loadedStops);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const availableStops = useMemo(
    () => stops.filter((stop) => !route.stops.some((routeStop) => routeStop.stop_id === stop.id)),
    [stops, route.stops],
  );

  const editRoute = async (id: number) => {
    try {
      const loaded = await api.route(id);
      setRoute({
        id: Number(loaded.id),
        name: loaded.name,
        code: loaded.code,
        morning_departure: loaded.morning_departure?.slice(0, 5) || '',
        evening_departure: loaded.evening_departure?.slice(0, 5) || '',
        stops: loaded.stops.map((stop: RouteStop) => ({
          stop_id: Number(stop.stop_id),
          stop_name: stop.stop_name,
          arrival_time: stop.arrival_time?.slice(0, 5) || '',
          departure_time: stop.departure_time?.slice(0, 5) || '',
        })),
      });
    } catch (loadError) {
      notify(`Could not load route: ${loadError.message}`);
    }
  };

  const addStop = () => {
    const stopId = Number(pendingStopId);
    const stop = stops.find((item) => item.id === stopId);
    if (!stop) return;
    setRoute((current) => ({
      ...current,
      stops: [...current.stops, { stop_id: stop.id, stop_name: stop.name, arrival_time: '', departure_time: '' }],
    }));
    setPendingStopId('');
  };

  const moveStop = (index: number, offset: number) => {
    const target = index + offset;
    if (target < 0 || target >= route.stops.length) return;
    setRoute((current) => {
      const reordered = [...current.stops];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      return { ...current, stops: reordered };
    });
  };

  const updateStop = (index: number, field: 'arrival_time' | 'departure_time', value: string) => {
    setRoute((current) => ({
      ...current,
      stops: current.stops.map((stop, position) => position === index ? { ...stop, [field]: value } : stop),
    }));
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (route.stops.length < 2) {
      notify('Add at least two stops to this route.');
      return;
    }
    setSaving(true);
    try {
      const result = await api.saveRoute({
        name: route.name.trim(),
        code: route.code.trim(),
        morning_departure: route.morning_departure || null,
        evening_departure: route.evening_departure || null,
        stops: route.stops.map(({ stop_id, arrival_time, departure_time }) => ({
          stop_id,
          arrival_time: arrival_time || null,
          departure_time: departure_time || null,
        })),
      }, route.id || undefined);
      await load();
      if (!route.id && result.id) await editRoute(result.id);
      notify(route.id ? 'Route updated.' : 'Route created.');
    } catch (saveError) {
      notify(`Could not save route: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const removeRoute = async (item: RouteSummary) => {
    if (!window.confirm(`Delete route "${item.name}"?`)) return;
    try {
      await api.deleteRoute(item.id);
      if (route.id === item.id) setRoute(blankRoute());
      await load();
      notify('Route deleted.');
    } catch (deleteError) {
      notify(`Could not delete route: ${deleteError.message}`);
    }
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-blue-700">Routes</p><h2 className="mt-1 text-2xl font-bold">Manage routes and stops</h2><p className="mt-2 text-slate-600">Create routes, assign ordered stops, and enter schedules.</p></div>
        <button className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50" onClick={() => setRoute(blankRoute())} type="button">New route</button>
      </div>
      {loading && <p className="mt-6 text-sm text-slate-500" role="status">Loading routes and stops…</p>}
      {error && <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">Could not load route data: {error}</p>}
      {!loading && !error && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <h3 className="border-b border-slate-100 px-4 py-3 font-semibold">Existing routes</h3>
            {routes.length === 0 ? <p className="p-5 text-sm text-slate-500">No routes have been created.</p> : (
              <ul className="divide-y divide-slate-100">
                {routes.map((item) => (
                  <li className="flex items-center justify-between gap-3 p-4" key={item.id}>
                    <div className="min-w-0"><p className="truncate font-medium">{item.name}</p><p className="mt-1 text-xs text-slate-500">{item.code} · {item.stop_count} stops</p></div>
                    <div className="grid shrink-0 grid-cols-2 gap-1 text-sm"><button className="min-h-11 min-w-12 rounded-lg px-2 font-medium text-blue-700 hover:bg-blue-50" onClick={() => void editRoute(item.id)} type="button">Edit</button><button className="min-h-11 min-w-12 rounded-lg px-2 font-medium text-red-700 hover:bg-red-50" onClick={() => void removeRoute(item)} type="button">Delete</button></div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5" onSubmit={save}>
            <h3 className="text-lg font-bold">{route.id ? 'Edit route' : 'Create route'}</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">Route name<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" maxLength={160} onChange={(event) => setRoute((current) => ({ ...current, name: event.target.value }))} required value={route.name} /></label>
              <label className="text-sm font-medium">Route code<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" maxLength={40} onChange={(event) => setRoute((current) => ({ ...current, code: event.target.value }))} required value={route.code} /></label>
              <label className="text-sm font-medium">Morning departure<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" onChange={(event) => setRoute((current) => ({ ...current, morning_departure: event.target.value }))} type="time" value={route.morning_departure} /></label>
              <label className="text-sm font-medium">Evening departure<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" onChange={(event) => setRoute((current) => ({ ...current, evening_departure: event.target.value }))} type="time" value={route.evening_departure} /></label>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><h4 className="font-semibold">Ordered route stops</h4><span className="text-xs text-slate-500">Arrival and departure times are optional</span></div>
              <div className="mt-3 flex gap-2">
                <select aria-label="Select a stop to add" className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm" onChange={(event) => setPendingStopId(event.target.value)} value={pendingStopId}>
                  <option value="">Select a stop</option>{availableStops.map((stop) => <option key={stop.id} value={stop.id}>{stop.name}</option>)}
                </select>
                <button className="min-h-11 shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50" disabled={!pendingStopId} onClick={addStop} type="button">Add stop</button>
              </div>
              {stops.length === 0 && <p className="mt-3 text-sm text-amber-700">Create bus stops before building a route.</p>}
              {route.stops.length === 0 ? <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No stops added. Add two or more stops to save this route.</p> : (
                <ol className="mt-4 space-y-3">
                  {route.stops.map((stop, index) => (
                    <li className="rounded-lg border border-slate-200 p-3" key={stop.stop_id}>
                      <div className="flex items-center gap-2">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700">{index + 1}</span>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{stop.stop_name}</span>
                        <button aria-label={`Move ${stop.stop_name} up`} className="grid min-h-10 min-w-10 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40" disabled={index === 0} onClick={() => moveStop(index, -1)} type="button">↑</button>
                        <button aria-label={`Move ${stop.stop_name} down`} className="grid min-h-10 min-w-10 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40" disabled={index === route.stops.length - 1} onClick={() => moveStop(index, 1)} type="button">↓</button>
                        <button aria-label={`Remove ${stop.stop_name}`} className="grid min-h-10 min-w-10 shrink-0 place-items-center rounded-lg text-red-700 hover:bg-red-50" onClick={() => setRoute((current) => ({ ...current, stops: current.stops.filter((item) => item.stop_id !== stop.stop_id) }))} type="button">×</button>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3 pl-9">
                        <label className="text-xs font-medium text-slate-600">Arrival<input className="mt-1 w-full rounded-md border border-slate-300 px-2 py-2 text-sm text-slate-900" onChange={(event) => updateStop(index, 'arrival_time', event.target.value)} type="time" value={stop.arrival_time} /></label>
                        <label className="text-xs font-medium text-slate-600">Departure<input className="mt-1 w-full rounded-md border border-slate-300 px-2 py-2 text-sm text-slate-900" onChange={(event) => updateStop(index, 'departure_time', event.target.value)} type="time" value={stop.departure_time} /></label>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-4">
              {route.id && <button className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium" onClick={() => setRoute(blankRoute())} type="button">Cancel edit</button>}
              <button className="min-h-11 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={saving} type="submit">{saving ? 'Saving…' : route.id ? 'Save changes' : 'Create route'}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
