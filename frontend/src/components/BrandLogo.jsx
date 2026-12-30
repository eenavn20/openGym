// GRIND MODE identity based on the supplied skull mark. The original openGym training engine is retained.
import React from 'react'
export function BrandMark({height=24,className,style,color}) {
  return <img src="/grind-skull.svg" alt="" aria-hidden="true" className={className} style={{height,width:height*.71,objectFit:'contain',...style}}/>
}
export default function BrandLogo({size=34,as:Tag='span',className='',style}) {
  return <Tag className={('brand-lockup '+className).trim()} style={{display:'inline-flex',alignItems:'center',gap:9,fontSize:size*.78,fontWeight:950,letterSpacing:'-.025em',color:'#f5f4f7',...style}}>
    <BrandMark height={size*1.1}/><span>GRIND <span style={{color:'#ff3452'}}>MODE</span></span>
  </Tag>
}
