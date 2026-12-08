import { NavLink, Outlet } from 'react-router-dom';
import { api } from '../services/api.ts';
import { useTransit } from '../context/TransitContext.tsx';

const links = [
  ['/admin', 'Dashboard'],
  ['/admin/buses', 'Buses'],
  ['/admin/routes', 'Routes'],
  ['/admin/stops', 'Stops'],
];

export default function AdminLayout() {
  const { user, setUser, navigate, notify } = useTransit();

  const signOut = async () => {
    try {
      await api.logout();
    } catch (error) {
      notify(`Could not end the administrator session: ${error.message}`);
    } finally {
      setUser(null);
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Where Is My Bus</p>
            <h1 className="mt-1 text-lg font-bold">Admin dashboard</h1>
          </div>
          <nav aria-label="Admin navigation" className="order-3 flex w-full flex-wrap gap-1 border-t border-slate-100 pt-3 sm:order-none sm:w-auto sm:border-0 sm:pt-0">
            {links.map(([path, label]) => (
              <NavLink
                className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-100'}`}
                end={path === '/admin'}
                key={path}
                to={path}
              >{label}</NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-semibold">{user?.admin_id}</span>
              <span className="block text-xs text-slate-500">{user?.organization_name}</span>
            </span>
            <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50" onClick={signOut} type="button">Sign out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  );
}
