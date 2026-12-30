import {useState,type FormEvent} from 'react'
import {Capacitor} from '@capacitor/core'
import {finishSetup,fitnessGoals,getProfile,type Profile,type Gender,type FitnessGoal} from './ProfileStorage'

const darkCard='rounded-[22px] border border-card-line bg-card p-5 sm:p-7'
const label='flex flex-col gap-1.5 text-sm font-bold text-secondary'
const field='min-h-12 w-full rounded-xl border border-line bg-elevated px-3 text-base text-ink focus:border-brand-light'
const button='min-h-12 rounded-xl bg-brand-dark px-5 font-bold text-white hover:bg-brand'
const secondary='min-h-12 rounded-xl border border-line bg-surface px-5 font-bold text-ink'
type Values={gender:Gender;age:string;height:string;weight:string;target:string;goal:FitnessGoal}
const fromProfile=(profile:Profile|null):Values=>({
 gender:profile?.gender??'prefer-not',age:profile?.age?String(profile.age):'',
 height:profile?.heightCm?String(profile.heightCm):'',weight:profile?.currentWeightKg?String(profile.currentWeightKg):'',
 target:profile?.targetWeightKg?String(profile.targetWeightKg):'',goal:profile?.goal??'gain'
})
function parse(values:Values):Profile|null{
 const height=Number(values.height),weight=Number(values.weight)
 const age=values.age.trim()?Number(values.age):null
 const target=values.target.trim()?Number(values.target):null
 if(!Number.isFinite(height)||height<90||height>250||
  !Number.isFinite(weight)||weight<15||weight>400||
  (age!==null&&(!Number.isInteger(age)||age<13||age>110))||
  (target!==null&&(!Number.isFinite(target)||target<15||target>400)))return null
 return {version:1,gender:values.gender,age,heightCm:height,currentWeightKg:weight,
  targetWeightKg:target,goal:values.goal,updatedAt:new Date().toISOString()}
}
function Basics({values,setValues}:{values:Values;setValues:(next:Values)=>void}){
 return <div className="space-y-4">
  <fieldset><legend className="mb-2 text-sm font-extrabold text-ink">Your profile</legend>
   <div className="grid grid-cols-3 gap-2">{([
    ['male','Male'],['female','Female'],['prefer-not','Prefer not to say']
   ] as const).map(([value,title])=><button key={value} type="button" aria-pressed={values.gender===value}
    onClick={()=>setValues({...values,gender:value})}
    className={'min-h-12 rounded-xl border p-2 text-xs font-bold sm:text-sm '+(values.gender===value?
     'border-brand-light bg-streak-start text-[#ffd3dc]':'border-line bg-surface text-ink')}>{title}</button>)}</div>
  </fieldset>
  <label className={label}>Age (optional)
   <input className={field} type="number" inputMode="numeric" min="13" max="110"
    placeholder="Years" value={values.age} onChange={e=>setValues({...values,age:e.target.value})}/>
  </label>
 </div>
}
function Body({values,setValues}:{values:Values;setValues:(next:Values)=>void}){
 return <div className="grid gap-4 sm:grid-cols-2">
  <label className={label}>Height (cm)
   <input className={field} type="number" min="90" max="250" step=".1" required inputMode="decimal"
    placeholder="e.g. 165" value={values.height} onChange={e=>setValues({...values,height:e.target.value})}/>
  </label>
  <label className={label}>Current weight (kg)
   <input className={field} type="number" min="15" max="400" step=".1" required inputMode="decimal"
    placeholder="e.g. 42" value={values.weight} onChange={e=>setValues({...values,weight:e.target.value})}/>
  </label>
 </div>
}
function Goals({values,setValues}:{values:Values;setValues:(next:Values)=>void}){
 return <div className="space-y-4">
  <fieldset><legend className="mb-2 text-sm font-extrabold">Your main goal</legend>
   <div className="grid gap-2">{fitnessGoals.map(item=><button key={item.value} type="button"
    aria-pressed={values.goal===item.value} onClick={()=>setValues({...values,goal:item.value})}
    className={'min-h-12 rounded-xl border px-3 py-2 text-left '+(values.goal===item.value?
     'border-brand-light bg-streak-start':'border-line bg-surface')}>
    <span className="block text-sm font-bold text-ink">{item.title}</span>
    <span className="block text-xs text-secondary">{item.detail}</span>
   </button>)}</div>
  </fieldset>
  <label className={label}>Target weight (kg, optional)
   <input className={field} type="number" min="15" max="400" step=".1" inputMode="decimal"
    placeholder="Your weight goal" value={values.target} onChange={e=>setValues({...values,target:e.target.value})}/>
  </label>
 </div>
}
const steps=['Welcome','About you','Starting point','Your goal']
export function WelcomeSetup({onFinished,onSkipped}:{onFinished:(profile:Profile)=>void;onSkipped:()=>void}){
 const [step,setStep]=useState(0)
 const [values,setValues]=useState<Values>(()=>fromProfile(getProfile()))
 const [error,setError]=useState('')
 const next=()=>{
  if(step===2&&(!Number.isFinite(Number(values.height))||Number(values.height)<90||
   Number(values.height)>250||!Number.isFinite(Number(values.weight))||Number(values.weight)<15||
   Number(values.weight)>400)){setError('Enter a valid height and current weight.');return}
  setError('');setStep(s=>Math.min(s+1,3))
 }
 const complete=()=>{
  const result=parse(values)
  if(!result){setError('Please check your height, weight, age and target weight.');return}
  try{finishSetup(result);onFinished(result)}catch{setError('Could not save your profile. Check available storage.')}
 }
 const skip=()=>{try{finishSetup();onSkipped()}catch{onSkipped()}}
 return <main className="flex min-h-screen items-center justify-center bg-base px-4 py-7 text-ink">
  <section aria-label="Welcome to JACKED setup" className="w-full max-w-[520px] space-y-4">
   <div className="flex items-center gap-3">
    <span className="grid size-12 place-items-center rounded-xl border border-strong bg-[#26141e]">
     <img src="./grind-mode.svg" alt="" width="32" height="32"/>
    </span>
    <div><p className="text-sm font-extrabold tracking-[.14em] text-accent-text">JACKED</p>
     <p className="text-xs font-bold text-secondary">DISCIPLINE. PROGRESS. REPEAT.</p></div>
   </div>
   <div className={darkCard}>
    <div className="mb-5 flex justify-between text-xs font-bold text-secondary"><span>{steps[step]}</span><span>{step+1} of 4</span></div>
    <div aria-hidden="true" className="mb-6 grid grid-cols-4 gap-1">{steps.map((s,i)=>
     <span key={s} className={'h-1.5 rounded-full '+(i<=step?'bg-brand':'bg-surface')}/>)}</div>
    {step===0&&<div className="space-y-4">
     <h1 className="text-3xl font-extrabold tracking-tight">WELCOME TO JACKED</h1>
     <p className="text-sm leading-6 text-secondary">Let's set up your personal starting point. Your existing workouts, nutrition, water logs and other records stay on this device.</p>
     <div className="rounded-xl border border-card-line bg-elevated p-4">
      <p className="font-bold">Private and offline-first</p>
      <p className="mt-2 text-sm leading-6 text-secondary">No extra account is needed. Android's own Backup feature can protect eligible app data using the Google account already set up on your phone.</p>
      <p className="mt-2 text-xs text-muted">Backups depend on Android settings, available storage and the backup limit. They are not live cloud sync.</p>
     </div>
    </div>}
    {step===1&&<><h1 className="mb-4 text-2xl font-extrabold">Tell us about yourself</h1><Basics values={values} setValues={setValues}/></>}
    {step===2&&<><h1 className="mb-4 text-2xl font-extrabold">Your starting point</h1><Body values={values} setValues={setValues}/></>}
    {step===3&&<><h1 className="mb-4 text-2xl font-extrabold">What are you working toward?</h1><Goals values={values} setValues={setValues}/></>}
    {error&&<p role="alert" className="mt-3 rounded-lg border border-brand-dark p-3 text-sm text-brand-light">{error}</p>}
    <div className="mt-7 flex flex-wrap justify-between gap-2">
     {step>0?<button type="button" className={secondary} onClick={()=>{setError('');setStep(s=>Math.max(s-1,0))}}>Back</button>:
      <button type="button" className={secondary} onClick={skip}>Continue to JACKED</button>}
     {step===3?<button type="button" className={button} onClick={complete}>Save & open JACKED</button>:
      <button type="button" className={button} onClick={next}>{step===0?'Set up my profile':'Next'}</button>}
    </div>
    {step>0&&<button type="button" onClick={skip} className="mt-3 min-h-11 w-full text-sm font-semibold text-secondary underline">Skip setup and keep my existing data</button>}
   </div>
   <p className="text-center text-xs text-muted">By Naveen · Android-first · No Supabase or new cloud account</p>
  </section>
 </main>
}
export function ProfileSettings(){
 const [values,setValues]=useState<Values>(()=>fromProfile(getProfile()))
 const [notice,setNotice]=useState('')
 const [error,setError]=useState('')
 const save=(event:FormEvent)=>{
  event.preventDefault()
  const p=parse(values)
  if(!p){setError('Please enter a height from 90–250 cm and weight from 15–400 kg.');return}
  try{finishSetup(p);setNotice('Your profile was saved locally.');setError('')}
  catch{setError('Could not save your profile.')}
 }
 return <section className={darkCard}>
  <h2 className="text-xl font-extrabold">Your JACKED profile</h2>
  <p className="mb-4 mt-1 text-sm leading-6 text-secondary">Edit your profile and goal anytime. Changing your profile does not erase or rewrite existing weight logs.</p>
  <form className="space-y-4" onSubmit={save}>
   <Basics values={values} setValues={setValues}/>
   <Body values={values} setValues={setValues}/>
   <Goals values={values} setValues={setValues}/>
   {error&&<p role="alert" className="text-sm text-brand-light">{error}</p>}
   {notice&&<p role="status" className="text-sm text-[#a4e1bf]">{notice}</p>}
   <button className={button} type="submit">Save profile</button>
  </form>
 </section>
}
