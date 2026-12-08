import { useState } from 'react';
import { useTransit } from '../context/TransitContext.jsx';
import Icon from './Icon.jsx';

function CustomMessageForm({ bus, onClose }) {
  const { addAlert, notify } = useTransit();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const sent = await addAlert({
      alert_type: 'INFO',
      type: 'delay',
      title: `Driver Update • Bus ${bus?.bus_number || '—'}`,
      message: message.trim(),
      bus_id: bus?.id,
    });
    setBusy(false);
    if (sent) {
      notify('Custom alert sent');
      onClose();
    }
  };

  return <form className="flex flex-col gap-md" onSubmit={submit}>
    <p className="font-body text-body-md text-on-surface-variant">This message will appear in the User alerts and Admin dashboard.</p>
    <textarea aria-label="Custom alert message" className="min-h-28 rounded-md border border-outline-variant bg-surface-container p-md font-body text-body-md" maxLength={500} onChange={(event) => setMessage(event.target.value)} required value={message} />
    <button className="self-end rounded-md bg-primary px-lg py-sm font-label text-label-md text-on-primary disabled:opacity-60" disabled={busy} type="submit">{busy ? 'Sending…' : 'Send Alert'}</button>
  </form>;
}

export default function DriverQuickAlerts({ bus }) {
  const { addAlert, notify, setDialog } = useTransit();
  const [sending, setSending] = useState(false);
  const alertOptions = [
    { title: `Traffic Delay • Bus ${bus?.bus_number || '—'}`, message: 'Traffic delay reported. Estimated arrival is 10 minutes later than scheduled.', alert_type: 'DELAY', type: 'delay', label: 'Traffic Delay (+10 mins)', icon: 'schedule' },
    { title: `Breakdown • Bus ${bus?.bus_number || '—'}`, message: 'Driver reported a breakdown / tyre puncture. Please wait for an update.', alert_type: 'BREAKDOWN', type: 'delay', label: 'Breakdown / Tyre Puncture', icon: 'build' },
    { title: `Bus Full • Bus ${bus?.bus_number || '—'}`, message: 'This bus has reached its rider capacity.', alert_type: 'INFO', type: 'delay', label: 'Bus Full', icon: 'groups' },
  ];

  const send = async (item) => {
    setSending(true);
    const sent = await addAlert({ ...item, bus_id: bus?.id });
    if (sent) notify(`${item.label} alert sent`);
    setSending(false);
  };

  const sendSos = async () => {
    const sent = await addAlert({
      alert_type: 'BREAKDOWN',
      type: 'delay',
      title: `Emergency SOS • Bus ${bus?.bus_number || '—'}`,
      message: `Emergency assistance requested by the driver of Bus ${bus?.bus_number || '—'}. Contact the driver immediately.`,
      bus_id: bus?.id,
    });
    if (sent) {
      setDialog({ title: 'Transport Admin Contacted', content: <p className="font-body text-body-md">An emergency alert was sent to the Transport Admin desk. For immediate assistance, call +91 452 248 2240.</p> });
    }
  };

  return <section className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm">
    <div className="mb-md"><h2 className="font-title text-title-md">Quick Broadcast Alerts</h2><p className="font-body text-body-sm text-on-surface-variant">Send an update to Users and Fleet Admin.</p></div>
    <div className="flex flex-wrap gap-sm">{alertOptions.map((item) => <button className="inline-flex items-center gap-xs rounded-full border border-outline-variant bg-surface-container px-md py-sm font-label text-label-md hover:border-primary disabled:opacity-60" disabled={sending} key={item.label} onClick={() => send(item)} type="button"><Icon>{item.icon}</Icon>{item.label}</button>)}
      <button className="inline-flex items-center gap-xs rounded-full border border-outline-variant bg-surface-container px-md py-sm font-label text-label-md hover:border-primary" onClick={() => setDialog({ title: 'Custom Message', content: <CustomMessageForm bus={bus} onClose={() => setDialog(null)} /> })} type="button"><Icon>edit</Icon>Custom Message</button>
    </div>
    <button className="mt-lg inline-flex items-center gap-sm rounded-md bg-alert-red px-lg py-sm font-label text-label-md text-on-primary" onClick={sendSos} type="button"><Icon>sos</Icon>Emergency SOS / Contact Admin</button>
  </section>;
}
