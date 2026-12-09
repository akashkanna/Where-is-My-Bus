import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api } from './services/api.ts';
import Toast from './components/Toast.tsx';
import AdminLogin from './pages/AdminLogin.tsx';
import UserHome from './pages/UserHome.tsx';
import BusRouteDetails from './pages/BusRouteDetails.tsx';
import AdminLayout from './components/AdminLayout.tsx';
import AdminDashboard from './pages/admin/AdminDashboard.tsx';
import BusManagement from './pages/admin/BusManagement.tsx';
import RouteManagement from './pages/admin/RouteManagement.tsx';
import StopManagement from './pages/admin/StopManagement.tsx';
import { TransitContext, useTransit } from './context/TransitContext.tsx';

function AdminGate({ children }) {
  const { user, sessionReady } = useTransit();
  if (!sessionReady) {
    return <main className="grid min-h-screen place-items-center text-slate-600" role="status">Checking administrator session…</main>;
  }
  if (user?.role !== 'ADMIN') return <Navigate to="/admin/login" replace />;
  return children;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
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
    if (!location.pathname.startsWith('/admin')) {
      setSessionReady(true);
      return () => { active = false; };
    }
    api.currentUser()
      .then((currentUser) => { if (active) setUser(currentUser); })
      .catch((error) => {
        if (active) notify(`Could not restore administrator session: ${error.message}`);
      })
      .finally(() => { if (active) setSessionReady(true); });
    return () => { active = false; };
  }, [location.pathname, notify]);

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
        <Route path="/bus/:busId" element={<BusRouteDetails />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminGate><AdminLayout /></AdminGate>}>
          <Route index element={<AdminDashboard />} />
          <Route path="buses" element={<BusManagement />} />
          <Route path="routes" element={<RouteManagement />} />
          <Route path="stops" element={<StopManagement />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toast message={toast} />
    </TransitContext.Provider>
  );
}
