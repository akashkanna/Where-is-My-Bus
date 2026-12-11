import { Capacitor } from '@capacitor/core';

export type AdminUser = {
  id: number;
  organization_id: number;
  admin_id: string;
  organization_name: string;
  role: 'ADMIN';
};

export type DriverUser = Omit<AdminUser, 'admin_id' | 'role'> & { driver_id: string; driver_name: string | null; role: 'DRIVER' };
export type SessionUser = AdminUser | DriverUser;

export type DriverAccount = {
  id: number;
  driver_id: string;
  driver_name: string | null;
  phone_number: string | null;
};

export type Stop = {
  id: number;
  name: string;
  latitude: number | null;
  longitude: number | null;
};

export type RouteStop = {
  stop_id: number;
  stop_name: string;
  stop_order: number;
  latitude: number | null;
  longitude: number | null;
  arrival_time: string | null;
  departure_time: string | null;
  legacy_morning_time: string | null;
  legacy_evening_time: string | null;
};

export type RouteSummary = {
  id: number;
  name: string;
  code: string;
  morning_departure: string | null;
  evening_departure: string | null;
  is_active: number;
  stop_count: number;
};

export type RouteDetail = Omit<RouteSummary, 'is_active' | 'stop_count'> & { stops: RouteStop[] };

export type Bus = {
  id: number;
  bus_number: string;
  bus_name: string;
  bus_type: string;
  registration_number: string | null;
  capacity: number;
  status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
  route_id: number | null;
  route_name: string | null;
};

export type BusSearchResult = {
  bus: Pick<Bus, 'id' | 'bus_number' | 'bus_name' | 'bus_type' | 'status' | 'registration_number'>;
  route: { id: number; name: string; stops: RouteStop[] };
};

export type DriverBus = Omit<Bus, 'registration_number' | 'capacity'>;
export type TripPeriod = 'MORNING' | 'EVENING';
export type TripPosition = { latitude: number; longitude: number; accuracy_m: number; speed_mps: number | null };
export type LiveTrip = {
  bus_id: number;
  driver_name: string | null;
  service_period: TripPeriod;
  passed_count: number;
  gps_fresh: boolean;
  location_at: string;
  alert_message: string | null;
  alert_at: string | null;
} & { [Field in keyof TripPosition]: TripPosition[Field] | null };
export type DriverTrip = LiveTrip & { trip_key: string };
export type DriverTripDashboard = { buses: DriverBus[]; bus: DriverBus | null; route: RouteDetail | null; trip: DriverTrip | null };
type SaveDriver = { driver_id: string; driver_name: string; phone_number: string; password?: string };

let csrfToken = '';
const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
// Web uses relative `/api` (Vite proxy in dev, same-origin in prod).
// Mobile builds should set VITE_API_BASE_URL in `.env`; unset native builds fall back to the Android emulator host alias.
const API_BASE = configuredApiBase || (Capacitor.isNativePlatform() ? 'http://10.0.2.2:8000' : '');
if (Capacitor.isNativePlatform() && !configuredApiBase) {
  console.warn('[api] VITE_API_BASE_URL is not set; falling back to http://10.0.2.2:8000. Set VITE_API_BASE_URL in .env for physical devices or production.');
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) {
    headers.set('X-CSRF-Token', csrfToken);
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });
  if (response.status === 204) return {} as T;
  const body = await response.text();
  let payload: unknown = null;
  try {
    payload = body ? JSON.parse(body) : null;
  } catch {
    if (response.ok) throw new Error('The server returned an invalid response.');
  }
  if (!response.ok) {
    const message = isObject(payload) && typeof payload.error === 'string'
      ? payload.error
      : `Request failed (${response.status})`;
    const error = new Error(message) as Error & { status: number };
    error.status = response.status;
    throw error;
  }
  if (!isObject(payload)) throw new Error('The server returned an invalid response.');
  return payload as T;
}

const data = async <T,>(path: string): Promise<T[]> => (await request<{ data?: T[] }>(path)).data ?? [];
export const api = {
  currentUser: async (): Promise<SessionUser | null> => {
    const result = await request<{ user?: SessionUser; csrf_token?: string }>('/api/auth.php?action=me');
    csrfToken = result.csrf_token || '';
    return result.user || null;
  },
  login: async (credentials: { admin_id: string; password: string }): Promise<AdminUser> => {
    const result = await request<{ user: AdminUser; csrf_token?: string }>('/api/auth.php?action=login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    csrfToken = result.csrf_token || '';
    return result.user;
  },
  driverLogin: async (credentials: { driver_id: string; password: string }): Promise<DriverUser> => {
    const result = await request<{ user: DriverUser; csrf_token?: string }>('/api/auth.php?action=driver-login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    csrfToken = result.csrf_token || '';
    return result.user;
  },
  logout: async () => {
    const result = await request<{ message: string }>('/api/auth.php?action=logout', { method: 'POST' });
    csrfToken = '';
    return result;
  },
  drivers: () => data<DriverAccount>('/api/drivers.php'),
  saveDriver: (driver: SaveDriver, id?: number) => request<{ id: number }>(`/api/drivers.php${id ? `?id=${encodeURIComponent(id)}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(driver),
  }),
  deleteDriver: (id: number) => request<{ message: string }>(`/api/drivers.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  liveTrips: () => data<LiveTrip>('/api/live-trips.php'),
  myTrip: async (busId?: number) => (await request<{ data: DriverTripDashboard }>(`/api/live-trips.php?action=mine${busId ? `&bus_id=${encodeURIComponent(busId)}` : ''}`)).data,
  changeTrip: async (action: 'start' | 'end' | 'location' | 'progress' | 'alert', params: { bus_id?: number; trip_key?: string; service_period?: TripPeriod; message?: string; passed_count?: number } & Partial<TripPosition>) => (
    await request<{ data: DriverTrip | null }>(`/api/live-trips.php?action=${action}`, { method: 'POST', body: JSON.stringify(params) })
  ).data,
  stops: () => data<Stop>('/api/stops.php'),
  saveStop: (stop: Pick<Stop, 'name' | 'latitude' | 'longitude'>, id?: number | string) => request<{ id?: number; message?: string }>(`/api/stops.php${id ? `?id=${encodeURIComponent(id)}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(stop),
  }),
  deleteStop: (id: number | string) => request<{ message: string }>(`/api/stops.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  buses: () => data<Bus>('/api/buses.php'),
  bus: async (id: number | string) => (await request<{ data: Bus }>(`/api/buses.php?id=${encodeURIComponent(id)}`)).data,
  busByNumber: async (number: string) => (await request<{ data: Bus }>(`/api/buses.php?number=${encodeURIComponent(number)}`)).data,
  busByRegistrationNumber: async (registrationNumber: string) => (await request<{ data: Bus }>(`/api/buses.php?registration_number=${encodeURIComponent(registrationNumber)}`)).data,
  saveBus: (bus: Omit<Bus, 'id' | 'route_name'>, id?: number | string) => request<{ id?: number; message?: string }>(`/api/buses.php${id ? `?id=${encodeURIComponent(id)}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(bus),
  }),
  deleteBus: (id: number | string) => request<{ message: string }>(`/api/buses.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  routes: () => data<RouteSummary>('/api/routes.php'),
  route: async (id: number | string) => (await request<{ data: RouteDetail }>(`/api/routes.php?id=${encodeURIComponent(id)}`)).data,
  saveRoute: (route: {
    name: string;
    code: string;
    morning_departure: string | null;
    evening_departure: string | null;
    stops: Array<Pick<RouteStop, 'stop_id' | 'arrival_time' | 'departure_time'>>;
  }, id?: number | string) => request<{ id?: number; message?: string }>(`/api/routes.php${id ? `?id=${encodeURIComponent(id)}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(route),
  }),
  deleteRoute: (id: number | string) => request<{ message: string }>(`/api/routes.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  search: (fromId: number | string, toId: number | string) => data<BusSearchResult>(`/api/search.php?from=${encodeURIComponent(fromId)}&to=${encodeURIComponent(toId)}`),
};
