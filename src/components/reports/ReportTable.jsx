import SearchBar from '../common/SearchBar.jsx';
import { AssetIcon } from '../common/Brand.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function ReportTable({ rows, search, onSearch, onExport }) {
  return <section className="card report-records"><div className="records-heading"><div><h2>Session Records</h2><p>{rows.length} matching records</p></div><div className="records-tools"><SearchBar value={search} onChange={onSearch} placeholder="Search tickets or plates"/><button className="secondary" onClick={onExport}><AssetIcon name="download" size={15}/> Export CSV</button></div></div><div className="table-scroll"><table><thead><tr><th>Ticket Reference</th><th>Vehicle Registration</th><th>Vehicle Type</th><th>Parking Slot</th><th>Entry Date</th><th>Session Status</th></tr></thead><tbody>{rows.slice(0, 12).map(session => <tr key={session.ticket}><td>{session.ticket}</td><td><b>{session.plate}</b></td><td>{session.type}</td><td>{session.slot}</td><td>{session.date}</td><td><span className={`session-status ${session.status === 'Active' ? 'is-active' : 'is-complete'}`}><i/>{session.status}</span></td></tr>)}</tbody></table>{!rows.length && <EmptyState title="No matching records">Try a different date range or search term.</EmptyState>}</div></section>;
}
