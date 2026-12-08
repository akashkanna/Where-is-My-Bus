import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { useTransit } from '../context/TransitContext.tsx';
import { api } from '../services/api.ts';

const fieldClass = 'w-full rounded bg-surface-container border border-outline-variant px-md py-md font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary';

export default function LoginPage() {
  const { setUser, setBuses, setAlerts, setUsers, setSettings, notify, navigate, user, sessionReady } = useTransit();
  const [role, setRole] = useState('USER');
  const [organizationCode, setOrganizationCode] = useState('TCE-2026');
  const [mobile, setMobile] = useState('+91 98421 55410');
  const [otp, setOtp] = useState(['4', '8', '2', '9', '1', '6']);
  const [sent, setSent] = useState(true);
  const [remaining, setRemaining] = useState(45);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!sessionReady || !user) return;
    navigate(user.role === 'ADMIN' ? '/admin' : user.role === 'DRIVER' ? '/driver/dashboard' : '/user/home', { replace: true });
  }, [sessionReady, user, navigate]);

  const sendOtp = () => {
    if (!/^[+\d\s-]{8,20}$/.test(mobile.trim())) {
      notify('Enter a valid mobile number');
      return;
    }
    setSent(true);
    setRemaining(59);
    setOtp(['4', '8', '2', '9', '1', '6']);
    const timer = window.setInterval(() => setRemaining((value) => {
      if (value <= 1) { window.clearInterval(timer); return 0; }
      return value - 1;
    }), 1000);
    notify('Demo OTP: 482916 (no SMS sent)');
  };

  const setDigit = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    setOtp((current) => current.map((item, position) => position === index ? digit : item));
    if (digit) document.getElementById(`otp-${index + 1}`)?.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    const code = otp.join('');
    if (code.length !== 6) { notify('Enter the 6-digit OTP'); return; }
    setBusy(true);
    try {
      const result = await api.login({ organization_code: organizationCode, mobile, otp: code, role });
      setUser({ ...result.user, demo: result.demo });
      if (!result.demo) {
        const [loadedBuses, loadedAlerts] = await Promise.all([api.buses(), api.alerts()]);
        setBuses(loadedBuses);
        setAlerts(loadedAlerts);
        if (role === 'ADMIN') {
          const [loadedUsers, loadedSettings] = await Promise.all([api.users(), api.settings()]);
          setUsers(loadedUsers);
          setSettings(loadedSettings);
        }
      }
      navigate(role === 'ADMIN' ? '/admin' : role === 'DRIVER' ? '/driver/dashboard' : '/user/home');
      if (result.demo) notify('Demo mode • PHP API is unavailable');
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      <aside className="flex flex-col justify-between gap-2xl bg-primary p-2xl text-on-primary lg:col-span-5 lg:p-3xl">
        <div className="flex items-center gap-sm"><div className="flex h-11 w-11 items-center justify-center rounded-md bg-surface text-primary shadow-sm"><Icon className="text-[26px]" filled>directions_bus</Icon></div><span className="font-headline text-headline-md">CampusTransit</span></div>
        <div className="flex max-w-lg flex-col gap-lg">
          <h1 className="font-headline text-headline-lg">Live Campus &amp; Fleet Bus Tracker</h1>
          <p className="font-body text-body-lg">Check real-time stop ETAs, live GPS bus positions, and instant delay alerts for your college, school, or workplace shuttle.</p>
          <div className="grid gap-sm pt-md">
            {[['timeline', 'Live stop-by-stop timeline with exact arrival times'], ['notifications_active', 'Custom alerts 1 or 2 stops before your boarding point']].map(([icon, text]) => <div className="flex items-center gap-md rounded-md bg-surface px-lg py-md text-on-surface shadow-sm" key={icon}><Icon className="text-[22px] text-primary">{icon}</Icon><span className="font-body text-body-md">{text}</span></div>)}
          </div>
        </div>
        <p className="font-body text-body-sm">Trusted by 40+ institutions • Real-time GPS telemetry</p>
      </aside>
      <section className="flex items-center justify-center bg-surface-container p-lg lg:col-span-7 lg:p-3xl">
        <div className="flex w-full max-w-md flex-col gap-xl rounded-md border border-outline-variant bg-surface p-2xl shadow-sm">
          <header><h2 className="font-headline text-headline-lg">CampusTransit Access</h2><p className="font-body text-body-md text-on-surface-variant">Sign in with your organization code and mobile OTP.</p></header>
          <form className="flex flex-col gap-lg" onSubmit={submit}>
            <div className="grid grid-cols-3 gap-sm" role="group" aria-label="Select view">
              {[
                ['USER', 'person', 'User'],
                ['DRIVER', 'directions_bus', 'Driver'],
                ['ADMIN', 'admin_panel_settings', 'Admin'],
              ].map(([value, icon, label]) => <button aria-pressed={role === value} className={`flex items-center justify-center gap-sm rounded-md px-sm py-sm font-label text-label-md ${role === value ? 'bg-primary text-on-primary' : 'border border-outline-variant bg-surface-container text-on-surface'}`} key={value} onClick={() => setRole(value)} type="button"><Icon>{icon}</Icon>{label}</button>)}
            </div>
            <label className="flex flex-col gap-xs"><span className="font-label text-label-md">Organization / College Code</span><div className="relative"><Icon className="absolute left-md top-1/2 -translate-y-1/2 text-outline">domain</Icon><input className={`${fieldClass} pl-3xl font-mono text-mono-md`} onChange={(event) => setOrganizationCode(event.target.value)} required value={organizationCode} /></div></label>
            <label className="flex flex-col gap-xs"><span className="font-label text-label-md">Mobile Number</span><div className="relative"><Icon className="absolute left-md top-1/2 -translate-y-1/2 text-outline">smartphone</Icon><input className={`${fieldClass} pl-3xl pr-28 tabular-nums`} inputMode="tel" onChange={(event) => setMobile(event.target.value)} required value={mobile} /><button className="absolute right-sm top-1/2 -translate-y-1/2 rounded bg-primary-tint px-sm py-xs font-label text-label-md text-on-primary-container" onClick={sendOtp} type="button">Send OTP</button></div></label>
            <div className="flex flex-col gap-xs"><div className="flex justify-between"><span className="font-label text-label-md">OTP Verification</span><span className="font-body text-body-sm text-on-live-green-container">{sent ? `Demo OTP • 00:${String(remaining).padStart(2, '0')}` : 'Send an OTP to continue'}</span></div><div className="grid grid-cols-6 gap-sm">{otp.map((digit, index) => <input aria-label={`OTP digit ${index + 1}`} className={`${fieldClass} h-12 px-0 text-center font-mono text-mono-md tabular-nums`} id={`otp-${index}`} inputMode="numeric" key={index} maxLength={1} onChange={(event) => setDigit(index, event.target.value)} onKeyDown={(event) => event.key === 'Backspace' && !digit && index > 0 && document.getElementById(`otp-${index - 1}`)?.focus()} value={digit} />)}</div></div>
            <button className="flex w-full items-center justify-center gap-sm rounded-md bg-primary px-xl py-md font-label text-label-lg text-on-primary shadow-sm disabled:opacity-60" disabled={busy} type="submit">{busy ? 'Signing in…' : 'Verify & Login'}<Icon>arrow_forward</Icon></button>
          </form>
          <div className="border-t border-outline-variant pt-md text-center"><Link className="inline-flex items-center gap-xs font-label text-label-md text-primary hover:underline" to="/user/live-tracker/12"><Icon>link</Icon>Have a shared live tracking link? Track as Guest</Link></div>
        </div>
      </section>
    </main>
  );
}
