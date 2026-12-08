import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import FleetMap from '../../components/FleetMap.jsx';
import { useTransit } from '../../context/TransitContext.jsx';
import { api } from '../../services/api.js';

const baseStops = [
  { id: 's1', name: 'Periyar Bus Stand', x: 80, y: 510 },
  { id: 's2', name: 'Bypass Road', x: 210, y: 410 },
  { id: 's3', name: 'Kalavasal', x: 330, y: 310 },
  { id: 's4', name: 'Arappalayam', x: 460, y: 220 },
  { id: 's5', name: 'Main Campus', x: 600, y: 120 },
];

export default function RouteBuilder() {
  const { notify } = useTransit();
  const [routeName, setRouteName] = useState('Route 12 • Periyar to Main Campus');
  const [schedule, setSchedule] = useState('morning');
  const [stops, setStops] = useState(baseStops);
  const [dragged, setDragged] = useState(null);
  const [saving, setSaving] = useState(false);
  const [routeId, setRouteId] = useState(null);
  const reorder = (target) => {
    if (dragged === null || dragged === target) return;
    setStops((current) => {
      const next = [...current];
      const [item] = next.splice(dragged, 1);
      next.splice(target, 0, item);
      return next;
    });
    setDragged(null);
  };
  const dropStop = ({ x, y }) => {
    const number = stops.length + 1;
    setStops((current) => [...current, { id: `s-${Date.now()}`, name: `New Stop ${number}`, x: Math.min(680, Math.max(20, x)), y: Math.min(580, Math.max(20, y)) }]);
  };
  const save = async () => {
    setSaving(true);
    try {
      const result = await api.saveRoute({
        name: routeName,
        code: 'ROUTE-12',
        morning_departure: '07:50',
        evening_departure: '16:30',
        stops: stops.map((stop, index) => ({
          name: stop.name,
          latitude: 9.91 + stop.y / 100000,
          longitude: 78.12 + stop.x / 100000,
          stop_order: index + 1,
        })),
      }, routeId);
      if (result.id) setRouteId(result.id);
      notify('Route saved');
    } catch (error) {
      notify(`Could not save route: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };
  return <main className="flex flex-col gap-lg p-lg lg:p-2xl">
    <div className="flex flex-wrap items-center justify-between gap-md"><div><h1 className="font-headline text-headline-md">Interactive Route &amp; Stop Builder</h1><p className="font-body text-body-md text-on-surface-variant">Drag stops to reorder or click anywhere on the road map to drop a new stop pin.</p></div><button className="flex items-center gap-sm rounded-md bg-primary px-xl py-sm font-label text-label-lg text-on-primary disabled:opacity-60" disabled={saving} onClick={save} type="button"><Icon>save</Icon>{saving ? 'Saving…' : 'Save Route'}</button></div>
    <section aria-label="Route Builder Workspace" className="grid min-h-[640px] grid-cols-1 gap-lg lg:grid-cols-12">
      <div className="flex flex-col gap-lg rounded-md border border-outline-variant bg-surface p-lg shadow-sm lg:col-span-5">
        <div className="flex flex-col gap-md border-b border-outline-variant pb-md"><label className="flex flex-col gap-xs font-label text-label-md">Route Name<input className="rounded border border-outline-variant bg-surface-container px-md py-sm font-title text-title-sm" onChange={(event) => setRouteName(event.target.value)} value={routeName} /></label><div className="flex items-center justify-between"><span className="font-label text-label-md">Schedule</span><div className="flex rounded-full bg-surface-container p-xs">{[['morning', 'Morning Pickup'], ['evening', 'Evening Drop']].map(([value, label]) => <button aria-pressed={schedule === value} className={`rounded-full px-md py-xs font-label text-label-md ${schedule === value ? 'bg-primary text-on-primary' : ''}`} key={value} onClick={() => setSchedule(value)} type="button">{label}</button>)}</div></div></div>
        <div className="flex items-center justify-between"><h2 className="font-title text-title-md">Route Stops</h2><span className="rounded-full bg-primary-tint px-sm py-0.5 font-label text-label-md text-on-primary-container">{stops.length} Stops</span></div>
        <div className="flex flex-1 flex-col gap-sm overflow-y-auto">{stops.map((stop, index) => <div className="stop-item flex cursor-grab items-center gap-sm rounded-md border border-outline-variant bg-surface-container p-md active:cursor-grabbing" draggable onDragOver={(event) => event.preventDefault()} onDragStart={() => setDragged(index)} onDrop={() => reorder(index)} key={stop.id}><Icon className="shrink-0 text-outline">drag_indicator</Icon><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-sm"><span className="truncate font-title text-title-sm">{stop.name}</span><span className="shrink-0 rounded border border-outline-variant bg-surface px-sm py-0.5 font-mono text-mono-sm text-on-surface-variant">80m</span></div><div className="flex flex-wrap gap-md font-body text-body-sm text-on-surface-variant"><span>Morning: {index < 2 ? '07:50 AM' : '08:05 AM'}</span><span>Evening: {index < 2 ? '05:15 PM' : '04:55 PM'}</span></div></div><button aria-label={`Remove ${stop.name}`} className="rounded p-xs text-on-surface-variant hover:bg-alert-red-container hover:text-alert-red" onClick={() => setStops((current) => current.filter((item) => item.id !== stop.id))} type="button"><Icon>close</Icon></button></div>)}</div>
      </div>
      <div className="relative min-h-[600px] overflow-hidden rounded-md border border-outline-variant bg-surface shadow-sm lg:col-span-7"><FleetMap builder onDropStop={dropStop} stops={stops} /><div className="pointer-events-none absolute left-lg top-lg flex items-center gap-xs rounded-full border border-outline-variant bg-surface px-md py-xs shadow-md"><Icon className="text-primary">add_location_alt</Icon><span className="font-label text-label-md">Click anywhere on road to drop Stop Pin (80m Geofence)</span></div></div>
    </section>
  </main>;
}
