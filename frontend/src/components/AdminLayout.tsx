import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import Icon from './Icon.tsx';
import { useTransit } from '../context/TransitContext.tsx';
import { api } from '../services/api.ts';

const links = [
  ['/', 'dashboard', 'Dashboard (Live Fleet)'],
  ['/builder', 'alt_route', 'Routes & Stops Builder'],
  ['/buses-drivers', 'directions_bus', 'Buses & Drivers'],
  ['/users', 'group', 'Users'],
  ['/broadcast-alerts', 'campaign', 'Broadcast Alerts'],
  ['/settings', 'settings', 'Settings'],
];

export default function AdminLayout() {
  const { buses, user, navigate, setUser, setAlertsOpen, adminSearch, setAdminSearch } = useTransit();
  const [profileOpen, setProfileOpen] = useState(false);
  const signOut = async () => {
    try { await api.logout(); } catch { /* Always clear local auth state if the API session has already expired. */ }
    setUser(null);
    navigate('/login');
  };
  return (
    <div className="admin-shell flex min-h-screen bg-surface-container">
      <aside className="admin-sidebar flex w-64 shrink-0 flex-col justify-between border-r border-outline-variant bg-surface p-lg">
        <div className="flex flex-col gap-xl"><div className="flex items-center gap-sm px-sm"><span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-on-primary shadow-sm"><Icon filled>directions_bus</Icon></span><div><div className="font-title text-title-md">CampusTransit</div><div className="font-body text-body-sm text-on-surface-variant">Fleet Admin Console</div></div></div>
          <nav aria-label="Admin Sidebar" className="flex flex-col gap-xs">{links.map(([path, icon, label]) => <NavLink className={({ isActive }) => `flex items-center gap-md rounded-md px-md py-sm font-label text-label-lg transition ${isActive ? 'bg-primary-tint text-on-primary-container' : 'text-on-surface-variant hover:bg-surface-container'}`} end={path === '/'} key={path} to={path === '/' ? '/admin' : `/admin${path}`}><Icon>{icon}</Icon><span>{label}</span></NavLink>)}</nav>
        </div><div className="flex items-center justify-between gap-sm rounded-md border border-outline-variant bg-surface-container p-md"><div><div className="font-label text-label-md">Tenant: TCE-2026</div><div className="font-body text-body-sm text-on-surface-variant">Pro Fleet Plan</div></div><span className="h-2.5 w-2.5 rounded-full bg-live-green" /></div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-lg border-b border-outline-variant bg-surface px-2xl py-md">
          <div className="flex min-w-0 flex-1 items-center gap-lg"><div className="shrink-0"><div className="font-title text-title-md">Thiagarajar College</div><div className="font-body text-body-sm text-on-surface-variant">Transport Operations</div></div><div className="relative w-full max-w-md"><Icon className="absolute left-md top-1/2 -translate-y-1/2 text-outline">search</Icon><input aria-label="Global search" className="w-full rounded-md border border-outline-variant bg-surface-container py-sm pl-3xl pr-md font-body text-body-md" onChange={(event) => setAdminSearch(event.target.value)} placeholder="Search buses, routes, drivers, or stops..." value={adminSearch} /></div></div>
          <div className="flex shrink-0 items-center gap-md"><button className="inline-flex items-center gap-xs rounded-full bg-live-green-container px-md py-xs font-label text-label-md text-on-live-green-container" onClick={() => setAlertsOpen(true)} type="button"><span className="h-2 w-2 animate-pulse rounded-full bg-live-green" />{Math.max(14, buses.length)} Buses Live</button><div className="relative"><button className="flex items-center gap-sm rounded-full border border-outline-variant bg-surface-container px-sm py-xs" onClick={() => setProfileOpen((value) => !value)} type="button"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary font-label text-label-md text-on-primary">SA</span><span className="font-label text-label-md">{user?.full_name || 'Suresh Kumar'}</span><Icon>expand_more</Icon></button>{profileOpen && <div className="absolute right-0 top-full z-30 mt-sm flex min-w-max flex-col rounded-md border border-outline-variant bg-surface p-sm shadow-lg"><button className="whitespace-nowrap px-md py-sm text-left font-label text-label-md hover:bg-surface-container" onClick={() => navigate('/user/home')} type="button">Switch to User View</button><button className="whitespace-nowrap px-md py-sm text-left font-label text-label-md hover:bg-surface-container" onClick={signOut} type="button">Sign out</button></div>}</div></div>
        </header>
        <div className="flex-1"><Outlet /></div>
      </div>
    </div>
  );
}
