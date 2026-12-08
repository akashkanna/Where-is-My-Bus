import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.tsx';
import { useTransit } from '../context/TransitContext.tsx';
import { api } from '../services/api.ts';

export default function AdminLogin() {
  const { setUser, sessionReady, user, navigate } = useTransit();
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (sessionReady && user?.role === 'ADMIN') navigate('/admin', { replace: true });
  }, [sessionReady, user, navigate]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const admin = await api.login({ admin_id: adminId.trim(), password });
      setUser(admin);
      navigate('/admin', { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link className="mb-8 inline-flex items-center gap-3 text-slate-900" to="/">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-700 text-white"><Icon filled>directions_bus</Icon></span>
          <span className="text-xl font-semibold">Where Is My Bus</span>
        </Link>
        <h1 className="text-2xl font-semibold text-slate-900">Admin sign in</h1>
        <p className="mt-2 text-sm text-slate-600">Use your administrator ID and password to manage routes and buses.</p>
        <form className="mt-7 space-y-5" onSubmit={submit}>
          <label className="block text-sm font-medium text-slate-700">
            Admin ID
            <input autoComplete="username" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900 focus:border-blue-600" maxLength={60} onChange={(event) => setAdminId(event.target.value)} required value={adminId} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input autoComplete="current-password" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900 focus:border-blue-600" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60" disabled={busy || !sessionReady} type="submit">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <Link className="mt-6 inline-block text-sm font-medium text-blue-700 hover:underline" to="/">Back to bus search</Link>
      </section>
    </main>
  );
}
