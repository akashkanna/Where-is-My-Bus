import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './services/api.js';
import { initialAlerts, initialBuses, initialSettings, initialUsers } from './data/mockData.js';
import AlertsDrawer from './components/AlertsDrawer.jsx';
import DialogModal from './components/DialogModal.jsx';
import Toast from './components/Toast.jsx';
import AlertPreferencesModal from './components/AlertPreferencesModal.jsx';
import LoginPage from './pages/LoginPage.jsx';
import UserHome from './pages/UserHome.jsx';
import LiveTrackerPage from './pages/LiveTrackerPage.jsx';
import AdminLayout from './components/AdminLayout.jsx';
import FleetOverview from './pages/admin/FleetOverview.jsx';
import RouteBuilder from './pages/admin/RouteBuilder.jsx';
import BusesDrivers from './pages/admin/BusesDrivers.jsx';
import ManageUsers from './pages/admin/ManageUsers.jsx';
import BroadcastAlerts from './pages/admin/BroadcastAlerts.jsx';
import AdminSettings from './pages/admin/AdminSettings.jsx';
import DriverLayout from './components/DriverLayout.jsx';
import DriverDashboard from './pages/driver/DriverDashboard.jsx';
import DriverAlerts from './pages/driver/DriverAlerts.jsx';
import UserAlertsPage from './pages/UserAlertsPage.jsx';
import { TransitContext } from './context/TransitContext.jsx';

export default function App() {
  const navigate = useNavigate();
  const [buses, setBuses] = useState(initialBuses);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [users, setUsers] = useState(initialUsers);
  const [settings, setSettings] = useState(initialSettings);
  const [adminSearch, setAdminSearch] = useState('');
  const [user, setUser] = useState(null);
  const [toast, setToast] = useState('');
  const [dialog, setDialog] = useState(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [preferencesStops, setPreferencesStops] = useState(initialBuses[0].stops);
  const [preferences, setPreferences] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ct-preferences')) || { stop: 'Arappalayam', timing: 'two', push: true, delay: true }; }
    catch { return { stop: 'Arappalayam', timing: 'two', push: true, delay: true }; }
  });

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(notify.timeout);
    notify.timeout = window.setTimeout(() => setToast(''), 3200);
  }, []);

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
    const refreshAlerts = async () => {
      try {
        const latest = await api.alerts();
        if (active) setAlerts(latest);
      } catch (error) {
        if (active) notify(`Could not refresh alerts: ${error.message}`);
      }
    };
    const timer = window.setInterval(refreshAlerts, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user, notify]);

  const value = useMemo(() => ({
    buses, setBuses, alerts, setAlerts, users, setUsers, settings, setSettings, adminSearch, setAdminSearch, user, setUser,
    notify, addAlert, setDialog, setAlertsOpen, setPreferencesOpen, preferencesStops, setPreferencesStops, preferences, setPreferences,
    navigate,
  }), [buses, alerts, users, settings, adminSearch, user, notify, addAlert, preferences, preferencesStops, navigate]);

  return (
    <TransitContext.Provider value={value}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/user/home" element={<UserHome />} />
        <Route path="/user/live-tracker/:busId?" element={<LiveTrackerPage />} />
        <Route path="/user/alerts" element={<UserAlertsPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<FleetOverview />} />
          <Route path="builder" element={<RouteBuilder />} />
          <Route path="buses-drivers" element={<BusesDrivers />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="broadcast-alerts" element={<BroadcastAlerts />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="/driver" element={<DriverLayout />}>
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
