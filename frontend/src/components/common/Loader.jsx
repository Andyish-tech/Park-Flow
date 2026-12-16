export default function Loader({ label = 'Loading ParkFlow' }) {
  return <div className="loading-state" role="status" aria-live="polite"><span className="loading-spinner" aria-hidden="true"/>{label}</div>;
}
