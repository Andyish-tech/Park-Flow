import { Activity, CarFront, ChartNoAxesColumnIncreasing, CheckCircle2, TicketCheck } from 'lucide-react';
import ReportKpi from '../common/ReportKpi.jsx';

export default function ReportCards({ totalSessions, activeSessions, availableSpaces, occupiedSpaces, occupancy }) {
  return <section className="report-kpis"><ReportKpi label="Total Sessions" value={totalSessions} icon={<TicketCheck/>}/><ReportKpi label="Active Sessions" value={activeSessions} icon={<Activity/>}/><ReportKpi label="Available Spaces" value={availableSpaces} icon={<CheckCircle2/>}/><ReportKpi label="Occupied Spaces" value={occupiedSpaces} icon={<CarFront/>}/><ReportKpi label="Occupancy Percentage" value={occupancy} icon={<ChartNoAxesColumnIncreasing/>}/></section>;
}
