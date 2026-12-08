import { useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.tsx';
import DriverQuickAlerts from '../../components/DriverQuickAlerts.tsx';
import { useTransit } from '../../context/TransitContext.tsx';
import { api } from '../../services/api.ts';

const formatDuration = (seconds) => `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export default function DriverDashboard() {
  const { buses, user, notify } = useTransit();
  const [shift, setShift] = useState('MORNING');
  const [trips, setTrips] = useState([]);
  const [tripId, setTripId] = useState('');
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [gpsSignal, setGpsSignal] = useState('GPS Active • High Accuracy');

  useEffect(() => {
    let active = true;
    api.assignedTrips(shift).then((loaded) => {
      if (!active) return;
      setTrips(loaded);
      setTripId((current) => loaded.some((trip) => String(trip.trip_id) === String(current))
        ? current
        : String(loaded.find((trip) => trip.status === 'ACTIVE')?.trip_id ?? loaded.find((trip) => trip.status === 'SCHEDULED')?.trip_id ?? ''));
    }).catch((error) => notify(`Could not load assigned trips: ${error.message}`));
    return () => { active = false; };
  }, [shift, notify]);

  const selectedTrip = trips.find((trip) => String(trip.trip_id) === String(tripId));
  const bus = buses.find((item) => String(item.bus_number) === String(selectedTrip?.bus_number).padStart(2, '0'))
    || buses.find((item) => String(item.bus_number) === String(selectedTrip?.bus_number))
    || buses[0];
  const stops = bus?.stops || [];

  useEffect(() => {
    const isActive = selectedTrip?.status === 'ACTIVE';
    setRunning(isActive);
    setStartedAt(isActive && selectedTrip.started_at ? new Date(`${selectedTrip.started_at.replace(' ', 'T')}${selectedTrip.started_at.includes('Z') ? '' : 'Z'}`).getTime() : isActive ? Date.now() : null);
    setElapsed(0);
    setSpeed(bus?.speed || 0);
  }, [selectedTrip?.trip_id, selectedTrip?.status, selectedTrip?.started_at, bus?.speed]);

  useEffect(() => {
    if (!running || !startedAt) return undefined;
    const timer = window.setInterval(() => setElapsed(Math.max(0, Math.floor((Date.now() - startedAt) / 1000))), 1000);
    return () => window.clearInterval(timer);
  }, [running, startedAt]);

  useEffect(() => {
    if (!running || !selectedTrip?.trip_id) return undefined;
    if (!navigator.geolocation) {
      setGpsSignal('GPS unavailable on this device');
      return undefined;
    }
    setGpsSignal('GPS connecting…');
    const watchId = navigator.geolocation.watchPosition(async (position) => {
      setGpsSignal('GPS Active • High Accuracy');
      setSpeed(Math.round(position.coords.speed ? position.coords.speed * 3.6 : bus?.speed || 0));
      try {
        await api.updateLocation(selectedTrip.trip_id, position.coords.latitude, position.coords.longitude);
      } catch (error) {
        notify(`GPS update failed: ${error.message}`);
      }
    }, (error) => {
      setGpsSignal(`GPS issue: ${error.message}`);
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    return () => navigator.geolocation.clearWatch(watchId);
  }, [running, selectedTrip?.trip_id, bus?.speed, notify]);

  const currentStopIndex = Math.min(stops.length - 1, Math.floor(elapsed / 120));
  const nextStop = stops[Math.min(currentStopIndex + 1, stops.length - 1)] || 'Route stop';
  const passedStop = stops[currentStopIndex] || 'Trip not started';
  const distanceRemaining = Math.max(0, stops.length - currentStopIndex - 1) * 1.6;
  const completedTrips = trips.filter((trip) => trip.status === 'COMPLETED');
  const totalStops = completedTrips.reduce((sum, trip) => sum + Number(trip.stop_count || 0), 0);
  const routeOptions = useMemo(() => trips.filter((trip) => trip.status !== 'COMPLETED' || String(trip.trip_id) === String(tripId)), [trips, tripId]);

  const controlTrip = async () => {
    if (!selectedTrip || selectedTrip.status === 'COMPLETED') {
      notify('No assigned trip is available for this shift');
      return;
    }
    try {
      if (!running) {
        await api.startTrip(selectedTrip.trip_id);
        setTrips((current) => current.map((trip) => String(trip.trip_id) === String(tripId) ? { ...trip, status: 'ACTIVE', started_at: new Date().toISOString() } : trip));
        setRunning(true);
        setStartedAt(Date.now());
        notify('Trip started');
      } else {
        await api.endTrip(selectedTrip.trip_id);
        setTrips((current) => current.map((trip) => String(trip.trip_id) === String(tripId) ? { ...trip, status: 'COMPLETED', ended_at: new Date().toISOString() } : trip));
        setRunning(false);
        setStartedAt(null);
        notify('Trip ended and saved');
      }
    } catch (error) {
      notify(`Could not ${running ? 'end' : 'start'} trip: ${error.message}`);
    }
  };

  return <main className="mx-auto flex max-w-7xl flex-col gap-lg p-lg lg:p-2xl">
    <section className="flex flex-wrap items-center justify-between gap-md rounded-md border border-outline-variant bg-surface p-lg shadow-sm">
      <div><p className="font-label text-label-sm uppercase tracking-wide text-on-surface-variant">Driver Dashboard</p><h1 className="font-headline text-headline-lg">{user?.full_name || 'Ravi Kumar'}</h1><p className="font-body text-body-md text-on-surface-variant">Assigned Bus {bus?.bus_number || '—'} • {selectedTrip?.route_name || bus?.route || 'No route assigned'}</p></div>
      <span className="inline-flex items-center gap-sm rounded-full bg-live-green-container px-md py-sm font-label text-label-md text-on-live-green-container"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-live-green" />{gpsSignal}</span>
    </section>

    <section className="grid gap-lg lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,.7fr)]">
      <article className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-md"><div><h2 className="font-title text-title-lg">Route &amp; Shift</h2><p className="font-body text-body-sm text-on-surface-variant">Select one of your assigned trips for today.</p></div><div className="flex gap-xs rounded-full bg-surface-container p-xs">{[['MORNING', 'Morning Pickup'], ['EVENING', 'Evening Drop']].map(([value, label]) => <button aria-pressed={shift === value} className={`rounded-full px-md py-xs font-label text-label-sm ${shift === value ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`} disabled={running} key={value} onClick={() => setShift(value)} type="button">{label}</button>)}</div></div>
        <label className="mt-lg flex flex-col gap-xs font-label text-label-md">Assigned Route<select className="rounded-md border border-outline-variant bg-surface-container px-md py-md font-body text-body-md" disabled={running} onChange={(event) => setTripId(event.target.value)} value={tripId}><option value="">Select an assigned route</option>{routeOptions.map((trip) => <option key={trip.trip_id} value={trip.trip_id}>{trip.route_name} · Bus {trip.bus_number} · {trip.status.toLowerCase()}</option>)}</select></label>
        <div className="mt-xl grid gap-md sm:grid-cols-3">
          <div className="rounded-md bg-surface-container p-md"><span className="font-label text-label-sm text-on-surface-variant">Trip Timer</span><strong className="mt-xs block font-mono text-headline-md tabular-nums">{formatDuration(elapsed)}</strong></div>
          <div className="rounded-md bg-surface-container p-md"><span className="font-label text-label-sm text-on-surface-variant">Current Speed</span><strong className="mt-xs block font-mono text-headline-md">{speed} <span className="text-title-sm">km/h</span></strong></div>
          <div className="rounded-md bg-surface-container p-md"><span className="font-label text-label-sm text-on-surface-variant">GPS Ping</span><strong className="mt-xs block font-title text-title-sm text-live-green">{running ? 'Sending live' : 'Ready'}</strong></div>
        </div>
        <button className={`mt-xl flex min-h-16 w-full items-center justify-center gap-sm rounded-md px-xl py-md font-headline text-title-lg text-on-primary shadow-sm disabled:cursor-not-allowed disabled:opacity-50 ${running ? 'bg-alert-red' : 'bg-live-green'}`} disabled={!selectedTrip || (!running && selectedTrip.status === 'COMPLETED')} onClick={controlTrip} type="button"><Icon>{running ? 'stop_circle' : 'play_circle'}</Icon>{running ? 'END TRIP' : 'START TRIP'}</button>
      </article>
      <article className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm">
        <div className="flex items-center justify-between"><div><h2 className="font-title text-title-lg">Live Mini-Timeline</h2><p className="font-body text-body-sm text-on-surface-variant">{shift === 'MORNING' ? 'Morning Pickup' : 'Evening Drop'}</p></div><Icon className="text-primary">route</Icon></div>
        <ol className="relative mt-lg flex flex-col gap-lg">{[passedStop, nextStop].map((stop, index) => <li className="flex items-start gap-md" key={`${index}-${stop}`}><span className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${index === 0 ? 'bg-live-green-container text-on-live-green-container' : 'bg-primary-tint text-on-primary-container'}`}><Icon>{index === 0 ? 'check' : 'near_me'}</Icon></span><div><p className="font-label text-label-sm text-on-surface-variant">{index === 0 ? 'CURRENT / PASSED STOP' : 'NEXT UPCOMING STOP'}</p><p className="font-title text-title-md">{stop}</p>{index === 1 && <p className="font-body text-body-sm text-primary">Estimated {distanceRemaining.toFixed(1)} km remaining</p>}</div></li>)}</ol>
      </article>
    </section>

    <DriverQuickAlerts bus={bus} />

    <section className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm"><h2 className="font-title text-title-lg">Today's Summary</h2><div className="mt-md grid gap-md sm:grid-cols-3"><div className="rounded-md bg-surface-container p-md"><p className="font-label text-label-sm text-on-surface-variant">Completed Trips</p><strong className="font-headline text-headline-md">{completedTrips.length}</strong></div><div className="rounded-md bg-surface-container p-md"><p className="font-label text-label-sm text-on-surface-variant">Total Stops Covered</p><strong className="font-headline text-headline-md">{totalStops}</strong></div><div className="rounded-md bg-surface-container p-md"><p className="font-label text-label-sm text-on-surface-variant">On-Time Status</p><strong className={`font-headline text-headline-md ${bus?.status === 'Delayed' ? 'text-delay-amber' : 'text-live-green'}`}>{bus?.status === 'Delayed' ? 'Delayed' : 'On time'}</strong></div></div></section>
  </main>;
}
