import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { useTransit } from '../context/TransitContext.tsx';

export default function UserAlertsPage() {
  const { alerts } = useTransit();
  const [filter, setFilter] = useState('all');
  const filtered = alerts.filter((alert) => filter === 'all' || alert.type === filter);
  return <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-lg bg-surface-container p-lg lg:p-2xl">
    <header className="flex items-center justify-between gap-md"><div><p className="font-label text-label-sm text-on-surface-variant">USER PANEL</p><h1 className="font-headline text-headline-lg">Alerts</h1></div><Link className="flex items-center gap-xs rounded-md border border-outline-variant bg-surface px-md py-sm font-label text-label-md" to="/user/home"><Icon>arrow_back</Icon>Back to Home</Link></header>
    <div className="flex flex-wrap gap-sm">{[['all', 'All'], ['arrival', 'Arrival Alerts'], ['delay', 'Delays & Broadcasts']].map(([value, label]) => <button aria-pressed={filter === value} className={`rounded-full px-md py-sm font-label text-label-md ${filter === value ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface-variant'}`} key={value} onClick={() => setFilter(value)} type="button">{label}</button>)}</div>
    <section className="flex flex-col gap-md">{filtered.map((alert) => <article className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm" key={alert.id}><div className="flex justify-between gap-md"><h2 className="font-title text-title-md">{alert.title}</h2><time className="shrink-0 font-body text-body-sm text-on-surface-variant">{alert.time || alert.starts_at || 'Just now'}</time></div><p className="mt-xs font-body text-body-md text-on-surface-variant">{alert.message}</p></article>)}{!filtered.length && <p className="rounded-md bg-surface p-lg font-body text-body-md text-on-surface-variant">No alerts in this category.</p>}</section>
  </main>;
}
