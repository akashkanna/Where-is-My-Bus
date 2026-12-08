import { initialAlerts, initialBuses, initialSettings, initialUsers } from '../data/mockData.ts';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';
const isNetworkFailure = (error) => error instanceof TypeError;

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const contentType = response.headers.get('content-type') || '';
  if (response.status !== 204 && !contentType.includes('application/json') && response.status >= 500) {
    throw new TypeError('The PHP API server is unavailable');
  }
  const payload = response.status === 204 ? {} : await response.json();
  if (!response.ok) {
    const error = new Error(payload.error || `Request failed (${response.status})`) as Error & { status: number };
    error.status = response.status;
    throw error;
  }
  return payload;
}

async function useFallback(task, fallback) {
  try {
    return await task();
  } catch (error) {
    if (isNetworkFailure(error)) return typeof fallback === 'function' ? fallback() : fallback;
    throw error;
  }
}

const data = (payload) => payload.data ?? [];
export const api = {
  currentUser: async () => {
    try {
      return await request('/api/auth.php?action=me');
    } catch (error) {
      if (error.status === 401 || isNetworkFailure(error)) return { user: null };
      throw error;
    }
  },
  login: (credentials) => useFallback(
    () => request('/api/auth.php?action=login', { method: 'POST', body: JSON.stringify(credentials) }),
    { user: { full_name: credentials.role === 'DRIVER' ? 'Ravi Kumar' : credentials.role === 'ADMIN' ? 'Suresh Kumar' : 'Ananya Krishnan', role: credentials.role, organization_name: 'Thiagarajar College' }, demo: true },
  ),
  logout: () => useFallback(
    () => request('/api/auth.php?action=logout', { method: 'POST' }),
    { message: 'Logged out locally' },
  ),
  buses: () => useFallback(async () => data(await request('/api/buses.php')).map((bus) => {
    return {
      ...bus,
      id: bus.id,
      bus_number: String(bus.bus_number).padStart(2, '0'),
      route: bus.route_name || 'Route not assigned',
      driver: bus.driver_name || 'Unassigned',
      speed: Number(bus.speed ?? 0),
      stops: Array.isArray(bus.stops) ? bus.stops : [],
      api_status: bus.status,
      status: bus.status === 'ACTIVE' ? 'On Time' : bus.status === 'MAINTENANCE' ? 'Maintenance' : bus.status === 'INACTIVE' ? 'Inactive' : bus.status === 'Delayed' ? 'Delayed' : bus.status || 'Inactive',
    };
  }), initialBuses),
  updateBus: (id, bus) => useFallback(
    () => request(`/api/buses.php?id=${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(bus) }),
    { message: 'Saved locally' },
  ),
  routes: () => useFallback(async () => data(await request('/api/routes.php')), []),
  saveRoute: (route, id) => useFallback(
    () => request(`/api/routes.php${id ? `?id=${encodeURIComponent(id)}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(route) }),
    { message: 'Saved locally' },
  ),
  trips: (shift = 'morning') => useFallback(
    async () => data(await request(`/api/trips.php?action=active&shift=${encodeURIComponent(shift)}`)),
    initialBuses.map((bus) => ({ ...bus, shift, eta_minutes: 4, latitude: null, longitude: null })),
  ),
  assignedTrips: (shift = 'MORNING') => useFallback(
    async () => data(await request(`/api/trips.php?action=assigned&shift=${encodeURIComponent(shift)}`)),
    initialBuses.map((bus, index) => ({
      id: `demo-trip-${index + 1}`,
      trip_id: index + 1,
      status: 'SCHEDULED',
      shift: shift.toUpperCase(),
      bus_number: bus.bus_number,
      route_name: bus.route,
      driver_name: 'Ravi Kumar',
      stop_count: bus.stops.length,
    })),
  ),
  startTrip: (tripId) => useFallback(
    () => request('/api/trips.php?action=start', { method: 'POST', body: JSON.stringify({ trip_id: tripId }) }),
    { message: 'Trip started locally' },
  ),
  endTrip: (tripId) => useFallback(
    () => request('/api/trips.php?action=end', { method: 'POST', body: JSON.stringify({ trip_id: tripId }) }),
    { message: 'Trip ended locally' },
  ),
  updateLocation: (tripId, latitude, longitude) => useFallback(
    () => request('/api/trips.php?action=location', { method: 'POST', body: JSON.stringify({ trip_id: tripId, latitude, longitude }) }),
    { message: 'Location updated locally' },
  ),
  alerts: () => useFallback(async () => data(await request('/api/alerts.php')).map((alert) => ({
    ...alert,
    id: alert.id ?? `${alert.alert_type}-${alert.starts_at}`,
    type: ['DELAY', 'BREAKDOWN', 'INFO'].includes(alert.alert_type) ? 'delay' : 'arrival',
    time: alert.starts_at || 'Just now',
  })), initialAlerts),
  addAlert: (alert) => useFallback(
    () => request('/api/alerts.php', { method: 'POST', body: JSON.stringify(alert) }),
    { message: 'Published locally', data: { ...alert, id: `local-${Date.now()}`, time: 'Just now' } },
  ),
  publishAlert: (alert) => useFallback(
    () => request('/api/alerts.php', { method: 'POST', body: JSON.stringify(alert) }),
    { message: 'Published locally', data: { ...alert, id: `local-${Date.now()}`, time: 'Just now' } },
  ),
  users: () => useFallback(async () => data(await request('/api/users.php')), initialUsers),
  drivers: () => useFallback(async () => data(await request('/api/users.php?type=drivers')), []),
  addUser: (user) => useFallback(
    () => request('/api/users.php', { method: 'POST', body: JSON.stringify(user) }),
    { message: 'Added locally', data: { ...user, id: `local-${Date.now()}` } },
  ),
  settings: () => useFallback(async () => (await request('/api/settings.php')).data, initialSettings),
  saveSettings: (settings) => useFallback(
    () => request('/api/settings.php', { method: 'PUT', body: JSON.stringify(settings) }),
    { message: 'Saved locally' },
  ),
};
