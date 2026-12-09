import { RouteStop } from '../services/api.ts';

function formatTime(value: string | null) {
  if (!value) return 'Not Available';
  const [hoursText, minutes] = value.split(':');
  const hours = Number(hoursText);
  if (!Number.isInteger(hours) || hours < 0 || hours > 23 || !minutes) return 'Not Available';
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

export default function StopTimeline({ stops }: { stops: RouteStop[] }) {
  return (
    <ol className="mt-5 sm:mt-6">
      {stops.map((stop, index) => {
        const isStart = index === 0;
        const isEnd = index === stops.length - 1;
        return (
          <li className="relative flex gap-3 pb-6 last:pb-0 sm:gap-4 sm:pb-7" key={stop.stop_id}>
            {!isEnd && <span aria-hidden="true" className="absolute left-[13px] top-7 h-full w-px bg-blue-200" />}
            <span className={`relative z-10 mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold ${isStart || isEnd ? 'border-blue-700 bg-blue-700 text-white' : 'border-blue-300 bg-white text-blue-700'}`}>{index + 1}</span>
            <div className="grid min-w-0 flex-1 items-start gap-y-1.5 md:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] md:gap-x-5">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="min-w-0 break-words font-semibold leading-6 text-slate-900">{stop.stop_name}</h3>
                {isStart && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Start</span>}
                {isEnd && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700">End</span>}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm leading-6 text-slate-600 md:grid md:grid-cols-2 md:gap-x-3">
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
