import { CircleHelp } from 'lucide-react';
import { AssetIcon, Brand } from '../common/Brand.jsx';

const icons = { Dashboard: 'dashboard', 'Parking Slots': 'parking', 'Vehicle Entry': 'car', 'Active Sessions': 'calendar-clock', Reports: 'layers', Settings: 'settings', 'Help and Support': 'help' };

export default function Sidebar({ nav, page, expanded, mobileOpen, onNavigate, onProfile }) {
  const renderLink = item => {
    const icon = icons[item];
    return <button key={item} onClick={() => onNavigate(item)} className={`rail-link ${page === item ? 'active' : ''}`} title={item} aria-current={page === item ? 'page' : undefined}>
      {icon === 'help' ? <CircleHelp size={19} /> : <AssetIcon name={icon} size={19} />}<span>{item}</span>
    </button>;
  };
  return <aside className={`rail ${expanded ? 'rail-expanded' : ''} ${mobileOpen ? 'rail-open' : ''}`}>
    <Brand/><div className="rail-label">WORKSPACE</div><div className="rail-group">{nav.filter(x => !['Settings', 'Help and Support'].includes(x)).map(renderLink)}</div>
    <div className="rail-spacer"/><div className="rail-label">PREFERENCES</div>{nav.filter(x => ['Settings', 'Help and Support'].includes(x)).map(renderLink)}
    <button className="rail-avatar" title="Open profile menu" onClick={onProfile}>AM</button>
  </aside>;
}
