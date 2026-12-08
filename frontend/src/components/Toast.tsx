export default function Toast({ message }) {
  if (!message) return null;
  return <div className="app-toast rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg" role="status">{message}</div>;
}
