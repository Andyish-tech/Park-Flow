import React from 'react';
function BarChart({values,labels}){return <div className="chart"><div className="chart-y"><span>8</span><span>6</span><span>4</span><span>2</span><span>0</span></div><div className="chart-area"><div className="chart-grid-lines"><i/><i/><i/><i/><i/></div><div className="bars">{values.map((n,i)=><div className="bar-column" key={labels[i]} title={`${n} arrivals at ${labels[i]}`}><div className="bar-value">{n}</div><div className="bar" style={{height:`${n/8*100}%`}}/><span>{labels[i]}</span></div>)}</div></div></div>}
export default BarChart;
