import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import Icon from '../../user-driver/src/components/Icon.tsx';
import { api } from '../../user-driver/src/services/api.ts';
import { useTransit } from '../../user-driver/src/context/TransitContext.tsx';
import { userPortalUrl } from '../../user-driver/src/services/portalLinks.ts';

const links = [
  ['/admin', 'Dashboard'],
  ['/admin/buses', 'Buses'],
  ['/admin/drivers', 'Drivers'],
  ['/admin/routes', 'Routes'],
  ['/admin/stops', 'Stops'],
];

export default function AdminLayout() {
  const { user, notify } = useTransit();
  const [navigationOpen, setNavigationOpen] = useState(false);

  useEffect(() => {
    if (!navigationOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNavigationOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [navigationOpen]);

  const signOut = async () => {
    try {
      await api.logout();
    } catch (error) {
      notify(`Could not end the administrator session: ${error.message}`);
    } finally {
      window.location.replace(userPortalUrl('/'));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-3 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <button
                aria-controls={navigationOpen ? 'admin-mobile-navigation' : undefined}
                aria-expanded={navigationOpen}
                aria-label={navigationOpen ? 'Close admin navigation' : 'Open admin navigation'}
                className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
                onClick={() => setNavigationOpen((open) => !open)}
                type="button"
              >
                <Icon>{navigationOpen ? 'close' : 'menu'}</Icon>
              </button>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700 sm:text-xs">Where Is My Bus</p>
                <h1 className="truncate text-base font-bold sm:mt-1 sm:text-lg">Admin dashboard</h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="hidden text-right sm:block">
                <span className="block text-sm font-semibold">{user?.admin_id}</span>
                <span className="block text-xs text-slate-500">{user?.organization_name}</span>
              </span>
              <button className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:px-4" onClick={signOut} type="button">Sign out</button>
            </div>
          </div>
          <nav aria-label="Admin navigation" className="mt-3 hidden gap-1 border-t border-slate-100 pt-3 md:flex">
            {links.map(([path, label]) => (
              <NavLink
                className={({ isActive }) => `min-h-11 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-100'}`}
                end={path === '/admin'}
                key={path}
                to={path}
              >{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      {navigationOpen && (
        <div aria-label="Admin navigation" aria-modal="true" className="fixed inset-0 z-50 md:hidden" role="dialog">
          <button aria-label="Close admin navigation" className="absolute inset-0 h-full w-full bg-slate-950/40" onClick={() => setNavigationOpen(false)} type="button" />
          <nav
            aria-label="Mobile admin navigation"
            className="relative flex h-full w-[min(86vw,20rem)] flex-col bg-white px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl"
            id="admin-mobile-navigation"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Where Is My Bus</p>
                <p className="mt-1 text-lg font-bold">Admin menu</p>
                <p className="mt-1 truncate text-sm text-slate-500">{user?.organization_name}</p>
              </div>
              <button aria-label="Close menu" className="grid min-h-11 min-w-11 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" onClick={() => setNavigationOpen(false)} type="button">
                <Icon>close</Icon>
              </button>
            </div>
            <div className="space-y-1">
              {links.map(([path, label]) => (
                <NavLink
                  className={({ isActive }) => `flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold ${isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-50'}`}
                  end={path === '/admin'}
                  key={path}
                  onClick={() => setNavigationOpen(false)}
                  to={path}
                >{label}</NavLink>
              ))}
            </div>
            <div className="mt-auto border-t border-slate-100 pt-4">
              <p className="truncate text-sm font-semibold">{user?.admin_id}</p>
              <button className="mt-3 min-h-11 w-full rounded-lg border border-slate-300 px-4 text-left text-sm font-medium text-slate-700 hover:bg-slate-50" onClick={signOut} type="button">Sign out</button>
            </div>
          </nav>
        </div>
      )}
      <main className="mx-auto max-w-7xl p-3 pb-8 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  );
}
