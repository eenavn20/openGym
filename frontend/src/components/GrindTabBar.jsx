import { useNavigate, useLocation } from 'react-router-dom'
import Icon from './Icon.jsx'
import { retapTab } from '../lib/scroll-top.js'
const tabs=[['/home','house','Home'],['/water','water','Water'],['/log','dumbbell','Log'],['/insights','chart','Insights'],['/habits','checkCircle','Habits']]
export default function GrindTabBar() {
  const nav=useNavigate(),loc=useLocation()
  const path=loc.pathname
  const active=path==='/workout'?'/log':path==='/fuel'?'/habits':path==='/history'?'/log':path==='/stats'?'/insights':path
  return <nav id="tabbar" className="gm-tabbar" aria-label="Main navigation">
    {tabs.map(([url,icon,label])=><button key={url} className={active===url?'on':''}
      aria-current={active===url?'page':undefined}
      onClick={()=>{if(path===url)retapTab(url);else nav(url,{replace:true})}}>
      <span className="tab-ic">{icon==='water'?<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3c-3.8 5.6-7 9.1-7 12.2a7 7 0 0 0 14 0C19 12.1 15.8 8.6 12 3Z"/></svg>:<Icon name={icon}/>}</span>
      <span>{label}</span></button>)}
  </nav>
}
