import { Navigate, Route, Routes } from 'react-router-dom';
import { AccountGate, SessionProvider } from '../../user-driver/src/context/SessionProvider.tsx';
import SignIn from '../../user-driver/src/pages/SignIn.tsx';
import AdminLayout from './AdminLayout.tsx';
import AdminDashboard from './pages/AdminDashboard.tsx';
import BusManagement from './pages/BusManagement.tsx';
import DriverManagement from './pages/DriverManagement.tsx';
import RouteManagement from './pages/RouteManagement.tsx';
import StopManagement from './pages/StopManagement.tsx';

export default function App() {
  return (
    <SessionProvider restoreSession>
      <Routes>
        <Route path="/admin/login" element={<SignIn role="admin" />} />
        <Route path="/admin" element={<AccountGate role="ADMIN"><AdminLayout /></AccountGate>}>
          <Route index element={<AdminDashboard />} />
          <Route path="buses" element={<BusManagement />} />
          <Route path="drivers" element={<DriverManagement />} />
          <Route path="routes" element={<RouteManagement />} />
          <Route path="stops" element={<StopManagement />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </SessionProvider>
  );
}
