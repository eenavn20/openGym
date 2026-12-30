import { useId } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { todayISO, isoOf } from '../lib/format.ts'
import { EXIDX } from '../lib/exercises.ts'
import { workoutDetailSheet, logPastWorkoutSheet, bwSheet } from '../sheets.jsx'
import { startPickerSheet } from '../components/StartSheets.jsx'
import { toggleAttendance } from '../lib/gym-attendance.js'
import './grind.css'

const DEFAULT_GOALS = { calories: 3500, protein: 120, waterMl: 3000, habits: [
  { id: 'read', name: 'Read or learn' }, { id: 'move', name: 'Move or recover' }, { id: 'sleep', name: 'Maintain sleep routine' }
] }
const num = x => Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0
const pct = (x, target) => Math.max(0, Math.min(100, target ? 100 * num(x) / num(target) : 0))
const short = n => Math.round(n).toLocaleString()
const dayFrom = iso => new Date(iso + 'T12:00:00')
const shift = (iso, n) => { const d = dayFrom(iso); d.setDate(d.getDate() + n); return isoOf(d) }
const niceDate = date => dayFrom(date).toLocaleDateString(undefined, { weekday:'short', month:'short', day:'numeric' })
const currentToday = () => todayISO()
const saveDay = (day, fn) => useStore.getState().update(s => {
  const current = s.dailyFitness?.[day] || {}
  s.dailyFitness = { ...(s.dailyFitness || {}), [day]: { ...current, ...fn(current), _ts:Date.now() } }
})
const saveGoals = patch => useStore.getState().update(s => { s.fitnessGoals = { ...DEFAULT_GOALS, ...(s.fitnessGoals || {}), ...patch } })
function useDay() {
  const [day,setDay] = useState(currentToday)
  useEffect(() => {
    const update = () => setDay(currentToday())
    const timer = setInterval(update, 15000)
    document.addEventListener('visibilitychange',update)
    return () => {clearInterval(timer);document.removeEventListener('visibilitychange',update)}
  },[])
  return day
}
function totals(entries) { return (entries || []).reduce((sum, m) => {
  for (const key of ['calories','protein','carbs','fat']) sum[key] += num(m?.[key])
  return sum
}, { calories:0,protein:0,carbs:0,fat:0 }) }
function goalData(S, day) {
  const goals = { ...DEFAULT_GOALS, ...(S.fitnessGoals || {}) }
  const habits = Array.isArray(goals.habits) ? goals.habits : DEFAULT_GOALS.habits
  const data = S.dailyFitness?.[day] || {}
  const nutrients = totals(data.meals)
  const completed = habits.filter(h=>data.habits?.[h.id]).length +
    Number(nutrients.calories>=goals.calories) + Number(nutrients.protein>=goals.protein) +
    Number(num(data.waterMl)>=goals.waterMl)
  return { goals, habits, data, nutrients, completed, total:habits.length+3 }
}
function dailyStreak(S, date) {
  const active = new Set((S.workouts || []).filter(w=>w?.d).map(w=>w.d))
  for (const [d,v] of Object.entries(S.gymAttendance||{})) if(v?.present) active.add(d)
  for (const [d,v] of Object.entries(S.dailyFitness||{}))
    if (num(v.waterMl)>0 || v.meals?.length || Object.values(v.habits||{}).some(Boolean)) active.add(d)
  let cur=active.has(date)?date:shift(date,-1),n=0
  while(n<3660 && active.has(cur)){n++;cur=shift(cur,-1)}
  return n
}
function Skull({size=30}) { return <img src="/grind-skull.svg" width={size} height={size*1.35} alt="" aria-hidden="true" className="gm-skull"/> }
function Header({eyebrow='GRIND MODE',title,sub,right}) {
  return <header className="gm-header">
    <div className="gm-brandline"><Skull size={25}/><span>GRIND MODE</span><i/> <span className="gm-head-right">{right}</span></div>
    <div className="gm-eyebrow">{eyebrow}</div>
    <h1>{title}</h1>{sub && <p className="gm-sub">{sub}</p>}
  </header>
}
function Meter({value,max,red=true}) {return <div className={'gm-meter '+(red?'':'blue')} role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value,max)}><span style={{width:pct(value,max)+'%'}} /></div>}
function Ring({value,max,label}) {return <div className="gm-ring" style={{'--progress':pct(value,max)+'%'}}><div><strong>{Math.round(pct(value,max))}%</strong>{label&&<small>{label}</small>}</div></div>}
function FigmaCorgi({ mood }) {
  const id = useId()
  const fill = (name) => `url(#${id}-${name})`
  const happy = mood === 'celebrating'
  const quiet = mood === 'comforting'
  const eyeY = quiet ? 125 : 119
  return <svg role="img" aria-label={`Ember the corgi ${happy ? 'grinning with both paws in the air' : quiet ? 'resting with droopy ears and a gentle expression' : 'perking up and looking eagerly ahead'}`} viewBox="0 0 270 292" className="gm-pet gm-corgi" preserveAspectRatio="xMidYMax meet">
    <defs>
      <radialGradient id={`${id}-aura`}><stop stopColor={happy ? '#e98454' : '#a76088'} stopOpacity=".52" /><stop offset="1" stopColor="#683059" stopOpacity="0" /></radialGradient>
      <radialGradient id={`${id}-fur`} cx=".35" cy=".18" r=".9"><stop stopColor="#ffd184"/><stop offset=".33" stopColor="#ee9b46"/><stop offset=".7" stopColor="#ba5524"/><stop offset="1" stopColor="#6e3025"/></radialGradient>
      <linearGradient id={`${id}-ear`} x1="20%" x2="80%" y2="100%"><stop stopColor="#ffbf69"/><stop offset=".55" stopColor="#de7935"/><stop offset="1" stopColor="#8a3922"/></linearGradient>
      <radialGradient id={`${id}-inner`} cx=".56" cy=".2" r=".92"><stop stopColor="#ecaa91"/><stop offset=".55" stopColor="#bb6e61"/><stop offset="1" stopColor="#713328"/></radialGradient>
      <radialGradient id={`${id}-cream`} cx=".37" cy=".19" r=".88"><stop stopColor="#fff9e9"/><stop offset=".56" stopColor="#f4e5ca"/><stop offset=".84" stopColor="#d8b69c"/><stop offset="1" stopColor="#aa7d70"/></radialGradient>
      <radialGradient id={`${id}-nose`} cx=".38" cy=".22" r=".84"><stop stopColor="#8e6659"/><stop offset=".54" stopColor="#503032"/><stop offset="1" stopColor="#291b25"/></radialGradient>
      <radialGradient id={`${id}-iris`} cx=".38" cy=".6" r=".67"><stop stopColor="#da9a51"/><stop offset=".7" stopColor="#87502f"/><stop offset="1" stopColor="#4a2726"/></radialGradient>
    </defs>
    <ellipse cx="142" cy="145" rx="126" ry="129" fill={fill('aura')} />
    <g fill="none" stroke="#ffd0ac" opacity=".19">
      <circle cx="144" cy="137" r="102" strokeDasharray="2 6" /><circle cx="144" cy="137" r="114" />
    </g>
    {!quiet && <g fill={happy ? '#ffdc9d' : '#ffc9a2'} opacity={happy ? 1 : .64}><path d="M45 62q2 10 11 12-9 2-11 12-2-10-11-12 9-2 11-12ZM239 53q1 8 9 10-8 2-9 10-2-8-10-10 8-2 10-10ZM245 162q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z"/><circle cx="59" cy="26" r="2"/><circle cx="217" cy="33" r="2.5"/></g>}
    <ellipse cx="140" cy="271" rx={happy ? 61 : 78} ry="9" fill="#160a1a" opacity=".67" />
    <g key={mood} className={happy ? 'animate-pet-cheer origin-[53%_87%]' : ''} transform={quiet ? 'translate(0 9)' : undefined}>
      <path d="M180 230c25 5 39-5 42-21 2-9-3-15-7-17 0 9-9 13-18 13l-15 4Z" fill={fill('fur')} />
      <path d="M95 215q-9 37 2 45 8 7 20 1l12-29m25 0 7 28q15 10 25-3 6-11-1-38" fill={fill('cream')} />
      <path d="M82 212c-3-26 17-51 59-53 34 0 57 21 60 48 3 31-20 42-58 43-35 1-57-13-61-38Z" fill={fill('fur')} />
      <path d="M110 178q11 5 31 1 16 4 31-2l-1 14 7-2-4 12 7-1-6 13 5-1q-10 27-36 30-25-1-39-27l4 1-7-13 6 1-5-13 7 1Z" fill={fill('cream')} />
      <g transform={quiet ? 'rotate(-15 89 95)' : 'rotate(-2 89 95)'}>
        <path d="M94 106C68 106 57 93 53 77 47 62 40 60 29 62c9-20 29-34 51-27 21 5 37 24 39 48Z" fill={fill('ear')} />
        <path d="M92 91C70 89 65 77 61 65c-2-7-6-10-11-12 23-7 49 10 55 27Z" fill={fill('inner')} />
        <path d="M42 51q26-19 52 1m-47 4q17-10 35-4" fill="none" stroke="#ffd09a" strokeOpacity=".66" strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <g transform={quiet ? 'rotate(22 189 93)' : happy ? 'rotate(3 189 93)' : undefined}>
        <path d="M164 76c4-22 17-49 36-61 14-10 27 1 31 18 9 34-5 62-29 74Z" fill={fill('ear')} />
        <path d="M183 78c4-17 16-40 28-46 8-4 11 5 12 15 3 19-5 37-18 46Z" fill={fill('inner')} />
        <path d="M197 24q16-13 25 0m-8-7q11 3 13 15" fill="none" stroke="#ffd09a" strokeOpacity=".67" strokeWidth="1.3" strokeLinecap="round"/>
      </g>
      <path d="M64 129c-1-34 19-65 48-72 10-3 23-3 31 0 19-7 38 0 54 12 19 15 28 40 24 64l7 7-7 2 5 10-9-1c-8 28-36 45-74 46-35 1-69-13-76-40l-8 1 5-11-8 1 8-10Z" fill={fill('fur')} />
      <path d="M123 58q13-3 19-20 8 9 7 19 9-10 16-9-7 8-9 17c-2 15-4 29 0 44l12 24-38 1 5-26c2-13-7-34-12-50Z" fill={fill('cream')} />
      <path d="M77 132c7-8 19-12 32-12 13 0 26 5 34 14 10-9 24-13 38-12 17 0 30 9 35 20l8 4-8 4 3 8-8-1c-9 21-37 36-68 37-27 1-56-11-69-33l-8 2 4-9-7 1 6-9Z" fill={fill('cream')} />
      <path d={quiet ? 'M92 102q11 1 19-7m58 0q9 8 19 6' : happy ? 'M92 90q9-8 19-6m61 0q10-1 18 7' : 'M92 95q10-6 20-3m59-1q10-4 19 3'} fill="none" stroke="#74422f" strokeWidth="4.8" strokeLinecap="round" />
      {[105, 178].map((x, i) => <g key={x} transform={`translate(${x} ${eyeY}) rotate(${i ? 7 : -7})`}>
        <ellipse rx="17" ry={quiet ? 16 : 20} cy="-2" fill="#754027" />
        <ellipse rx="15" ry={quiet ? 14 : 18} fill="#fff6e7" />
        <ellipse cx={i ? -2 : 2} cy={happy ? 1 : 4} rx={quiet ? 9 : 11} ry={quiet ? 10 : 12} fill={fill('iris')} />
        <ellipse cx={i ? -2 : 2} cy={happy ? 1 : 4} rx="6.1" ry="7" fill="#20151a"/>
        <circle cx={i ? 0 : 4} cy={happy ? -3 : 0} r="3.15" fill="#fff" /><circle cx={i ? -5 : -1} cy="7" r="1.25" fill="#fff" />
      </g>)}
      {happy ? <>
        <path d="M99 149c11 8 24 12 43 12 19 0 34-4 47-13-5 19-21 44-45 44-24 0-40-21-45-43Z" fill="#492229"/>
        <path d="M124 176q19-10 38-1c-1 9-10 14-19 14-9 0-16-4-19-13Z" fill="#ed8d87"/>
        <path d="M108 154q35 16 73-1l-6 9q-32 12-61 0Z" fill="#fff3dd"/>
      </> : <path d={quiet ? 'M126 168q17-9 33 0' : 'M119 159q22 22 46 0'} fill="none" stroke="#674033" strokeWidth="3.4" strokeLinecap="round" />}
      <path d="M143 149v11" stroke="#734a3b" strokeWidth="2.4" strokeLinecap="round"/>
      <path d="M117 135c3-7 13-11 26-11 14 0 24 4 26 11 2 9-13 17-26 19-12-1-30-11-26-19Z" fill={fill('nose')} />
      <path d="M123 133q18-9 35-3" fill="none" stroke="#bd9180" strokeWidth="1.6" strokeLinecap="round" opacity=".64" />
      <g fill="#3b2429"><ellipse cx="127" cy="141" rx="4.5" ry="2.6"/><ellipse cx="158" cy="141" rx="4.5" ry="2.6"/></g>
      <g fill="#9c7664" opacity=".63"><circle cx="102" cy="146" r="1.2"/><circle cx="109" cy="151" r="1.1"/><circle cx="97" cy="152" r="1"/><circle cx="179" cy="147" r="1.2"/><circle cx="174" cy="152" r="1.1"/><circle cx="185" cy="153" r="1"/></g>
      {happy ? [false, true].map(right => <g key={String(right)} transform={right ? 'translate(220 203) rotate(24)' : 'translate(62 199) rotate(-24)'}>
        <path d="M-18 16c-8-8-9-19-8-26 1-5 7-6 10-2-1-11 1-17 7-17 4 0 5 5 7 9 0-10 3-14 8-13 5 1 6 6 5 14 5-6 10-5 13-1 3 5 1 11-2 17 4 13-5 29-18 30-9 1-17-4-22-11Z" fill={fill('cream')} stroke="#b47456" strokeWidth="1.2"/>
        <g fill="#986456"><ellipse cx="-2" cy="8" rx="11" ry="8"/><ellipse cx="-17" cy="-6" rx="3.2" ry="6" transform="rotate(-18 -17 -6)"/><ellipse cx="-8" cy="-14" rx="3.7" ry="6.4"/><ellipse cx="3" cy="-16" rx="3.8" ry="6.7"/><ellipse cx="14" cy="-11" rx="3.6" ry="5.7" transform="rotate(16 14 -11)"/></g>
      </g>) : <path d="M98 205q16-10 20 9l3 23q-1 15-19 15-18 0-18-10l7-28Zm84-1q-15-9-19 10l-3 22q1 16 19 16 18 0 17-11l-7-27Z" fill={fill('cream')} stroke="#b58469" strokeWidth="1.2"/>}
    </g>
  </svg>
}
function StreakCard({S,day}) {
  const info=goalData(S,day), streak=dailyStreak(S,day)
  const checked=S.gymAttendance?.[day]?.present===true
  const worked=(S.workouts||[]).some(w=>w.d===day)||checked
  const mood=info.completed===info.total||worked?'celebrating':streak?'hopeful':'comforting'
  const caption=checked?'Ember is happy! You showed up today.':mood==='celebrating'?'Ember is cheering you on!':mood==='hopeful'?'Ember is ready to keep your streak going.':'Ember is here for a fresh start.'
  const checkIn=()=>useStore.getState().update(state=>{
    state.gymAttendance=toggleAttendance(state.gymAttendance,day)
  })
  return <div className={'gm-streak-card '+(checked?'gm-ember-checked':'')}>
    <div className="gm-streak-copy">
      <div className="gm-overline">GYM STREAK</div>
      <div className="gm-streak-number">{streak}<span>♨</span></div>
      <div className="gm-streak-unit">Days in a row</div>
      <p aria-live="polite">{caption}</p>
      <button type="button" className="gm-ember-checkin" aria-pressed={checked} onClick={checkIn}>{checked?'✓ Checked in today':'+ Check in today'}</button>
    </div>
    <FigmaCorgi mood={mood}/>
  </div>
}
function WaterBottle({water,goal}) {
  const fill=pct(water,goal)
  return <div className="gm-bottle-stage">
    <div className="gm-bottle-halo"/>
    <div className="gm-bottle-cap"/><div className="gm-bottle-loop"/>
    <div className="gm-bottle" role="progressbar" aria-label="Hydration bottle" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(water,goal)}>
      <div className="gm-liquid" style={{height:fill+'%'}}><div className="gm-wave"/><i/><i/><i/><i/><i/><i/></div>
      <div className="gm-bottle-shine"/>
      <div className="gm-bottle-readout"><Skull size={24}/><strong>{Math.round(fill)}%</strong><small>{(water/1000).toFixed(2)} / {(goal/1000).toFixed(2)} L</small></div>
    </div>
    <div className="gm-bottle-base"/>
  </div>
}
function WeightCard({S}) {
  const weights=[...(S.bodyweight||[])].filter(w=>Number.isFinite(Number(w?.w))).sort((a,b)=>a.d.localeCompare(b.d))
  const current=weights.at(-1)?.w
  const goal=Number(S.targetW)||50
  const start=weights[0]?.w??current
  const fraction=current===undefined?0:goal===start?100:pct(current-start,goal-start)
  return <div className="gm-panel gm-weight"><div className="gm-between"><span className="gm-overline">WEIGHT PROGRESS</span><span className="gm-soft">TARGET</span></div>
    <div className="gm-weight-row"><strong>{current===undefined?'—':current} <small>kg</small></strong><span>→</span><strong>{goal} <small>kg</small></strong></div>
    <Meter value={fraction} max={100}/><div className="gm-between gm-bottom-caption">
      <span>{current===undefined?'Log your first weigh-in':goal>=current?'Keep building steadily':'Track your progress'}</span>
      <button type="button" className="gm-text-button" onClick={()=>bwSheet()}>LOG WEIGHT</button>
    </div></div>
}
function Attendance({S,day}) {
  const checked=S.gymAttendance?.[day]?.present===true
  return <button type="button" className={'gm-cta gm-attend '+(checked?'done':'')} aria-pressed={checked} onClick={() => useStore.getState().update(s => {
    s.gymAttendance=toggleAttendance(s.gymAttendance, currentToday())
  })}>{checked?'✓ CHECKED IN · TAP TO UNDO':'+ TODAY’S CHECK-IN'}</button>
}
function WaterQuick({day,water}) {
  const add=ml=>saveDay(day,d=>({waterMl:Math.max(0,num(d.waterMl)+ml),waterEvents:[...(d.waterEvents||[]),{id:Date.now()+Math.random(),ml,at:Date.now()}]}))
  return <div className="gm-water-buttons"><button onClick={()=>add(250)}>+250 ML</button><button onClick={()=>add(500)}>+500 ML</button><button onClick={()=>add(-250)} disabled={!water}>−250 ML</button></div>
}
function FigmaSidebar(){const nav=useNavigate();const items=[['Overview','/home','▦'],['Weight','/weight','▣'],['Nutrition','/fuel','⚑'],['Gym','/log','↔'],['Hydration','/water','♧']];return <aside className="gm-figma-sidebar"><div className="gm-figma-logo"><Skull size={22}/> GRIND <span>MODE</span></div><div className="gm-figma-workspace">WORKSPACE</div>{items.map(([name,to,icon])=><button key={name} className={(window.location.pathname===to?'active':'')} onClick={()=>nav(to)}><span>{icon}</span>{name}</button>)}<div className="gm-figma-account">PERSONAL SPACE<small>Local data</small></div></aside>}
function FigmaLayout({children}){return <div className="gm-figma-layout"><FigmaSidebar/><div className="gm-figma-content">{children}</div></div>}
export function GrindHome() {
  const S=useStore(s=>s.S),nav=useNavigate(),day=useDay()
  const {goals,data,nutrients,completed,total}=goalData(S,day)
  const water=num(data.waterMl),streak=dailyStreak(S,day),weights=[...(S.bodyweight||[])].sort((a,b)=>a.d.localeCompare(b.d)),latest=weights.at(-1)?.w;
  return <FigmaLayout><main className="gm-screen gm-figma-home">
    <div className="gm-figma-heading"><div><small>{niceDate(day)}</small><h1>Today's overview</h1></div><button className="gm-figma-red" onClick={()=>nav('/log')}>+ Log activity</button></div>
    <div className="gm-figma-top"><div className="gm-figma-streak"><StreakCard S={S} day={day}/><div className="gm-figma-week"><small>Last 7 days</small><div>{Array.from({length:7},(_,i)=>{const d=shift(day,i-6);return <span key={d}><b>{dayFrom(d).toLocaleDateString(undefined,{weekday:'short'})}</b>{S.gymAttendance?.[d]?.present?'✓':'·'}</span>})}</div></div></div>
      <section className="gm-figma-water"><div className="gm-figma-overline">♧ HYDRATION</div><div className="gm-between"><h2>Fuel the fire.</h2><span>{(water/1000).toFixed(2)} <small>/ {(goals.waterMl/1000).toFixed(2)} L</small></span></div><WaterBottle water={water} goal={goals.waterMl}/><small>Add water</small><WaterQuick day={day} water={water}/></section>
    </div>
    <div className="gm-figma-section"><h3>Daily snapshot</h3><small>Today at a glance</small></div>
    <div className="gm-figma-snap">
      <button onClick={()=>nav('/weight')}><span>▣ Weight</span><strong>{latest??'—'} <small>kg</small></strong><small>Track your progress</small></button>
      <button onClick={()=>nav('/fuel')}><span>⚑ Nutrition</span><strong>{short(nutrients.calories)} <small>kcal</small></strong><small>of {short(goals.calories)} kcal today</small><Meter value={nutrients.calories} max={goals.calories}/></button>
      <button onClick={()=>nav('/log')}><span>♨ Gym streak</span><strong>{streak} <small>days</small></strong><small>Current gym streak</small></button>
      <button onClick={()=>nav('/water')}><span>♧ Hydration</span><strong>{(water/1000).toFixed(1)} <small>L</small></strong><small>of {(goals.waterMl/1000).toFixed(1)} L today</small><Meter value={water} max={goals.waterMl}/></button>
    </div>
    <div className="gm-figma-section"><h3>Weight trend</h3><button onClick={()=>nav('/weight')}>View history ↗</button></div>
    <WeightCard S={S}/>
    <div className="gm-figma-section"><h3>Recent activity</h3><button onClick={()=>nav('/log')}>+ Add entry</button></div>
    <div className="gm-panel gm-figma-recent">{(S.workouts||[]).slice(-4).reverse().map((w,i)=><div key={i}>Gym workout <span>{niceDate(w.d)}</span></div>)}{!S.workouts?.length&&<p>No entries yet. Add one to get started.</p>}</div>
  </main></FigmaLayout>
}
export function GrindWeight(){const S=useStore(s=>s.S),[period,setPeriod]=useState('week');const weights=[...(S.bodyweight||[])].filter(x=>Number.isFinite(Number(x.w))&&x.d).sort((a,b)=>a.d.localeCompare(b.d));const now=currentToday();const subset=weights.filter(x=>period==='month'?x.d>=shift(now,-30):x.d>=shift(now,-7));const values=subset.length?subset:weights.slice(-7);const last=weights.at(-1)?.w;const min=values.length?Math.min(...values.map(x=>Number(x.w))):0,max=values.length?Math.max(...values.map(x=>Number(x.w))):1,span=Math.max(1,max-min);const chart=values.map((x,i)=>[values.length===1?50:i*100/(values.length-1),95-(Number(x.w)-min)/span*85]);return <FigmaLayout><main className="gm-screen gm-figma-subpage"><div className="gm-figma-heading"><div><small>{niceDate(now)}</small><h1>Weight</h1></div><button className="gm-figma-red" onClick={()=>bwSheet()}>+ Log weight</button></div><section className="gm-panel gm-figma-chart"><div className="gm-between"><div><h3>Weight trend</h3><small>Your progress over time</small></div><div className="gm-figma-toggle"><button className={period==='week'?'active':''} onClick={()=>setPeriod('week')}>Week</button><button className={period==='month'?'active':''} onClick={()=>setPeriod('month')}>Month</button></div></div><div className="gm-figma-weight-number">{last??'—'}<small> kg</small></div>{values.length?<svg viewBox="0 0 400 120" preserveAspectRatio="none" role="img" aria-label="Weight trend graph"><defs><linearGradient id="weightfade" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#cf1437" stopOpacity=".35"/><stop offset="1" stopColor="#cf1437" stopOpacity="0"/></linearGradient></defs>{[25,55,85].map(y=><line key={y} x1="0" y1={y} x2="400" y2={y} stroke="#343039" strokeDasharray="3 4"/>)}<polygon points={`0,120 ${chart.map(([x,y])=>`${x*4},${y}`).join(' ')} 400,120`} fill="url(#weightfade)"/><polyline points={chart.map(([x,y])=>`${x*4},${y}`).join(' ')} stroke="#ff6177" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke"/>{chart.map(([x,y],i)=><circle key={i} cx={x*4} cy={y} r="3" fill="#ff6177"/>)}</svg>:<p className="gm-note">Log your weight to see your trend.</p>}</section><section className="gm-panel gm-figma-list"><div className="gm-between"><h3>Log history</h3><button className="gm-figma-small" onClick={()=>bwSheet()}>+ Add entry</button></div>{weights.slice().reverse().map((x,i)=><div className="gm-figma-entry" key={i}><span>▣ &nbsp; Log weight<small>{niceDate(x.d)}</small></span><strong>{x.w} kg</strong></div>)}{!weights.length&&<p className="gm-note">No entries yet. Add one to get started.</p>}</section></main></FigmaLayout>}
export function GrindWater() {
  const S=useStore(s=>s.S),day=useDay(),{goals,data}=goalData(S,day)
  const water=num(data.waterMl)
  const [targetEdit,setTargetEdit]=useState(false)
  const [historyDay,setHistoryDay]=useState(day)
  useEffect(()=>setHistoryDay(day),[day])
  const hist=Object.entries(S.dailyFitness||{}).filter(([d,v])=>num(v.waterMl)>0).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7)
  return <FigmaLayout><main className="gm-screen gm-water-screen gm-figma-subpage">
    <Header eyebrow="THE HYDRATION ENGINE" title={<>FUEL THE <em>FIRE.</em></>} sub="Every drop moves the bottle."/>
    <WaterBottle water={water} goal={goals.waterMl}/>
    <div className="gm-water-tally"><span>TODAY’S INTAKE</span><strong>{(water/1000).toFixed(2)} <small>L</small></strong><div>GOAL {(goals.waterMl/1000).toFixed(2)} L</div></div>
    <WaterQuick day={day} water={water}/>
    <div className="gm-panel"><div className="gm-between"><strong>DAILY TARGET</strong><button className="gm-text-button" onClick={()=>setTargetEdit(!targetEdit)}>{targetEdit?'DONE':'EDIT GOAL'}</button></div>
      {targetEdit?<div className="gm-goal-row"><label htmlFor="gm-water-goal">Target (ml)</label><input id="gm-water-goal" type="number" min="250" max="10000" step="50" defaultValue={goals.waterMl} onBlur={e=>{const v=Math.round(num(e.target.value));if(v>=250&&v<=10000)saveGoals({waterMl:v})}} /></div>:<Meter value={water} max={goals.waterMl}/>}
      <p className="gm-note">Water entries are saved on your device. Adjust the target to match your needs.</p></div>
    <div className="gm-panel"><div className="gm-between"><strong>LAST 7 RECORDED DAYS</strong><span className="gm-soft">LITRES</span></div>
      <div className="gm-water-history">{hist.length?hist.map(([d,v])=><div key={d}><span>{niceDate(d)}</span><Meter value={num(v.waterMl)} max={goals.waterMl}/><b>{(num(v.waterMl)/1000).toFixed(2)}</b></div>):<p className="gm-note">Your water history will appear here after your first log.</p>}</div>
    </div>
  </main></FigmaLayout>
}
const setText = set => [Number.isFinite(Number(set.w))?set.w+' kg':null, Number.isFinite(Number(set.r))?set.r+' reps':null,Number.isFinite(Number(set.sec))?set.sec+' sec':null].filter(Boolean).join(' · ')
export function GrindLog() {
  const S=useStore(s=>s.S),nav=useNavigate()
  const [day,setDay]=useState(currentToday)
  const records=(S.workouts||[]).filter(w=>w.d===day).sort((a,b)=>(a.start||0)-(b.start||0))
  const all=(S.workouts||[]).slice().sort((a,b)=>b.d.localeCompare(a.d))
  return <FigmaLayout><main className="gm-screen gm-figma-subpage">
    <Header eyebrow="PROOF OF WORK" title="WORKOUT LOG." sub="Your training, day by day."/>
    <div className="gm-daypicker"><button aria-label="Previous day" onClick={()=>setDay(d=>shift(d,-1))}>‹</button>
      <div><span>SELECTED DAY</span><input aria-label="Workout date" type="date" max={currentToday()} value={day} onChange={e=>e.target.value&&setDay(e.target.value)}/></div>
      <button aria-label="Next day" disabled={day>=currentToday()} onClick={()=>setDay(d=>shift(d,1))}>›</button></div>
    <div className="gm-panel gm-workout-hero"><span className="gm-overline">{niceDate(day)}</span>
      <h2>{records.length?records.length+' COMPLETED SESSION'+(records.length===1?'':'S'):'NO WORKOUT LOGGED'}</h2>
      <p>{records.length?'Tap a session to see and edit every set.':'Recovery matters too. Log a completed workout, or start training.'}</p></div>
    <div className="gm-between gm-section-title"><h3>EXERCISES PERFORMED</h3><span>{records.reduce((n,w)=>n+(w.entries||[]).length,0)} EXERCISES</span></div>
    {records.map(w=><section className="gm-panel gm-session" key={w.id||w.start}>
      <button className="gm-session-title" onClick={()=>workoutDetailSheet(w)}><strong>{w.name||'Training session'}</strong><span>EDIT SESSION ↗</span></button>
      {(w.entries||[]).map((e,i)=>{const ex=EXIDX[e.id]||(S.customEx||[]).find(x=>x.id===e.id);const sets=(e.sets||[]).filter(s=>s.done!==false&&s.phase!=='warmup');return <div className="gm-exercise" key={e.id+'-'+i}>
        <div className="gm-ex-icon">↗</div><div><strong>{ex?.n||e.n||'Exercise'}</strong><small>{sets.length} sets {sets.length?'· '+setText(sets[sets.length-1]):''}</small></div><span>✓</span></div>})}
    </section>)}
    {!records.length&&<div className="gm-panel gm-note">Select a past date to see your logged exercises, sets, reps and weights. Your existing openGym history remains available.</div>}
    <div className="gm-two gm-log-actions"><button className="gm-cta" onClick={()=>startPickerSheet()}>▶ START WORKOUT</button><button className="gm-secondary" onClick={()=>logPastWorkoutSheet()}>+ PAST WORKOUT</button></div>
    <div className="gm-between gm-section-title"><h3>RECENT HISTORY</h3><button className="gm-text-button" onClick={()=>nav('/history')}>SEE ALL ↗</button></div>
    <div className="gm-panel gm-history-list">{all.length?all.slice(0,8).map(w=><button key={w.id||w.start} onClick={()=>{setDay(w.d);window.scrollTo({top:0,behavior:'smooth'})}}><span>{niceDate(w.d)}</span><strong>{w.name||'Training session'}</strong><span>{w.entries?.length||0} ↗</span></button>):<p className="gm-note">Your training timeline starts with your first workout.</p>}</div>
  </main></FigmaLayout>
}
const GROUPS=['Chest','Back','Shoulders','Biceps','Triceps','Quads','Hamstrings','Glutes','Calves','Core']
function groupsFor(ex) {
  const parts=[ex?.bp,ex?.mg,ex?.tg,...(Array.isArray(ex?.sm)?ex.sm:[]),...(Array.isArray(ex?.primaries)?ex.primaries:[])].filter(Boolean).join(' ').toLowerCase()
  const hits=[]
  for(const [name,re] of [
    ['Chest',/chest|pectoral/],['Back',/back|latissimus|trapezi|rhomboid/],
    ['Shoulders',/shoulder|deltoid/],['Biceps',/bicep|brachialis/],['Triceps',/tricep/],
    ['Quads',/quadricep|thigh|quads/],['Hamstrings',/hamstring/],['Glutes',/glute/],
    ['Calves',/calf|calves|gastrocnemius/],['Core',/abdom|core|oblique|rectus abdom/]]) if(re.test(parts)) hits.push(name)
  return hits
}
export function GrindInsights() {
  const S=useStore(s=>s.S),nav=useNavigate()
  const [month,setMonth]=useState(()=>currentToday().slice(0,7))
  const [period,setPeriod]=useState('month')
  const anchor=dayFrom(month+'-01'), today=currentToday()
  const monthTitle=anchor.toLocaleDateString(undefined,{month:'long',year:'numeric'})
  const setMonthOffset=n=>{const d=dayFrom(month+'-01');d.setMonth(d.getMonth()+n);setMonth(isoOf(d).slice(0,7))}
  const records=(S.workouts||[]).filter(w=>period==='all'||(period==='month'?w.d?.startsWith(month):w.d>=shift(today,-6)&&w.d<=today))
  const scores=Object.fromEntries(GROUPS.map(g=>[g,0]))
  let totalSets=0
  for (const w of records) for (const e of (w.entries||[])){
    const ex=EXIDX[e.id]||(S.customEx||[]).find(x=>x.id===e.id)
    const n=(e.sets||[]).filter(s=>s.done!==false&&s.phase!=='warmup').length
    totalSets+=n
    for(const group of groupsFor(ex))scores[group]+=n
  }
  const maxScore=Math.max(1,...Object.values(scores))
  const trained=GROUPS.filter(g=>scores[g]>0).sort((a,b)=>scores[b]-scores[a])
  const missed=GROUPS.filter(g=>scores[g]===0)
  const lower=GROUPS.filter(g=>scores[g]>0&&scores[g]<maxScore*.5)
  const weights=[...(S.bodyweight||[])].filter(x=>Number.isFinite(Number(x.w))).sort((a,b)=>a.d.localeCompare(b.d))
  const w=weights.at(-1)?.w
  return <main className="gm-screen">
    <Header eyebrow="YOUR TRAINING INTELLIGENCE" title={<>MUSCLE <em>INSIGHTS.</em></>} sub="See where your training time goes." />
    <div className="gm-segment">{[['week','WEEK'],['month','MONTH'],['all','ALL TIME']].map(([value,text])=><button className={period===value?'active':''} key={value} onClick={()=>setPeriod(value)}>{text}</button>)}</div>
    {period==='month'&&<div className="gm-month"><button onClick={()=>setMonthOffset(-1)} aria-label="Previous month">‹</button><strong>{monthTitle.toUpperCase()}</strong><button onClick={()=>setMonthOffset(1)} disabled={month>=today.slice(0,7)} aria-label="Next month">›</button></div>}
    <div className="gm-two gm-insight-quick"><div className="gm-panel"><span>SESSIONS</span><strong>{records.length}</strong></div><div className="gm-panel"><span>TRAINING SETS</span><strong>{totalSets}</strong></div></div>
    <div className="gm-panel"><div className="gm-between"><strong>BODY MAP</strong><span className="gm-soft">SETS BY AREA</span></div>
      <div className="gm-bodymap"><BodyFigure scores={scores} max={maxScore} view="front"/><BodyFigure scores={scores} max={maxScore} view="back"/></div>
      <p className="gm-note">Highlighted areas are estimated from your logged exercises, not a measure of muscle size or medical recovery.</p></div>
    <div className="gm-panel"><div className="gm-between"><strong>TRAINING BALANCE</strong><span className="gm-soft">COMPLETED SETS</span></div>
      <div className="gm-group-bars">{GROUPS.map(g=><div key={g}><span>{g}</span><Meter value={scores[g]} max={maxScore}/><b>{scores[g]}</b></div>)}</div></div>
    <div className="gm-panel gm-insight"><strong>◎ MONTHLY TAKEAWAYS</strong>
      <p><b>Most trained:</b> {trained.length?trained.slice(0,3).join(', '):'No sessions recorded yet.'}</p>
      <p><b>Less represented:</b> {records.length?(missed.length?missed.slice(0,4).join(', '):lower.slice(0,4).join(', ')||'Training looks balanced in this period.'):'Log a session to generate personalised insights.'}</p>
      <p className="gm-note">Training balance is based on set counts, not body weight alone. Recovery, fitness level and injuries can change what is appropriate. {w!==undefined?'Last logged body weight: '+w+' kg.':''}</p>
      <button className="gm-secondary" onClick={()=>nav('/log')}>VIEW TRAINING LOG ↗</button></div>
  </main>
}
function BodyFigure({scores,max,view}) {
 const color=g=>scores[g] ? 'rgba(239,35,67,'+(0.2+0.8*scores[g]/max)+')' : '#35333b'
 return <div className="gm-figure"><svg viewBox="0 0 155 300" aria-label={view+' muscle heatmap'} role="img">
   <ellipse cx="78" cy="28" rx="17" ry="23" fill="#3c3941"/>
   <path d="M57 49 Q43 53 39 60 L26 127 Q19 147 24 167 L32 168 L54 112 L56 155 L99 155 L101 112 L123 168 L131 167 Q137 146 130 127 L116 60 Q110 53 99 49Z" fill="#34323a"/>
   <path d="M56 151 L50 235 L53 289 L73 289 L79 195 L85 289 L104 289 L107 233 L99 151Z" fill="#35333b"/>
   <path d="M44 68 Q56 54 77 63 L77 104 Q59 111 48 92Z M79 63 Q100 53 113 68 L107 92 Q95 107 79 104Z" fill={color(view==='front'?'Chest':'Back')}/>
   <ellipse cx="44" cy="76" rx="11" ry="19" fill={color('Shoulders')}/><ellipse cx="111" cy="76" rx="11" ry="19" fill={color('Shoulders')}/>
   <path d="M26 89 L20 145 L29 149 L43 97Z M127 89 L135 145 L126 149 L112 97Z" fill={color(view==='front'?'Biceps':'Triceps')}/>
   <rect x="60" y="108" width="37" height="43" rx="9" fill={color('Core')}/>
   <path d="M56 156 L53 222 L74 222 L78 158Z M79 158 L83 222 L102 222 L101 156Z" fill={color(view==='front'?'Quads':'Hamstrings')}/>
   <ellipse cx="64" cy="170" rx="12" ry="18" fill={color('Glutes')} opacity={view==='back'?1:.3}/><ellipse cx="93" cy="170" rx="12" ry="18" fill={color('Glutes')} opacity={view==='back'?1:.3}/>
   <path d="M56 229 L53 277 L67 280 L74 228Z M84 229 L90 280 L104 277 L101 229Z" fill={color('Calves')}/>
 </svg><span>{view.toUpperCase()}</span></div>
}
export function GrindHabits() {
  const S=useStore(s=>s.S),nav=useNavigate(),day=useDay()
  const {data,habits,goals,completed,total,nutrients}=goalData(S,day)
  const [edit,setEdit]=useState(false),[newHabit,setNewHabit]=useState('')
  const [goalEdit,setGoalEdit]=useState(false)
  const daily=Object.entries(S.dailyFitness||{}).filter(([d,x])=>num(x.waterMl)||x.meals?.length||Object.values(x.habits||{}).some(Boolean))
  return <main className="gm-screen">
    <Header eyebrow="THE DISCIPLINE SYSTEM" title={<>NO ZERO <em>DAYS.</em></>} sub="Small actions. Consistent momentum."/>
    <StreakCard S={S} day={day}/>
    <div className="gm-panel"><div className="gm-between"><strong>DAILY TARGETS</strong><span>{completed}/{total} COMPLETE</span></div><Meter value={completed} max={total}/>
      <div className="gm-habit-list">{habits.map(h=><button key={h.id} onClick={()=>saveDay(day,old=>({habits:{...(old.habits||{}),[h.id]:!old.habits?.[h.id]}}))}>
        <span className={'gm-check '+(data.habits?.[h.id]?'on':'')}>{data.habits?.[h.id]?'✓':'○'}</span><strong>{h.name}</strong><small>{data.habits?.[h.id]?'DONE':'TAP TO COMPLETE'}</small></button>)}</div>
      <button className="gm-text-button" onClick={()=>setEdit(!edit)}>{edit?'CLOSE':'CUSTOMISE HABITS'} ↗</button>
      {edit&&<div className="gm-habit-editor"><form onSubmit={e=>{e.preventDefault();if(newHabit.trim())saveGoals({habits:[...habits,{id:'h-'+Date.now(),name:newHabit.trim()}]});setNewHabit('')}}><label htmlFor="gm-new-habit">Add a habit</label><input id="gm-new-habit" maxLength={55} value={newHabit} onChange={e=>setNewHabit(e.target.value)}/><button className="gm-secondary" type="submit">ADD</button></form>
        {habits.map(h=><div className="gm-between" key={h.id}><span>{h.name}</span><button className="gm-text-button" onClick={()=>saveGoals({habits:habits.filter(x=>x.id!==h.id)})}>REMOVE</button></div>)}</div>}
    </div>
    <div className="gm-panel"><div className="gm-between"><strong>BODY & NUTRITION</strong><button className="gm-text-button" onClick={()=>nav('/fuel')}>FUEL ↗</button></div>
      <div className="gm-two gm-progress-cells"><div><small>WATER</small><b>{(num(data.waterMl)/1000).toFixed(2)}L</b></div><div><small>PROTEIN</small><b>{Math.round(nutrients.protein)}g</b></div></div>
      <button className="gm-text-button" onClick={()=>setGoalEdit(!goalEdit)}>{goalEdit?'DONE':'EDIT TARGETS'}</button>
      {goalEdit&&<div className="gm-goal-editor">{[['calories','Calorie target (kcal)'],['protein','Protein target (g)'],['waterMl','Water target (mL)']].map(([key,label])=><label key={key}>{label}<input type="number" min="1" defaultValue={goals[key]} onBlur={e=>{const value=Math.round(num(e.target.value));if(value>0)saveGoals({[key]:value})}}/></label>)}</div>}
    </div>
    <div className="gm-panel"><div className="gm-between"><strong>YOUR CONSISTENCY</strong><span>{daily.length} ACTIVE DAYS</span></div>
      <div className="gm-heatmap">{Array.from({length:35},(_,i)=>{const d=shift(day,i-34);const done=daily.some(([key])=>key===d)||S.gymAttendance?.[d]?.present||(S.workouts||[]).some(w=>w.d===d);return <span key={d} className={done?'on':''} title={niceDate(d)} aria-label={niceDate(d)+(done?' activity':' no activity')}/>})}</div>
      <p className="gm-note">Your companion reacts to logged actions, not punishment for planned rest. Rest and recovery days can be part of a healthy routine.</p>
    </div>
    <WeightCard S={S}/>
    <button className="gm-secondary" onClick={()=>nav('/progress-photos')}>PROGRESS PHOTOS ↗</button>
  </main>
}
export function GrindFuel() {
  const S=useStore(s=>s.S),day=useDay()
  const {goals,data,nutrients}=goalData(S,day)
  const [form,setForm]=useState(false)
  const [meal,setMeal]=useState({name:'',calories:'',protein:'',carbs:'',fat:''})
  const submit=e=>{e.preventDefault();if(!meal.name.trim())return;saveDay(day,d=>({meals:[...(d.meals||[]),{id:'meal-'+Date.now(),name:meal.name.trim(),calories:num(meal.calories),protein:num(meal.protein),carbs:num(meal.carbs),fat:num(meal.fat)}]}));setMeal({name:'',calories:'',protein:'',carbs:'',fat:''});setForm(false)}
  return <main className="gm-screen">
    <Header eyebrow="THE FUEL SYSTEM" title={<>EAT. EVOLVE. <em>REPEAT.</em></>} sub="Track food without guesswork."/>
    <div className="gm-panel gm-food-hero"><span className="gm-overline">TODAY'S CALORIES</span><div className="gm-food-big">{short(nutrients.calories)}<small> / {short(goals.calories)} KCAL</small></div><Meter value={nutrients.calories} max={goals.calories}/></div>
    <div className="gm-three">{[['PROTEIN',nutrients.protein,goals.protein,'g'],['CARBS',nutrients.carbs,Math.max(nutrients.carbs,1),'g'],['FAT',nutrients.fat,Math.max(nutrients.fat,1),'g']].map(([label,val,target,unit])=><div className="gm-panel" key={label}><small>{label}</small><strong>{short(val)}{unit}</strong>{label==='PROTEIN'&&<Ring value={val} max={target}/>}</div>)}</div>
    <div className="gm-between gm-section-title"><h3>TODAY'S MEALS</h3><button className="gm-text-button" onClick={()=>setForm(!form)}>+ LOG MEAL</button></div>
    {form&&<form className="gm-panel gm-meal-form" onSubmit={submit}><label>MEAL NAME<input required maxLength={80} value={meal.name} onChange={e=>setMeal({...meal,name:e.target.value})}/></label>
      <div className="gm-two">{[['calories','CALORIES (KCAL)'],['protein','PROTEIN (G)'],['carbs','CARBS (G)'],['fat','FAT (G)']].map(([k,l])=><label key={k}>{l}<input required type="number" inputMode="decimal" min="0" step="any" value={meal[k]} onChange={e=>setMeal(x=>({...x,[k]:e.target.value}))}/></label>)}</div><button className="gm-cta" type="submit">SAVE MEAL</button></form>}
    <div className="gm-panel gm-meals">{data.meals?.length?data.meals.map(m=><div className="gm-between" key={m.id}><div><strong>{m.name}</strong><small>{Math.round(num(m.protein))}g protein · {Math.round(num(m.carbs))}g carbs</small></div><div><b>{Math.round(num(m.calories))} KCAL</b><button className="gm-text-button" onClick={()=>saveDay(day,d=>({meals:(d.meals||[]).filter(x=>x.id!==m.id)}))}>REMOVE</button></div></div>):<p className="gm-note">No meals logged today. Add breakfast, lunch, dinner or snacks.</p>}</div>
    <p className="gm-note">Targets are personal tracking preferences, not medical prescriptions. Adjust them to your nutritional needs.</p>
  </main>
}
