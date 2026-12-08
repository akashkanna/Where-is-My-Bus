import DriverQuickAlerts from '../../components/DriverQuickAlerts.tsx';
import { useTransit } from '../../context/TransitContext.tsx';

export default function DriverAlerts() {
  const { alerts, buses } = useTransit();
  const bus = buses[0];
  return <main className="mx-auto flex max-w-7xl flex-col gap-lg p-lg lg:p-2xl">
    <div><h1 className="font-headline text-headline-lg">Driver Alerts</h1><p className="font-body text-body-md text-on-surface-variant">Share service updates with Users and Fleet Admin.</p></div>
    <DriverQuickAlerts bus={bus} />
    <section className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm"><h2 className="mb-md font-title text-title-lg">Recent Alerts</h2><div className="space-y-md">{alerts.map((alert) => <article className="border-b border-outline-variant pb-md last:border-0" key={alert.id}><div className="flex flex-wrap justify-between gap-sm"><h3 className="font-title text-title-sm">{alert.title}</h3><time className="font-body text-body-sm text-on-surface-variant">{alert.time || alert.starts_at || 'Just now'}</time></div><p className="font-body text-body-md text-on-surface-variant">{alert.message}</p></article>)}</div>{!alerts.length && <p className="font-body text-body-md text-on-surface-variant">No alerts have been sent yet.</p>}</section>
  </main>;
}
