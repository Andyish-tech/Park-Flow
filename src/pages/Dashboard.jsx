import { useMemo, useState } from 'react';
import { ArrowRight, CarFront, CheckCircle2, ChevronDown, Clock3, MapPin, MoreHorizontal, ParkingSquare, Plus } from 'lucide-react';
import { AssetIcon } from '../components/common/Brand.jsx';
import StatCard from '../components/common/StatCard.jsx';
import BarChart from '../components/common/BarChart.jsx';
import CalendarDaysIcon from '../components/common/CalendarDaysIcon.jsx';
import ParkingGrid from '../components/dashboard/ParkingGrid.jsx';
import SummaryCard from '../components/dashboard/SummaryCard.jsx';
import RecentActivity from '../components/dashboard/RecentActivity.jsx';
import { facilities } from '../data/mockParkingSlots.js';
import { arrivals, arrivalHours } from '../data/mockSessions.js';

export default function Dashboard({ bays, occupied, available, capacity, facility, setFacility, onPage, onBay, onRegister }) {
  const [filter, setFilter] = useState('All Slots');
  const [floor, setFloor] = useState('Ground level');
  const [search, setSearch] = useState('');
  const facilityBays = useMemo(() => bays.map((bay, index) => facility === 'Remera Parking' && index % 5 === 0 ? { ...bay, status: 'available', plate: null, type: null } : bay), [bays, facility]);
  const floorBays = facilityBays.filter(bay => floor === 'Ground level' ? bay.id[0] <= 'F' : bay.id[0] >= 'G');
  const visibleBays = floorBays.filter(bay => (filter === 'All Slots' || (filter === 'Available' ? bay.status === 'available' : bay.status === 'occupied')) && (!search || `${bay.id} ${bay.plate || ''}`.toLowerCase().includes(search.toLowerCase())));
  const occupiedCount = facilityBays.filter(bay => bay.status === 'occupied').length;
  const freeCount = capacity - occupiedCount;

  return <>
    <section className="welcome-row"><div><h1>Good morning, Alex!</h1><p>Here's what's happening in your parking facility today.</p></div><div className="welcome-actions"><span className="date-chip"><CalendarDaysIcon/> Wed, 16 Dec 2026</span><button className="secondary" onClick={() => onPage('Active Sessions')}><AssetIcon name="power" size={16}/> Vehicle Exit</button><button className="primary" onClick={onRegister}><Plus size={18}/> Register Vehicle</button></div></section>
    <section className="stats-grid"><StatCard title="Total Parking Spaces" value={capacity} icon={<ParkingSquare/>} tone="teal" note="Across this facility"/><StatCard title="Available Spaces" value={freeCount} icon={<CheckCircle2/>} tone="green" note={`${Math.round(freeCount / capacity * 100)}% of total capacity`}/><StatCard title="Occupied Spaces" value={occupiedCount} icon={<CarFront/>} tone="rose" note="Currently parked"/><StatCard title="Active Sessions" value={occupiedCount} icon={<Clock3/>} tone="violet" note="↑ 12% from yesterday"/></section>
    <section className="dashboard-grid"><div className="card map-card"><div className="card-heading"><div><h2>Parking Map</h2><p>Select a bay to view its details.</p></div><span className="live-pill"><i/> LIVE MAP</span></div>
      <div className="map-tools"><div className="segmented">{['All Slots', 'Available', 'Occupied'].map(option => <button key={option} className={filter === option ? 'chosen' : ''} onClick={() => setFilter(option)}>{option}</button>)}</div><div className="selects"><label><AssetIcon name="filter" size={15}/><select value={floor} onChange={event => setFloor(event.target.value)}><option>Ground level</option><option>Upper level</option></select><ChevronDown size={14}/></label><label><MapPin size={15}/><select value={facility} onChange={event => setFacility(event.target.value)}>{facilities.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={14}/></label></div></div>
      <ParkingGrid bays={visibleBays} floor={floor} onSelect={onBay}/><div className="map-footer"><div className="legend"><span><i className="legend-dot available-dot"/> Available</span><span><i className="legend-dot occupied-dot"/> Occupied</span></div><button className="text-button" onClick={() => onPage('Parking Slots')}>View all slots <ArrowRight size={15}/></button></div>
    </div><aside className="insights-column"><SummaryCard facility={facility} occupied={occupiedCount} available={freeCount} capacity={capacity}/><div className="card arrivals-card"><div className="section-title"><div><h2>Vehicle Arrivals</h2><p>Check-ins by hour · Kigali time</p></div><MoreHorizontal size={19} className="activity-icon"/></div><BarChart values={arrivals} labels={arrivalHours}/></div><RecentActivity bays={bays} onBay={onBay} onViewAll={() => onPage('Active Sessions')}/></aside></section>
  </>;
}
