import {useEffect,useState} from 'react'
/** A brief transform/opacity-only animation after Android's system splash.
 * The animation is dismissed automatically; never blocks navigation for long.
 * Respect Android accessibility Reduce Motion.
 */
export default function Intro(){
 const [visible,setVisible]=useState(true)
 const [out,setOut]=useState(false)
 useEffect(()=>{
  const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const hide=window.setTimeout(()=>setOut(true),reduce?0:770)
  const finish=window.setTimeout(()=>setVisible(false),reduce?0:1050)
  return()=>{clearTimeout(hide);clearTimeout(finish)}
 },[])
 if(!visible)return null
 return <div data-testid="grind-intro" aria-label="JACKED opening animation" className={'gm-intro '+(out?'gm-intro-out':'')} role="presentation">
   <div className="gm-intro-emblem"><img alt="" draggable={false} src="./grind-mode.svg" width="82" height="82"/></div>
   <div className="gm-intro-title">JACKED</div>
   <div className="gm-intro-tagline">DISCIPLINE. PROGRESS. REPEAT.</div>
   <div className="gm-intro-credit">BY NAVEEN</div>
 </div>
}
