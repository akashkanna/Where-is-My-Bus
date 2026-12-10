import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, Bus, RouteSummary } from '../../../user-driver/src/services/api.ts';
import { useTransit } from '../../../user-driver/src/context/TransitContext.tsx';

const presetBusTypes = ['University', 'Contract'];

type BusForm = {
  bus_number: string;
  bus_name: string;
  busType: string;
  customBusType: string;
  registration_number: string;
  capacity: string;
  status: Bus['status'];
  route_id: string;
};

const blankBus = (): BusForm => ({
  bus_number: '',
  bus_name: '',
  busType: '',
  customBusType: '',
  registration_number: '',
  capacity: '0',
  status: 'ACTIVE',
  route_id: '',
});

export default function BusManagement() {
  const { notify } = useTransit();
  const [buses, setBuses] = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Bus | null>(null);
  const [form, setForm] = useState<BusForm>(blankBus);
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [loadedBuses, loadedRoutes] = await Promise.all([api.buses(), api.routes()]);
      setBuses(loadedBuses);
      setRoutes(loadedRoutes);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const startCreate = () => {
    setEditing(null);
    setForm(blankBus());
    setDialogOpen(true);
  };

  const startEdit = (bus: Bus) => {
    const isCustomType = bus.bus_type !== '' && !presetBusTypes.includes(bus.bus_type);
    setEditing(bus);
    setDialogOpen(true);
    setForm({
      bus_number: bus.bus_number,
      bus_name: bus.bus_name,
      busType: isCustomType ? 'Other' : bus.bus_type,
      customBusType: isCustomType ? bus.bus_type : '',
      registration_number: bus.registration_number || '',
      capacity: String(bus.capacity),
      status: bus.status,
      route_id: bus.route_id ? String(bus.route_id) : '',
    });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.saveBus({
        bus_number: form.bus_number.trim(),
        bus_name: form.bus_name.trim(),
        bus_type: form.busType === 'Other' ? form.customBusType.trim() : form.busType,
        registration_number: form.registration_number.trim() || null,
        capacity: Number(form.capacity),
        status: form.status,
        route_id: form.route_id ? Number(form.route_id) : null,
      }, editing?.id);
      setEditing(null);
      setDialogOpen(false);
      await load();
      notify(editing ? 'Bus details updated.' : 'Bus added.');
    } catch (saveError) {
      notify(`Could not save bus: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (bus: Bus) => {
    if (!window.confirm(`Delete bus ${bus.bus_number} (${bus.bus_name})?`)) return;
    try {
      await api.deleteBus(bus.id);
      await load();
      notify('Bus deleted.');
    } catch (deleteError) {
      notify(`Could not delete bus: ${deleteError.message}`);
    }
  };

  const setField = (field: keyof BusForm, value: string) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-blue-700">Fleet</p><h2 className="mt-1 text-2xl font-bold">Manage buses</h2><p className="mt-2 text-slate-600">Add, edit, assign, and remove buses.</p></div>
        <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800" onClick={startCreate} type="button">Add bus</button>
      </div>
      {loading && <p className="mt-6 text-sm text-slate-500" role="status">Loading buses…</p>}
      {error && <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">Could not load buses: {error}</p>}
      {!loading && !error && buses.length === 0 && <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">No buses yet. Add a bus to get started.</p>}
      {!loading && !error && buses.length > 0 && (
        <div className="mt-6 hidden overflow-hidden rounded-xl border border-slate-200 bg-white lg:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{['Bus', 'Type', 'Registration', 'Route', 'Status', 'Actions'].map((heading) => <th className="px-4 py-3 font-semibold" key={heading}>{heading}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {buses.map((bus) => (
                  <tr key={bus.id}>
                    <td className="px-4 py-4"><span className="block font-semibold text-slate-900">{bus.bus_number}</span><span className="text-xs text-slate-500">{bus.bus_name}</span></td>
                    <td className="px-4 py-4 text-slate-700">{bus.bus_type}</td>
                    <td className="px-4 py-4 text-slate-700">{bus.registration_number || '—'}</td>
                    <td className="px-4 py-4 text-slate-700">{bus.route_name || 'Not assigned'}</td>
                    <td className="px-4 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{bus.status}</span></td>
                    <td className="px-4 py-4"><div className="flex gap-2"><button className="font-medium text-blue-700 hover:underline" onClick={() => startEdit(bus)} type="button">Edit</button><button className="font-medium text-red-700 hover:underline" onClick={() => void remove(bus)} type="button">Delete</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {!loading && !error && buses.length > 0 && (
        <div className="mt-4 grid gap-3 lg:hidden">
          {buses.map((bus) => (
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" key={bus.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-slate-900">{bus.bus_number}</h3>
                  <p className="mt-1 break-words text-sm text-slate-600">{bus.bus_name}</p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{bus.status}</span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-slate-100 pt-3 text-sm">
                <div><dt className="text-xs text-slate-500">Type</dt><dd className="mt-0.5 break-words font-medium text-slate-800">{bus.bus_type}</dd></div>
                <div><dt className="text-xs text-slate-500">Registration</dt><dd className="mt-0.5 break-words font-medium text-slate-800">{bus.registration_number || '—'}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-slate-500">Route</dt><dd className="mt-0.5 break-words font-medium text-slate-800">{bus.route_name || 'Not assigned'}</dd></div>
              </dl>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <button className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium text-blue-700 hover:bg-blue-50" onClick={() => startEdit(bus)} type="button">Edit</button>
                <button className="min-h-11 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-700 hover:bg-red-50" onClick={() => void remove(bus)} type="button">Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {dialogOpen && (
        <div className="fixed inset-0 z-50 grid items-end overflow-y-auto bg-slate-950/40 sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}>
          <form className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:my-auto sm:max-w-xl sm:rounded-2xl sm:p-7" onSubmit={save}>
            <div className="mb-5 flex items-center justify-between"><h3 className="text-xl font-bold">{editing ? 'Edit bus' : 'Add bus'}</h3><button aria-label="Close dialog" className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100" onClick={() => setDialogOpen(false)} type="button">×</button></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">Bus number<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" maxLength={40} onChange={(event) => setField('bus_number', event.target.value)} required value={form.bus_number} /></label>
              <label className="text-sm font-medium">Bus name<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" maxLength={120} onChange={(event) => setField('bus_name', event.target.value)} required value={form.bus_name} /></label>
              <label className="text-sm font-medium">
                Bus type
                <select className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5" onChange={(event) => setField('busType', event.target.value)} required value={form.busType}>
                  <option value="" disabled>Select bus type</option>
                  {presetBusTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="text-sm font-medium">Registration number<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" maxLength={40} onChange={(event) => setField('registration_number', event.target.value)} value={form.registration_number} /></label>
              {form.busType === 'Other' && (
                <label className="text-sm font-medium sm:col-span-2">
                  Custom bus type
                  <input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" maxLength={80} onChange={(event) => setField('customBusType', event.target.value)} pattern=".*\S.*" required title="Enter a bus type with at least one non-space character" value={form.customBusType} />
                </label>
              )}
              <label className="text-sm font-medium">Capacity<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" min="0" onChange={(event) => setField('capacity', event.target.value)} required type="number" value={form.capacity} /></label>
              <label className="text-sm font-medium">Status<select className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5" onChange={(event) => setField('status', event.target.value as BusForm['status'])} value={form.status}><option value="ACTIVE">Active</option><option value="MAINTENANCE">Maintenance</option><option value="INACTIVE">Inactive</option></select></label>
              <label className="text-sm font-medium sm:col-span-2">Assigned route<select className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5" onChange={(event) => setField('route_id', event.target.value)} value={form.route_id}><option value="">Not assigned</option>{routes.map((route) => <option key={route.id} value={route.id}>{route.name}</option>)}</select></label>
            </div>
            <div className="mt-6 flex justify-end gap-3"><button className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium" onClick={() => setDialogOpen(false)} type="button">Cancel</button><button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={saving} type="submit">{saving ? 'Saving…' : 'Save bus'}</button></div>
          </form>
        </div>
      )}
    </section>
  );
}
