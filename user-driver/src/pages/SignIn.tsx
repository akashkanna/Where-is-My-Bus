import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { useTransit } from '../context/TransitContext.tsx';
import { api } from '../services/api.ts';
import { userPortalUrl } from '../services/portalLinks.ts';

export default function SignIn({ role }: { role: 'admin' | 'driver' }) {
  const { setUser, sessionReady, user, navigate } = useTransit();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isDriver = role === 'driver';
  const destination = `/${role}`;

  useEffect(() => {
    if (sessionReady && user?.role === role.toUpperCase()) navigate(destination, { replace: true });
  }, [sessionReady, user, role, destination, navigate]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const account = isDriver
        ? await api.driverLogin({ driver_id: loginId.trim(), password })
        : await api.login({ admin_id: loginId.trim(), password });
      setUser(account);
      navigate(destination, { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link className="mb-8 inline-flex items-center gap-3 text-slate-900" to={role === 'admin' ? userPortalUrl('/') : '/'} reloadDocument={role === 'admin'}>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-700 text-white"><Icon filled>directions_bus</Icon></span>
          <span className="text-xl font-semibold">Where Is My Bus</span>
        </Link>
        <h1 className="text-2xl font-semibold text-slate-900">{isDriver ? 'Driver sign in' : 'Admin sign in'}</h1>
        <p className="mt-2 text-sm text-slate-600">{isDriver ? 'Sign in with the Driver ID and password your admin gave you.' : 'Use your administrator ID and password to manage routes and buses.'}</p>
        <form className="mt-7 space-y-5" onSubmit={submit}>
          <label className="block text-sm font-medium text-slate-700">
            {isDriver ? 'Driver ID' : 'Admin ID'}
            <input autoComplete="username" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900 focus:border-blue-600" maxLength={60} onChange={(event) => setLoginId(event.target.value)} required value={loginId} />
          </label>
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="login-password">Password</label>
            <div className="relative mt-2">
              <input autoComplete="current-password" className="w-full rounded-lg border border-slate-300 px-3 py-3 pr-12 text-slate-900 focus:border-blue-600" id="login-password" onChange={(event) => setPassword(event.target.value)} required type={showPassword ? 'text' : 'password'} value={password} />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                <Icon>{showPassword ? 'visibility_off' : 'visibility'}</Icon>
              </button>
            </div>
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60" disabled={busy || !sessionReady} type="submit">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <Link className="mt-6 inline-block text-sm font-medium text-blue-700 hover:underline" to={role === 'admin' ? userPortalUrl('/') : '/'} reloadDocument={role === 'admin'}>Back to bus search</Link>
      </section>
    </main>
  );
}
