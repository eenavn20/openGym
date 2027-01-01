import {useState,type FormEvent} from 'react'
import {dayOf,type TransformationPlan,type DailyReview} from './extra-data'
import {panel,primary,secondary,field,label,type ToolProps} from './ExtraFeatures'

const START='2027-01-01',MID='2027-08-31',END='2027-12-31'
const day=(s:string)=>Date.parse(s+'T00:00:00Z')/86400000
const dateAt=(n:number)=>new Date(n*86400000).toISOString().slice(0,10)
const fmt=(n:number)=>n.toLocaleString('en-IN',{maximumFractionDigits:1})
const sum=(ns:number[])=>ns.reduce((a,b)=>a+b,0)
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
const validWeight=(n:number)=>Number.isFinite(n)&&n>=10&&n<=250
function validPlan(p:TransformationPlan|undefined):p is TransformationPlan{
 return !!p&&[p.startKg,p.midKg,p.endKg].every(validWeight)&&p.startKg<p.midKg&&p.midKg<p.endKg
}
function target(p:TransformationPlan,date:string){
 const d=day(date)
 return d<=day(MID)?p.startKg+(p.midKg-p.startKg)*clamp((d-day(START))/(day(MID)-day(START)),0,1):p.midKg+(p.endKg-p.midKg)*clamp((d-day(MID))/(day(END)-day(MID)),0,1)
}
const monthEnds=Array.from({length:12},(_,i)=>new Date(Date.UTC(2027,i+1,0)).toISOString().slice(0,10))
function manualSleep():Record<string,number>{
 try{const value=JSON.parse(localStorage.getItem('grind-manual-sleep-v1')||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}
 catch{return {}}
}
const blankReview:DailyReview={appetite:'',energy:'',digestion:'',recovery:'',note:''}
function PlanEditor({plan,save}:{plan?:TransformationPlan;save:(p:TransformationPlan)=>void}){
 const [values,setValues]=useState([plan?.startKg?.toString()||'',plan?.midKg?.toString()||'',plan?.endKg?.toString()||''])
 const [error,setError]=useState('')
 function submit(e:FormEvent){
  e.preventDefault()
  const [startKg,midKg,endKg]=values.map(Number)
  const p={startKg,midKg,endKg}
  if(!validPlan(p)){setError('Enter three increasing, valid weights in kilograms.');return}
  save(p)
 }
 return <form onSubmit={submit} className="mt-4 space-y-3">
  <div className="grid gap-3 sm:grid-cols-3">{['Starting weight (kg)','August goal (kg)','December goal (kg)'].map((name,i)=><label key={name} className={label}>{name}<input className={field} type="number" min="10" max="250" step="0.1" required value={values[i]} onChange={e=>setValues(old=>old.map((v,j)=>i===j?e.target.value:v))}/></label>)}</div>
  <p className="text-xs text-secondary">Set targets with your healthcare professional if you are underweight or have unexplained weight changes. Milestones are guides, not requirements to force weight gain.</p>
  {error&&<p role="alert" className="text-sm text-accent-text">{error}</p>}
  <button className={primary}>Save transformation plan</button>
 </form>
}
function ReviewEditor({initial,save}:{initial:DailyReview;save:(r:DailyReview)=>void}){
 const [review,setReview]=useState(initial)
 return <form onSubmit={e=>{e.preventDefault();save(review)}} className="mt-4 space-y-3">
  <div className="grid grid-cols-2 gap-3">{([
   ['appetite','Appetite',['Low','Normal','Good']],
   ['energy','Energy',['Low','Normal','Good']],
   ['digestion','Digestion',['Comfortable','Some discomfort','Unwell']],
   ['recovery','Training / recovery',['Strength training','Light activity','Planned rest','Unwell']]
  ] as const).map(([key,name,options])=><label key={key} className={label}>{name}<select className={field} value={review[key]} onChange={e=>setReview(r=>({...r,[key]:e.target.value}))}><option value="">Not recorded</option>{options.map(o=><option key={o}>{o}</option>)}</select></label>)}</div>
  <label className={label}>Daily notes<textarea className={field} rows={3} maxLength={500} value={review.note} onChange={e=>setReview(r=>({...r,note:e.target.value}))} placeholder="How did today go?"/></label>
  <button className={primary}>Save daily review</button>
 </form>
}
export function Transformation({data,setData,entries}:ToolProps){
 const today=dayOf()
 const [selected,setSelected]=useState(()=>today<START?START:today>END?END:today)
 const [editing,setEditing]=useState(false)
 const [saved,setSaved]=useState('')
 const plan=data.transformation?.plan
 const reviews=data.transformation?.reviews||{}
 const weights=new Map<string,number>()
 for(const entry of entries)if(entry.kind==='weight'&&entry.date>=START&&entry.date<=END&&entry.date<=today&&validWeight(entry.value))weights.set(entry.date,entry.value)
 const actual=[...weights].sort(([a],[b])=>a.localeCompare(b))
 const latest=actual.at(-1)
 const weekStart=dateAt(day(selected)-6)
 const recent=actual.filter(([date])=>date>=weekStart&&date<=selected).map(([,value])=>value)
 const logs=entries.filter(e=>e.date===selected)
 const total=(kind:'diet'|'water')=>{const found=logs.filter(e=>e.kind===kind);return found.length?sum(found.map(e=>e.value)):null}
 const meals=data.meals.filter(m=>m.date===selected)
 const habits=data.habits.filter(h=>h.active)
 const checked=habits.filter(h=>h.checkins.includes(selected)).length
 const workouts=data.workouts.filter(w=>w.date===selected)
 const skills=data.skills.filter(s=>s.date===selected)
 const sleep=manualSleep()
 const activeDates=new Set([...Object.keys(sleep),...entries.map(e=>e.date),...data.meals.map(e=>e.date),...data.workouts.map(e=>e.date),...data.skills.map(e=>e.date),...habits.flatMap(h=>h.checkins),...Object.keys(reviews)])
 const monthStart=selected.slice(0,7)+'-01'
 const monthEnd=monthEnds[Number(selected.slice(5,7))-1]
 const days=Array.from({length:day(monthEnd)-day(monthStart)+1},(_,i)=>dateAt(day(monthStart)+i))
 const weekdayOffset=new Date(monthStart+'T00:00:00Z').getUTCDay()
 const maxDate=today<START?START:today>END?END:today
 const metric=(name:string,value:string)=><div className="rounded-xl border border-card-line bg-elevated p-3" key={name}><p className="text-xs text-secondary">{name}</p><p className="mt-1 text-lg font-extrabold tabular-nums">{value}</p></div>
 const show=(n:number|null,unit:string)=>n===null?'—':fmt(n)+' '+unit
 const planned=validPlan(plan)
 const progress=planned&&latest?clamp((latest[1]-plan.startKg)/(plan.endKg-plan.startKg)*100,0,100):0
 return <section className={panel} aria-label="2027 transformation">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-accent-text">Mission 2027</p><h2 className="mt-1 text-2xl font-extrabold">365-day transformation</h2><p className="mt-1 text-sm text-secondary">January 1 – December 31 · Your existing logs, one roadmap.</p></div>{planned&&<button type="button" className={secondary} onClick={()=>setEditing(v=>!v)}>{editing?'Cancel':'Edit plan'}</button>}</div>
  {(!planned||editing)&&<PlanEditor plan={planned?plan:undefined} save={p=>{setData(d=>({...d,transformation:{...d.transformation,plan:p,reviews:d.transformation?.reviews||{}}}));setEditing(false);setSaved('Transformation plan saved on this device.')}}/>}
  {planned&&<div className="mt-4 space-y-4">
   <div className="grid grid-cols-3 gap-2">{metric('Start',fmt(plan.startKg)+' kg')}{metric('Aug 31',fmt(plan.midKg)+' kg')}{metric('Dec 31',fmt(plan.endKg)+' kg')}</div>
   <div><div className="flex flex-wrap justify-between gap-2 text-sm"><strong>{latest?fmt(latest[1])+' kg · last logged '+latest[0]:'No actual weight recorded'}</strong><span className="text-secondary">{latest?fmt(progress)+'% of planned gain':'Log a weight to begin'}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label="Weight gain progress" aria-valuenow={Math.round(progress)}><div className="h-full bg-brand" style={{width:progress+'%'}}/></div></div>
   <div className="grid grid-cols-3 gap-2">{metric('Selected day target',fmt(target(plan,selected))+' kg')}{metric('7-day average',recent.length?fmt(sum(recent)/recent.length)+' kg ('+recent.length+'/7)':'—')}{metric('Day',String(day(selected)-day(START)+1)+'/365')}</div>
   <details className="rounded-xl border border-card-line p-3"><summary className="cursor-pointer font-bold">Monthly milestones</summary><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{monthEnds.map(date=>metric(new Date(date+'T12:00:00').toLocaleDateString('en-IN',{month:'short'}),fmt(target(plan,date))+' kg'))}</div></details>
  </div>}
  <div className="mt-6 border-t border-card-line pt-4">
   <div className="flex flex-wrap items-end justify-between gap-3"><h3 className="text-lg font-extrabold">Daily log & review</h3><label className={label}>Review date<input className={field} type="date" min={START} max={maxDate} value={selected} onChange={e=>{if(e.target.value>=START&&e.target.value<=maxDate){setSelected(e.target.value);setSaved('')}}}/></label></div>
   <div className="mt-3 grid grid-cols-7 gap-1">{["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=><span key={d} className="text-center text-xs text-secondary">{d}</span>)}{Array.from({length:weekdayOffset},(_,i)=><span key={"blank"+i} aria-hidden="true"/>)}{days.map(date=><button key={date} type="button" disabled={date>today} aria-label={date+(activeDates.has(date)?', activity logged':', no activity logged')} aria-pressed={selected===date} onClick={()=>{setSelected(date);setSaved('')}} className={'min-h-11 rounded-lg border text-xs font-bold disabled:opacity-40 '+(selected===date?'border-brand-light bg-streak-start/60':'border-card-line bg-elevated')}>{Number(date.slice(-2))}<span className="block text-accent-text" aria-hidden="true">{activeDates.has(date)?'•':' '}</span></button>)}</div>
   <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {metric('Weight',show(weights.get(selected)??null,'kg'))}
    {metric('Calories',show(total('diet'),'kcal'))}
    {metric('Protein',show(meals.length?sum(meals.map(m=>m.protein)):null,'g'))}
    {metric('Water',show(total('water')===null?null:total('water')!/1000,'L'))}
    {metric('Gym / workouts',logs.some(e=>e.kind==='gym')||workouts.length?'Logged':'—')}
    {metric('Habits',habits.length?checked+'/'+habits.length:'—')}
    {metric('Skills',show(skills.length?sum(skills.map(s=>s.minutes)):null,'min'))}
    {metric('Manual sleep',show(Number.isFinite(sleep[selected])?sleep[selected]:null,'h'))}
   </div>
   <p className="mt-2 text-xs text-secondary">These values come from the original trackers. A dash means not recorded; rest days are valid. Log meals, workouts and water through the existing screens. Manual sleep is read from Wellness; live Health Connect readings remain in Wellness.</p>
   {selected<=today&&<ReviewEditor key={selected} initial={reviews[selected]||blankReview} save={r=>{setData(d=>({...d,transformation:{...d.transformation,reviews:{...d.transformation?.reviews,[selected]:r}}}));setSaved('Daily review saved on this device.')}}/>}
   {saved&&<p role="status" className="mt-3 text-sm text-secondary">{saved}</p>}
  </div>
 </section>
}
