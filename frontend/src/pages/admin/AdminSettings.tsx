import { useEffect, useState } from 'react';
import { useTransit } from '../../context/TransitContext.tsx';
import { api } from '../../services/api.ts';

export default function AdminSettings() {
  const { settings, setSettings, notify } = useTransit();
  const [form, setForm] = useState(settings);
  useEffect(() => setForm(settings), [settings]);
  const submit = async (event) => {
    event.preventDefault();
    try {
      const next = { ...form, refresh: Number(form.refresh), alerts: Boolean(form.alerts) };
      await api.saveSettings(next);
      setSettings(next);
      notify('Settings saved');
    } catch (error) { notify(`Could not save settings: ${error.message}`); }
  };
  return <main className="flex flex-col gap-lg p-lg lg:p-2xl">
    <div><h1 className="font-headline text-headline-lg">Settings</h1><p className="font-body text-body-md text-on-surface-variant">Configure the tenant workspace and live fleet updates.</p></div>
    <form className="flex max-w-2xl flex-col gap-lg rounded-md border border-outline-variant bg-surface p-lg shadow-sm" onSubmit={submit}><label className="flex flex-col gap-xs font-label text-label-md">Organization name<input className="rounded border border-outline-variant bg-surface-container px-md py-sm font-body text-body-md" onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required value={form.name || ''} /></label><label className="flex flex-col gap-xs font-label text-label-md">Refresh interval (seconds)<input className="rounded border border-outline-variant bg-surface-container px-md py-sm font-mono text-mono-md" min="1" onChange={(event) => setForm((current) => ({ ...current, refresh: event.target.value }))} required type="number" value={form.refresh || 15} /></label><label className="flex items-center justify-between font-body text-body-md">Enable announcements<input checked={Boolean(form.alerts)} className="accent-primary" onChange={(event) => setForm((current) => ({ ...current, alerts: event.target.checked }))} type="checkbox" /></label><button className="self-start rounded-md bg-primary px-xl py-md font-label text-label-lg text-on-primary" type="submit">Save Settings</button></form>
  </main>;
}
