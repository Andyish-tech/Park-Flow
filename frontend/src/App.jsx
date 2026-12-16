import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useAuth } from './hooks/useAuth.js';
import { useParking } from './hooks/useParking.js';
import { rolePages } from './data/mockUsers.js';
import { AssetIcon } from './components/common/Brand.jsx';
import Login from './pages/Login.jsx';
import Modal from './components/common/Modal.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import Header from './components/layout/Header.jsx';
import MainLayout from './components/layout/MainLayout.jsx';
import MobileNavigation from './components/layout/MobileNavigation.jsx';
import AppRoutes from './routes/AppRoutes.jsx';
import generateTicket from './utils/generateTicket.js';
import './styles/global.css';
import './styles/layout.css';
import './styles/variables.css';
import './styles/responsive.css';

export default function App() {
  const { session, setSession } = useAuth();
  const { facility, setFacility, bays, setBays, sessions, setSessions } = useParking();
  const [page, setPage] = useState('Dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [profile, setProfile] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const [newSession, setNewSession] = useState(null);
  const [profileName, setProfileName] = useState('Alex Mugisha');
  const [profileEmail, setProfileEmail] = useState('alex@parkflow.demo');
  const [profilePhone, setProfilePhone] = useState('+250 788 204 116');
  const [notify, setNotify] = useState(true);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const occupied = bays.filter(bay => bay.status === 'occupied').length;
  const available = bays.length - occupied;

  const showToast = message => {
    setToast(message);
    window.clearTimeout(window.__parkToast);
    window.__parkToast = window.setTimeout(() => setToast(''), 3200);
  };
  const choosePage = next => {
    setPage(next);
    setMobileNav(false);
    setProfile(false);
    setNotifications(false);
  };
  const toggleNavigation = () => {
    if (window.matchMedia('(max-width: 640px)').matches) setMobileNav(open => !open);
    else setSidebarExpanded(expanded => !expanded);
  };
  const logout = () => {
    setSession(null);
    setPage('Dashboard');
    setProfile(false);
    setGlobalSearch('');
  };
  const addVehicle = vehicle => {
    const plate = vehicle.plate.trim().toUpperCase();
    if (sessions.some(item => item.status === 'Active' && item.plate === plate)) {
      showToast(`${plate} already has an active session.`);
      return;
    }
    const slot = vehicle.slot || bays.find(bay => bay.status === 'available')?.id;
    if (!slot) {
      showToast('There are no available spaces right now.');
      return;
    }
    const time = '09:32 AM';
    const ticket = generateTicket(sessions);
    const row = { ticket, plate, type: vehicle.type, slot, date: '16 Dec 2026', time, status: 'Active', phone: vehicle.phone, photo: vehicle.photo, duration: '0 min' };
    setBays(previous => previous.map(bay => bay.id === slot ? { ...bay, status: 'occupied', plate: row.plate, type: row.type, time, ticket } : bay));
    setSessions(previous => [row, ...previous]);
    setNewSession(row);
    setPage('Active Sessions');
    showToast(`${row.plate} checked in at ${slot}.`);
  };
  const checkout = ticket => {
    const found = sessions.find(item => item.ticket === ticket);
    setSessions(previous => previous.map(item => item.ticket === ticket ? { ...item, status: 'Completed' } : item));
    if (found) setBays(previous => previous.map(bay => bay.id === found.slot ? { ...bay, status: 'available', plate: null, type: null, time: null, ticket: null } : bay));
    setModal(null);
    showToast('Vehicle checked out successfully.');
  };

  if (!session) return <Login onLogin={setSession}/>;
  const nav = rolePages[session.role] || [];
  const onRoleChange = role => {
    setSession({ ...session, role });
    if (!rolePages[role].includes(page)) setPage('Dashboard');
    setProfile(false);
  };

  return <MainLayout
    expanded={sidebarExpanded}
    sidebar={<Sidebar nav={nav} page={page} expanded={sidebarExpanded} mobileOpen={mobileNav} onNavigate={choosePage} onProfile={() => setProfile(open => !open)}/>}
    mobileNavigation={<MobileNavigation open={mobileNav} onClose={() => setMobileNav(false)}/>}
    header={<Header page={page} search={globalSearch} onSearch={setGlobalSearch} notifications={notifications} onNotifications={() => setNotifications(open => !open)} profile={profile} onProfile={() => setProfile(open => !open)} profileName={profileName} role={session.role} sidebarExpanded={sidebarExpanded} mobileNav={mobileNav} onToggleNavigation={toggleNavigation} onNavigate={choosePage} onRoleChange={onRoleChange} onLogout={logout}/>}
    toast={toast && <div className="toast"><CheckCircle2 size={17}/>{toast}<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={14}/></button></div>}
    modal={modal && <Modal modal={modal} onClose={() => setModal(null)} onCheckout={checkout} facility={facility} onPage={choosePage}/>}
  >
    <AppRoutes page={page} facility={facility} setFacility={setFacility} bays={bays} sessions={sessions} occupied={occupied} available={available} capacity={bays.length} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch} showToast={showToast} choosePage={choosePage} addVehicle={addVehicle} setModal={setModal} newSession={newSession} setNewSession={setNewSession} profileName={profileName} setProfileName={setProfileName} profileEmail={profileEmail} setProfileEmail={setProfileEmail} profilePhone={profilePhone} setProfilePhone={setProfilePhone} role={session.role} notify={notify} setNotify={setNotify}/>
  </MainLayout>;
}
