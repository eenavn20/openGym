import {useEffect,useState} from 'react'
/** A brief transform/opacity-only animation after Android's system splash.
 * The animation is dismissed automatically; never blocks navigation for long.
 * Respect Android accessibility Reduce Motion.
 */
export default function Intro(){
 const [visible,setVisible]=useState(()=>{try{return sessionStorage.getItem('jacked-intro-session-v1')!=='1'}catch{return false}})
 const [out,setOut]=useState(false)
 useEffect(()=>{
  const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  try{sessionStorage.setItem('jacked-intro-session-v1','1')}catch{}
  const hide=window.setTimeout(()=>setOut(true),reduce?0:120)
  const finish=window.setTimeout(()=>setVisible(false),reduce?0:320)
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
