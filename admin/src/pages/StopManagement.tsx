import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, Stop } from '../../../user-driver/src/services/api.ts';
import { useTransit } from '../../../user-driver/src/context/TransitContext.tsx';

type StopForm = { name: string; latitude: string; longitude: string };
const blankStop = (): StopForm => ({ name: '', latitude: '', longitude: '' });

export default function StopManagement() {
  const { notify } = useTransit();
  const [stops, setStops] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Stop | null>(null);
  const [form, setForm] = useState<StopForm>(blankStop);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStops(await api.stops());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const create = () => {
    setEditing(null);
    setForm(blankStop());
    setDialogOpen(true);
  };

  const edit = (stop: Stop) => {
    setEditing(stop);
    setForm({
      name: stop.name,
      latitude: stop.latitude === null ? '' : String(stop.latitude),
      longitude: stop.longitude === null ? '' : String(stop.longitude),
    });
    setDialogOpen(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hasLatitude = form.latitude.trim() !== '';
    const hasLongitude = form.longitude.trim() !== '';
    if (hasLatitude !== hasLongitude) {
      notify('Enter both coordinates or leave both empty.');
      return;
    }
    setSaving(true);
    try {
      await api.saveStop({
        name: form.name.trim(),
        latitude: hasLatitude ? Number(form.latitude) : null,
        longitude: hasLongitude ? Number(form.longitude) : null,
      }, editing?.id);
      setDialogOpen(false);
      await load();
      notify(editing ? 'Stop updated.' : 'Stop added.');
    } catch (saveError) {
      notify(`Could not save stop: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (stop: Stop) => {
    if (!window.confirm(`Delete stop "${stop.name}"?`)) return;
    try {
      await api.deleteStop(stop.id);
      await load();
      notify('Stop deleted.');
    } catch (deleteError) {
      notify(`Could not delete stop: ${deleteError.message}`);
    }
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-blue-700">Bus stops</p><h2 className="mt-1 text-2xl font-bold">Manage stops</h2><p className="mt-2 text-slate-600">Stops in use by routes cannot be deleted.</p></div>
        <button className="min-h-11 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800" onClick={create} type="button">Add stop</button>
      </div>
      {loading && <p className="mt-6 text-sm text-slate-500" role="status">Loading stops…</p>}
      {error && <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">Could not load stops: {error}</p>}
      {!loading && !error && stops.length === 0 && <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">No stops yet. Add your first stop.</p>}
      {!loading && !error && stops.length > 0 && (
        <div className="mt-6 hidden overflow-hidden rounded-xl border border-slate-200 bg-white lg:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{['Stop name', 'Latitude', 'Longitude', 'Actions'].map((heading) => <th className="px-4 py-3 font-semibold" key={heading}>{heading}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">{stops.map((stop) => (
                <tr key={stop.id}>
                  <td className="px-4 py-4 font-medium text-slate-900">{stop.name}</td>
                  <td className="px-4 py-4 text-slate-600">{stop.latitude ?? '—'}</td>
                  <td className="px-4 py-4 text-slate-600">{stop.longitude ?? '—'}</td>
                  <td className="px-4 py-4"><div className="flex gap-3"><button className="font-medium text-blue-700 hover:underline" onClick={() => edit(stop)} type="button">Edit</button><button className="font-medium text-red-700 hover:underline" onClick={() => void remove(stop)} type="button">Delete</button></div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
      {!loading && !error && stops.length > 0 && (
        <div className="mt-4 grid gap-3 lg:hidden">
          {stops.map((stop) => (
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" key={stop.id}>
              <h3 className="break-words font-semibold text-slate-900">{stop.name}</h3>
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-sm">
                <div><dt className="text-xs text-slate-500">Latitude</dt><dd className="mt-0.5 break-all font-medium text-slate-800">{stop.latitude ?? 'Not set'}</dd></div>
                <div><dt className="text-xs text-slate-500">Longitude</dt><dd className="mt-0.5 break-all font-medium text-slate-800">{stop.longitude ?? 'Not set'}</dd></div>
              </dl>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <button className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium text-blue-700 hover:bg-blue-50" onClick={() => edit(stop)} type="button">Edit</button>
                <button className="min-h-11 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-700 hover:bg-red-50" onClick={() => void remove(stop)} type="button">Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {dialogOpen && (
        <div className="fixed inset-0 z-50 grid items-end overflow-y-auto bg-slate-950/40 sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}>
          <form className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:my-auto sm:max-w-lg sm:rounded-2xl sm:p-6" onSubmit={save}>
            <h3 className="text-xl font-bold">{editing ? 'Edit stop' : 'Add stop'}</h3>
            <label className="mt-5 block text-sm font-medium">Stop name<input autoFocus className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" maxLength={160} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required value={form.name} /></label>
            <p className="mt-4 text-xs text-slate-500">Coordinates are optional. If supplied, enter both values.</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">Latitude<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" max="90" min="-90" onChange={(event) => setForm((current) => ({ ...current, latitude: event.target.value }))} step="any" type="number" value={form.latitude} /></label>
              <label className="text-sm font-medium">Longitude<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" max="180" min="-180" onChange={(event) => setForm((current) => ({ ...current, longitude: event.target.value }))} step="any" type="number" value={form.longitude} /></label>
            </div>
            <div className="mt-6 flex justify-end gap-3"><button className="min-h-11 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium" onClick={() => setDialogOpen(false)} type="button">Cancel</button><button className="min-h-11 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={saving} type="submit">{saving ? 'Saving…' : 'Save stop'}</button></div>
          </form>
        </div>
      )}
    </section>
  );
}
