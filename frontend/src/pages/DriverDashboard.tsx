import { FormEvent, useEffect, useState } from 'react';
import Icon from '../components/Icon.tsx';
import { formatTime } from '../components/StopTimeline.tsx';
import { useTransit } from '../context/TransitContext.tsx';
import { api, DriverTrip, DriverTripDashboard, RouteStop, TripPeriod, TripPosition } from '../services/api.ts';

const gpsOptions = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };
const alertOptions = [
  { label: 'Traffic Delay', icon: 'traffic', style: 'border-amber-300 bg-amber-50 text-amber-950' },
  { label: 'Breakdown / Tyre Puncture', icon: 'car_repair', style: 'border-red-300 bg-red-50 text-red-900' },
  { label: 'Bus Full', icon: 'groups', style: 'border-slate-200 bg-slate-100 text-slate-900' },
] as const;

function gpsPayload({ coords }: GeolocationPosition): TripPosition {
  return { latitude: coords.latitude, longitude: coords.longitude, accuracy_m: coords.accuracy, speed_mps: coords.speed };
}

function distanceToStop(trip: DriverTrip, stop: RouteStop) {
  if (trip.latitude == null || trip.longitude == null || stop.latitude == null || stop.longitude == null) return null;
  const radians = Math.PI / 180;
  const latitude = (stop.latitude - trip.latitude) * radians;
  const longitude = (stop.longitude - trip.longitude) * radians;
  const a = Math.sin(latitude / 2) ** 2 + Math.cos(trip.latitude * radians) * Math.cos(stop.latitude * radians) * Math.sin(longitude / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export default function DriverDashboard() {
  const { user, setUser, navigate } = useTransit();
  const [dashboard, setDashboard] = useState<DriverTripDashboard | null>(null);
  const [trip, setTrip] = useState<DriverTrip | null>(null);
  const [period, setPeriod] = useState<TripPeriod>('MORNING');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [gpsError, setGpsError] = useState('');
  const [customOpen, setCustomOpen] = useState(false);
  const [customAlert, setCustomAlert] = useState('');

  useEffect(() => {
    let active = true;
    api.myTrip()
      .then((current) => {
        if (!active) return;
        setDashboard(current);
        setTrip(current.trip);
        if (current.trip) setPeriod(current.trip.service_period);
      })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const tripKey = trip?.trip_key;
  useEffect(() => {
    if (!tripKey || !navigator.geolocation) return;
    let active = true;
    let pending = false;
    let lastUpdate = 0;
    const publish = async (position: GeolocationPosition) => {
      if (!active || pending || Date.now() - lastUpdate < 5000) return;
      pending = true;
      lastUpdate = Date.now();
      try {
        const updated = await api.changeTrip('location', { trip_key: tripKey, ...gpsPayload(position) });
        if (active && updated) {
          setGpsError('');
          setTrip((current) => current?.trip_key === tripKey ? {
            ...current,
            passed_count: Math.max(current.passed_count, updated.passed_count),
            gps_fresh: updated.gps_fresh,
            location_at: updated.location_at,
            latitude: updated.latitude,
            longitude: updated.longitude,
            accuracy_m: updated.accuracy_m,
            speed_mps: updated.speed_mps,
          } : current);
        }
      } catch (failure) {
        if (!active) return;
        setGpsError(failure.message);
        if (failure.status === 401 || failure.status === 422) setTrip(null);
      } finally {
        pending = false;
      }
    };
    const reportGpsError = () => { if (active) setGpsError('GPS is unavailable. Check device location and browser permission.'); };
    const watch = navigator.geolocation.watchPosition(publish, reportGpsError, gpsOptions);
    const heartbeat = window.setInterval(() => {
      if (Date.now() - lastUpdate >= 30000) navigator.geolocation.getCurrentPosition(publish, reportGpsError, gpsOptions);
    }, 30000);
    return () => {
      active = false;
      window.clearInterval(heartbeat);
      navigator.geolocation.clearWatch(watch);
    };
  }, [tripKey]);

  const { bus, route, buses } = dashboard ?? { bus: null, route: null, buses: [] };
  const routeStops = route?.stops ?? [];
  const stops = period === 'EVENING' ? [...routeStops].reverse() : routeStops;
  const passed = trip?.passed_count ? stops[trip.passed_count - 1] : undefined;
  const next = stops[trip?.passed_count ?? 0];
  const distance = trip && next && !gpsError ? distanceToStop(trip, next) : null;
  const eta = distance !== null && trip?.speed_mps >= 1 ? Math.max(1, Math.ceil(distance / trip.speed_mps / 60)) : null;
  const stopTime = (stop: RouteStop) => formatTime(period === 'MORNING'
    ? stop.legacy_morning_time ?? stop.arrival_time
    : stop.legacy_evening_time ?? stop.departure_time);

  const chooseBus = async (value: string) => {
    setBusy('bus');
    setError('');
    setGpsError('');
    try {
      const current = await api.myTrip(value ? Number(value) : undefined);
      setDashboard(current);
      setTrip(current.trip);
      if (current.trip) setPeriod(current.trip.service_period);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy('');
    }
  };

  const startTrip = async () => {
    if (!bus) return;
    setError('');
    setGpsError('');
    if (!navigator.geolocation) {
      setError('GPS requires HTTPS or localhost.');
      return;
    }
    setBusy('start');
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, gpsOptions);
      });
      const started = await api.changeTrip('start', { bus_id: bus.id, service_period: period, ...gpsPayload(position) });
      setTrip(started);
      if (started) setPeriod(started.service_period);
    } catch (failure) {
      setError(failure.code === 1 ? 'Allow location access to start the trip.' : failure.message || 'Could not get a GPS fix.');
    } finally {
      setBusy('');
    }
  };

  const updateTrip = async (action: 'end' | 'progress' | 'alert', message?: string) => {
    if (!trip) return;
    setBusy(action);
    setError('');
    try {
      const updated = await api.changeTrip(action, { trip_key: trip.trip_key, passed_count: trip.passed_count, message });
      setTrip(updated);
      if (action === 'alert') {
        setCustomOpen(false);
        setCustomAlert('');
      }
      if (action === 'end') setGpsError('');
    } catch (failure) {
      setError(failure.message);
      if (failure.status === 401) setTrip(null);
    } finally {
      setBusy('');
    }
  };

  const signOut = async () => {
    setBusy('signout');
    setError('');
    try {
      await api.logout();
      setUser(null);
      navigate('/driver/login', { replace: true });
    } catch (failure) {
      if (failure.status === 401) {
        setUser(null);
        navigate('/driver/login', { replace: true });
      } else setError(failure.message);
    } finally {
      setBusy('');
    }
  };

  const gpsActive = Boolean(trip?.gps_fresh && !gpsError);
  const displayName = user.driver_name || user.driver_id;
  return (
    <main className="mx-auto min-h-screen max-w-2xl bg-white shadow-sm sm:min-h-[90dvh] sm:rounded-2xl sm:border sm:border-slate-200 md:my-6">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-slate-200 bg-gradient-to-b from-slate-100 to-white px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-800">{displayName.slice(0, 2).toUpperCase()}</span>
          <div className="min-w-0">
            <h1 className="break-words text-sm font-bold text-slate-950 sm:text-base">{displayName}</h1>
            <p className="break-words text-xs font-semibold text-blue-700">{bus ? 'Bus ' + bus.bus_number : 'Driver dashboard'}</p>
          </div>
        </div>
        <span className={'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold ' + (gpsActive ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-600')} role="status">
          <Icon>{gpsActive ? 'my_location' : 'location_disabled'}</Icon>{gpsActive ? (trip.accuracy_m <= 25 ? 'GPS active · High accuracy' : 'GPS active') : (trip ? 'Waiting for GPS' : 'GPS inactive')}
        </span>
      </header>

      <div className="space-y-4 px-4 py-4 sm:px-6 sm:py-5">
        {loading && <p className="text-sm text-slate-600" role="status">Loading your route…</p>}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
        {gpsError && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">{gpsError}</p>}
        {!loading && dashboard && (
          <section className="space-y-2 rounded-xl border border-slate-200 bg-slate-100 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700" htmlFor="driver-bus">Select Bus</label>
              {!trip && <button className="min-h-11 rounded-lg px-2 text-blue-800 hover:bg-blue-50 disabled:opacity-60" disabled={Boolean(busy)} onClick={() => void chooseBus('')} type="button"><span className="text-xs font-semibold">Refresh buses</span></button>}
            </div>
            <select className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-slate-900" disabled={Boolean(trip || busy) || buses.length === 0} id="driver-bus" onChange={(event) => void chooseBus(event.target.value)} value={bus?.id ?? ''}>
              <option value="">{buses.length ? 'Choose an available bus' : 'No buses available for a trip'}</option>
              {buses.map((available) => <option key={available.id} value={available.id}>Bus {available.bus_number} · {available.bus_name}</option>)}
            </select>
            {busy === 'bus' && <p className="text-xs text-slate-600" role="status">Loading route…</p>}
          </section>
        )}

        {bus && (
          <>
            <section className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-100 p-3.5">
              <label className="block text-xs font-semibold text-slate-700">Active Route
                <select className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-slate-900" defaultValue={route?.id ?? ''} disabled={!route || Boolean(trip)} key={route?.id}>
                  {route ? <option value={route.id}>Route {route.code} · {route.name}</option> : <option value="">No route assigned</option>}
                </select>
              </label>
              <div aria-label="Trip period" className="grid grid-cols-2 gap-1 rounded-full border border-slate-200 bg-white p-1" role="group">
                {([{ id: 'MORNING', label: 'Morning Pickup', icon: 'light_mode' }, { id: 'EVENING', label: 'Evening Drop', icon: 'dark_mode' }] as const).map((item) => (
                  <button aria-pressed={period === item.id} className={'flex min-h-10 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 ' + (period === item.id ? 'bg-[#176ee3] text-white' : 'text-slate-700 hover:bg-slate-100')} disabled={Boolean(trip || busy)} key={item.id} onClick={() => setPeriod(item.id)} type="button">
                    <Icon>{item.icon}</Icon><span className="text-xs font-semibold">{item.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <button className={'flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-xl px-4 py-3 text-white shadow-sm disabled:opacity-60 ' + (trip ? 'bg-red-700 hover:bg-red-800' : 'bg-green-800 hover:bg-green-900')} disabled={Boolean(busy) || (!trip && (bus.status !== 'ACTIVE' || stops.length < 2))} onClick={() => void (trip ? updateTrip('end') : startTrip())} type="button">
              <span className="flex items-center gap-2 text-lg font-extrabold"><Icon filled>{trip ? 'stop_circle' : 'play_circle'}</Icon>{busy === 'start' ? 'GETTING GPS…' : busy === 'end' ? 'ENDING TRIP…' : trip ? 'END TRIP' : 'START TRIP'}</span>
              <span className="text-xs">{trip ? 'Bus is active for passengers' : 'Share live GPS with passengers during your trip'}</span>
            </button>

            <section aria-labelledby="driver-timeline-title" className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold" id="driver-timeline-title">Live Mini-Timeline</h2>
                {distance !== null && <span className="text-xs font-semibold text-blue-700">{(distance / 1000).toFixed(1)} km away{eta && ' · ~' + eta + ' min'}</span>}
              </div>
              <ol className="mt-2 space-y-2">
                <li className="flex items-center gap-2 border-l-2 border-emerald-600 pl-2 text-sm"><span className="min-w-0 flex-1 break-words text-slate-600">Passed: {passed?.stop_name ?? '—'}</span>{passed && <span className="shrink-0 text-xs text-emerald-800">{stopTime(passed)}</span>}</li>
                <li className="flex items-center gap-2 border-l-2 border-blue-600 pl-2 text-sm"><span className="min-w-0 flex-1 break-words font-semibold">Next: {next?.stop_name ?? (trip ? 'Route complete' : '—')}</span>{next && <span className="shrink-0 text-xs text-blue-700">{stopTime(next)}</span>}</li>
              </ol>
              {trip && next && <button className="mt-2 min-h-11 rounded-lg bg-blue-50 px-3 text-blue-800 hover:bg-blue-100" disabled={Boolean(busy)} onClick={() => void updateTrip('progress')} type="button"><span className="text-xs font-semibold">Mark next stop passed</span></button>}
            </section>

            <section aria-labelledby="driver-alerts-title">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
                <h2 className="text-sm font-bold" id="driver-alerts-title">Quick Broadcast Alert</h2>
                <span className="text-xs text-slate-600">{trip ? 'In-app alerts' : 'Start trip to send'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {alertOptions.map(({ label, icon, style }) => (
                  <button className={'flex min-h-12 min-w-0 items-center gap-2 rounded-lg border px-2.5 py-2 text-left disabled:opacity-50 ' + style} disabled={!trip || Boolean(busy)} key={label} onClick={() => void updateTrip('alert', label)} type="button">
                    <Icon className="shrink-0">{icon}</Icon><span className="text-xs font-semibold">{label}</span>
                  </button>
                ))}
                <button aria-expanded={customOpen} className="flex min-h-12 min-w-0 items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-left text-indigo-900 disabled:opacity-50" disabled={!trip || Boolean(busy)} onClick={() => setCustomOpen((open) => !open)} type="button">
                  <Icon className="shrink-0">sms</Icon><span className="text-xs font-semibold">Custom Message</span>
                </button>
              </div>
              {trip && customOpen && (
                <form className="mt-2 space-y-2 rounded-xl border border-slate-200 p-3" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void updateTrip('alert', customAlert.trim()); }}>
                  <label className="block text-sm font-medium">Message to passengers
                    <textarea className="mt-1.5 min-h-20 w-full rounded-lg border border-slate-300 p-2" maxLength={200} onChange={(event) => setCustomAlert(event.target.value)} required value={customAlert} />
                  </label>
                  <button className="min-h-11 rounded-lg bg-blue-700 px-3 text-white disabled:opacity-60" disabled={Boolean(busy) || !customAlert.trim()} type="submit">Send alert</button>
                </form>
              )}
              {trip?.alert_message && <p className="mt-2 break-words text-xs text-slate-700" role="status">Last alert: {trip.alert_message}</p>}
            </section>
          </>
        )}
        <button className="min-h-11 rounded-lg px-2 text-slate-600 hover:bg-slate-100 disabled:opacity-60" disabled={Boolean(busy)} onClick={() => void signOut()} type="button"><span className="text-sm font-medium">Sign out</span></button>
      </div>
    </main>
  );
}
