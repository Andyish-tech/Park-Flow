import { AssetIcon } from '../common/Brand.jsx';

export default function SummaryCard({ facility, occupied, available, capacity }) {
  const percent = capacity ? Math.round(occupied / capacity * 100) : 0;
  return <div className="card summary-card"><div className="facility-name"><AssetIcon name="map-pin" size={16}/>{facility}</div><h2>Parking Summary</h2><div className="summary-body"><div className="donut" style={{'--occupancy': `${percent}%`}}><div><b>{percent}%</b><span>Occupied</span></div></div><div className="summary-legend"><div><i className="available-dot"/><span>Available</span><b>{available}</b></div><div><i className="occupied-dot"/><span>Occupied</span><b>{occupied}</b></div><div><i className="capacity-dot"/><span>Capacity</span><b>{capacity}</b></div></div></div><div className="occupancy-foot"><span>Occupancy rate</span><b>{percent}%</b><div className="progress"><i style={{width: `${percent}%`}}/></div></div></div>;
}
