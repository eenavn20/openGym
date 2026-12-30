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
function StreakPet({mood}) {
  const joy=mood==='celebrate'||mood==='happy'
  return <svg className={'gm-pet gm-mood-'+mood} viewBox="0 0 180 165" role="img" aria-label={'Shadow, your streak companion, feels '+mood}>
    <defs><radialGradient id="gm-fur"><stop stopColor="#50515a"/><stop offset=".65" stopColor="#25232b"/><stop offset="1" stopColor="#111116"/></radialGradient>
    <linearGradient id="gm-ear" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ec2644"/><stop offset="1" stopColor="#4b0f26"/></linearGradient></defs>
    <ellipse cx="91" cy="147" rx="62" ry="13" fill="#070708" opacity=".6"/>
    <path d="M28 113 Q0 78 29 64 L52 83" fill="none" stroke="#25232b" strokeWidth="19" strokeLinecap="round" className="gm-tail"/>
    <ellipse cx="95" cy="120" rx="53" ry="43" fill="url(#gm-fur)" stroke="#56505a" strokeWidth="2"/>
    <path d="M50 69 L38 12 Q56 22 74 33 L95 16 Q122 22 137 56 L151 24 L157 82" fill="#17171d" stroke="#5a434f" strokeWidth="4" strokeLinejoin="round"/>
    <path d="M51 53 L46 31 L70 45" fill="url(#gm-ear)"/><path d="M131 53 L149 38 L148 66" fill="url(#gm-ear)"/>
    <ellipse cx="99" cy="81" rx="55" ry="49" fill="url(#gm-fur)" stroke="#53505a" strokeWidth="2"/>
    <path d="M66 82 Q81 68 92 78 M111 80 Q125 70 138 77" stroke="#1b1017" strokeWidth="7" fill="none" strokeLinecap="round"/>
    <ellipse cx="79" cy="84" rx={joy?9:8} ry={joy?10:8} fill={joy?'#f76e89':'#ef304d'}/>
    <ellipse cx="125" cy="84" rx={joy?9:8} ry={joy?10:8} fill={joy?'#f76e89':'#ef304d'}/>
    <circle cx="82" cy="81" r="2.5" fill="#fff" opacity=".9"/><circle cx="128" cy="81" r="2.5" fill="#fff" opacity=".9"/>
    <ellipse cx="103" cy="109" rx="25" ry="19" fill="#403944"/><path d="M94 102 Q102 98 110 102 L104 109 Z" fill="#0d0b0d"/>
    <path d={joy?'M91 116 Q104 127 116 115':'M93 119 Q104 115 116 119'} fill="none" stroke="#100c0e" strokeWidth="3.5" strokeLinecap="round"/>
    <path d="M66 137 Q95 144 126 136" stroke="#b71e3b" strokeWidth="8" strokeLinecap="round"/><circle cx="97" cy="142" r="6" fill="#f0455b"/>
  </svg>
}
function StreakCard({S,day}) {
  const info=goalData(S,day), streak=dailyStreak(S,day)
  const worked=(S.workouts||[]).some(w=>w.d===day)||S.gymAttendance?.[day]?.present
  const mood=info.completed===info.total?'celebrate':worked?'happy':streak?'focused':'rest'
  const caption=mood==='celebrate'?'All goals hit. Incredible work.':worked?'You showed up. Keep building.':streak?'Your consistency is growing.':'Rest counts. Start with one action.'
  return <div className="gm-streak-card">
    <div className="gm-streak-copy"><div className="gm-overline">YOUR COMPANION · SHADOW</div><div className="gm-streak-number">{streak}<span>🔥</span></div>
      <div className="gm-streak-unit">{streak===1?'day streak':'day streak'}</div><p>{caption}</p></div>
    <StreakPet mood={mood}/>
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
export function GrindHome() {
  const S=useStore(s=>s.S),nav=useNavigate(),day=useDay()
  const {goals,data,nutrients,completed,total}=goalData(S,day)
  return <main className="gm-screen">
    <Header eyebrow="DAILY COMMAND CENTRE" title="OWN THE DAY." sub="Less noise. More consistency." right={<button aria-label="Settings" className="gm-header-action" onClick={()=>nav('/settings')}>⚙</button>}/>
    <StreakCard S={S} day={day}/>
    <WeightCard S={S}/>
    <div className="gm-two">
      <button className="gm-panel gm-metric" onClick={()=>nav('/fuel')}><span>🔥 CALORIES</span><strong>{short(nutrients.calories)}</strong><small>/ {short(goals.calories)} kcal</small><Ring value={nutrients.calories} max={goals.calories}/></button>
      <button className="gm-panel gm-metric" onClick={()=>nav('/fuel')}><span>● PROTEIN</span><strong>{short(nutrients.protein)}g</strong><small>/ {short(goals.protein)}g</small><Ring value={nutrients.protein} max={goals.protein}/></button>
    </div>
    <button type="button" className="gm-panel gm-water-summary" onClick={()=>nav('/water')}>
      <div className="gm-between"><strong>◈ TODAY’S WATER</strong><span>{Math.round(pct(data.waterMl,goals.waterMl))}%</span></div>
      <div className="gm-between"><span>{(num(data.waterMl)/1000).toFixed(2)} / {(goals.waterMl/1000).toFixed(2)} L</span><span>VIEW BOTTLE ↗</span></div>
      <Meter value={num(data.waterMl)} max={goals.waterMl}/>
    </button>
    <Attendance S={S} day={day}/>
    <div className="gm-panel gm-home-mini"><div className="gm-between"><strong>DAILY DISCIPLINE</strong><span>{completed} / {total}</span></div><Meter value={completed} max={total}/><button onClick={()=>nav('/habits')}>VIEW ALL HABITS <span>↗</span></button></div>
    <div className="gm-panel gm-home-mini"><div className="gm-between"><strong>WORKOUT JOURNAL</strong><span>{(S.workouts||[]).filter(w=>w.d===day).length} TODAY</span></div><button onClick={()=>nav('/log')}>OPEN DAILY WORKOUT LOG <span>↗</span></button></div>
  </main>
}
export function GrindWater() {
  const S=useStore(s=>s.S),day=useDay(),{goals,data}=goalData(S,day)
  const water=num(data.waterMl)
  const [targetEdit,setTargetEdit]=useState(false)
  const [historyDay,setHistoryDay]=useState(day)
  useEffect(()=>setHistoryDay(day),[day])
  const hist=Object.entries(S.dailyFitness||{}).filter(([d,v])=>num(v.waterMl)>0).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7)
  return <main className="gm-screen gm-water-screen">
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
  </main>
}
const setText = set => [Number.isFinite(Number(set.w))?set.w+' kg':null, Number.isFinite(Number(set.r))?set.r+' reps':null,Number.isFinite(Number(set.sec))?set.sec+' sec':null].filter(Boolean).join(' · ')
export function GrindLog() {
  const S=useStore(s=>s.S),nav=useNavigate()
  const [day,setDay]=useState(currentToday)
  const records=(S.workouts||[]).filter(w=>w.d===day).sort((a,b)=>(a.start||0)-(b.start||0))
  const all=(S.workouts||[]).slice().sort((a,b)=>b.d.localeCompare(a.d))
  return <main className="gm-screen">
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
  </main>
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
