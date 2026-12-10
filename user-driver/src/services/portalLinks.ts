const adminOrigin = import.meta.env.VITE_ADMIN_URL ?? (import.meta.env.DEV ? 'http://127.0.0.1:5174' : '');
const userOrigin = import.meta.env.VITE_USER_URL ?? (import.meta.env.DEV ? 'http://127.0.0.1:5173' : '');

export function adminPortalUrl(path: string) {
  return `${adminOrigin.replace(/\/+$/, '')}${path}`;
}

export function userPortalUrl(path: string) {
  return `${userOrigin.replace(/\/+$/, '')}${path}`;
}
