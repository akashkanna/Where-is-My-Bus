import { FormEvent, useEffect, useRef, useState } from 'react';
import { useTransit } from '../../../user-driver/src/context/TransitContext.tsx';
import { api, DriverAccount } from '../../../user-driver/src/services/api.ts';

const fieldClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900';

function normalizePhoneInput(value: string) {
  const prefix = value.trimStart().startsWith('+') ? '+' : '';
  return prefix + value.replace(/[^0-9]/g, '');
}

export default function DriverManagement() {
  const { notify } = useTransit();
  const [drivers, setDrivers] = useState<DriverAccount[]>([]);
  const [driverId, setDriverId] = useState('');
  const [driverName, setDriverName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [editing, setEditing] = useState<DriverAccount | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    api.drivers()
      .then((accounts) => { if (active) setDrivers(accounts); })
      .catch((error) => { if (active) setLoadError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const resetForm = () => {
    setEditing(null);
    setDriverId('');
    setDriverName('');
    setPhoneNumber('');
    setPassword('');
    setSaveError('');
  };

  const editDriver = (driver: DriverAccount) => {
    setEditing(driver);
    setDriverId(driver.driver_id);
    setDriverName(driver.driver_name ?? '');
    setPhoneNumber(normalizePhoneInput(driver.phone_number ?? ''));
    setPassword('');
    setSaveError('');
    formHeading.current?.focus();
  };

  const removeDriver = async (driver: DriverAccount) => {
    if (!window.confirm(`Delete driver ${driver.driver_id}? Any live trip for this driver will end.`)) return;
    setDeleting(driver.id);
    try {
      await api.deleteDriver(driver.id);
      setDrivers((current) => current.filter((item) => item.id !== driver.id));
      if (editing?.id === driver.id) resetForm();
      notify('Driver account deleted.');
    } catch (error) {
      notify(`Could not delete driver: ${error.message}`);
    } finally {
      setDeleting(null);
    }
  };

  const saveDriver = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const profile = { driver_id: driverId.trim(), driver_name: driverName.trim(), phone_number: phoneNumber };
      const { id } = await api.saveDriver({ ...profile, password: password || undefined }, editing?.id);
      setDrivers((current) => [...current.filter((item) => item.id !== id), { id, ...profile }].sort((left, right) => left.driver_id.localeCompare(right.driver_id)));
      resetForm();
      notify(editing ? 'Driver account updated.' : 'Driver account created.');
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <h2 className="text-2xl font-bold">Manage drivers</h2>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <form className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6" onSubmit={saveDriver}>
          <h3 className="text-lg font-semibold" ref={formHeading} tabIndex={-1}>{editing ? 'Edit driver' : 'Create driver'}</h3>
          <label className="block text-sm font-medium">Driver ID
            <input autoComplete="off" className={fieldClass} maxLength={60} minLength={3} onChange={(event) => setDriverId(event.target.value)} required value={driverId} />
          </label>
          <label className="block text-sm font-medium">Driver Name
            <input autoComplete="off" className={fieldClass} maxLength={120} onChange={(event) => setDriverName(event.target.value)} required value={driverName} />
          </label>
          <label className="block text-sm font-medium">Phone Number
            <input
              aria-describedby="driver-phone-hint"
              autoComplete="off"
              className={fieldClass}
              inputMode="tel"
              onChange={(event) => setPhoneNumber(normalizePhoneInput(event.target.value))}
              pattern={'\\+?[0-9]{7,15}'}
              required
              type="tel"
              value={phoneNumber}
            />
            <span className="mt-1 block text-xs font-normal text-slate-600" id="driver-phone-hint">Enter 7–15 digits. A leading + is optional.</span>
          </label>
          <label className="block text-sm font-medium">{editing ? 'New password' : 'Password'}
            <input aria-describedby="driver-password-hint" autoComplete="new-password" className={fieldClass} maxLength={72} minLength={12} onChange={(event) => setPassword(event.target.value)} required={!editing} type="password" value={password} />
            <span className="mt-1 block text-xs font-normal text-slate-600" id="driver-password-hint">{editing ? 'Leave blank to keep the current password.' : 'Use at least 12 characters.'}</span>
          </label>
          {saveError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{saveError}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="min-h-11 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60" disabled={saving || deleting !== null || loading} type="submit">{saving ? 'Saving…' : editing ? 'Save changes' : 'Create driver'}</button>
            {editing && <button className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-medium" disabled={saving} onClick={resetForm} type="button">Cancel</button>}
          </div>
        </form>
        <section aria-labelledby="drivers-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h3 className="text-lg font-semibold" id="drivers-title">Driver accounts</h3>
          {loading && <p className="mt-3 text-sm text-slate-600" role="status">Loading drivers…</p>}
          {loadError && <p className="mt-3 text-sm text-red-800" role="alert">{loadError}</p>}
          {!loading && !loadError && drivers.length === 0 && <p className="mt-3 text-sm text-slate-600">No driver accounts yet.</p>}
          {drivers.length > 0 && (
            <ul className="mt-2 divide-y divide-slate-200">
              {drivers.map((driver) => (
                <li className="flex flex-wrap items-center justify-between gap-x-3 py-3 text-sm" key={driver.id}>
                  <div className="min-w-0 break-words"><p className="font-semibold">{driver.driver_name || driver.driver_id}</p><p className="text-slate-600">{driver.driver_id}{driver.phone_number && ` · ${driver.phone_number}`}</p></div>
                  <div className="flex gap-1">
                    <button className="min-h-11 rounded-md px-2 font-medium text-blue-700 hover:bg-blue-50" disabled={saving || deleting !== null} onClick={() => editDriver(driver)} type="button">Edit</button>
                    <button className="min-h-11 rounded-md px-2 font-medium text-red-700 hover:bg-red-50" disabled={saving || deleting !== null} onClick={() => void removeDriver(driver)} type="button">{deleting === driver.id ? 'Deleting…' : 'Delete'}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
