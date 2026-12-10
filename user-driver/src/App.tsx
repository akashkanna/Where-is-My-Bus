import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AccountGate, SessionProvider } from './context/SessionProvider.tsx';
import BusRouteDetails from './pages/BusRouteDetails.tsx';
import DriverDashboard from './pages/DriverDashboard.tsx';
import SignIn from './pages/SignIn.tsx';
import UserHome from './pages/UserHome.tsx';
import { adminPortalUrl } from './services/portalLinks.ts';

function AdminPortalRedirect() {
  const { pathname, search, hash } = useLocation();
  const destination = adminPortalUrl(`${pathname}${search}${hash}`);
  const canRedirect = new URL(destination, window.location.origin).origin !== window.location.origin;

  useEffect(() => {
    if (canRedirect) window.location.replace(destination);
  }, [canRedirect, destination]);

  return canRedirect ? null : <Navigate to="/" replace />;
}

export default function App() {
  const location = useLocation();
  const driverArea = location.pathname === '/driver' || location.pathname.startsWith('/driver/');

  return (
    <SessionProvider restoreSession={driverArea}>
      <Routes>
        <Route path="/" element={<UserHome />} />
        <Route path="/search" element={<Navigate replace to={new URLSearchParams(location.search).get('filter') === 'route' ? '/#routes' : '/#search'} />} />
        <Route path="/bus/by-number" element={<BusRouteDetails />} />
        <Route path="/bus/:busReference" element={<BusRouteDetails />} />
        <Route path="/driver/login" element={<SignIn role="driver" />} />
        <Route path="/driver" element={<AccountGate role="DRIVER"><DriverDashboard /></AccountGate>} />
        <Route path="/admin/*" element={<AdminPortalRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SessionProvider>
  );
}
