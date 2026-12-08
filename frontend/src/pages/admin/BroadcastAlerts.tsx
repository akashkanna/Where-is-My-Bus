import { useState } from 'react';
import { useTransit } from '../../context/TransitContext.tsx';

export default function BroadcastAlerts() {
  const { alerts, addAlert, notify, adminSearch } = useTransit();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const published = await addAlert({ type: 'delay', alert_type: 'INFO', title: title.trim(), message: message.trim() });
    setTitle(''); setMessage('');
    if (published) notify('Announcement published to User alerts');
    setBusy(false);
  };
  const visibleAlerts = alerts.filter((alert) => `${alert.title} ${alert.message}`.toLowerCase().includes(adminSearch.toLowerCase()));
  return <main className="flex flex-col gap-lg p-lg lg:p-2xl">
    <div><h1 className="font-headline text-headline-lg">Broadcast Alerts</h1><p className="font-body text-body-md text-on-surface-variant">Publish service notices to the User alerts drawer.</p></div>
    <section className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm"><form className="flex max-w-2xl flex-col gap-md" onSubmit={submit}><label className="flex flex-col gap-xs font-label text-label-md">Announcement title<input className="rounded border border-outline-variant bg-surface-container px-md py-sm font-body text-body-md" onChange={(event) => setTitle(event.target.value)} required value={title} /></label><label className="flex flex-col gap-xs font-label text-label-md">Message<textarea className="min-h-28 rounded border border-outline-variant bg-surface-container px-md py-sm font-body text-body-md" onChange={(event) => setMessage(event.target.value)} required value={message} /></label><button className="self-start rounded-md bg-primary px-lg py-sm font-label text-label-md text-on-primary disabled:opacity-60" disabled={busy} type="submit">{busy ? 'Publishing…' : 'Publish Alert'}</button></form></section>
    <section className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm"><h2 className="mb-md font-title text-title-md">Announcement History</h2><div className="space-y-md">{visibleAlerts.map((alert) => <article className="border-b border-outline-variant py-md last:border-0" key={alert.id}><h3 className="font-title text-title-sm">{alert.title}</h3><p className="font-body text-body-md text-on-surface-variant">{alert.message}</p><time className="font-body text-body-sm text-primary">{alert.time || alert.created_at || 'Just now'}</time></article>)}</div></section>
  </main>;
}
