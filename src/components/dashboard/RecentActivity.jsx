import { Activity, ArrowRight, CarFront } from 'lucide-react';
import { AssetIcon } from '../common/Brand.jsx';

export default function RecentActivity({ bays, onBay, onViewAll }) {
  return <div className="card activity-card"><div className="section-title"><div><h2>Activity Log</h2><p>Recent vehicle check-ins</p></div><Activity size={17} className="activity-icon"/></div><div className="activity-list">{bays.filter(bay => bay.status === 'occupied').slice(0, 4).map(bay => <button className="activity-item" key={bay.id} onClick={() => onBay(bay)}><span className="activity-car"><CarFront size={16}/></span><span className="activity-info"><b>{bay.plate}<em>·</em>{bay.id}</b><small>{bay.type}</small></span><time>{bay.time}</time><AssetIcon name="chevron-right" size={14} className="activity-arrow"/></button>)}</div><button className="all-sessions" onClick={onViewAll}>View all sessions <ArrowRight size={15}/></button></div>;
}
