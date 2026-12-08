import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './services/api.ts';
import { initialAlerts, initialBuses, initialSettings, initialUsers } from './data/mockData.ts';
import AlertsDrawer from './components/AlertsDrawer.tsx';
import DialogModal from './components/DialogModal.tsx';
import Toast from './components/Toast.tsx';
import AlertPreferencesModal from './components/AlertPreferencesModal.tsx';
import LoginPage from './pages/LoginPage.tsx';
import UserHome from './pages/UserHome.tsx';
import LiveTrackerPage from './pages/LiveTrackerPage.tsx';
import AdminLayout from './components/AdminLayout.tsx';
import FleetOverview from './pages/admin/FleetOverview.tsx';
import RouteBuilder from './pages/admin/RouteBuilder.tsx';
import BusesDrivers from './pages/admin/BusesDrivers.tsx';
import ManageUsers from './pages/admin/ManageUsers.tsx';
import BroadcastAlerts from './pages/admin/BroadcastAlerts.tsx';
import AdminSettings from './pages/admin/AdminSettings.tsx';
import DriverLayout from './components/DriverLayout.tsx';
import DriverDashboard from './pages/driver/DriverDashboard.tsx';
import DriverAlerts from './pages/driver/DriverAlerts.tsx';
import UserAlertsPage from './pages/UserAlertsPage.tsx';
import { TransitContext, useTransit } from './context/TransitContext.tsx';

function RoleGate({ roles, children }) {
  const { user, sessionReady } = useTransit();
  if (!sessionReady) return <div className="p-xl font-body text-body-md text-on-surface-variant" role="status">Checking your session…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.demo || roles.includes(user.role)) return children;
  const destination = user.role === 'ADMIN' ? '/admin' : user.role === 'DRIVER' ? '/driver/dashboard' : '/user/home';
  return <Navigate to={destination} replace />;
}

export default function App() {
  const navigate = useNavigate();
  const [buses, setBuses] = useState(initialBuses);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [users, setUsers] = useState(initialUsers);
  const [settings, setSettings] = useState(initialSettings);
  const [adminSearch, setAdminSearch] = useState('');
  const [user, setUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [toast, setToast] = useState('');
  const [dialog, setDialog] = useState(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [preferencesStops, setPreferencesStops] = useState(initialBuses[0].stops);
  const notificationTimer = useRef<number | undefined>(undefined);
  const [preferences, setPreferences] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ct-preferences')) || { stop: 'Arappalayam', timing: 'two', push: true, delay: true }; }
    catch { return { stop: 'Arappalayam', timing: 'two', push: true, delay: true }; }
  });

  const notify = useCallback((message) => {
    setToast(message);
    if (notificationTimer.current !== undefined) window.clearTimeout(notificationTimer.current);
    notificationTimer.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const result = await api.currentUser();
        if (!active) return;
        if (result.user) {
          setUser({ ...result.user, demo: false });
          const [loadedBuses, loadedAlerts] = await Promise.all([api.buses(), api.alerts()]);
          if (active) {
            setBuses(loadedBuses);
            setAlerts(loadedAlerts);
          }
          if (result.user.role === 'ADMIN') {
            const [loadedUsers, loadedSettings] = await Promise.all([api.users(), api.settings()]);
            if (active) {
              setUsers(loadedUsers);
              setSettings(loadedSettings);
            }
          }
        }
      } catch (error) {
        if (active) notify(`Could not restore the backend session: ${error.message}`);
      } finally {
        if (active) setSessionReady(true);
      }
    };
    void restoreSession();
    return () => { active = false; };
  }, [notify]);

  const addAlert = useCallback(async (alert) => {
    try {
      const result = await api.publishAlert(alert);
      const created = result.data || { ...alert, id: `alert-${Date.now()}`, time: 'Just now' };
      setAlerts((current) => [created, ...current]);
      return true;
    } catch (error) {
      notify(`Could not publish alert: ${error.message}`);
      return false;
    }
  }, [notify]);

  useEffect(() => {
    if (!user || user.demo) return undefined;
    let active = true;
    const refreshBackendData = async () => {
      try {
        const [latestBuses, latestAlerts] = await Promise.all([api.buses(), api.alerts()]);
        if (active) {
          setBuses(latestBuses);
          setAlerts(latestAlerts);
        }
      } catch (error) {
        if (active) notify(`Could not refresh transport data: ${error.message}`);
      }
    };
    const refreshInterval = Math.max(1, Number(settings.refresh) || 15) * 1000;
    const timer = window.setInterval(refreshBackendData, refreshInterval);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user, settings.refresh, notify]);

  const value = useMemo(() => ({
    buses, setBuses, alerts, setAlerts, users, setUsers, settings, setSettings, adminSearch, setAdminSearch, user, setUser, sessionReady,
    notify, addAlert, setDialog, setAlertsOpen, setPreferencesOpen, preferencesStops, setPreferencesStops, preferences, setPreferences,
    navigate,
  }), [buses, alerts, users, settings, adminSearch, user, sessionReady, notify, addAlert, preferences, preferencesStops, navigate]);

  return (
    <TransitContext.Provider value={value}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/user/home" element={<RoleGate roles={['USER', 'ADMIN']}><UserHome /></RoleGate>} />
        <Route path="/user/live-tracker/:busId?" element={<LiveTrackerPage />} />
        <Route path="/user/alerts" element={<RoleGate roles={['USER', 'ADMIN']}><UserAlertsPage /></RoleGate>} />
        <Route path="/admin" element={<RoleGate roles={['ADMIN']}><AdminLayout /></RoleGate>}>
          <Route index element={<FleetOverview />} />
          <Route path="builder" element={<RouteBuilder />} />
          <Route path="buses-drivers" element={<BusesDrivers />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="broadcast-alerts" element={<BroadcastAlerts />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="/driver" element={<RoleGate roles={['DRIVER']}><DriverLayout /></RoleGate>}>
          <Route index element={<Navigate to="/driver/dashboard" replace />} />
          <Route path="dashboard" element={<DriverDashboard />} />
          <Route path="trip" element={<DriverDashboard />} />
          <Route path="alerts" element={<DriverAlerts />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      <Toast message={toast} />
      <DialogModal title={dialog?.title} onClose={() => setDialog(null)}>{dialog?.content}</DialogModal>
      <AlertsDrawer alerts={alerts} onClose={() => setAlertsOpen(false)} open={alertsOpen} />
      <AlertPreferencesModal
        onClose={() => setPreferencesOpen(false)}
        onSave={(next) => {
          setPreferences(next);
          localStorage.setItem('ct-preferences', JSON.stringify(next));
          setPreferencesOpen(false);
          notify('Arrival alert preferences saved');
        }}
        open={preferencesOpen}
        stops={preferencesStops}
        value={preferences}
      />
    </TransitContext.Provider>
  );
}
