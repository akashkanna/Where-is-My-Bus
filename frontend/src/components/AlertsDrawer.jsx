import { useState } from 'react';
import Icon from './Icon.jsx';

export default function AlertsDrawer({ open, alerts, onClose }) {
  const [filter, setFilter] = useState('all');
  if (!open) return null;
  const visible = alerts.filter((alert) => filter === 'all' || alert.type === filter);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#191c1e66]" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside aria-label="Alerts and Announcements" className="flex h-full w-full max-w-md flex-col border-l border-outline-variant bg-surface shadow-xl">
        <header className="flex items-center justify-between border-b border-outline-variant p-lg">
          <div><h2 className="font-title text-title-lg text-on-surface">Alerts &amp; Announcements</h2><p className="font-body text-body-sm text-on-surface-variant">Real-time fleet updates</p></div>
          <button aria-label="Close alerts drawer" className="rounded-full bg-surface-container p-sm" onClick={onClose} type="button"><Icon>close</Icon></button>
        </header>
        <div className="flex gap-sm overflow-x-auto px-lg pt-md">
          {[['all', 'All'], ['arrival', 'Arrival Alerts'], ['delay', 'Delays & Broadcasts']].map(([value, label]) => (
            <button aria-pressed={filter === value} className={`shrink-0 rounded-full px-md py-xs font-label text-label-md ${filter === value ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant'}`} key={value} onClick={() => setFilter(value)} type="button">{label}</button>
          ))}
        </div>
        <div className="flex-1 space-y-md overflow-y-auto p-lg">
          {visible.map((alert) => (
            <article className={`flex flex-col gap-xs rounded-md border p-md ${alert.type === 'delay' ? 'border-delay-amber bg-delay-amber-container text-on-delay-amber-container' : 'border-outline-variant bg-surface-container text-on-surface'}`} key={alert.id}>
              <div className="flex justify-between gap-sm"><h3 className="font-label text-label-md">{alert.title}</h3><span className="font-body text-body-sm">{alert.time}</span></div>
              <p className="font-body text-body-md">{alert.message}</p>
            </article>
          ))}
          {!visible.length && <p className="py-8 text-center font-body text-body-md text-on-surface-variant">No alerts in this category.</p>}
        </div>
      </aside>
    </div>
  );
}
