import EmptyState from '../common/EmptyState.jsx';

export default function SessionTable({ rows, onDetails, onCheckout }) {
  return <div className="table-scroll"><table><thead><tr><th>Ticket Reference</th><th>Vehicle Registration</th><th>Vehicle Type</th><th>Parking Slot</th><th>Entry Date</th><th>Entry Time</th><th>Entry Photo</th><th>Parking Duration</th><th>Session Status</th><th>Actions</th></tr></thead><tbody>{rows.map(session => <tr key={session.ticket}>
    <td><span className="ticket-text">{session.ticket}</span></td><td><b>{session.plate}</b></td><td>{session.type}</td><td><span className="bay-chip">{session.slot}</span></td><td>{session.date}</td><td>{session.time}</td>
    <td>{session.photo ? <img className="session-photo" src={session.photo} alt={`Vehicle ${session.plate}`}/> : <span className="photo-empty">Not captured</span>}</td><td>{session.duration || '1h 24m'}</td>
    <td><span className={`session-status ${session.status === 'Active' ? 'is-active' : 'is-complete'}`}><i/>{session.status}</span></td><td><button className="row-link" onClick={() => onDetails(session)}>View details</button>{session.status === 'Active' && <button className="checkout-link" onClick={() => onCheckout(session)}>Check out</button>}</td>
  </tr>)}</tbody></table>{!rows.length && <EmptyState title="No matching sessions">Try changing the search or filters.</EmptyState>}</div>;
}
