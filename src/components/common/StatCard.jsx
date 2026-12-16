import React from 'react';
function StatCard({title,value,icon,tone,note}){return <article className="card stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-copy"><span>{title}</span><b>{value}</b><small>{note}</small></div></article>}
export default StatCard;
