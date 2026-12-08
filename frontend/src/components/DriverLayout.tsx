import { NavLink, Outlet } from 'react-router-dom';
import Icon from './Icon.tsx';
import { useTransit } from '../context/TransitContext.tsx';
import { api } from '../services/api.ts';

const links = [
  ['/driver/dashboard', 'dashboard', 'Dashboard'],
  ['/driver/trip', 'route', 'Current Trip'],
  ['/driver/alerts', 'notifications_active', 'Alerts'],
];

export default function DriverLayout() {
  const { user, navigate, setUser } = useTransit();
  const signOut = async () => {
    try { await api.logout(); } catch { /* Always clear local auth state if the API session has already expired. */ }
    setUser(null);
    navigate('/login');
  };
  return (
    <div className="min-h-screen bg-surface-container">
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface px-lg py-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-md">
          <div className="flex items-center gap-sm"><span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-on-primary"><Icon filled>directions_bus</Icon></span><div><div className="font-title text-title-md">CampusTransit Driver</div><div className="font-body text-body-sm text-on-surface-variant">Fleet operations</div></div></div>
          <nav aria-label="Driver navigation" className="flex flex-wrap gap-xs">{links.map(([path, icon, label]) => <NavLink className={({ isActive }) => `flex items-center gap-xs rounded-md px-md py-sm font-label text-label-md ${isActive ? 'bg-primary-tint text-on-primary-container' : 'text-on-surface-variant hover:bg-surface-container'}`} key={path} to={path}><Icon>{icon}</Icon>{label}</NavLink>)}</nav>
          <div className="flex items-center gap-md"><span className="font-label text-label-md">{user?.full_name || 'Ravi Kumar'}</span><button className="rounded-full border border-outline-variant px-md py-sm font-label text-label-md" onClick={signOut} type="button">Sign out</button></div>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
