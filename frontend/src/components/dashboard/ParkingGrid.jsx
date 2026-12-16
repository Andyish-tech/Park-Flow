import { ArrowDownRight } from 'lucide-react';
import { ParkingSlot } from './ParkingSlot.jsx';

export default function ParkingGrid({ bays, floor, onSelect }) {
  return <div className="parking-lot"><div className="lot-meta"><span>{floor} <b>·</b> Zones {floor === 'Ground level' ? 'A–F' : 'G–L'}</span><span>{bays.length} of 24 spaces</span></div>
    <div className="bay-grid">{bays.map(bay => <ParkingSlot key={bay.id} bay={bay} onSelect={onSelect}/>)}</div>
    <div className="entry-lane"><ArrowDownRight size={15}/> Entry lane <span/></div>
  </div>;
}
