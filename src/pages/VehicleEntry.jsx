import VehicleForm from '../components/vehicles/VehicleForm.jsx';

export default function VehicleEntry(props) {
  return <><section className="subpage-head"><div><h1>Register Vehicle</h1><p>Check in a vehicle and assign it an available parking space.</p></div></section><VehicleForm {...props} onNotice={props.toast}/></>;
}
