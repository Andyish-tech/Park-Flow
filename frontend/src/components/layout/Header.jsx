import { Check, ChevronDown, CircleUserRound } from 'lucide-react';
import { AssetIcon, IconButton } from '../common/Brand.jsx';
import SearchBar from '../common/SearchBar.jsx';
import { rolePages } from '../../data/mockUsers.js';

export default function Header({ page, search, onSearch, notifications, onNotifications, profile, onProfile, profileName, role, sidebarExpanded, mobileNav, onToggleNavigation, onNavigate, onRoleChange, onLogout }) {
  return <header className="topbar"><div className="crumbs">
    <IconButton label="Toggle sidebar" aria-expanded={sidebarExpanded || mobileNav} onClick={onToggleNavigation}><span className={`nav-icon-desktop ${sidebarExpanded ? 'is-expanded' : ''}`}><AssetIcon name="chevrons-right" size={18}/></span><span className="nav-icon-mobile"><AssetIcon name="menu" size={18}/></span></IconButton>
    <span className="crumb-brand">ParkFlow</span><span className="crumb-sep">›</span><strong>{page}</strong>
  </div><div className="topbar-right"><SearchBar className="searchbox" value={search} onChange={onSearch} placeholder="Search plates or bays" shortcut/>
    <div className="popover-wrap"><IconButton label="Notifications" onClick={onNotifications}><AssetIcon name="bell" size={18}/><i className="notification-dot"/></IconButton>{notifications && <div className="popover"><strong>Notifications</strong><p className="muted">You're all caught up.</p></div>}</div>
    <div className="profile-wrap"><button className="profile-button" onClick={onProfile}><span className="avatar">AM</span><span className="profile-copy"><b>{profileName}</b><small>{role}</small></span><ChevronDown size={15}/></button>{profile && <div className="popover profile-menu"><b>{profileName} · {role}</b><button onClick={() => onNavigate('Settings')}><AssetIcon name="user" size={15}/> Profile settings</button><span className="role-menu-label">Preview a different role</span>{Object.keys(rolePages).map(r => <button key={r} className={r === role ? 'role-active' : ''} onClick={() => onRoleChange(r)}><CircleUserRound size={15}/>{r}{r === role && <Check size={14}/>}</button>)}<button className="signout-link" onClick={onLogout}><AssetIcon name="power" size={15}/> Sign out</button></div>}</div>
  </div></header>;
}
