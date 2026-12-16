import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AssetIcon } from '../components/common/Brand.jsx';
import SessionFilters from '../components/sessions/SessionFilters.jsx';
import SessionTable from '../components/sessions/SessionTable.jsx';
import RegistrationSuccess from '../components/vehicles/RegistrationSuccess.jsx';

export default function Sessions({ sessions, search, onSearch, onCheckout, onDetails, newSession, onDismissNew }) {
  const [type, setType] = useState('All vehicle types');
  const [slot, setSlot] = useState('All parking slots');
  const [status, setStatus] = useState('Active');
  const [page, setPage] = useState(1);
  const perPage = 8;
  const rows = sessions.filter(session => (status === 'All statuses' || session.status === status) && (type === 'All vehicle types' || session.type === type) && (slot === 'All parking slots' || session.slot === slot) && (!search || `${session.plate} ${session.ticket} ${session.slot}`.toLowerCase().includes(search.toLowerCase())));
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const shown = rows.slice((page - 1) * perPage, page * perPage);
  const updateFilter = setter => value => { setter(value); setPage(1); };

  return <><section className="sessions-heading"><div><h1>Active Parking Sessions</h1><p>Search and monitor vehicles checked in at your facility.</p></div><span className="active-count"><AssetIcon name="calendar-clock" size={16}/>{sessions.filter(session => session.status === 'Active').length} active sessions</span></section>
    {newSession && <RegistrationSuccess session={newSession} onDismiss={onDismissNew}/>}
    <SessionFilters search={search} onSearch={value => updateFilter(onSearch)(value)} type={type} onType={updateFilter(setType)} slot={slot} onSlot={updateFilter(setSlot)} status={status} onStatus={updateFilter(setStatus)}/>
    <div className="card table-card sessions-table-card"><SessionTable rows={shown} onDetails={onDetails} onCheckout={onCheckout}/><div className="pagination"><span>{rows.length ? `${(page - 1) * perPage + 1}–${Math.min(page * perPage, rows.length)} of ${rows.length} sessions` : '0 sessions'}</span><div><button className="page-arrow" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16}/> Previous</button><b>{page} <i>/</i> {pages}</b><button className="page-arrow" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next <ChevronRight size={16}/></button></div></div></div>
  </>;
}
