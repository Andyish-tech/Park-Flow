import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { AssetIcon } from '../common/Brand.jsx';
import Input from '../common/Input.jsx';
import Select from '../common/Select.jsx';
import VehiclePhotoUpload from './VehiclePhotoUpload.jsx';
import { vehicleKinds } from '../../data/mockVehicles.js';
import { isValidVehiclePlate } from '../../utils/validators.js';

export default function VehicleForm({ bays, facility, onSubmit, onCancel, onNotice }) {
  const [plate, setPlate] = useState('');
  const [type, setType] = useState('');
  const [phone, setPhone] = useState('');
  const [slot, setSlot] = useState('');
  const [photo, setPhoto] = useState('');
  const free = bays.filter(bay => bay.status === 'available');
  const valid = isValidVehiclePlate(plate);
  const submit = event => {
    event.preventDefault();
    if (!valid || !type || !slot || !free.length) return;
    onSubmit({ plate: plate.trim(), type, phone, slot, photo });
  };

  return <form className="registration-layout" onSubmit={submit}><div className="registration-main">
    <section className="card form-card"><div className="form-section-title"><h2>Vehicle Information</h2><p>Enter the details of the arriving vehicle.</p></div><div className="entry-fields">
      <label className="field-label"><span className="field-caption">Vehicle registration number <b>*</b></span><Input value={plate} onChange={event => setPlate(event.target.value.toUpperCase())} placeholder="e.g. RAD 123 A" required autoFocus/><small className="field-help">Use the number plate as it appears on the vehicle.</small></label>
      <label className="field-label"><span className="field-caption">Vehicle type <b>*</b></span><Select value={type} onChange={event => setType(event.target.value)} required><option value="">Select vehicle type</option>{vehicleKinds.map(kind => <option key={kind}>{kind}</option>)}</Select></label>
      <label className="field-label"><span className="field-caption">Customer phone number <small>Optional</small></span><Input value={phone} onChange={event => setPhone(event.target.value)} placeholder="+250 7XX XXX XXX" type="tel"/></label>
    </div></section>
    <section className="card form-card allocation-card"><div className="form-section-title"><h2>Parking Allocation</h2><p>{free.length} selectable spaces at {facility}.</p></div><label className="field-label"><span className="field-caption">Parking space <b>*</b></span><Select value={slot} onChange={event => setSlot(event.target.value)} required><option value="">Choose an available slot</option>{free.map(bay => <option key={bay.id} value={bay.id}>{bay.id}</option>)}</Select></label>
      <div className="quick-slots"><span className="quick-slot-heading">Quick slot selection</span><div>{free.slice(0, 6).map(bay => <button type="button" key={bay.id} className={`slot-pick ${slot === bay.id ? 'picked' : ''}`} onClick={() => setSlot(bay.id)}><span>{slot === bay.id ? <Check size={13}/> : <Plus size={13}/>}</span>{bay.id}</button>)}</div></div>
    </section>
    <VehiclePhotoUpload photo={photo} onPhotoChange={setPhoto} onNotice={onNotice}/>
  </div><aside className="card registration-summary"><div className="summary-title-icon"><AssetIcon name="card" size={18}/></div><h2>Registration Summary</h2><p>Verify the information before checking in.</p><dl className="registration-dl"><div><dt>Vehicle registration</dt><dd>{plate || '—'}</dd></div><div><dt>Vehicle type</dt><dd>{type || '—'}</dd></div><div><dt>Parking slot</dt><dd>{slot || '—'}</dd></div><div><dt>Entry date</dt><dd>16 Dec 2026</dd></div><div><dt>Entry time</dt><dd>09:32 AM</dd></div></dl>{plate && !valid && <p className="field-error">Check the vehicle registration number.</p>}{free.length === 0 && <p className="field-error">There are no available parking spaces.</p>}<div className="summary-actions"><button className="secondary" type="button" onClick={onCancel}>Cancel</button><button className="primary" type="submit" disabled={!valid || !type || !slot || !free.length}><Plus size={16}/> Register Vehicle</button></div></aside></form>;
}
