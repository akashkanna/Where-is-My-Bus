import { initialBuses } from '../data/mockData.ts';

type StopPin = { id: string; name: string; x: number; y: number };
type FleetMapProps = {
  buses?: typeof initialBuses;
  selected?: string;
  onSelect?: (bus: (typeof initialBuses)[number]) => void;
  builder?: boolean;
  stops?: StopPin[];
  onDropStop?: (point: { x: number; y: number }) => void;
};

const positions = { '12': [310, 340], '07': [520, 390], '18': [180, 210], '04': [430, 130], '15': [640, 290] };

export default function FleetMap({ buses = initialBuses, selected = '12', onSelect, builder = false, stops = [], onDropStop }: FleetMapProps) {
  const points = builder ? stops.map((stop) => [stop.x, stop.y]) : [[90, 520], [220, 415], [310, 340], [430, 265], [520, 210], [650, 135]];
  const dropPin = (event) => {
    if (!builder || !onDropStop) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.round(((event.clientX - bounds.left) / bounds.width) * 700);
    const y = Math.round(((event.clientY - bounds.top) / bounds.height) * 600);
    onDropStop({ x, y });
  };
  return (
    <svg aria-label={builder ? 'Interactive Route Builder Map' : 'Live Fleet Map'} className={`h-full min-h-[540px] w-full ${builder ? 'cursor-crosshair' : ''}`} onClick={dropPin} preserveAspectRatio="xMidYMid slice" viewBox={builder ? '0 0 700 600' : '0 0 800 580'}>
      <rect fill="#EDF1F5" height="580" width="800" /><rect fill="#DCECE1" height="120" rx="14" width="170" x="40" y="50" /><rect fill="#DCECE1" height="150" rx="14" width="190" x="540" y="340" /><path d="M0 240 Q340 200 800 280 L800 310 Q340 230 0 270Z" fill="#D2E3FC" />
      <g fill="none" stroke="#fff" strokeWidth="8"><path d="M0 130H800M0 390H800M180 0V580M430 0V580M640 0V580" /></g>
      {points.length > 1 && <polyline fill="none" points={points.map(([x, y]) => `${x},${y}`).join(' ')} stroke="#1A73E8" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />}
      {builder ? stops.map((stop, index) => <g key={stop.id} transform={`translate(${stop.x},${stop.y})`}><circle fill="#1A73E8" opacity=".14" r="18" /><circle fill="#1A73E8" r="8" stroke="#fff" strokeWidth="2.5" /><text fill="#191C1E" fontFamily="Inter" fontSize="11" fontWeight="600" x="12" y="4">{index + 1}. {stop.name}</text></g>) : buses.map((bus) => {
        const [x, y] = positions[bus.bus_number] || [310, 340];
        const color = selected === bus.bus_number ? '#1A73E8' : bus.status === 'Delayed' || bus.status === 'Maintenance' ? '#F9AB00' : bus.status === 'Inactive' ? '#747779' : '#1E8E3E';
        return <g aria-label={`Bus ${bus.bus_number}`} className="cursor-pointer" key={bus.id} onClick={() => onSelect?.(bus)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect?.(bus); } }} role="button" tabIndex={0} transform={`translate(${x},${y})`}><circle fill={color} opacity=".22" r={selected === bus.bus_number ? 24 : 14} /><circle fill={color} r="13" stroke="#fff" strokeWidth="3" /><rect fill={color} height="20" rx="6" width="52" x="-26" y="-35" /><text fill="#fff" fontFamily="Source Code Pro" fontSize="11" fontWeight="600" x="-18" y="-21">Bus {bus.bus_number}</text></g>;
      })}
    </svg>
  );
}
