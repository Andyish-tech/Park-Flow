export default function NotFound({ onHome }) {
  return <section className="card placeholder-card"><div className="placeholder-icon">404</div><h1>Page not found</h1><p>This ParkFlow screen is not available.</p><button className="primary" onClick={onHome}>Return to dashboard</button></section>;
}
