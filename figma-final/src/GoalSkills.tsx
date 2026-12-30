import {useState,type Dispatch,type SetStateAction,type FormEvent} from 'react'
import {type Data,dayOf,makeId,number} from './extra-data'
import {panel,primary,secondary,field,label,Metric} from './ExtraFeatures'
type Props={data:Data;setData:Dispatch<SetStateAction<Data>>}
export function GoalSkills({data,setData}:Props){
 const [title,setTitle]=useState('')
 const [category,setCategory]=useState('Personal growth')
 const [due,setDue]=useState('')
 const [skill,setSkill]=useState('')
 const [minutes,setMinutes]=useState('30')
 const [note,setNote]=useState('')
 const active=data.goals.filter(g=>!g.completed)
 const done=data.goals.filter(g=>g.completed)
 const startGoal=(e:FormEvent)=>{
  e.preventDefault();const value=title.trim().slice(0,100)
  if(!value)return
  setData(d=>({...d,goals:[{id:makeId(),title:value,category,targetDate:due||undefined,percent:0,completed:false},...d.goals]}))
  setTitle('');setDue('')
 }
 const practice=(e:FormEvent)=>{
  e.preventDefault()
  const value=skill.trim().slice(0,80),m=Number(minutes)
  if(!value||!Number.isFinite(m)||m<=0||m>1440)return
  setData(d=>({...d,skills:[{id:makeId(),date:dayOf(),skill:value,minutes:Math.round(m),note:note.trim().slice(0,160)||undefined},...d.skills]}))
  setNote('')
 }
 const weekStart=new Date();weekStart.setDate(weekStart.getDate()-6)
 const recent=data.skills.filter(x=>x.date>=dayOf(weekStart))
 const practiceMinutes=recent.reduce((sum,s)=>sum+s.minutes,0)
 return <div className="space-y-5">
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
   <Metric caption="Active goals" value={String(active.length)}/>
   <Metric caption="Completed goals" value={String(done.length)}/>
   <Metric caption="Skill practice this week" value={number(practiceMinutes)+' min'}/>
  </div>
  <section className={panel}><h2 className="text-xl font-extrabold">2027 goals & milestones</h2><p className="mt-1 text-sm text-secondary">Set your own fitness, learning, savings and personal growth milestones. Progress is recorded locally.</p>
   <form className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-[1.4fr_1fr_150px_auto] sm:items-end" onSubmit={startGoal}>
    <label className={label+' col-span-2 sm:col-span-1'}>Goal name<input className={field} maxLength={100} required placeholder="Build a consistent workout routine" value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <label className={label}>Category<select className={field} value={category} onChange={e=>setCategory(e.target.value)}>{['Personal growth','Fitness','Skills','Career','Finance'].map(x=><option key={x}>{x}</option>)}</select></label>
    <label className={label}>Target date<input aria-label="Goal target date" className={field} type="date" value={due} onChange={e=>setDue(e.target.value)}/></label>
    <button className={primary+' col-span-2 sm:col-span-1'}>Add goal</button>
   </form>
   {data.goals.length?<div className="mt-4 space-y-3">{data.goals.map(g=><div key={g.id} className="rounded-xl border border-card-line bg-elevated p-3">
     <div className="flex justify-between gap-3"><div className="min-w-0"><strong className="break-words text-sm">{g.title}</strong><p className="mt-1 text-xs text-secondary">{g.category}{g.targetDate?' · Target '+g.targetDate:''}</p></div><span className="shrink-0 text-sm font-bold">{g.percent}%</span></div>
     <div className="mt-3 h-[6px] overflow-hidden rounded-full bg-surface"><div className="h-full bg-brand" style={{width:Math.max(0,Math.min(100,g.percent))+'%'}}/></div>
     <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <label className="flex min-w-0 flex-1 items-center gap-2 text-xs font-semibold text-secondary">Update progress<input aria-label={'Progress for '+g.title} type="range" min="0" max="100" step="5" value={g.percent} onChange={e=>{const n=Number(e.target.value);setData(d=>({...d,goals:d.goals.map(x=>x.id!==g.id?x:{...x,percent:n,completed:n===100})}))}} className="max-w-[180px] flex-1 accent-[#ff304e]"/></label>
      <button type="button" className={secondary+' text-xs'} onClick={()=>setData(d=>({...d,goals:d.goals.map(x=>x.id!==g.id?x:{...x,percent:g.completed?0:100,completed:!g.completed})}))}>{g.completed?'Reopen':'Complete'}</button>
      <button type="button" className="min-h-11 text-xs text-accent-text" onClick={()=>{if(window.confirm('Delete this goal?'))setData(d=>({...d,goals:d.goals.filter(x=>x.id!==g.id)}))}}>Delete</button>
     </div>
    </div>)}</div>:<p className="mt-4 text-sm text-secondary">No goals yet. Add an achievable milestone to begin.</p>}
  </section>
  <section className={panel}><h2 className="text-xl font-extrabold">Skill practice</h2><p className="mt-1 text-sm text-secondary">Record editing, filmmaking, language learning or any skill you want to improve.</p>
   <form onSubmit={practice} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_125px_auto] sm:items-end">
    <label className={label}>Skill<input className={field} required placeholder="Color grading" maxLength={80} value={skill} onChange={e=>setSkill(e.target.value)}/></label>
    <label className={label}>Minutes<input type="number" required aria-label="Practice minutes" min="1" max="1440" step="1" className={field} value={minutes} onChange={e=>setMinutes(e.target.value)}/></label>
    <button className={primary+' col-span-2 sm:col-span-1'}>Log practice</button>
    <label className={label+' col-span-2 sm:col-span-3'}>Optional note<input className={field} maxLength={160} placeholder="What did you work on?" value={note} onChange={e=>setNote(e.target.value)}/></label>
   </form>
   {data.skills.length?<ul className="mt-4 divide-y divide-card-line">{data.skills.slice(0,30).map(x=><li key={x.id} className="flex justify-between gap-3 py-3 text-sm"><div><strong>{x.skill}</strong><p className="text-xs text-secondary">{x.date}{x.note?' · '+x.note:''}</p></div><strong className="shrink-0">{x.minutes} min</strong></li>)}</ul>:<p className="mt-4 text-sm text-secondary">Your practice sessions will appear here.</p>}
  </section>
 </div>
}
