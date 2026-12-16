import { Plus } from 'lucide-react';

export function ParkingSlot({ bay, onSelect }) {
  return <button type="button" className={`bay ${bay.status}`} onClick={() => onSelect(bay)}>
    <b>{bay.id}</b>{bay.status === 'occupied' ? <><img className="car-icon car-top-view" src="/assets/images/car-top-view.svg" alt="" aria-hidden="true"/><span className="plate">{bay.plate}</span></> : <><span className="bay-plus"><Plus size={17}/></span><span className="bay-state">Available</span></>}
  </button>;
}
