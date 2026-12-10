import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, type SessionUser } from '../services/api.ts';
import Toast from '../components/Toast.tsx';
import { TransitContext, useTransit } from './TransitContext.tsx';

export function AccountGate({ children, role }: { children: ReactNode; role: SessionUser['role'] }) {
  const { user, sessionReady } = useTransit();
  if (!sessionReady) {
    return <main className="grid min-h-screen place-items-center text-slate-600" role="status">Checking session…</main>;
  }
  if (user?.role !== role) return <Navigate to={`/${role.toLowerCase()}/login`} replace />;
  return children;
}

export function SessionProvider({ children, restoreSession }: { children: ReactNode; restoreSession: boolean }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3500);
  }, []);

  useEffect(() => {
    let active = true;
    if (!restoreSession) {
      setUser(null);
      setSessionReady(true);
      return () => { active = false; };
    }
    setSessionReady(false);
    api.currentUser()
      .then((currentUser) => { if (active) setUser(currentUser); })
      .catch((error) => {
        if (active) {
          setUser(null);
          notify(`Could not restore your session: ${error.message}`);
        }
      })
      .finally(() => { if (active) setSessionReady(true); });
    return () => { active = false; };
  }, [restoreSession, notify]);

  useEffect(() => () => {
    if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current);
  }, []);

  const value = useMemo(() => ({
    user,
    setUser,
    sessionReady,
    notify,
    navigate,
  }), [user, sessionReady, notify, navigate]);

  return (
    <TransitContext.Provider value={value}>
      {children}
      <Toast message={toast} />
    </TransitContext.Provider>
  );
}
