import { RouteStop } from '../services/api.ts';
import Icon from './Icon.tsx';

export function formatTime(value: string | null) {
  if (!value) return 'Not Available';
  const [hoursText, minutes] = value.split(':');
  const hours = Number(hoursText);
  if (!Number.isInteger(hours) || hours < 0 || hours > 23 || !minutes) return 'Not Available';
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

export default function StopTimeline({
  stops,
  passedCount,
  isTripStarted = false,
}: {
  stops: RouteStop[];
  passedCount?: number;
  isTripStarted?: boolean;
}) {
  const busMarkerIndex = passedCount === undefined ? -1 : Math.min(passedCount, stops.length - 1);
  return (
    <ol aria-label="Bus stops in route order" className="mt-3">
      {stops.map((stop, index) => {
        const isStart = index === 0;
        const isEnd = index === stops.length - 1;
        const isPassed = passedCount !== undefined && index < passedCount;
        const hasBus = index === busMarkerIndex;
        return (
          <li className="relative flex gap-2 pb-1 last:pb-0 sm:gap-3" key={stop.stop_id}>
            {!isEnd && <span aria-hidden="true" className="absolute left-3 top-6 h-full w-px bg-blue-200" />}
            <span className={`relative z-10 mt-2.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${hasBus ? 'border-blue-700 bg-blue-700 text-white' : isPassed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-blue-400 bg-white text-blue-700'}`}>
              {hasBus && <span className="sr-only">{isPassed ? 'Bus reached the end' : `Bus approaching ${stop.stop_name}`}</span>}
              {hasBus || isPassed || isEnd ? <Icon className="text-sm">{hasBus ? 'directions_bus' : isPassed ? 'check' : 'flag'}</Icon> : <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <div className="grid min-w-0 flex-1 items-start gap-y-1 border border-transparent px-2.5 py-2 sm:px-3 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:gap-x-4">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="min-w-0 break-words text-sm font-semibold leading-5 text-slate-900 sm:text-base">{stop.stop_name}</h3>
                {isStart && (
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    isTripStarted
                      ? 'animate-pulse border border-emerald-300 bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {isTripStarted && (
                      <span aria-hidden="true" className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
                      </span>
                    )}
                    Start
                  </span>
                )}
                {isEnd && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">End</span>}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs leading-5 text-slate-600 sm:text-sm md:grid md:grid-cols-2">
                <span>Arrival: <strong className="font-medium text-slate-800">{formatTime(stop.arrival_time)}</strong></span>
                <span>Departure: <strong className="font-medium text-slate-800">{formatTime(stop.departure_time)}</strong></span>
              </div>
              {(stop.legacy_morning_time || stop.legacy_evening_time) && (
                <p className="text-xs text-slate-500 md:col-span-2">
                  Existing schedule: Morning {formatTime(stop.legacy_morning_time)} · Evening {formatTime(stop.legacy_evening_time)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
