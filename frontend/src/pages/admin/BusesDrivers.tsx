import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.tsx';
import { useTransit } from '../../context/TransitContext.tsx';
import { api } from '../../services/api.ts';

export default function BusesDrivers() {
  const { buses, setBuses, notify, navigate, adminSearch } = useTransit();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const filtered = buses.filter((bus) => `${bus.bus_number} ${bus.route} ${bus.driver}`.toLowerCase().includes(`${query} ${adminSearch}`.trim().toLowerCase()));
  useEffect(() => {
    api.drivers().then(setDrivers).catch((error) => notify(`Could not load drivers: ${error.message}`));
  }, [notify]);
  const saveDriver = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const driverId = String(form.get('driver_user_id') || '');
    const driver = drivers.find((item) => String(item.id) === driverId);
    try {
      await api.updateBus(editing.id, {
        bus_number: editing.bus_number,
        capacity: editing.capacity || 40,
        route_id: editing.route_id || null,
        driver_user_id: driverId || null,
        status: ['ACTIVE', 'MAINTENANCE', 'INACTIVE'].includes(editing.api_status) ? editing.api_status : 'ACTIVE',
      });
      setBuses((current) => current.map((bus) => bus.id === editing.id ? { ...bus, driver: driver?.full_name || 'Unassigned', driver_user_id: driver?.id || null } : bus));
      setEditing(null);
      notify('Driver updated');
    } catch (error) { notify(`Could not update driver: ${error.message}`); }
  };
  return <main className="flex flex-col gap-lg p-lg lg:p-2xl">
    <div><h1 className="font-headline text-headline-lg">Buses &amp; Drivers</h1><p className="font-body text-body-md text-on-surface-variant">Manage fleet assignments and track active vehicles.</p></div>
    <section className="overflow-hidden rounded-md border border-outline-variant bg-surface shadow-sm">
      <div className="flex items-center justify-between gap-md border-b border-outline-variant p-lg"><h2 className="font-title text-title-md">Fleet Directory</h2><label className="relative w-full max-w-sm"><Icon className="absolute left-md top-1/2 -translate-y-1/2 text-outline">search</Icon><input aria-label="Search fleet" className="w-full rounded border border-outline-variant bg-surface-container py-sm pl-3xl pr-md font-body text-body-md" onChange={(event) => setQuery(event.target.value)} placeholder="Search bus, route, driver..." value={query} /></label></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-surface-container font-label text-label-md"><tr>{['Bus', 'Route', 'Driver', 'Status', 'Action'].map((title) => <th className="p-md" key={title}>{title}</th>)}</tr></thead><tbody>{filtered.map((bus) => <tr className="border-t border-outline-variant font-body text-body-md" key={bus.id}><td className="p-md font-mono">Bus {bus.bus_number}</td><td className="p-md">{bus.route}</td><td className="p-md">{bus.driver}</td><td className="p-md"><span className={`rounded-full px-sm py-xs font-label text-label-sm ${bus.status === 'Delayed' || bus.status === 'Maintenance' ? 'bg-delay-amber-container text-on-delay-amber-container' : bus.status === 'Inactive' ? 'bg-surface-container-high text-on-surface-variant' : 'bg-live-green-container text-on-live-green-container'}`}>{bus.status}</span></td><td className="flex gap-sm p-md"><button className="rounded-full border border-outline-variant px-md py-xs font-label text-label-md" onClick={() => setEditing(bus)} type="button">Assign Driver</button><button className="rounded-full bg-primary px-md py-xs font-label text-label-md text-on-primary" onClick={() => navigate(`/user/live-tracker/${bus.bus_number}`)} type="button">Track</button></td></tr>)}</tbody></table></div>
    </section>
    {editing && <div className="fixed inset-0 z-[65] grid place-items-center bg-[#191c1e66] p-lg" onMouseDown={(event) => event.target === event.currentTarget && setEditing(null)}><form className="w-full max-w-md rounded-md border border-outline-variant bg-surface p-xl shadow-xl" onSubmit={saveDriver}><div className="mb-md flex items-center justify-between"><h2 className="font-title text-title-lg">Assign Driver • Bus {editing.bus_number}</h2><button aria-label="Close dialog" onClick={() => setEditing(null)} type="button"><Icon>close</Icon></button></div><label className="flex flex-col gap-xs font-label text-label-md">Assigned driver<select autoFocus className="rounded border border-outline-variant bg-surface-container px-md py-sm font-body text-body-md" defaultValue={editing.driver_user_id || ''} name="driver_user_id"><option value="">Unassigned</option>{drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.full_name} · {driver.mobile}</option>)}</select></label><div className="mt-lg flex justify-end gap-sm"><button className="rounded-md border border-outline-variant px-lg py-sm font-label text-label-md" onClick={() => setEditing(null)} type="button">Cancel</button><button className="rounded-md bg-primary px-lg py-sm font-label text-label-md text-on-primary" type="submit">Save Assignment</button></div></form></div>}
  </main>;
}
