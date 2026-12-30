import {useMemo,useState,type FormEvent} from 'react'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {type Data} from './extra-data'
import {type BaseEntry,panel,primary,secondary,field,label} from './ExtraFeatures'
import {buildPodMetrics,togetherStreak,safeMetricsLabel,type PodFlags} from './pods-data'
import {
 readOfflinePod,saveOfflinePod,createOfflinePod,invitation,joinOfflinePod,verifyRequest,
 approveRequest,receiveApproval,createProgressCode,importProgressCode,createRevokeCode,
 verifyRevokeCode,codeKind,type OfflinePeer
} from './offline-pods'

type Share={share(args:{title?:string;text?:string;dialogTitle?:string}):Promise<unknown>}
const sharing=registerPlugin<Share>('Share')
const tracking=[{
 id:'gym' as const,name:'Gym & workouts',detail:'Workouts, sets and days you trained'
},{id:'habits' as const,name:'Habit consistency',detail:'Completed habits and active dates'
},{id:'weight' as const,name:'Latest body weight',detail:'Sensitive — off until you enable it'
},{id:'goals' as const,name:'Goal milestones',detail:'Completed goals out of total'
},{id:'nutrition' as const,name:'Nutrition summary',detail:'Meals, protein and calories'}]
type Props={data:Data;entries:BaseEntry[]}
const info='text-xs leading-5 text-secondary'
const textarea='mt-2 min-h-[86px] w-full rounded-xl border border-line bg-elevated p-3 text-ink font-mono text-xs break-all resize-y'
const alertStyle='rounded-xl border border-[#793149] bg-[#2e1620] p-3 text-sm text-[#ffbed0]'
const successStyle='rounded-xl border border-[#345841] bg-[#1b3024] p-3 text-sm text-[#b5edc7]'
function Title({eyebrow,title,description}:{eyebrow:string;title:string;description:string}){
 return <div><p className="text-xs font-extrabold uppercase tracking-[.12em] text-accent-text">{eyebrow}</p>
  <h2 className="mt-1 text-xl font-extrabold text-ink">{title}</h2>
  <p className="mt-2 text-sm leading-6 text-secondary">{description}</p></div>
}
function MetricCard({name,value,detail}:{name:string;value:string;detail:string}){
 return <div className="min-w-0 rounded-xl border border-card-line bg-elevated p-3">
  <p className="text-xs text-secondary">{name}</p>
  <p className="mt-2 break-words text-xl font-extrabold tabular-nums">{value}</p>
  <p className="mt-1 text-xs text-muted">{detail}</p>
 </div>
}

export function FreeFriendPods({data,entries}:Props){
 const [pod,setPod]=useState<OfflinePeer|null>(readOfflinePod)
 const [name,setName]=useState('')
 const [podName,setPodName]=useState('My JACKED Pod')
 const [input,setInput]=useState('')
 const [requestText,setRequestText]=useState('')
 const [approvalText,setApprovalText]=useState('')
 const [updateText,setUpdateText]=useState('')
 const [latestCode,setLatestCode]=useState('')
 const [disconnectCode,setDisconnectCode]=useState('')
 const [error,setError]=useState('')
 const [status,setStatus]=useState('')
 const [busy,setBusy]=useState(false)
 const [showDetails,setShowDetails]=useState(false)
 const metrics=useMemo(()=>pod?buildPodMetrics(data,entries,pod.flags):{},[data,entries,pod])
 const myMetrics=safeMetricsLabel(metrics)
 const friendMetrics=safeMetricsLabel(pod?.friendUpdate?.metrics||{})
 const streak=pod?.friendUpdate?togetherStreak(metrics,pod.friendUpdate.metrics):null
 const invite=useMemo(()=>{if(!pod||pod.role!=='owner'||pod.phase!=='inviting')return ''
  try{return invitation(pod)}catch{return ''}
 },[pod])
 const persist=(next:OfflinePeer|null)=>{saveOfflinePod(next);setPod(next)}
 const task=async(work:()=>Promise<void>|void)=>{
  if(busy)return
  setBusy(true);setError('');setStatus('')
  try{await work()}catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setBusy(false)}
 }
 const doShare=async(text:string,title:string)=>{
  if(!text)throw Error('Nothing to share yet')
  if(Capacitor.isNativePlatform()){await sharing.share({title,text,dialogTitle:'Send privately to your JACKED friend'});return}
  if(navigator.share){await navigator.share({title,text});return}
  await navigator.clipboard.writeText(text)
  setStatus('Copied to clipboard. Send it privately to your friend.')
 }
 const doCopy=async(text:string)=>{
  if(!text)throw Error('No code to copy')
  await navigator.clipboard.writeText(text)
  setStatus('Code copied. Send it privately to your friend.')
 }
 const doPaste=async(setter:(v:string)=>void)=>{
  try{const content=await navigator.clipboard.readText();if(!content.trim())throw Error('Clipboard is empty')
   setter(content);setStatus('Code pasted. Review it before confirming.')
  }catch(e){setError('Paste unavailable. Long-press the box and paste the message manually.')}
 }
 const make=(e:FormEvent)=>{e.preventDefault();void task(()=>{
  persist(createOfflinePod(podName,name))
  setStatus('Pod created on your phone. Send the invitation to your friend.')
 })}
 const join=(e:FormEvent)=>{e.preventDefault();void task(async()=>{
  const result=await joinOfflinePod(input,name)
  persist(result.pod);setInput('');setStatus('Join request created. Send it to the Pod creator for approval.')
 })}
 const review=(e:FormEvent)=>{e.preventDefault();void task(async()=>{
  if(!pod)throw Error('Create a Pod first')
  const found=await verifyRequest(pod,requestText)
  persist({...pod,pendingFriend:found});setStatus('Request verified. Approve only if you recognize this friend.')
 })}
 const approve=()=>{void task(async()=>{
  if(!pod||!pod.pendingFriend)throw Error('Review a join request first')
  const result=await approveRequest(pod,pod.pendingFriend)
  persist(result.pod);setRequestText('');setStatus('Friend approved. Send the approval message; your friend must import it to finish pairing.')
 })}
 const accept=(e:FormEvent)=>{e.preventDefault();void task(async()=>{
  if(!pod)throw Error('Join a Pod first')
  persist(await receiveApproval(pod,approvalText))
  setApprovalText('');setStatus('Pairing complete. You can now exchange private updates.')
 })}
 const sendUpdate=()=>{void task(async()=>{
  if(!pod)throw Error('Pair with a friend first')
  if(!Object.values(pod.flags).some(Boolean))throw Error('Choose at least one metric to share')
  const code=await createProgressCode(pod,metrics,pod.flags)
  const next={...pod,lastSent:Date.now()}
  persist(next)
  setLatestCode(code)
  setStatus('Encrypted update created. Send it to your friend to import. It is not automatically transmitted.')
 })}
 const receive=(e:FormEvent)=>{e.preventDefault();void task(async()=>{
  if(!pod)throw Error('Pair with a friend first')
  if(codeKind(updateText)==='revoke'){
   if(!await verifyRevokeCode(pod,updateText))throw Error('Invalid disconnect message')
   persist(null);setUpdateText('');setLatestCode('')
   setStatus('Your friend ended the pairing. Their cached progress and pairing key were removed.')
   return
  }
  persist(await importProgressCode(pod,updateText))
  setUpdateText('');setStatus('Friend update imported. Your dashboard now shows their latest shared progress.')
 })}
 const makeRevoke=()=>{void task(async()=>{
  if(!pod)throw Error('No Pod to disconnect')
  const code=await createRevokeCode(pod)
  setDisconnectCode(code);setStatus('Send this message to your friend, then delete your local pairing.')
 })}
 const forget=()=>{
  if(!window.confirm('Forget this Pod on this device? Your local fitness logs stay saved. Previously sent updates cannot be recalled.'))return
  persist(null);setLatestCode('');setDisconnectCode('')
  setStatus('Local Pod forgotten. Your workouts and original tracking records remain unchanged.')
 }
 const changeFlag=(key:keyof PodFlags,enabled:boolean)=>{
  if(!pod)return
  persist({...pod,flags:{...pod.flags,[key]:enabled}})
  setLatestCode('')
 }
 return <div className="space-y-4" aria-label="Free offline friend pods">
  <section className={panel}>
   <div className="flex flex-wrap items-start justify-between gap-3">
    <Title eyebrow="Free · No account" title="Private Friend Pod" description="Pair two phones with invite and approval messages. Exchange encrypted progress updates directly through your phone's Share menu."/>
    <span className="rounded-full border border-[#2e5b46] bg-[#183025] px-3 py-1.5 text-xs font-extrabold text-[#a8f1c6]">100% free</span>
   </div>
   <p className="mt-3 rounded-lg bg-elevated p-3 text-sm leading-6 text-secondary">
    <strong className="text-ink">No Supabase required.</strong> This mode works without a database. It does <strong>not</strong> update your friend's phone automatically: send each new update, and your friend imports it. Only paired people with the private secret can open the encrypted update.
   </p>
  </section>
  {!pod&&<section className={panel}>
   <Title eyebrow="Get started" title="Create or join" description="Choose a display name. All pairing details stay on your phone."/>
   <label className={label+' mt-4'}>Your name<input aria-label="Offline Pod your name" required className={field} value={name} maxLength={42} placeholder="Your first name" onChange={e=>setName(e.target.value)}/></label>
   <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={make}>
    <label className={label+' min-w-[150px] flex-1'}>Pod name<input className={field} aria-label="Offline Pod name" value={podName} maxLength={42} onChange={e=>setPodName(e.target.value)}/></label>
    <button className={primary} type="submit" disabled={!name.trim()||busy}>Create free Pod</button>
   </form>
   <div className="mt-5 border-t border-card-line pt-4">
    <p className="text-sm font-extrabold">Have an invitation from your friend?</p>
    <form onSubmit={join}>
     <label className={label+' mt-3'}>Paste JACKED invitation<textarea aria-label="Offline Pod invitation" required className={textarea} value={input} onChange={e=>setInput(e.target.value)} placeholder="JACKED-INVITE-1:…"/></label>
     <div className="mt-3 flex flex-wrap gap-2"><button type="submit" className={primary} disabled={busy||!name.trim()||!input.trim()}>Join from invitation</button><button type="button" className={secondary} onClick={()=>void doPaste(setInput)}>Paste from clipboard</button></div>
    </form>
   </div>
  </section>}
  {pod&&<section className={panel}>
   <div className="flex flex-wrap justify-between items-start gap-3">
    <div><p className="text-xs font-bold uppercase tracking-[.1em] text-accent-text">{pod.role==='owner'?'Created by you':'Friend invitation'}</p><h3 className="mt-1 text-lg font-extrabold">{pod.podName}</h3><p className="mt-1 text-sm text-secondary">{pod.name} · {pod.phase==='paired'?'Paired with '+pod.friendName:pod.phase==='pending'?'Waiting for approval':'Waiting for your friend'}</p></div>
    <span className={'rounded-full px-3 py-1.5 text-xs font-bold '+(pod.phase==='paired'?'bg-[#203c2a] text-[#b3f4c9]':'bg-[#372a19] text-[#e4c597]')}>{pod.phase==='paired'?'Paired':'Invite pending'}</span>
   </div>
   {pod.phase==='inviting'&&<div className="mt-4 space-y-4">
    <div><p className="text-sm font-extrabold">Step 1 · Invite your friend</p><p className={info}>Send this invitation in WhatsApp, Messages or another private chat. The invite expires after 48 hours.</p>
     {invite?<><textarea readOnly aria-label="Offline invitation code" className={textarea} value={invite}/><div className="mt-2 flex flex-wrap gap-2">
       <button className={primary} onClick={()=>void task(()=>doShare(invite,'JACKED private friend invitation'))}>Share invitation</button>
       <button className={secondary} onClick={()=>void task(()=>doCopy(invite))}>Copy invitation</button></div></>:<p className={alertStyle}>Invitation expired. Start a new Pod to invite someone.</p>}
    </div>
    <div className="border-t border-card-line pt-4"><p className="text-sm font-extrabold">Step 2 · Review their join request</p><p className={info}>Your friend will send a request message back. Paste it here and approve it.</p>
     <form onSubmit={review}><label className={label+' mt-3'}>Friend's join request<textarea required aria-label="Offline join request" className={textarea} value={requestText} onChange={e=>setRequestText(e.target.value)} placeholder="JACKED-REQUEST-1:…"/></label>
      <div className="mt-3 flex flex-wrap gap-2"><button className={secondary} disabled={busy} type="submit">Review request</button><button className={secondary} type="button" onClick={()=>void doPaste(setRequestText)}>Paste</button></div></form>
     {pod.pendingFriend&&<div className="mt-3 rounded-lg border border-[#784355] bg-[#2b1b26] p-3">
      <p className="text-sm font-bold">Request from {pod.pendingFriend.name}</p><p className={info}>Approve only if you recognize this person.</p>
      <button className={primary+' mt-3'} onClick={approve} disabled={busy}>Approve friend</button>
     </div>}
    </div>
   </div>}
   {pod.phase==='pending'&&<div className="mt-4 space-y-4">
    <p className="text-sm font-extrabold">Step 2 · Send your join request</p><p className={info}>Your friend must check and approve it. They will send a separate approval message.</p>
    <textarea readOnly className={textarea} aria-label="Offline join request code" value={pod.lastRequest||''}/>
    <div className="flex flex-wrap gap-2"><button className={primary} onClick={()=>void task(()=>doShare(pod.lastRequest||'','JACKED join request'))}>Share join request</button><button className={secondary} onClick={()=>void task(()=>doCopy(pod.lastRequest||''))}>Copy</button></div>
    <form onSubmit={accept} className="border-t border-card-line pt-4">
     <label className={label}>Step 3 · Paste the approval message<textarea required aria-label="Offline approval code" className={textarea} value={approvalText} onChange={e=>setApprovalText(e.target.value)} placeholder="JACKED-APPROVE-1:…"/></label>
     <div className="mt-3 flex flex-wrap gap-2"><button type="submit" className={primary} disabled={busy}>Confirm approval</button><button type="button" className={secondary} onClick={()=>void doPaste(setApprovalText)}>Paste</button></div>
    </form>
   </div>}
   {pod.phase==='paired'&&<div className="mt-4 space-y-4">
    {pod.role==='owner'&&pod.lastApproved&&<div className="rounded-xl border border-card-line bg-elevated p-3">
     <p className="text-sm font-extrabold">Send final approval to {pod.friendName}</p><p className={info}>Their phone cannot pair until it receives this message.</p>
     <div className="mt-2 flex flex-wrap gap-2"><button className={secondary} onClick={()=>void task(()=>doShare(pod.lastApproved||'','JACKED Pod approval'))}>Share approval</button><button className={secondary} onClick={()=>void task(()=>doCopy(pod.lastApproved||''))}>Copy approval</button></div>
    </div>}
    <div className="border-t border-card-line pt-4">
     <p className="text-sm font-extrabold">Your private sharing permissions</p><p className={info}>Off by default. Only checked categories are placed in the encrypted update you choose to send.</p>
     <div className="mt-2 divide-y divide-card-line">{tracking.map(x=><label className="flex cursor-pointer items-center justify-between gap-3 py-3" key={x.id}>
      <span className="min-w-0"><span className="block text-sm font-bold">{x.name}</span><span className={info}>{x.detail}</span></span>
      <input type="checkbox" aria-label={'Offline share '+x.name} checked={pod.flags[x.id]} onChange={e=>changeFlag(x.id,e.target.checked)} className="size-5 shrink-0 accent-[#ff304e]"/>
     </label>)}</div>
     <button type="button" className={primary+' mt-3'} disabled={busy||!Object.values(pod.flags).some(Boolean)} onClick={sendUpdate}>Generate encrypted update</button>
     {latestCode&&<div className="mt-3"><p className={info}>Send this message to your friend. They must import it into JACKED.</p>
      <textarea readOnly aria-label="Encrypted progress code" className={textarea} value={latestCode}/>
      <div className="mt-2 flex flex-wrap gap-2"><button className={primary} onClick={()=>void task(()=>doShare(latestCode,'JACKED progress update'))}>Send progress update</button><button className={secondary} onClick={()=>void task(()=>doCopy(latestCode))}>Copy update</button></div>
     </div>}
    </div>
    <form className="border-t border-card-line pt-4" onSubmit={receive}>
     <p className="text-sm font-extrabold">Receive an update from {pod.friendName}</p><p className={info}>Paste a JACKED-UPDATE message and import it. Nothing is read from your phone without your action.</p>
     <label className={label+' mt-2'}>Friend's progress message<textarea required aria-label="Encrypted friend update" className={textarea} value={updateText} onChange={e=>setUpdateText(e.target.value)} placeholder="JACKED-UPDATE-1:…"/></label>
     <div className="mt-3 flex flex-wrap gap-2"><button type="submit" className={primary} disabled={busy}>Import friend's update</button><button type="button" className={secondary} onClick={()=>void doPaste(setUpdateText)}>Paste</button></div>
    </form>
   </div>}
   <div className="mt-4 flex flex-wrap gap-2">
    {pod.phase==='paired'&&<button type="button" className={secondary} onClick={makeRevoke}>Create disconnect message</button>}
    <button type="button" className={secondary} onClick={forget}>Forget local Pod</button>
   </div>
   {disconnectCode&&<div className="mt-3 rounded-xl border border-[#733345] bg-[#311822] p-3">
    <p className="text-sm font-bold">Revoke pairing on your friend's phone</p><p className={info}>Send this message. Your friend must import it for their local copy to be deleted. Already saved messages cannot be recalled.</p>
    <button type="button" className={primary+' mt-3'} onClick={()=>void task(()=>doShare(disconnectCode,'JACKED disconnect message'))}>Send disconnect message</button>
   </div>}
  </section>}
  {pod?.phase==='paired'&&<section className={panel}>
   <Title eyebrow="Your accountability view" title="Shared Progress" description="Your current selected stats, alongside the last encrypted update your friend sent you. These values are never uploaded by JACKED."/>
   <div className="mt-4 grid gap-3 sm:grid-cols-2">
    <div className="min-w-0 rounded-xl border border-card-line bg-elevated p-3">
     <p className="text-sm font-extrabold text-accent-text">You</p>
     {myMetrics.length?myMetrics.map(m=><MetricCard key={m.name} name={m.name} value={m.value} detail={m.description}/>):<p className={info+' mt-2'}>Select metrics above to see what you'll share.</p>}
    </div>
    <div className="min-w-0 rounded-xl border border-card-line bg-elevated p-3">
     <p className="text-sm font-extrabold text-accent-text">{pod.friendName||'Your friend'}</p>
     {pod.friendUpdate?<p className={info+' mt-1'}>Received {new Date(pod.friendUpdate.sent).toLocaleString()}</p>:null}
     {friendMetrics.length?friendMetrics.map(m=><MetricCard key={m.name} name={m.name} value={m.value} detail={m.description}/>):<p className={info+' mt-2'}>No friend update imported yet.</p>}
    </div>
   </div>
   <div className="mt-3 rounded-xl border border-[#763146] bg-[#28151f] p-4">
    <p className="text-xs font-bold uppercase tracking-[.1em] text-[#ffa4b7]">Shared consistency streak</p>
    <p className="mt-1 text-3xl font-extrabold">{streak===null?'—':streak} <span className="text-base text-secondary">days</span></p>
    <p className={info}>Counts consecutive dates both members logged an activity that they chose to share. Not calculated until both have exchanged relevant updates.</p>
   </div>
  </section>}
  {status&&<p role="status" className={successStyle}>{status}</p>}
  {error&&<p role="alert" className={alertStyle}>{error}</p>}
  <section className={panel}>
   <button type="button" className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm font-bold" aria-expanded={showDetails} onClick={()=>setShowDetails(v=>!v)}>
    How the free Pod works <span aria-hidden="true">{showDetails?'−':'+'}</span>
   </button>
   {showDetails&&<div className="mt-2 space-y-2 text-sm leading-6 text-secondary">
    <p>No account, internet server or paid subscription is required for JACKED itself. You can exchange messages by Bluetooth sharing, chat or another app; sending over mobile internet may use your carrier data.</p>
    <p>First, send an invite. Your friend replies with a join request. You approve and send the approval message. Each person chooses metrics and sends an encrypted update when they want.</p>
    <p>AES-GCM protects update contents from anyone without the paired secret. Pairing is intended for trusted friends using a private chat; invitation and approval texts must never be posted publicly.</p>
    <p>Updates do not transfer automatically, and you must import received messages. To receive automatic updates over the internet when phones are apart, some hosted relay/database service is still needed.</p>
   </div>}
  </section>
 </div>
}
