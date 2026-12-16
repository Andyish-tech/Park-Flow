import { AssetIcon } from '../common/Brand.jsx';
import { FIRST_BAYS, UPPER_BAYS } from '../../data/mockParkingSlots.js';
import { vehicleKinds } from '../../data/mockVehicles.js';

export default function SessionFilters({ search, onSearch, type, onType, slot, onSlot, status, onStatus }) {
  return <div className="session-filters"><label className="search-field"><AssetIcon name="search" size={16}/><input value={search} placeholder="Search registration number" onChange={event => onSearch(event.target.value)}/></label>
    <select value={type} onChange={event => onType(event.target.value)}><option>All vehicle types</option>{vehicleKinds.map(kind => <option key={kind}>{kind}</option>)}</select>
    <select value={slot} onChange={event => onSlot(event.target.value)}><option>All parking slots</option>{[...FIRST_BAYS, ...UPPER_BAYS].map(([id]) => <option key={id}>{id}</option>)}</select>
    <select value={status} onChange={event => onStatus(event.target.value)}><option>Active</option><option>Completed</option><option>All statuses</option></select>
  </div>;
}
