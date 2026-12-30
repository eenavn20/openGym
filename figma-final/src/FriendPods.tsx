import {useCallback,useEffect,useMemo,useRef,useState,type FormEvent} from 'react'
import {type SupabaseClient,type User} from '@supabase/supabase-js'
import {getPodClient} from './pods-client'
import {type BaseEntry,panel,primary,secondary,field,label} from './ExtraFeatures'
import {type Data,dayOf} from './extra-data'
import {
 type PodData,type PodListItem,type PodFlags,type PodCloudConfig,
 emptyFlags,getCloudConfig,saveCloudConfig,normalizeConfig,
 savedConsent,saveConsent,clearConsent,buildPodMetrics,togetherStreak,safeMetricsLabel
} from './pods-data'

function errorOf(error:unknown){return error instanceof Error?error.message:String(error)}
function withTimeoutCopy(text:string):Promise<void>{
 return navigator.clipboard?.writeText(text)??Promise.reject(new Error('Clipboard is unavailable'))
}
const tiny='text-xs leading-5 text-secondary'
const fail='rounded-lg border border-[#913951] bg-[#331822] p-3 text-sm text-[#ffbad0]'
const okay='rounded-lg border border-[#2f6550] bg-[#193326] p-3 text-sm text-[#b6efcf]'
const projectSetup='https://supabase.com/dashboard/projects'
const inviteHelp='https://supabase.com/docs/guides/auth/auth-email-passwordless'

export function FriendPods({data,entries}:{data:Data;entries:BaseEntry[]}){
 const [config,setConfig]=useState<PodCloudConfig|null>(getCloudConfig)
 const [url,setUrl]=useState(config?.url||'')
 const [key,setKey]=useState(config?.key||'')
 const client=useMemo<SupabaseClient|null>(()=>config?getPodClient(config):null,[config])
 const [user,setUser]=useState<User|null>(null)
 const [email,setEmail]=useState('')
 const [token,setToken]=useState('')
 const [otpSent,setOtpSent]=useState(false)
 const [displayName,setDisplayName]=useState('')
 const [podName,setPodName]=useState('My Progress Pod')
 const [joinCode,setJoinCode]=useState('')
 const [invite,setInvite]=useState('')
 const [pods,setPods]=useState<PodListItem[]>([])
 const [selected,setSelected]=useState('')
 const [dashboard,setDashboard]=useState<PodData|null>(null)
 const [flags,setFlags]=useState<PodFlags>({...emptyFlags})
 const [busy,setBusy]=useState(false)
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [status,setStatus]=useState('')
 const [privacyReady,setPrivacyReady]=useState(false)
 const [showConfig,setShowConfig]=useState(false)
 const lock=useRef(false)
 const isOwner=Boolean(user&&dashboard&&dashboard.ownerId===user.id)
 const me=dashboard?.progress?.find(r=>r.userId===user?.id)
 const friend=dashboard?.members?.find(m=>m.userId!==user?.id)
 const theirs=dashboard?.progress?.find(r=>r.userId===friend?.userId)
 const mine=dashboard?.progress?.find(r=>r.userId===user?.id)
 const streak=mine&&theirs?togetherStreak(mine.payload,theirs.payload):null
 const active=dashboard?.myStatus==='active'
 // Owner consent must also be tied to the specific approved friend. Replacing a
 // friend never silently shares the previous friend's data with a new member.
 const ownJoinedAt=dashboard?.members?.find(m=>m.userId===user?.id)?.joinedAt||''
 const approvedPeer=dashboard?.members?.find(m=>m.userId!==user?.id&&m.status==='active')
 const membershipStamp=ownJoinedAt
  ?ownJoinedAt+'|peer:'+(approvedPeer?approvedPeer.userId+':'+approvedPeer.joinedAt:'none')
  :''
 const shareDirty=Boolean(me&&Object.keys(emptyFlags).some(k=>me.flags?.[k as keyof PodFlags]!==flags[k as keyof PodFlags]))

 useEffect(()=>{
  if(!client){setUser(null);return}
  let mounted=true
  void client.auth.getUser().then(({data,error})=>{if(mounted){setUser(error?null:data.user)}})
  const {data:sub}=client.auth.onAuthStateChange((_event,session)=>{if(mounted){setUser(session?.user||null)}})
  return()=>{mounted=false;sub.subscription.unsubscribe()}
 },[client])

 const refresh=useCallback(async(targetId?:string)=>{
  if(!client||!user||lock.current||document.visibilityState==='hidden')return
  lock.current=true;setLoading(true)
  try{
   const {data:items,error:listError}=await client.rpc('jacked_list_pods')
   if(listError)throw listError
   const arr=Array.isArray(items)?items as PodListItem[]:[]
   setPods(arr)
   const id=arr.find(x=>x.id===(targetId||selected))?.id||arr[0]?.id||''
   if(id!==selected)setSelected(id)
   if(id){
    const {data:dash,error:dashError}=await client.rpc('jacked_pod_dashboard',{p_pod_id:id})
    if(dashError)throw dashError
    setDashboard(dash as PodData)
   }else setDashboard(null)
  }catch(e){setError('Cloud refresh failed: '+errorOf(e))}
  finally{lock.current=false;setLoading(false)}
 },[client,user,selected])
 useEffect(()=>{
  if(!client||!user)return
  void refresh()
  const timer=window.setInterval(()=>{void refresh()},15000)
  const focus=()=>{void refresh()}
  document.addEventListener('visibilitychange',focus);window.addEventListener('focus',focus)
  return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',focus);window.removeEventListener('focus',focus)}
 },[client,user,refresh])

 useEffect(()=>{
  if(!user||!dashboard){setPrivacyReady(false);setFlags({...emptyFlags});return}
  const saved=savedConsent(user.id,dashboard.id,membershipStamp)
  setFlags(saved.flags)
  setPrivacyReady(true)
 },[user?.id,dashboard?.id,membershipStamp])

 // Explicit sharing consent is remembered per account/pod. App activity remains offline-first.
 // When a sharing user reopens the Pod after logging, publish the latest selected metrics.
 useEffect(()=>{
  if(!client||!user||!dashboard||dashboard.myStatus!=='active'||!privacyReady||!membershipStamp)return
  const state=savedConsent(user.id,dashboard.id,membershipStamp)
  if(!state.active)return
  void client.rpc('jacked_publish_progress',{
    p_pod_id:dashboard.id,p_flags:state.flags,
    p_payload:buildPodMetrics(data,entries,state.flags),
    p_scope:{myJoinedAt:ownJoinedAt,peerId:approvedPeer?.userId||null,peerJoinedAt:approvedPeer?.joinedAt||null}
  }).then(({error})=>{if(error)setError('Automatic sync failed: '+error.message)})
 },[client,user?.id,dashboard?.id,dashboard?.myStatus,privacyReady,membershipStamp,data,entries])

 const action=async(work:()=>Promise<void>)=>{
  if(busy)return
  setBusy(true);setError('');setStatus('')
  try{await work()}catch(e){setError(errorOf(e))}
  finally{setBusy(false)}
 }
 const requestOtp=(e:FormEvent)=>{e.preventDefault();if(!client)return;void action(async()=>{
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))throw Error('Enter a valid email')
  const {error}=await client.auth.signInWithOtp({email:email.trim().toLowerCase(),options:{shouldCreateUser:true}})
  if(error)throw error
  setOtpSent(true);setStatus('Check your inbox for the 6-digit sign-in code. It may arrive in spam.')
 })}
 const verifyOtp=(e:FormEvent)=>{e.preventDefault();if(!client)return;void action(async()=>{
  const {data,error}=await client.auth.verifyOtp({email:email.trim().toLowerCase(),token:token.trim(),type:'email'})
  if(error)throw error
  if(!data.user)throw Error('Sign-in did not return a user')
  setUser(data.user);setToken('');setStatus('Signed in securely. You can create or join a private Pod.')
 })}
 const saveProject=(e:FormEvent)=>{e.preventDefault();void action(async()=>{
  const parsed=normalizeConfig(url,key)
  saveCloudConfig(parsed);setConfig(parsed);setShowConfig(false)
  setStatus('Cloud project saved on this device. Sign in to enable Friend Pods.')
 })}
 const resetProject=()=>{void action(async()=>{
  if(client&&user){const {error}=await client.auth.signOut();if(error)throw error}
  saveCloudConfig(null);setConfig(null);setUser(null);setPods([]);setSelected('');setDashboard(null)
  setStatus('Cloud connection removed from this device. Existing offline records are unaffected.')
 })}
 const setName=(e:FormEvent)=>{e.preventDefault();if(!client)return;void action(async()=>{
  const {error}=await client.rpc('jacked_set_display_name',{p_name:displayName.trim()})
  if(error)throw error
  setStatus('Your Pod display name was saved.');await refresh()
 })}
 const createPod=(e:FormEvent)=>{e.preventDefault();if(!client)return;void action(async()=>{
  const {data:id,error}=await client.rpc('jacked_create_pod',{p_name:podName.trim()})
  if(error)throw error
  setSelected(String(id));setInvite('')
  setStatus('Private Pod created. Generate an invitation code when ready.');await refresh(String(id))
 })}
 const join=(e:FormEvent)=>{e.preventDefault();if(!client)return;void action(async()=>{
  const {data:id,error}=await client.rpc('jacked_join_pod',{p_code:joinCode.replace(/[\s-]/g,'').toUpperCase()})
  if(error)throw error
  setSelected(String(id));setJoinCode('')
  setStatus('Join request sent. The Pod owner must accept before progress is shared.');await refresh(String(id))
 })}
 const createInvite=()=>{if(!client||!dashboard)return;void action(async()=>{
  const {data:code,error}=await client.rpc('jacked_create_invite',{p_pod_id:dashboard.id})
  if(error)throw error
  setInvite(String(code));setStatus('Invite created. Share it privately; it expires in 48 hours and works once.')
 })}
 const respond=(id:string,yes:boolean)=>{if(!client||!dashboard)return;void action(async()=>{
  const {error}=await client.rpc('jacked_respond_to_request',{p_pod_id:dashboard.id,p_friend_id:id,p_approve:yes})
  if(error)throw error
  setStatus(yes?'Request approved. Each member must still choose whether to share data.':'Request declined. No progress was shared.')
  await refresh()
 })}
 const sync=()=>{if(!client||!user||!dashboard)return;void action(async()=>{
  if(dashboard.myStatus!=='active'||!membershipStamp)throw Error('Wait for the Pod owner to approve your request')
  if(!Object.values(flags).some(Boolean))throw Error('Choose at least one metric to share')
  const {error}=await client.rpc('jacked_publish_progress',{
   p_pod_id:dashboard.id,p_flags:flags,p_payload:buildPodMetrics(data,entries,flags),
   p_scope:{myJoinedAt:ownJoinedAt,peerId:approvedPeer?.userId||null,peerJoinedAt:approvedPeer?.joinedAt||null}
  })
  if(error)throw error
  saveConsent(user.id,dashboard.id,membershipStamp,{flags,active:true})
  setStatus('Sharing updated. Only the checked categories are visible to your accepted Pod friend.')
  await refresh()
 })}
 const stop=()=>{if(!client||!user||!dashboard)return;void action(async()=>{
  const {error}=await client.rpc('jacked_withdraw_progress',{p_pod_id:dashboard.id})
  if(error)throw error
  clearConsent(user.id,dashboard.id,membershipStamp);setFlags({...emptyFlags})
  setStatus('Your shared cloud progress has been deleted. Local records are unchanged.')
  await refresh()
 })}
 const leave=()=>{if(!client||!user||!dashboard)return
  const pod=dashboard
  if(!window.confirm(isOwner?'Close this Pod and revoke all members’ cloud access?':'Leave this Pod and delete your cloud progress?'))return
  void action(async()=>{
   const {error}=await client.rpc('jacked_leave_or_close_pod',{p_pod_id:pod.id})
   if(error)throw error
   clearConsent(user.id,pod.id,membershipStamp);setSelected('');setDashboard(null);setInvite('')
   setStatus(isOwner?'Pod closed. Cloud progress and invitations deleted.':'Left Pod. Your cloud progress was deleted.')
   await refresh()
  })
 }
 const removeFriend=()=>{if(!client||!dashboard||!friend)return
  if(!window.confirm('Remove your friend from this Pod and delete their cloud progress?'))return
  void action(async()=>{
   const {error}=await client.rpc('jacked_remove_friend',{p_pod_id:dashboard.id,p_friend_id:friend.userId})
   if(error)throw error
   setStatus('Friend removed. Their cloud data and access for this Pod were deleted.');await refresh()
  })
 }
 const signout=()=>{if(!client)return;void action(async()=>{
  const {error}=await client.auth.signOut();if(error)throw error
  setUser(null);setPods([]);setDashboard(null);setStatus('Signed out. Your offline tracking data stays on this device.')
 })}
 const copyInvite=()=>{void action(async()=>{
  await withTimeoutCopy(invite);setStatus('Invite code copied. Share it privately with your friend.')
 })}
 return <section className="max-w-3xl space-y-4" aria-label="Live friend pods">
  <div className={panel}>
   <div className="flex flex-wrap items-center justify-between gap-3">
    <div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-accent-text">Friend accountability</p><h2 className="mt-2 text-2xl font-extrabold">Friend Pods</h2></div>
    <span className="rounded-full border border-[#663041] bg-[#2b1721] px-3 py-1.5 text-xs font-semibold text-[#ffabbc]">Opt-in live sharing</span>
   </div>
   <p className="mt-2 text-sm leading-6 text-secondary">Create a private Pod, invite one friend, approve their request and choose what they can see. Updates refresh roughly every 15 seconds while this screen is open.</p>
  </div>
  {!config&&<section className={panel} aria-label="Cloud setup">
   <h3 className="text-lg font-extrabold">Connect your private cloud</h3>
   <p className="mt-2 text-sm text-secondary">Live Pods need a Supabase account and a database. Your other JACKED features continue working offline. The public project URL and publishable key can be entered below after running the provided database setup.</p>
   <form onSubmit={saveProject} className="mt-4 space-y-3">
    <label className={label}>Supabase Project URL<input className={field} type="url" aria-label="Supabase Project URL" value={url} placeholder="https://your-project.supabase.co" onChange={e=>setUrl(e.target.value)} required/></label>
    <label className={label}>Public publishable / anon key<input className={field} type="text" aria-label="Public publishable key" value={key} placeholder="sb_publishable_..." onChange={e=>setKey(e.target.value)} required/></label>
    <button type="submit" className={primary} disabled={busy}>Connect Supabase</button>
   </form>
   <p className="mt-3 text-xs leading-5 text-secondary">Never paste a service-role key or database password. <a className="underline text-accent-text" href={projectSetup} target="_blank" rel="noreferrer">Open Supabase</a> · <a className="underline text-accent-text" href={inviteHelp} target="_blank" rel="noreferrer">Email OTP setup guide</a></p>
  </section>}
  {config&&!user&&<section className={panel}>
   <div className="flex flex-wrap justify-between items-center gap-2"><h3 className="text-lg font-extrabold">Sign in to Friend Pods</h3><button type="button" className={secondary} onClick={()=>setShowConfig(x=>!x)}>Change cloud</button></div>
   {showConfig&&<button className={secondary+' mt-3'} type="button" onClick={()=>void resetProject()}>Disconnect this cloud project</button>}
   <p className="mt-2 text-sm text-secondary">Use your email and a one-time code. No JACKED password is required.</p>
   <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={requestOtp}>
    <label className={label+' flex-1 min-w-[185px]'}>Email address<input className={field} type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
    <button type="submit" className={primary} disabled={busy}>Email sign-in code</button>
   </form>
   {otpSent&&<form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={verifyOtp}>
    <label className={label+' flex-1 min-w-[130px]'}>6-digit email code<input aria-label="6-digit email code" className={field} autoComplete="one-time-code" inputMode="numeric" maxLength={8} value={token} onChange={e=>setToken(e.target.value)} required/></label>
    <button type="submit" className={primary} disabled={busy}>Verify & sign in</button>
   </form>}
   <p className="mt-3 text-xs text-secondary">If you receive a link instead of a code, change your Supabase Magic Link email template to show <code className="text-ink">{'{{ .Token }}'}</code> and resend the email.</p>
  </section>}
  {config&&user&&<div className="space-y-4">
   <section className={panel}>
    <div className="flex flex-wrap justify-between gap-2 items-center"><div><p className={tiny}>Signed in securely</p><p className="mt-1 break-all text-sm font-semibold">{user.email||'Email account'}</p></div><button className={secondary} type="button" onClick={()=>void signout()} disabled={busy}>Sign out</button></div>
    <form onSubmit={setName} className="mt-4 flex flex-wrap items-end gap-2">
     <label className={label+' flex-1 min-w-[150px]'}>Your Pod display name<input className={field} maxLength={42} required value={displayName} onChange={e=>setDisplayName(e.target.value)}/></label>
     <button className={secondary} type="submit" disabled={busy}>Save name</button>
    </form>
   </section>
   <section className={panel}>
    <h3 className="text-lg font-extrabold">Create or join a Pod</h3>
    <form onSubmit={createPod} className="mt-4 flex flex-wrap gap-2 items-end">
     <label className={label+' flex-1 min-w-[175px]'}>Pod name<input className={field} required maxLength={64} value={podName} onChange={e=>setPodName(e.target.value)}/></label>
     <button type="submit" className={primary} disabled={busy}>Create Pod</button>
    </form>
    <form onSubmit={join} className="mt-3 flex flex-wrap gap-2 items-end">
     <label className={label+' flex-1 min-w-[175px]'}>Friend's invite code<input className={field} required maxLength={20} autoCapitalize="characters" autoComplete="off" aria-label="Friend's invite code" placeholder="16-character code" value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase())}/></label>
     <button type="submit" className={secondary} disabled={busy}>Request to join</button>
    </form>
    {pods.length>1&&<label className={label+' mt-4'}>Choose Pod<select className={field} value={selected} onChange={e=>{setSelected(e.target.value);setInvite('')}}>{pods.map(p=><option key={p.id} value={p.id}>{p.name} — {p.myStatus}</option>)}</select></label>}
   </section>
   {dashboard&&<section className={panel} aria-label="Pod dashboard">
    <div className="flex flex-wrap items-center justify-between gap-2">
     <div><p className="text-xs font-extrabold uppercase tracking-[.12em] text-accent-text">Your private Pod</p><h3 className="mt-1 text-xl font-extrabold">{dashboard.name}</h3></div>
     <span className={'rounded-full px-3 py-1.5 text-xs font-bold '+(active?'bg-[#1b3b2a] text-[#a9eac4]':'bg-[#3c2815] text-[#f0bf8c]')}>{active?'Member approved':'Waiting for approval'}</span>
    </div>
    {dashboard.myStatus==='pending'&&<p className="mt-3 text-sm text-secondary">Your request is pending. No progress is visible to either person until the Pod owner approves.</p>}
    {isOwner&&!friend&&<div className="mt-4 rounded-xl border border-card-line bg-elevated p-3">
     <p className="text-sm font-bold">Invite your friend privately</p><p className="mt-1 text-xs text-secondary">Codes are single-use, last 48 hours and are invalidated if regenerated.</p>
     <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={createInvite} className={primary} disabled={busy}>Generate invite code</button>{invite&&<button type="button" className={secondary} onClick={copyInvite}>Copy invite</button>}</div>
     {invite&&<p className="mt-3 break-all rounded-lg border border-[#703247] bg-[#311c28] p-3 text-center font-mono text-lg tracking-[.13em] text-[#ffb2c4]" aria-label="Private invite code">{invite}</p>}
    </div>}
    {friend?.status==='pending'&&isOwner&&<div className="mt-4 rounded-xl border border-[#8c5439] bg-[#31231a] p-4">
     <p className="font-bold">New join request</p><p className="mt-1 text-sm text-secondary">{friend.name} wants to join. No metrics are shared until you approve.</p>
     <div className="mt-3 flex gap-2"><button className={primary} disabled={busy} onClick={()=>respond(friend.userId,true)}>Approve friend</button><button className={secondary} disabled={busy} onClick={()=>respond(friend.userId,false)}>Decline</button></div>
    </div>}
    {active&&<div className="mt-4 space-y-3">
     <div className="flex flex-wrap justify-between items-center gap-2"><h4 className="font-extrabold">Shared progress</h4><button className={secondary} type="button" disabled={loading} onClick={()=>void refresh()}>{loading?'Refreshing…':'Refresh'}</button></div>
     {friend?.status!=='active'?<p className="rounded-lg bg-elevated p-3 text-sm text-secondary">Invite a friend to compare progress together.</p>:<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {[
       {id:user.id,name:'You',record:mine},
       {id:friend.userId,name:friend.name,record:theirs}
      ].map(v=><div className="min-w-0 rounded-xl border border-card-line bg-elevated p-4" key={v.id}>
       <p className="text-xs font-bold uppercase tracking-[.08em] text-accent-text">{v.name}</p>
       {!v.record?<p className="mt-3 text-sm text-secondary">Not sharing progress yet</p>:<>
        <p className="mt-2 text-xs text-secondary">Updated {new Date(v.record.updatedAt).toLocaleString()}</p>
        {safeMetricsLabel(v.record.payload).map(m=><div key={m.name} className="mt-3 border-t border-card-line pt-2"><p className="text-xs text-secondary">{m.name}</p><p className="mt-1 text-lg font-extrabold">{m.value}</p><p className="text-xs text-muted">{m.description}</p></div>)}
        {!safeMetricsLabel(v.record.payload).length&&<p className="mt-2 text-sm text-secondary">No categories selected</p>}
       </>}
      </div>)}
     </div>}
     {friend?.status==='active'&&<div className="rounded-xl border border-[#733248] bg-[#261723] p-4">
      <p className="text-xs font-bold uppercase tracking-[.12em] text-[#ff9db2]">Shared consistency streak</p>
      <p className="mt-1 text-3xl font-extrabold">{streak===null?'—':streak} <span className="text-base font-medium text-secondary">days</span></p>
      <p className="mt-1 text-xs text-secondary">{streak===null?'Both members need to share their workout or habit activity days first.':'Consecutive days both members logged a workout or completed at least one active habit, based on shared activity only.'}</p>
     </div>}
    </div>}
    <div className="mt-4 flex flex-wrap gap-2">
     {isOwner&&friend?.status==='active'&&<button className={secondary} disabled={busy} type="button" onClick={removeFriend}>Remove friend & revoke access</button>}
     <button className={secondary} type="button" disabled={busy} onClick={leave}>{isOwner?'Close Pod':'Leave Pod'}</button>
    </div>
   </section>}
   {dashboard?.myStatus==='active'&&<section className={panel} aria-label="Live sharing permissions">
    <h3 className="text-lg font-extrabold">Your sharing permissions</h3>
    <p className="mt-1 text-sm text-secondary">Nothing is uploaded until you explicitly start sharing. Only your accepted Pod friend can see the selected metrics. Sensitive measurements are off by default.</p>
    <div className="mt-4 divide-y divide-card-line">
     {([
      {key:'gym',name:'Workouts and shared activity days',desc:'Sessions, sets and dates'},
      {key:'habits',name:'Habit consistency',desc:'Counts and days with any completed habit'},
      {key:'weight',name:'Body weight',desc:'Latest weight and date · sensitive'},
      {key:'goals',name:'Milestone counts',desc:'Completed vs total goals'},
      {key:'nutrition',name:'Meal summaries',desc:'Meals, protein and calorie totals'},
     ] as const).map(item=><label key={item.key} className="flex cursor-pointer items-center justify-between gap-3 py-3">
      <span className="min-w-0"><span className="block text-sm font-bold">{item.name}</span><span className="block text-xs text-secondary">{item.desc}</span></span>
      <input type="checkbox" aria-label={'Pod share '+item.name} className="size-5 shrink-0 accent-[#ff304e]" checked={flags[item.key]} onChange={e=>setFlags(p=>({...p,[item.key]:e.target.checked}))}/>
     </label>)}
    </div>
    {shareDirty&&<p role="alert" className="mt-3 text-sm text-[#ffbcaa]">Unsaved permission changes. Previously shared metrics remain visible to your friend until you select Update sharing. Use Stop sharing to remove the cloud copy immediately.</p>}
    <div className="mt-4 flex flex-wrap gap-2"><button className={primary} disabled={busy||!Object.values(flags).some(Boolean)} onClick={sync}>{mine?'Update sharing':'Start sharing selected progress'}</button>
      <button className={secondary} disabled={busy} onClick={stop}>Stop sharing & delete cloud copy</button>
    </div>
    <p className="mt-3 text-xs leading-5 text-secondary">Only approved members can read a shared snapshot. Updates publish when this screen opens after logging, or when you tap Update sharing. When online, the dashboard refreshes every ~15 seconds. This is not an always-on background service.</p>
   </section>}
  </div>}
  {error&&<p role="alert" className={fail}>{error}</p>}
  {status&&<p role="status" className={okay}>{status}</p>}
  {config&&<p className={tiny}>Connected to {config.url}. <button type="button" onClick={()=>setShowConfig(v=>!v)} className="underline text-accent-text">Cloud settings</button>{showConfig&&user&&<span> · <button type="button" className="underline text-accent-text" onClick={()=>void resetProject()}>Disconnect account and cloud settings</button></span>}</p>}
  <p className={tiny}>Optional cloud feature. No finance records, physique photos, chat history, sleep measurements, device IDs or full health data are sent to Pods. You can keep using JACKED offline without signing in.</p>
 </section>
}
