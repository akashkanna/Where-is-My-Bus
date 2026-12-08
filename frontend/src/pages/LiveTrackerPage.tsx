import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { useTransit } from '../context/TransitContext.tsx';
import { api } from '../services/api.ts';

const routePoints = [[90, 510], [190, 430], [280, 360], [390, 275], [510, 195], [650, 115]];
const morningTimes = ['07:50 AM', '07:58 AM', '08:05 AM', '08:11 AM', '08:18 AM', '08:35 AM'];
const eveningTimes = ['04:30 PM', '04:48 PM', '04:55 PM', '05:01 PM', '05:08 PM', '05:15 PM'];

export default function LiveTrackerPage() {
  const { busId = '12' } = useParams();
  const { buses, notify, setDialog, setPreferencesOpen, setPreferencesStops, setAlertsOpen, preferences, addAlert, navigate } = useTransit();
  const bus = buses.find((item) => item.bus_number === busId) || buses[0];
  const [shift, setShift] = useState(() => new URLSearchParams(window.location.search).get('shift') === 'evening' ? 'evening' : 'morning');
  const [passed, setPassed] = useState(3);
  const [progress, setProgress] = useState(0.5);
  const [running, setRunning] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [satellite, setSatellite] = useState(false);
  const [selectedStop, setSelectedStop] = useState(4);
  const notifiedSequence = useRef('');
  const stops = useMemo(() => shift === 'morning' ? bus.stops : [...bus.stops].reverse(), [bus, shift]);
  const coords = stops.map((_, index) => routePoints[Math.round(index * (routePoints.length - 1) / Math.max(1, stops.length - 1))]);
  const current = passed >= coords.length ? coords.at(-1) : !passed ? coords[0] : coords[Math.max(0, passed - 1)].map((value, axis) => value + (coords[passed][axis] - value) * progress);
  const eta = Math.max(1, Math.ceil(8 * (1 - progress)));

  useEffect(() => {
    setPassed(shift === 'morning' ? Math.min(3, bus.stops.length - 1) : 1);
    setProgress(shift === 'morning' ? 0.5 : 0);
    setRunning(false);
    notifiedSequence.current = '';
  }, [bus.id, bus.stops.length, shift]);

  useEffect(() => {
    const preferenceStop = bus.stops.indexOf(preferences.stop);
    setSelectedStop(preferenceStop >= 0 ? (shift === 'morning' ? preferenceStop : stops.length - 1 - preferenceStop) : Math.max(0, stops.length - 2));
  }, [bus, preferences.stop, shift, stops.length]);

  useEffect(() => {
    if (!running || passed < 0 || passed >= stops.length) return;
    const key = `${passed}:${selectedStop}:${preferences.timing}`;
    if (key === notifiedSequence.current) return;
    const remaining = selectedStop - passed + 1;
    const shouldNotify = preferences.timing === 'two' ? remaining >= 1 && remaining <= 2
      : preferences.timing === 'one' ? remaining === 1
        : eta <= 10;
    if (shouldNotify) {
      notifiedSequence.current = key;
      const message = `Bus ${bus.bus_number} is approaching ${stops[selectedStop] || stops.at(-1)}`;
      if (preferences.push) notify(message);
      if (preferences.delay) addAlert({ type: 'arrival', alert_type: 'ARRIVAL', title: `Bus ${bus.bus_number} is approaching`, message });
    }
  }, [running, passed, selectedStop, stops, bus.bus_number, preferences, notify, addAlert, eta]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => {
      setProgress((value) => {
        if (value >= 0.96) {
          setPassed((currentPassed) => Math.min(currentPassed + 1, stops.length));
          if (passed + 1 >= stops.length) { setRunning(false); notify(`Bus ${bus.bus_number} reached the destination`); }
          return 0;
        }
        return value + 0.02;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, stops.length, bus.bus_number, notify, passed]);

  const share = async () => {
    const url = `${window.location.origin}/user/live-tracker/${bus.bus_number}`;
    try { await navigator.clipboard.writeText(url); notify('Live demo link copied'); }
    catch { setDialog({ title: 'Share Live Link', content: <div><input className="w-full rounded border border-outline-variant bg-surface-container px-md py-sm" readOnly value={url} /><p className="mt-sm font-body text-body-sm">Copy this link to share live bus tracking.</p></div> }); }
  };
  const toggleShift = (next) => {
    setShift(next);
    setPassed(1);
    setProgress(0);
    setRunning(false);
    notifiedSequence.current = '';
    notify(next === 'evening' ? 'Evening drop route selected' : 'Morning pickup route selected');
  };

  if (!bus) return <div className="p-xl">No bus data available.</div>;
  return (
    <div className="flex min-h-screen flex-col bg-surface-container">
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-md border-b border-outline-variant bg-surface px-lg py-md lg:px-2xl">
        <div className="flex items-center gap-md"><Link className="flex items-center gap-xs rounded-md border border-outline-variant bg-surface-container px-md py-xs font-label text-label-md" to="/user/home"><Icon>arrow_back</Icon><span className="hidden sm:inline">Back to Search</span></Link><div className="flex items-center gap-sm"><span className="rounded bg-primary px-sm py-xs font-mono text-mono-sm text-on-primary">Bus {bus.bus_number}</span><h1 className="font-title text-title-md">{shift === 'morning' ? bus.route : bus.route.split(' → ').reverse().join(' → ')}</h1></div></div>
        <div className="flex flex-wrap items-center gap-sm"><div aria-label="Shift direction" className="flex rounded-full bg-surface-container p-xs" role="tablist">{[['morning', 'Morning Pickup'], ['evening', 'Evening Drop']].map(([value, label]) => <button aria-selected={shift === value} className={`rounded-full px-md py-xs font-label text-label-md ${shift === value ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`} key={value} onClick={() => toggleShift(value)} role="tab" type="button">{label}</button>)}</div><button className="rounded-md border border-outline-variant px-md py-xs font-label text-label-md" onClick={() => { if (running) { setRunning(false); return; } if (passed >= stops.length) { setPassed(1); setProgress(0); notifiedSequence.current = ''; } setRunning(true); }} type="button">{running ? 'Ⅱ Pause Simulation' : '▶ Simulate Live Bus'}</button><button className="flex items-center gap-xs rounded-md border border-outline-variant px-md py-xs font-label text-label-md" onClick={share} type="button"><Icon>share</Icon><span className="hidden sm:inline">Share Live Link</span></button><button className="flex items-center gap-xs rounded-md bg-primary px-md py-xs font-label text-label-md text-on-primary" onClick={() => { setPreferencesStops(stops); setPreferencesOpen(true); }} type="button"><Icon>notifications_active</Icon><span className="hidden sm:inline">Notify Me</span></button><button aria-label="Open Alerts Drawer" className="rounded-full p-sm hover:bg-surface-container" onClick={() => setAlertsOpen(true)} type="button"><Icon>notifications</Icon></button></div>
      </header>
      <main className="tracker-content grid flex-1 grid-cols-1 lg:grid-cols-12">
        <section aria-label="Vertical Stop Timeline" className="flex min-h-[720px] flex-col border-r border-outline-variant bg-surface lg:col-span-5 xl:col-span-4">
          <div className="sticky top-[72px] z-10 flex flex-col gap-xs border-b border-outline-variant bg-primary-tint p-lg"><div className="flex items-center justify-between gap-sm"><span className="font-title text-title-md text-on-primary-container">{passed >= stops.length ? 'Destination reached • ETA: 0 mins' : `Next Stop: ${stops[Math.min(passed, stops.length - 1)]} • ETA: ${eta} mins`}</span><span className={`shrink-0 rounded-full px-sm py-xs font-label text-label-sm ${bus.status === 'Delayed' || bus.status === 'Maintenance' ? 'bg-delay-amber-container text-on-delay-amber-container' : bus.status === 'Inactive' ? 'bg-surface-container-high text-on-surface-variant' : 'bg-live-green-container text-on-live-green-container'}`}>{bus.status}</span></div><div className="flex items-center gap-xs text-on-primary-container"><span className="h-2 w-2 animate-pulse rounded-full bg-live-green" /><span className="font-body text-body-sm">Last updated: Just now • Click a stop to highlight on map</span></div></div>
          <div aria-label="Vertical Stop Timeline" className="flex-1 overflow-y-auto p-lg"><ol className="relative flex flex-col">{stops.map((stop, index) => <li className="relative" key={`${index}-${stop}`}><button aria-current={index === selectedStop ? 'step' : undefined} className="flex w-full items-start gap-md pb-lg text-left" onClick={() => setSelectedStop(index)} type="button"><span className={`relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${index < passed ? 'bg-live-green text-white' : index === passed ? 'border-[3px] border-primary bg-surface' : 'border-2 border-outline bg-surface'}`}>{index < passed ? <Icon className="text-[15px]">check</Icon> : null}<span className="absolute left-1/2 top-6 -z-10 h-full w-0.5 -translate-x-1/2 bg-outline-variant" /></span><span className={`flex flex-1 flex-col rounded-md ${index === selectedStop ? 'border border-primary bg-primary-tint p-md' : ''}`}><span className="flex items-center gap-xs font-title text-title-sm">{index + 1}. {stop}{index === selectedStop && <span className="rounded-full bg-primary px-sm py-0.5 font-label text-label-sm text-on-primary">Your Stop</span>}</span><span className={`font-body text-body-sm tabular-nums ${index < passed ? 'text-on-live-green-container' : 'text-on-surface-variant'}`}>{(shift === 'morning' ? morningTimes : eveningTimes)[index] || morningTimes.at(-1)} • {index < passed ? 'Departed' : index === passed ? `Expected (${eta} mins)` : 'Expected'}</span></span></button></li>)}</ol><div className="sticky bottom-2 inline-flex w-fit items-center gap-xs rounded-full bg-primary px-md py-xs font-label text-label-md text-on-primary shadow-sm"><Icon>directions_bus</Icon>Moving • {bus.speed} km/h</div></div>
        </section>
        <section aria-label="Interactive Live Map" className="tracker-map relative min-h-[560px] overflow-hidden bg-surface-container lg:col-span-7 xl:col-span-8">
          <svg aria-label="Live Route Map" className={`h-full min-h-[560px] w-full ${satellite ? 'map-alt' : ''}`} preserveAspectRatio="xMidYMid slice" viewBox={`0 0 ${760 / zoom} ${640 / zoom}`}>
            <rect fill="#EDF1F5" height="640" width="760" /><rect fill="#DCECE1" height="130" rx="12" width="160" x="40" y="60" /><rect fill="#DCECE1" height="150" rx="12" width="180" x="510" y="380" /><path d="M0 250 Q340 210 760 290 L760 320 Q340 240 0 280Z" fill="#D2E3FC" />
            <g fill="none" stroke="#fff" strokeWidth="8"><path d="M0 150H760M0 410H760M180 0V640M400 0V640M610 0V640" /></g>
            <polyline fill="none" points={coords.map(([x, y]) => `${x},${y}`).join(' ')} stroke="#1A73E8" strokeLinecap="round" strokeWidth="6" />
            {coords.map(([x, y], index) => <g className="cursor-pointer" key={index} onClick={() => setSelectedStop(index)} role="button" tabIndex={0}><circle cx={x} cy={y} fill={index < passed ? '#1E8E3E' : '#FFFFFF'} r={selectedStop === index ? 17 : 10} stroke="#1A73E8" strokeWidth="3" /><text fill="#191C1E" fontFamily="Inter" fontSize="11" fontWeight="600" x={x + 12} y={y + 4}>{stops[index]}</text></g>)}
            <g className="sim-moving" transform={`translate(${current[0]},${current[1]})`}><circle className="animate-ping" fill="#1A73E8" opacity=".22" r="24" /><circle fill="#1A73E8" r="15" stroke="#fff" strokeWidth="3" /><path d="M12 -14 L22 -14 L17 -4Z" fill="#1A73E8" stroke="#fff" /></g>
          </svg>
          <div className="absolute right-lg top-lg z-10 flex flex-col gap-sm"><div className="flex flex-col overflow-hidden rounded-md border border-outline-variant bg-surface shadow-md"><button aria-label="Zoom in" className="h-10 w-10 border-b border-outline-variant" onClick={() => setZoom((value) => Math.min(2, value + 0.25))} type="button"><Icon>add</Icon></button><button aria-label="Zoom out" className="h-10 w-10" onClick={() => setZoom((value) => Math.max(0.75, value - 0.25))} type="button"><Icon>remove</Icon></button></div><button aria-label="Re-center on Bus" className="h-10 w-10 rounded-md border border-outline-variant bg-surface text-primary shadow-md" onClick={() => setZoom(1)} type="button"><Icon>my_location</Icon></button><button aria-label="Toggle Satellite View" className="h-10 w-10 rounded-md border border-outline-variant bg-surface shadow-md" onClick={() => setSatellite((value) => !value)} type="button"><Icon>layers</Icon></button></div>
          <div className="absolute bottom-lg left-lg flex flex-wrap items-center gap-md rounded-full border border-outline-variant bg-surface px-lg py-sm shadow-lg"><span className="font-label text-label-sm">Speed <strong className="ml-xs font-mono text-mono-md">{bus.speed} km/h</strong></span><span className="h-5 w-px bg-outline-variant" /><span className="font-label text-label-sm">To Your Stop <strong className="ml-xs font-mono text-mono-md text-primary">{Math.max(0, (selectedStop - passed + 1 - progress) * 1.6).toFixed(1)} km</strong></span><span className="h-5 w-px bg-outline-variant" /><button className="flex items-center gap-xs rounded-full bg-primary-tint px-sm py-xs font-label text-label-md text-on-primary-container" onClick={() => setDialog({ title: 'Call Driver', content: <p className="font-body text-body-md">{bus.driver} • Driver contact is not supplied in the demo.</p> })} type="button"><Icon>call</Icon>Call Driver</button><button aria-label="Emergency Help" className="rounded-full bg-alert-red-container p-sm text-on-alert-red-container" onClick={() => setDialog({ title: 'Emergency Help', content: <p className="font-body text-body-md">Transport Emergency Desk: +91 452 248 2240</p> })} type="button"><Icon>sos</Icon></button></div>
          <button className="absolute bottom-lg right-lg rounded-full border border-outline-variant bg-surface p-sm shadow-lg" onClick={() => setAlertsOpen(true)} type="button" aria-label="Open alerts"><Icon>notifications</Icon></button>
        </section>
      </main>
      <button className="sr-only" onClick={() => api.trips(shift).then(() => notify('Live trip data refreshed'))} type="button">Refresh trip</button>
    </div>
  );
}
