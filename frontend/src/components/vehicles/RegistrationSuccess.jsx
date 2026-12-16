import { CheckCircle2, X } from 'lucide-react';

export default function RegistrationSuccess({ session, onDismiss }) {
  return <div className="success-banner"><CheckCircle2 size={18}/><div><b>Vehicle checked in successfully</b><span>{session.plate} · {session.slot} · Ticket {session.ticket}</span></div><button aria-label="Dismiss message" onClick={onDismiss}><X size={16}/></button></div>;
}
