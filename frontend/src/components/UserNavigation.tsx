import { Link } from 'react-router-dom';
import Icon from './Icon.tsx';

export function UserHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link className="flex min-h-11 items-center gap-3" to="/">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-700 text-white"><Icon filled>directions_bus</Icon></span>
          <span className="text-lg font-bold tracking-tight sm:text-xl">Where Is My Bus</span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center justify-between gap-2 text-sm md:flex">
          <Link className="min-h-11 flex items-center rounded-lg px-3 font-medium text-slate-600 hover:text-blue-700" to="/">Home</Link>
          <Link className="min-h-11 flex items-center rounded-lg px-3 font-medium text-slate-600 hover:text-blue-700" to="/#search">Search Buses</Link>
          <Link className="min-h-11 flex items-center rounded-lg px-3 font-medium text-slate-600 hover:text-blue-700" to="/#routes">Routes</Link>
          <Link className="min-h-11 flex items-center rounded-lg px-3 font-medium text-slate-600 hover:text-blue-700" to="/driver/login">Driver</Link>
          <Link className="min-h-11 flex items-center rounded-lg border border-slate-300 px-3 font-medium text-slate-700 hover:bg-slate-50" to="/admin/login">Admin</Link>
        </nav>
      </div>
    </header>
  );
}

type UserBottomNavProps = {
  active?: 'home' | 'routes';
};

export function UserBottomNav({ active }: UserBottomNavProps) {
  const linkClass = (isActive: boolean) => `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium active:bg-blue-50 ${isActive ? 'text-blue-700' : 'text-slate-600'}`;

  return (
    <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-4">
        <Link aria-current={active === 'home' ? 'page' : undefined} className={linkClass(active === 'home')} to="/">
          <Icon filled={active === 'home'}>home</Icon><span>Home</span>
        </Link>
        <Link aria-current={active === 'routes' ? 'page' : undefined} className={linkClass(active === 'routes')} id="nav-routes" to="/#routes">
          <Icon>route</Icon><span>Routes</span>
        </Link>
        <Link className={linkClass(false)} to="/driver/login">
          <Icon>badge</Icon><span>Driver</span>
        </Link>
        <Link className={linkClass(false)} to="/admin/login">
          <Icon>admin_panel_settings</Icon><span>Admin</span>
        </Link>
      </div>
    </nav>
  );
}
