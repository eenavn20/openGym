import {useState,useEffect,type FormEvent} from 'react'
import {type Data,dayOf,number,summarizeWeek} from './extra-data'
import {type BaseEntry,panel,primary,secondary,field,Metric} from './ExtraFeatures'
type Props={data:Data;entries:BaseEntry[]}
function weekBase(entries:BaseEntry[]){
 const d=new Date();d.setDate(d.getDate()-6)
 const from=dayOf(d)
 return entries.filter(e=>e.date>=from&&e.date<=dayOf())
}
export function Insights({data,entries}:Props){
 const week=summarizeWeek(data)
 const base=weekBase(entries)
 const calories=base.filter(e=>e.kind==='diet').reduce((n,e)=>n+e.value,0)
 const water=base.filter(e=>e.kind==='water').reduce((n,e)=>n+e.value,0)
 const gymDays=new Set(base.filter(e=>e.kind==='gym').map(e=>e.date)).size
 const weights=entries.filter(e=>e.kind==='weight').sort((a,b)=>a.date.localeCompare(b.date))
 const change=weights.length>1?weights.at(-1)!.value-weights[0].value:null
 const logs=base.length+week.sets+week.checked
 return <div className="space-y-5">
  <section className={panel}><p className="text-xs font-extrabold tracking-[.12em] text-accent-text uppercase">Your last 7 days</p><h2 className="mt-2 text-xl font-extrabold">Weekly progress report</h2><p className="mt-1 text-sm text-secondary">Only your real logged data is shown. Missing activity is never invented.</p>
   <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
    <Metric caption="Gym check-ins" value={String(gymDays)}/>
    <Metric caption="Workout sessions" value={String(week.workouts)}/>
    <Metric caption="Sets completed" value={String(week.sets)}/>
    <Metric caption="Habit check-ins" value={String(week.checked)}/>
    <Metric caption="Avg. logged calories" value={calories?number(calories/7)+' kcal':'—'} description="Unlogged days count as missing"/>
    <Metric caption="Logged hydration" value={(water/1000).toFixed(1)+' L'}/>
    <Metric caption="Protein logged" value={number(week.protein)+' g'}/>
    <Metric caption="Weight change" value={change===null?'—':(change>=0?'+':'')+change.toFixed(2)+' kg'} description="First vs latest saved reading"/>
   </div>
  </section>
  <section className={panel}><h2 className="text-lg font-extrabold">This week's focus</h2>
   {logs===0?<p className="mt-3 text-sm text-secondary">Start by recording one habit, meal or workout. Insights become useful after you've logged real activity.</p>:
   <div className="mt-3 space-y-3 text-sm text-secondary">
    <p>{week.workouts===0?'No detailed workouts logged yet. Add sets and repetitions to unlock strength insights.':week.workouts+' workout session(s) and '+week.sets+' sets logged. You can review your personal records under Workouts.'}</p>
    <p>{week.meals===0?'For nutrition insights, record your protein, carbohydrates and fat in Macros.':'Macro tracking includes '+week.meals+' meals this week. Check protein daily against your chosen goal.'}</p>
    <p>{water===0?'Hydration history is empty for this week.':'You logged '+(water/1000).toFixed(1)+' L of water this week.'}</p>
    <p>Recovery counts: schedule rest days rather than chasing gym streaks at the expense of sleep.</p>
   </div>}
  </section>
 </div>
}
type Chat={role:'you'|'shadow';text:string}
const CHAT_KEY='grind-shadow-chat-v1'
function loadChat():Chat[]{
 try{const rows=JSON.parse(localStorage.getItem(CHAT_KEY)||'[]') as Chat[];return Array.isArray(rows)?rows.filter(x=>(x.role==='you'||x.role==='shadow')&&typeof x.text==='string').slice(-30):[]}catch{return []}
}
function localReply(input:string,d:Data,entries:BaseEntry[]):string{
 const text=input.toLowerCase()
 const week=summarizeWeek(d)
 const weights=entries.filter(e=>e.kind==='weight').sort((a,b)=>a.date.localeCompare(b.date))
 const latest=weights.at(-1)?.value
 const meal=d.meals.filter(m=>m.date===dayOf())
 const protein=meal.reduce((n,m)=>n+m.protein,0)
 if(/weight|bulk|mass/.test(text))return latest===undefined?'No current weight logged. Record your weight or connect the cult scale first; then I can compare trends.':`Your most recent saved weight is ${latest} kg. Look at the trend over several weeks, not one reading. Aim for a gradual change and adjust your food plan based on progress.`
 if(/protein|food|nutrition|meal|calorie/.test(text))return `You logged ${number(protein)} g protein in Macros today. Your current target is ${d.settings.proteinGoal} g. Use meal logging to identify gaps; this is general guidance, not a prescribed diet.`
 if(/gym|exercise|workout|strong|strength/.test(text))return `You saved ${week.workouts} detailed workout(s) and ${week.sets} set(s) in the past week. Check progressive overload under Workouts, and make time for recovery.`
 if(/habit|streak|discipline|routine/.test(text))return `You recorded ${week.checked} habit check-ins this week. Focus on one small, repeatable action today. A missed day isn't a reason to overtrain or give up.`
 if(/sleep|recover|rest|tired/.test(text))return 'Open Wellness to connect Health Connect or log last night’s sleep. Make sleep regular and allow recovery between hard sessions. I cannot diagnose fatigue.'
 if(/money|loan|saving|expense/.test(text))return 'You can log expenses, payments and budget goals under Finances. I do not have bank data. Review your monthly cashflow before planning repayments.'
 return `I'm Shadow, your offline GRIND MODE guide. Your week has ${week.workouts} workout(s), ${week.meals} macro meal(s), and ${week.checked} habit check-ins. Ask me about weight, meals, sleep, workouts, habits or budgeting. For a Gemini response, configure your own secure Gemini proxy in Settings.`
}
export function Shadow({data,entries}:Props){
 const [chat,setChat]=useState<Chat[]>(loadChat)
 const [message,setMessage]=useState('')
 const [mode,setMode]=useState<'offline'|'gemini'>('offline')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [accessCode,setAccessCode]=useState('')
 useEffect(()=>{try{localStorage.setItem(CHAT_KEY,JSON.stringify(chat.slice(-40)))}catch{}},[chat])
 const hasEndpoint=/^https:\/\//.test(data.settings.aiEndpoint)
 const submit=async(e:FormEvent)=>{
  e.preventDefault();const input=message.trim().slice(0,1500)
  if(!input||busy)return
  setMessage('');setError('');setChat(p=>[...p,{role:'you',text:input}]);setBusy(true)
  try{
   if(mode==='gemini'){
    if(!hasEndpoint)throw Error('Configure an HTTPS Gemini proxy under Settings first. Never paste your Gemini API key into the app.')
    if(!accessCode.trim())throw Error('Enter your private proxy access code below. It is not the Gemini API key.')
    const ctrl=new AbortController();const timeout=setTimeout(()=>ctrl.abort(),20000)
    let response:Response
    try{response=await fetch(data.settings.aiEndpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+accessCode.trim()},
      body:JSON.stringify({message:input,history:chat.slice(-8),summary:{workouts:summarizeWeek(data).workouts,steps:'use Health Connect',meals:data.meals.filter(x=>x.date===dayOf()).length,proteinToday:data.meals.filter(x=>x.date===dayOf()).reduce((n,m)=>n+m.protein,0)},app:'GRIND MODE'}),signal:ctrl.signal})}
    finally{clearTimeout(timeout)}
    if(!response.ok)throw Error('Gemini server returned '+response.status+'. Check your endpoint configuration.')
    const json=await response.json() as {reply?:unknown}
    if(typeof json.reply!=='string'||!json.reply.trim())throw Error('Gemini server returned no valid reply')
    setChat(p=>[...p,{role:'shadow',text:(json.reply as string).slice(0,5000)}])
   }else setChat(p=>[...p,{role:'shadow',text:localReply(input,data,entries)}])
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setBusy(false)}
 }
 return <div className="space-y-5">
  <section className={panel}>
   <p className="text-xs font-extrabold tracking-[.13em] uppercase text-accent-text">GRIND MODE Assistant</p>
   <div className="mt-2 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-[30px] font-extrabold tracking-tight">SHADOW AI</h2><p className="mt-1 max-w-xl text-sm text-secondary">Your personal training and discipline guide. Offline summaries work without internet; Gemini requires a private proxy.</p></div>
    <select aria-label="Shadow response mode" className={field+' max-w-[190px]'} value={mode} onChange={e=>setMode(e.target.value as 'offline'|'gemini')}><option value="offline">Offline guide</option><option value="gemini">Gemini (opt-in)</option></select></div>
   <div className="mt-5 flex h-[340px] flex-col gap-3 overflow-y-auto rounded-xl border border-card-line bg-elevated p-3" aria-label="Shadow conversation">
    {!chat.length&&<p className="text-sm text-secondary">Ask: “How is my workout progress?”, “What is my protein today?”, or “Help me build a routine.”</p>}
    {chat.map((m,i)=><div className={'max-w-[94%] rounded-xl px-3 py-2 text-sm leading-6 whitespace-pre-wrap '+(m.role==='you'?'ml-auto bg-brand-dark text-white':'mr-auto bg-surface text-ink')} key={i}><span className="mb-1 block text-[10px] font-bold uppercase tracking-wider opacity-70">{m.role==='you'?'You':'Shadow'}</span>{m.text}</div>)}
    {busy&&<p role="status" className="text-xs text-secondary">Shadow is preparing a response…</p>}
   </div>
   {mode==='gemini'&&<label className="mt-3 block text-xs font-semibold text-secondary">Private proxy access code (not saved)<input aria-label="Shadow proxy access code" className={field+' mt-1'} type="password" autoComplete="off" placeholder="Your Cloudflare Worker access code" value={accessCode} onChange={e=>setAccessCode(e.target.value.slice(0,250))}/></label>}
   {mode==='gemini'&&<p className="mt-2 text-xs text-[#ffb2c2]">{hasEndpoint?'Gemini sends your question and a minimal workout/meal summary to the endpoint you configured. No photos or finance entries are included.':'Gemini needs a private HTTPS server endpoint configured in Settings. Offline guide is available now.'}</p>}
   {error&&<p role="alert" className="mt-3 text-sm text-[#ffb2c2]">{error}</p>}
   <form onSubmit={submit} className="mt-4 flex gap-2"><label className="sr-only" htmlFor="shadow-message">Message Shadow</label><input id="shadow-message" className={field} maxLength={1500} placeholder="Ask Shadow about today's progress…" value={message} onChange={e=>setMessage(e.target.value)}/><button className={primary} disabled={busy||!message.trim()}>Send</button></form>
   <button className="mt-2 min-h-11 text-xs text-secondary underline" onClick={()=>{if(window.confirm('Clear Shadow chat history on this device?'))setChat([])}}>Clear conversation</button>
  </section>
  <section className={panel}><h2 className="text-lg font-extrabold">Privacy & limitations</h2><p className="mt-2 text-sm leading-6 text-secondary">Shadow's offline mode provides rule-based coaching, not generative AI or medical advice. Gemini is not connected by default. For Gemini, deploy a server-side proxy with an API key stored on the server and enter only its HTTPS URL in Settings. Chats are stored locally unless you opt into Gemini.</p></section>
 </div>
}
