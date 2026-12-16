import React from 'react';
function Brand({large=false}){return <span className={`brand ${large?'brand-large':''}`}><b>ParkFlow</b></span>}
function AssetIcon({name,size=18,className=''}){return <span aria-hidden="true" className={`asset-icon ${className}`} style={{'--asset-size':`${size}px`,'--asset-file':`url("/assets/icons/${name}.svg")`}}/>}
function IconButton({children,label,...props}){return <button type="button" className="icon-button" aria-label={label} {...props}>{children}</button>}
function ParkingIllustration(){return <img src="/assets/images/parking-illustration.svg?v=2" className="hero-art" alt="Angled parking layout with teal and blue vehicles"/>}
export { Brand, AssetIcon, IconButton, ParkingIllustration };
