import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api, SessionUser } from './services/api.ts';
import Toast from './components/Toast.tsx';
import SignIn from './pages/SignIn.tsx';
import DriverDashboard from './pages/DriverDashboard.tsx';
import UserHome from './pages/UserHome.tsx';
import BusRouteDetails from './pages/BusRouteDetails.tsx';
import AdminLayout from './components/AdminLayout.tsx';
import AdminDashboard from './pages/admin/AdminDashboard.tsx';
import BusManagement from './pages/admin/BusManagement.tsx';
import DriverManagement from './pages/admin/DriverManagement.tsx';
import RouteManagement from './pages/admin/RouteManagement.tsx';
import StopManagement from './pages/admin/StopManagement.tsx';
import { TransitContext, useTransit } from './context/TransitContext.tsx';

function AccountGate({ children, role }) {
  const { user, sessionReady } = useTransit();
  if (!sessionReady) {
    return <main className="grid min-h-screen place-items-center text-slate-600" role="status">Checking session…</main>;
  }
  if (user?.role !== role) return <Navigate to={`/${role.toLowerCase()}/login`} replace />;
  return children;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const accountArea = location.pathname.startsWith('/admin') ? 'admin' : location.pathname.startsWith('/driver') ? 'driver' : '';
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
    if (!accountArea) {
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
  }, [accountArea, notify]);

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
      <Routes>
        <Route path="/" element={<UserHome />} />
        <Route path="/search" element={<Navigate replace to={new URLSearchParams(location.search).get('filter') === 'route' ? '/#routes' : '/#search'} />} />
        <Route path="/bus/by-number" element={<BusRouteDetails />} />
        <Route path="/bus/:busReference" element={<BusRouteDetails />} />
        <Route path="/admin/login" element={<SignIn key="admin" role="admin" />} />
        <Route path="/driver/login" element={<SignIn key="driver" role="driver" />} />
        <Route path="/driver" element={<AccountGate role="DRIVER"><DriverDashboard /></AccountGate>} />
        <Route path="/admin" element={<AccountGate role="ADMIN"><AdminLayout /></AccountGate>}>
          <Route index element={<AdminDashboard />} />
          <Route path="buses" element={<BusManagement />} />
          <Route path="drivers" element={<DriverManagement />} />
          <Route path="routes" element={<RouteManagement />} />
          <Route path="stops" element={<StopManagement />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toast message={toast} />
    </TransitContext.Provider>
  );
}
