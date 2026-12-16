import React from 'react';
function ReportDonut({occupied,total}){const circumference=2*Math.PI*52;const amount=total?occupied/total:0;return <div className="report-donut"><svg className="report-donut-svg" viewBox="0 0 124 124" aria-hidden="true"><circle className="report-donut-track" cx="62" cy="62" r="52"/><circle className="report-donut-value" cx="62" cy="62" r="52" style={{strokeDasharray:`${circumference*amount} ${circumference}`}}/></svg><div><b>{Math.round(amount*100)}%</b><span>occupied</span></div></div>}
export default ReportDonut;
