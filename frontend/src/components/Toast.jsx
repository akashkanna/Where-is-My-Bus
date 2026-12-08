export default function Toast({ message }) {
  if (!message) return null;
  return <div className="app-toast rounded-md bg-on-surface px-lg py-md font-body text-body-md text-white shadow-lg" role="status">{message}</div>;
}
