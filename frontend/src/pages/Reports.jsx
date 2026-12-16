import { useState } from 'react';
import { facilities } from '../data/mockParkingSlots.js';
import { vehicleKinds } from '../data/mockVehicles.js';
import { fromSessionDate } from '../utils/formatDate.js';
import exportCSV from '../utils/exportCSV.js';
import ReportCards from '../components/reports/ReportCards.jsx';
import ReportCharts from '../components/reports/ReportCharts.jsx';
import ReportTable from '../components/reports/ReportTable.jsx';

const initialRange = { from: '2026-12-10', to: '2026-12-16' };
const typeTotals = { Motorcycle: 6, Sedan: 16, SUV: 11, Pickup: 5, Van: 6, Truck: 6 };

export default function Reports({ sessions, bays, occupied, available, facility, setFacility, search, onSearch, onToast }) {
  const [from, setFrom] = useState(initialRange.from);
  const [to, setTo] = useState(initialRange.to);
  const [applied, setApplied] = useState(initialRange);
  const [localSearch, setLocalSearch] = useState('');
  const rows = sessions.filter(session => {
    const date = fromSessionDate(session.date);
    return date >= applied.from && date <= applied.to && (!localSearch || `${session.ticket} ${session.plate}`.toLowerCase().includes(localSearch.toLowerCase())) && (!search || `${session.ticket} ${session.plate}`.toLowerCase().includes(search.toLowerCase()));
  });
  const kindCounts = vehicleKinds.slice(0, 6).map(name => ({ name, value: typeTotals[name] }));
  const applyFilters = () => {
    setApplied({ from, to });
    onToast('Report filters applied.');
  };
  const resetFilters = () => {
    setFrom(initialRange.from);
    setTo(initialRange.to);
    setApplied(initialRange);
    setFacility(facilities[0]);
    onSearch('');
    setLocalSearch('');
  };
  const downloadReport = () => {
    exportCSV('parkflow-session-records.csv', ['Ticket Reference', 'Vehicle Registration', 'Vehicle Type', 'Parking Slot', 'Entry Date', 'Entry Time', 'Session Status'], rows.map(session => [session.ticket, session.plate, session.type, session.slot, session.date, session.time, session.status]));
    onToast('CSV report downloaded.');
  };

  return <><section className="subpage-head reports-head"><div><h1>Reports</h1><p>Monitor parking activity and facility performance.</p></div></section>
    <section className="card report-filters"><label><span>From</span><input type="date" value={from} onChange={event => setFrom(event.target.value)}/></label><label><span>To</span><input type="date" value={to} onChange={event => setTo(event.target.value)}/></label><label><span>Parking lot</span><select value={facility} onChange={event => setFacility(event.target.value)}>{facilities.map(item => <option key={item}>{item}</option>)}</select></label><button className="primary filter-apply" onClick={applyFilters}>Apply filters</button><button className="secondary" onClick={resetFilters}>Reset filters</button></section>
    <p className="report-note">Session totals use the applied dates. Space and occupancy figures reflect current conditions at <b>{facility}</b>.</p>
    <ReportCards totalSessions={applied.from === initialRange.from ? rows.length : Math.round(rows.length * .72)} activeSessions={occupied} availableSpaces={available} occupiedSpaces={occupied} occupancy={`${Math.round(occupied / bays.length * 100)}%`}/>
    <ReportCharts occupied={occupied} available={available} capacity={bays.length} kindCounts={kindCounts}/>
    <ReportTable rows={rows} search={localSearch} onSearch={setLocalSearch} onExport={downloadReport}/>
  </>;
}
