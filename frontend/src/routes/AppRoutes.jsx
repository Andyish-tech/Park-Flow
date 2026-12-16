import Dashboard from '../pages/Dashboard.jsx';
import ParkingSlots from '../pages/ParkingSlots.jsx';
import VehicleEntry from '../pages/VehicleEntry.jsx';
import Sessions from '../pages/ActiveSessions.jsx';
import Reports from '../pages/Reports.jsx';
import Settings from '../pages/Settings.jsx';
import Help from '../pages/Help.jsx';
import NotFound from '../pages/NotFound.jsx';

export default function AppRoutes({ page, facility, setFacility, bays, sessions, occupied, available, capacity, globalSearch, setGlobalSearch, showToast, choosePage, addVehicle, setModal, newSession, setNewSession, profileName, setProfileName, profileEmail, setProfileEmail, profilePhone, setProfilePhone, role, notify, setNotify }) {
  return <>
    {page === 'Dashboard' && <Dashboard bays={bays} occupied={occupied} available={available} capacity={capacity} facility={facility} setFacility={setFacility} onPage={choosePage} onBay={bay => setModal({kind:'bay', bay})} onRegister={() => choosePage('Vehicle Entry')}/>}
    {page === 'Vehicle Entry' && <VehicleEntry bays={bays} facility={facility} onSubmit={addVehicle} onCancel={() => choosePage('Dashboard')} toast={showToast}/>}
    {page === 'Active Sessions' && <Sessions sessions={sessions} search={globalSearch} onSearch={setGlobalSearch} onCheckout={row => setModal({kind:'checkout', row})} onDetails={row => setModal({kind:'session', row})} newSession={newSession} onDismissNew={() => setNewSession(null)}/>}
    {page === 'Parking Slots' && <ParkingSlots bays={bays} occupied={occupied} available={available} facility={facility} setFacility={setFacility} search={globalSearch} onSearch={setGlobalSearch} onBay={bay => setModal({kind:'bay', bay})}/>}
    {page === 'Reports' && <Reports sessions={sessions} bays={bays} occupied={occupied} available={available} facility={facility} setFacility={setFacility} search={globalSearch} onSearch={setGlobalSearch} onToast={showToast}/>}
    {page === 'Settings' && <Settings name={profileName} setName={setProfileName} email={profileEmail} setEmail={setProfileEmail} phone={profilePhone} setPhone={setProfilePhone} role={role} notify={notify} setNotify={setNotify} onToast={showToast}/>}
    {page === 'Help and Support' && <Help onDesign={() => setModal({kind:'design'})}/>}
    {!['Dashboard', 'Vehicle Entry', 'Active Sessions', 'Parking Slots', 'Reports', 'Settings', 'Help and Support'].includes(page) && <NotFound onHome={() => choosePage('Dashboard')}/>}
    <footer className="page-footer"><span>© 2026 ParkFlow. Parking, made simple.</span><span>{facility} <i/> Africa/Kigali</span></footer>
  </>;
}
