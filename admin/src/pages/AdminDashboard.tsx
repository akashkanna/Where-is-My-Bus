import { useEffect, useState } from 'react';
import { api } from '../../../user-driver/src/services/api.ts';
import { useTransit } from '../../../user-driver/src/context/TransitContext.tsx';

type Counts = { buses: number; routes: number; stops: number };

export default function AdminDashboard() {
  const { notify } = useTransit();
  const [counts, setCounts] = useState<Counts | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.buses(), api.routes(), api.stops()])
      .then(([buses, routes, stops]) => {
        if (active) setCounts({ buses: buses.length, routes: routes.length, stops: stops.length });
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message);
          notify(`Could not load dashboard data: ${loadError.message}`);
        }
      });
    return () => { active = false; };
  }, [notify]);

  return (
    <section>
      <div>
        <p className="text-sm font-semibold text-blue-700">Overview</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">Transport management</h2>
        <p className="mt-2 text-slate-600">Manage buses, routes, and the stops served on each route.</p>
      </div>
      {error && <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">Dashboard data is unavailable.</p>}
      {!counts && !error && <p className="mt-6 text-sm text-slate-500" role="status">Loading dashboard…</p>}
      {counts && (
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {[
            ['Buses', counts.buses, '/admin/buses'],
            ['Routes', counts.routes, '/admin/routes'],
            ['Bus stops', counts.stops, '/admin/stops'],
          ].map(([label, count, href]) => (
            <a className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 sm:p-5" href={String(href)} key={String(label)}>
              <span className="text-sm font-medium text-slate-500">{label}</span>
              <span className="mt-2 block text-3xl font-bold text-slate-900">{count}</span>
              <span className="mt-3 inline-block text-sm font-semibold text-blue-700">Manage {String(label).toLowerCase()} →</span>
            </a>
          ))}
        </div>
      )}
      <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <h3 className="font-semibold text-blue-950">Public bus search</h3>
        <p className="mt-1 text-sm text-blue-900">Passengers can search route schedules without an account. No live location is shown.</p>
      </div>
    </section>
  );
}
