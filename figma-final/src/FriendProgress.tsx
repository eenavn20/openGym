import {lazy,Suspense,useMemo,useState} from 'react'
import {Capacitor,registerPlugin} from '@capacitor/core'
const FriendPods=lazy(()=>import('./FriendPods').then(m=>({default:m.FriendPods})))
import {FreeFriendPods} from './FreeFriendPods'
import {type Data,dayOf,number} from './extra-data'
import {type BaseEntry,panel,primary,secondary} from './ExtraFeatures'

type Flags={gym:boolean;habits:boolean;weight:boolean;goals:boolean;nutrition:boolean}
type Snapshot={
  app:'JACKED';schema:1;created:string;date:string;note:string
  sections:Array<{title:string;value:string;detail:string}>
}
type Files={writeFile(args:{path:string;data:string;directory:string}):Promise<void>;getUri(args:{path:string;directory:string}):Promise<{uri:string}>}
type Share={share(args:{title?:string;text?:string;url?:string;dialogTitle?:string}):Promise<unknown>}
const files=registerPlugin<Files>('Filesystem')
const share=registerPlugin<Share>('Share')
const defaults:Flags={gym:true,habits:true,weight:false,goals:false,nutrition:false}
const escapeHtml=(v:string)=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
const base64=(text:string)=>{const bytes=new TextEncoder().encode(text);let raw='';for(let p=0;p<bytes.length;p+=8192)raw+=String.fromCharCode(...bytes.subarray(p,p+8192));return btoa(raw)}
function recentSevenDays(){const d=new Date();d.setDate(d.getDate()-6);return dayOf(d)}
export function buildFriendSnapshot(data:Data,entries:BaseEntry[],flags:Flags,note:string,now=new Date()):Snapshot{
 const today=dayOf(now)
 const from=recentSevenDays()
 const sections:Snapshot['sections']=[]
 if(flags.gym){
  const days=new Set(entries.filter(e=>e.kind==='gym'&&e.date>=from&&e.date<=today).map(e=>e.date))
  const detailed=data.workouts.filter(w=>w.date>=from&&w.date<=today)
  sections.push({title:'Training this week',value:String(Math.max(days.size,detailed.length))+' sessions',detail:detailed.reduce((total,w)=>total+w.sets.length,0)+' logged exercise sets · '+days.size+' gym check-ins'})
 }
 if(flags.habits){
  const active=data.habits.filter(h=>h.active)
  const done=active.filter(h=>h.checkins.includes(today)).length
  sections.push({title:'Today’s habits',value:active.length?done+' of '+active.length:'No habits logged',detail:'Today’s completed check-ins'})
 }
 if(flags.weight){
  const valid=entries.filter(e=>e.kind==='weight'&&Number.isFinite(e.value)&&e.value>0&&e.date<=today).sort((a,b)=>a.date.localeCompare(b.date))
  const latest=valid.at(-1)
  sections.push({title:'Latest weight',value:latest?number(latest.value)+' kg':'Not recorded',detail:latest?'Last saved '+latest.date:'No weigh-ins saved'})
 }
 if(flags.goals){
  const completed=data.goals.filter(g=>g.completed).length
  const total=data.goals.length
  sections.push({title:'Goals & milestones',value:total?completed+' of '+total+' complete':'No goals logged',detail:total+' total goals'})
 }
 if(flags.nutrition){
  const todayMeals=data.meals.filter(m=>m.date===today)
  const protein=todayMeals.reduce((a,m)=>a+m.protein,0)
  sections.push({title:'Today’s macro meals',value:todayMeals.length+' meals',detail:number(protein)+' g logged protein'})
 }
 return {app:'JACKED',schema:1,created:now.toISOString(),date:today,note:note.trim().slice(0,240),sections}
}
function summary(snapshot:Snapshot){
 return ['JACKED · Progress update',snapshot.date,...snapshot.sections.map(s=>s.title+': '+s.value+(s.detail?' ('+s.detail+')':'')),snapshot.note?'\n'+snapshot.note:'','Shared by choice. This is a snapshot, not live tracking.'].filter(Boolean).join('\n')
}
function html(snapshot:Snapshot):string{
 const cards=snapshot.sections.map(s=>'<article><p>'+escapeHtml(s.title)+'</p><strong>'+escapeHtml(s.value)+'</strong><small>'+escapeHtml(s.detail)+'</small></article>').join('')
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>JACKED Progress Update</title><style>*{box-sizing:border-box}body{background:#090b10;color:#f8f8fb;font:16px/1.5 system-ui,sans-serif;margin:0;padding:28px 18px}main{max-width:620px;margin:auto}header{border-bottom:1px solid #33313a;padding-bottom:22px}h1{font-size:2rem;letter-spacing:-.05em;margin:8px 0}.eyebrow{font-size:12px;font-weight:800;letter-spacing:.18em;color:#ff6b84}p{color:#a7a7b5}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:24px}article{background:#181b24;border:1px solid #30313e;border-radius:16px;padding:20px}article p{font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin:0 0 10px}article strong{display:block;font-size:25px;letter-spacing:-.03em}article small{display:block;color:#999ca9;margin-top:8px}.note{margin-top:20px;padding:16px;background:#241823;border-radius:12px;white-space:pre-wrap;color:#fff}.footer{border-top:1px solid #33313a;margin-top:30px;padding-top:16px;font-size:12px;color:#8e909c}</style></head><body><main><header><div class="eyebrow">JACKED · SHARED PROGRESS</div><h1>My Progress</h1><p>Shared on '+escapeHtml(snapshot.date)+' · Read-only snapshot</p></header><section>'+cards+'</section>'+(snapshot.note?'<p class="note">'+escapeHtml(snapshot.note)+'</p>':'')+'<p class="footer">Created with JACKED by Naveen. This page was generated on '+escapeHtml(snapshot.created)+'. It does not update automatically or connect to private device data.</p></main></body></html>'
}
function downloadBlob(content:string,filename:string){
 const url=URL.createObjectURL(new Blob([content],{type:'text/html;charset=utf-8'}))
 const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;document.body.append(anchor);anchor.click();anchor.remove()
 window.setTimeout(()=>URL.revokeObjectURL(url),12000)
}
export function FriendProgress({data,entries}:{data:Data;entries:BaseEntry[]}){
 const [flags,setFlags]=useState<Flags>(defaults)
 const [note,setNote]=useState('')
 const [busy,setBusy]=useState(false)
 const [status,setStatus]=useState('')
 const [error,setError]=useState('')
 const [preview,setPreview]=useState(false)
 const [showCloud,setShowCloud]=useState(false)
 const [showReport,setShowReport]=useState(false)
 const snapshot=useMemo(()=>buildFriendSnapshot(data,entries,flags,note),[data,entries,flags,note])
 const enabled=Object.values(flags).some(Boolean)
 const change=(key:keyof Flags)=>(checked:boolean)=>setFlags(curr=>({...curr,[key]:checked}))
 const copy=async()=>{
  setError('');setStatus('')
  try{await navigator.clipboard.writeText(summary(snapshot));setStatus('Progress summary copied. You can send it to your friend.')}
  catch{setError('Copy unavailable. Use Share or Save HTML report instead.')}
 }
 const sendText=async()=>{
  if(!enabled)return
  setError('');setStatus('')
  try{
   if(Capacitor.isNativePlatform())await share.share({title:'JACKED Progress',text:summary(snapshot)})
   else if(navigator.share)await navigator.share({title:'JACKED Progress',text:summary(snapshot)})
   else{await copy();return}
   setStatus('Your progress summary is ready to share.')
  }catch(e){if(String(e).toLowerCase().includes('cancel'))return;setError(String(e instanceof Error?e.message:e))}
 }
 const exportHtml=async()=>{
  if(!enabled)return
  setBusy(true);setError('');setStatus('')
  const filename='JACKED_Friend_Progress_'+snapshot.date+'.html'
  try{
   const content=html(snapshot)
   if(Capacitor.isNativePlatform()){
    await files.writeFile({path:filename,data:base64(content),directory:'CACHE'})
    const {uri}=await files.getUri({path:filename,directory:'CACHE'})
    await share.share({title:'JACKED progress report',url:uri,dialogTitle:'Send report to friend'})
   }else{downloadBlob(content,filename)}
   setStatus('Read-only HTML report prepared. Send the file to your friend; it will not auto-update.')
  }catch(e){if(!String(e).toLowerCase().includes('cancel'))setError(String(e instanceof Error?e.message:e))}
  finally{setBusy(false)}
 }
 return <div className="max-w-3xl space-y-5">
  <FreeFriendPods data={data} entries={entries}/>
  <section className={panel} aria-label="Optional cloud friend pods">
   <div className="flex flex-wrap items-center justify-between gap-3">
    <div><h2 className="text-base font-extrabold">Optional cloud syncing</h2><p className="mt-1 text-xs text-secondary">For automatic progress updates when you're apart. Requires a configured Supabase project.</p></div>
    <button type="button" className={secondary} aria-expanded={showCloud} onClick={()=>setShowCloud(v=>!v)}>{showCloud?'Hide cloud setup':'Open cloud setup'}</button>
   </div>
   {showCloud&&<div className="mt-4"><Suspense fallback={<div role="status" className="rounded-xl border border-card-line bg-elevated p-5 text-sm text-secondary">Opening optional cloud Pods…</div>}><FriendPods data={data} entries={entries}/></Suspense></div>}
  </section>
  <section className={panel}>
   <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold">One-time friend report</h2><p className="mt-1 text-xs text-secondary">Send a readable summary without pairing or signing in.</p></div>
    <button type="button" className={secondary} aria-expanded={showReport} onClick={()=>setShowReport(v=>!v)}>{showReport?'Hide report':'Make a report'}</button>
   </div>
  </section>
  {showReport&&<div className="space-y-5">
  <section className={panel} aria-label="Friend progress sharing">
   <div className="flex flex-wrap items-center justify-between gap-3">
    <div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-accent-text">Accountability circle</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight">Friend Progress</h2></div>
    <span className="rounded-full border border-[#643342] bg-[#311c26] px-3 py-1.5 text-xs font-semibold text-[#ffafc0]">Private by default</span>
   </div>
   <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary">Let a friend check your progress without giving access to your private app. Choose exactly which stats to share. You control every shared detail. For one-time sharing, use this report. Private direct pairing above works without any account.</p>
  </section>
  <section className={panel} aria-label="Choose shared stats">
   <h3 className="text-lg font-extrabold">What can your friend see?</h3>
   <p className="mt-1 text-xs text-secondary">Only selected items appear in the report. Progress photos, finances, device identifiers and sleep data are never included.</p>
   <div className="mt-4 divide-y divide-card-line">
    {([
      {key:'gym',name:'Workouts & gym check-ins',desc:'Sessions and training consistency'},
      {key:'habits',name:'Habit check-ins',desc:'Number completed today'},
      {key:'weight',name:'Latest body weight',desc:'Sensitive — off by default'},
      {key:'goals',name:'Goal completion',desc:'Completed vs total milestones'},
      {key:'nutrition',name:'Meal and protein totals',desc:'Off by default'},
    ] as const).map(option=><label key={option.key} className="flex cursor-pointer items-center justify-between gap-3 py-3">
      <div className="min-w-0"><span className="block text-sm font-bold text-ink">{option.name}</span><span className="mt-0.5 block text-xs text-secondary">{option.desc}</span></div>
      <input aria-label={'Share '+option.name} type="checkbox" className="size-5 shrink-0 accent-[#ff304e]" checked={flags[option.key]} onChange={e=>change(option.key)(e.target.checked)}/>
    </label>)}
   </div>
   <label className="mt-4 block text-sm font-bold text-secondary">Optional message to your friend
    <textarea aria-label="Friend report note" maxLength={240} rows={2} className="mt-2 w-full resize-y rounded-xl border border-line bg-elevated p-3 text-ink" placeholder="This week I focused on consistency…" value={note} onChange={e=>setNote(e.target.value)} />
   </label>
  </section>
  <section className={panel}>
   <div className="flex flex-wrap justify-between gap-2 items-center"><h3 className="text-lg font-extrabold">Preview shared report</h3><button type="button" className={secondary} onClick={()=>setPreview(v=>!v)} aria-expanded={preview}>{preview?'Hide':'Show'} preview</button></div>
   {preview&&<div className="mt-4 space-y-3" aria-label="Friend report preview"><p className="text-xs uppercase tracking-[.1em] text-secondary">{snapshot.date} · Preview only</p>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
     {snapshot.sections.map(item=><div className="rounded-xl border border-card-line bg-elevated p-4" key={item.title}><p className="text-xs text-secondary">{item.title}</p><p className="mt-1 text-2xl font-extrabold">{item.value}</p><p className="mt-1 text-xs text-muted">{item.detail}</p></div>)}
    </div>
    {snapshot.note&&<p className="rounded-lg bg-[#2b1c25] p-3 text-sm">{snapshot.note}</p>}
   </div>}
   {!enabled&&<p role="alert" className="mt-4 text-sm text-[#ffafc0]">Select at least one stat to create a report.</p>}
   <div className="mt-4 flex flex-wrap gap-2"><button type="button" className={primary} disabled={!enabled||busy} onClick={()=>void sendText()}>Share progress update</button><button type="button" className={secondary} disabled={!enabled||busy} onClick={()=>void exportHtml()}>Send read-only report</button><button type="button" className={secondary} disabled={!enabled} onClick={()=>void copy()}>Copy summary</button></div>
   {status&&<p role="status" className="mt-3 text-sm text-[#abefc9]">{status}</p>}
   {error&&<p role="alert" className="mt-3 text-sm text-[#ff9eb5]">{error}</p>}
  </section>
  <section className={panel}>
   <h3 className="text-base font-extrabold">How friend tracking works in this version</h3>
   <p className="mt-2 text-sm leading-6 text-secondary">Your friend can save the report and compare updates you send later. For a private paired Pod without a server, use Free Friend Pods above. Automatic Internet syncing remains optional and requires cloud configuration.</p>
  </section>
  </div>}
 </div>
}
