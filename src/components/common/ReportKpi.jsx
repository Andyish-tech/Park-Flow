import React from 'react';
function ReportKpi({label,value,icon}){return <article className="card report-kpi"><div className="report-kpi-icon">{icon}</div><span>{label}</span><b>{value}</b></article>}
export default ReportKpi;
