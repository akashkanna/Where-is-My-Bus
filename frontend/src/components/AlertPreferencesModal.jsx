import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';

export default function AlertPreferencesModal({ open, stops, value, onSave, onClose }) {
  const [preferences, setPreferences] = useState(value);
  useEffect(() => setPreferences(value), [value, open]);
  if (!open) return null;
  const update = (key, next) => setPreferences((current) => ({ ...current, [key]: next }));
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-[#191c1e66] p-lg" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-labelledby="prefs-title" aria-modal="true" className="flex max-h-[85vh] w-full max-w-md flex-col gap-lg overflow-auto rounded-md border border-outline-variant bg-surface p-xl shadow-xl" role="dialog">
        <header className="flex items-center justify-between"><h2 className="font-title text-title-lg" id="prefs-title">Arrival Alert Preferences</h2><button aria-label="Close modal" onClick={onClose} type="button"><Icon>close</Icon></button></header>
        <label className="flex flex-col gap-xs font-label text-label-md">My Boarding Stop
          <select className="rounded bg-surface-container px-md py-sm font-title text-title-sm" onChange={(event) => update('stop', event.target.value)} value={preferences.stop}>
            {stops.map((stop) => <option key={stop}>{stop}</option>)}
          </select>
        </label>
        <fieldset className="space-y-sm"><legend className="mb-sm font-label text-label-md">Alert Timing</legend>
          {[['one', 'Notify 1 stop before'], ['two', 'Notify 2 stops before'], ['ten', 'Notify 10 mins before']].map(([value, label]) => (
            <label className={`flex cursor-pointer items-center gap-sm rounded border p-sm ${preferences.timing === value ? 'border-primary bg-primary-tint' : 'border-outline-variant bg-surface-container'}`} key={value}>
              <input checked={preferences.timing === value} className="accent-primary" name="alert-timing" onChange={() => update('timing', value)} type="radio" value={value} /><span className="font-body text-body-md">{label}</span>
            </label>
          ))}
        </fieldset>
        <div className="space-y-sm border-t border-outline-variant pt-sm">
          {[['push', 'Browser Push Notifications'], ['delay', 'Delay / Breakdown Alerts']].map(([key, label]) => (
            <label className="flex items-center justify-between font-body text-body-md" key={key}>{label}<input checked={preferences[key]} className="accent-primary" onChange={(event) => update(key, event.target.checked)} type="checkbox" /></label>
          ))}
        </div>
        <button className="rounded-md bg-primary px-xl py-md font-label text-label-lg text-on-primary" onClick={() => onSave(preferences)} type="button">Save Preferences</button>
      </section>
    </div>
  );
}
