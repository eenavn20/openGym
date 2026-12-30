import { useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { decodeCultFrame, StableScaleReading } from './scale-protocol'

type Entry = { id: string; kind: 'weight'|'diet'|'gym'|'water'; date: string; value: number; name?: string }
type WeightImport = (kg:number, source:string, id:string, timestamp:number)=>void
type Props = { entries: Entry[]; water:number; calories:number; onWeightSync:WeightImport }
type HealthSpan = {s:number;e:number;a?:number}
type HealthVitals = {sleep?:HealthSpan[];steps?:{d:string;n:number}[];rhr?:{t:number;v:number}[];hrv?:{t:number;v:number}[]}
type HealthStatus = {status:string;read?:{vitals?:boolean;weight?:boolean};available?:unknown}
type HealthRecord = {kg:number;t:number;id:string;origin:string;clientId?:string}
type BluetoothDevice = {id:string;name:string;rssi:number}
type Reading = {kg:number;impedance:number|null;bpm:number|null}
type Listener = {remove:()=>Promise<void>}
interface HealthBridge {
  status():Promise<HealthStatus>
  requestPermissions(opts:{read:string[];write:string[]}):Promise<unknown>
  readVitals(opts:{from:string}):Promise<HealthVitals>
  readWeights(opts:{since:number}):Promise<{records:HealthRecord[]}>
  openSettings():Promise<unknown>
}
interface ScaleBridge {
  scan():Promise<{started:boolean}>
  stopScan():Promise<void>
  connect(opts:{id:string}):Promise<void>
  disconnect():Promise<void>
  addListener(eventName:string,callback:(data:any)=>void):Promise<Listener>
}
const health:HealthBridge=registerPlugin<HealthBridge>('HealthConnect')
const cult:ScaleBridge=registerPlugin<ScaleBridge>('CultScale')
const isNative=()=>Capacitor.isNativePlatform()&&Capacitor.getPlatform()==='android'
const healthKey='grind-health-connect-opt-in-v1'
const manualKey='grind-manual-sleep-v1'
const todayKey=()=>localKey(new Date())
const localKey=(date:Date)=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
const yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return localKey(d)}
const box='rounded-[20px] border border-card-line bg-card p-4 sm:p-5'
const accent='rounded-[10px] bg-gradient-to-br from-brand-dark to-button-end px-4 py-2.5 text-sm font-extrabold text-white min-h-11 disabled:opacity-50'
const secondary='rounded-[10px] border border-line bg-surface px-3 py-2.5 text-sm font-semibold text-ink min-h-11 disabled:opacity-50'
const number=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:1})
const round=(n:number)=>Math.round(n)
function savedManualSleep():Record<string,number>{
  try {const json=JSON.parse(localStorage.getItem(manualKey)||'{}');return json&&typeof json==='object'?json:{} }catch{return {}}
}
export function lastNightHours(spans:HealthSpan[],date=new Date()):number|null {
  // Yesterday 12:00 to today 12:00. Subtract awake stages; do not mix nights.
  const finish=new Date(date);finish.setHours(12,0,0,0)
  const start=new Date(finish);start.setDate(start.getDate()-1)
  const overlap=(s:HealthSpan)=>Math.max(0,Math.min(s.e,finish.getTime())-Math.max(s.s,start.getTime()))
  const sessions=spans.filter(s=>s.a!==1&&Number.isFinite(s.s)&&Number.isFinite(s.e)).reduce((n,s)=>n+overlap(s),0)
  if(!sessions)return null
  const awake=spans.filter(s=>s.a===1&&Number.isFinite(s.s)&&Number.isFinite(s.e)).reduce((n,s)=>n+overlap(s),0)
  return Math.min(24,Math.max(0,(sessions-awake)/3600000))
}
function WellnessDetails({entries,steps,sleepHours,water,calories,healthReady}: {entries:Entry[];steps:number|null;sleepHours:number|null;water:number;calories:number;healthReady:boolean}){
  const weeklyGym=entries.filter(e=>e.kind==='gym'&&e.date>=localKey(new Date(Date.now()-6*86400000))).length
  const metrics=[
    {name:'Sleep',w:30,value:sleepHours===null?null:Math.min(100,round(sleepHours/8*100)),shown:sleepHours===null?'Not recorded':number(sleepHours)+' h'},
    {name:'Steps',w:25,value:steps===null?null:Math.min(100,round(steps/8000*100)),shown:steps===null?'Not connected':steps.toLocaleString('en-US')},
    {name:'Nutrition',w:20,value:entries.some(e=>e.kind==='diet'&&e.date===todayKey())?Math.min(100,round(calories/3500*100)):null,shown:calories?number(calories)+' kcal':'No meals logged'},
    {name:'Hydration',w:15,value:entries.some(e=>e.kind==='water'&&e.date===todayKey())?Math.min(100,round(water/3000*100)):null,shown:water?(water/1000).toFixed(2)+' L':'Not logged'},
    {name:'Consistency',w:10,value:weeklyGym>0?Math.min(100,round(weeklyGym/3*100)):null,shown:weeklyGym+' gym day'+(weeklyGym===1?'':'s')+' this week'},
  ]
  const available=metrics.filter(m=>m.value!==null)
  const valid=available.length>=3 && (sleepHours!==null||steps!==null)
  const score=valid?round(available.reduce((n,m)=>n+m.w*(m.value??0),0)/available.reduce((n,m)=>n+m.w,0)):null
  return <section className={box} aria-label="Wellness Index">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs font-extrabold tracking-[.14em] uppercase text-accent-text">Daily wellness</p><h2 className="mt-2 text-[22px] font-extrabold tracking-tight">Wellness Index</h2><p className="mt-1 text-sm text-secondary">Based on tracked habits, not a medical rating.</p></div>
      <div className="grid size-[88px] place-items-center rounded-full border-[8px] border-[#7f273f] bg-[#24151e]" aria-label={score===null?'Insufficient data':score+' out of 100'}>
        <div className="text-center"><strong className="text-[26px] font-extrabold">{score===null?'—':score}</strong><div className="text-[10px] text-secondary">/ 100</div></div>
      </div>
    </div>
    {score===null&&<p className="mt-3 rounded-lg bg-elevated px-3 py-2 text-sm text-secondary">Log at least 3 habits, including steps or sleep, to calculate your index.</p>}
    <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {metrics.map(m=><div key={m.name}>
        <div className="mb-1 flex justify-between gap-2 text-xs"><span className="font-bold text-ink">{m.name}</span><span className="text-secondary">{m.shown}</span></div>
        <div className="h-[6px] rounded-full bg-surface overflow-hidden"><div className="h-full rounded-full bg-brand transition-all" style={{width:(m.value??0)+'%'}}/></div>
      </div>)}
    </div>
    <p className="mt-4 text-xs leading-5 text-muted">Weights: Sleep 30%, Steps 25%, Nutrition 20%, Hydration 15%, Gym consistency 10%. Missing data is excluded; no penalties for rest days. Goals are editable in a future release.</p>
  </section>
}
export function WellnessOverview({entries,water,calories,onWeightSync}: Props){
  const [status,setStatus]=useState<'web'|'checking'|'available'|'unavailable'|'connected'|'error'>(isNative()?'checking':'web')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [healthVitals,setVitals]=useState<HealthVitals|null>(null)
  const [healthWeight,setHealthWeight]=useState<HealthRecord|null>(null)
  const [manualSleep,setManualSleep]=useState<Record<string,number>>(savedManualSleep)
  const [sleepInput,setSleepInput]=useState('')
  const mounted=useRef(true)
  const latestSleep=lastNightHours(healthVitals?.sleep||[])??(manualSleep[todayKey()]??null)
  const steps=healthVitals?.steps?.find(x=>x.d===todayKey())?.n??null
  const refresh=async(first=false)=>{
    if(!isNative())return
    try{
      const info=await health.status()
      if(!mounted.current)return
      setStatus(info.status==='available'?'available':'unavailable')
      if(info.status!=='available')return
      if(!first && localStorage.getItem(healthKey)!=='1')return
      const {read}=info
      if(!read?.vitals&&!read?.weight)return
      if(read?.vitals){const v=await health.readVitals({from:yesterday()});if(mounted.current)setVitals(v)}
      if(read?.weight){
        const {records}=await health.readWeights({since:Date.now()-30*86400000})
        const filtered=(records||[]).filter(r=>Number.isFinite(r.kg)&&r.kg>=10&&r.kg<=250&&r.t<=Date.now()+60000
          && !/ch\.duartesantos\.opengym/.test(r.origin||'')).sort((a,b)=>b.t-a.t)
        if(mounted.current)setHealthWeight(filtered[0]||null)
      }
      if(mounted.current)setStatus('connected')
    }catch(e){if(mounted.current){setError(String(e instanceof Error?e.message:e));setStatus('error')}}
  }
  useEffect(()=>{
    mounted.current=true
    void refresh()
    const active=()=>{if(localStorage.getItem(healthKey)==='1')void refresh()}
    document.addEventListener('visibilitychange',active)
    return ()=>{mounted.current=false;document.removeEventListener('visibilitychange',active)}
  },[])
  const connect=async()=>{
    setBusy(true);setError('')
    try{
      const state=await health.status()
      if(state.status!=='available'){setStatus('unavailable');setError('Health Connect needs to be installed or updated on this phone.');return}
      await health.requestPermissions({read:['steps','sleep','weight','restingHeartRate','hrv'],write:[]})
      localStorage.setItem(healthKey,'1')
      await refresh(true)
    }catch(e){setError(String(e instanceof Error?e.message:e));setStatus('error')}
    finally{setBusy(false)}
  }
  const addManualSleep=(e:React.FormEvent)=>{
    e.preventDefault()
    const hours=Number(sleepInput)
    if(!Number.isFinite(hours)||hours<=0||hours>24)return
    setManualSleep(prev=>{const next={...prev,[todayKey()]:hours};localStorage.setItem(manualKey,JSON.stringify(next));return next})
    setSleepInput('')
  }
  return <section className="mt-6" aria-label="Wellness">
    <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-[21px] font-extrabold tracking-[-.035em]">Wellness & Recovery</h2><span className="text-xs text-muted">NEW</span></div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
      <WellnessDetails entries={entries} steps={steps} sleepHours={latestSleep} water={water} calories={calories} healthReady={status==='connected'}/>
      <div className={box}>
        <div className="flex justify-between items-center gap-2"><h3 className="text-lg font-extrabold">Steps & Sleep</h3><span className="text-xs text-accent-text">{status==='connected'?'● Health Connect':'Android Health'}</span></div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-elevated p-3"><p className="text-xs text-secondary">Today's steps</p><p className="mt-2 text-[26px] font-extrabold">{steps===null?'—':steps.toLocaleString()}</p><p className="text-xs text-muted">Goal reference: 8,000</p></div>
          <div className="rounded-xl bg-elevated p-3"><p className="text-xs text-secondary">Last night's sleep</p><p className="mt-2 text-[26px] font-extrabold">{latestSleep===null?'—':number(latestSleep)+' h'}</p><p className="text-xs text-muted">Manual or Health Connect</p></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={accent} disabled={busy||!isNative()} onClick={()=>void connect()}>{busy?'Connecting…':status==='connected'?'Refresh Health Connect':'Connect Health Connect'}</button>
          {status==='connected'&&<button type="button" className={secondary} onClick={()=>void health.openSettings()}>Permissions</button>}
        </div>
        {status==='web'&&<p className="mt-2 text-xs text-secondary">Health Connect works in the installed Android APK, not in a desktop browser.</p>}
        {status==='unavailable'&&<p className="mt-2 text-xs text-secondary">Health Connect is unavailable on this phone. You can still log sleep manually.</p>}
        {!!error&&<p role="alert" className="mt-2 text-xs text-[#ff9bb0]">{error}</p>}
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={addManualSleep}>
          <label className="flex-1 min-w-[110px] text-xs font-bold text-secondary">Log last night's sleep (hours)
            <input aria-label="Sleep duration in hours" type="number" required step=".25" min=".25" max="24" value={sleepInput} onChange={e=>setSleepInput(e.target.value)} placeholder="7.5" className="mt-1 w-full rounded-lg border border-line bg-elevated px-3 py-3 text-ink"/>
          </label>
          <button type="submit" className={secondary}>Save sleep</button>
        </form>
      </div>
    </div>
    {healthWeight&&<div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-card-line bg-card px-4 py-3">
      <p className="text-sm text-secondary">Health Connect found a weight reading: <strong className="text-ink">{number(healthWeight.kg)} kg</strong> <span className="text-xs">({new Date(healthWeight.t).toLocaleDateString()})</span></p>
      <button className={secondary} onClick={()=>onWeightSync(healthWeight.kg,'Health Connect','hc-'+healthWeight.id,healthWeight.t)}>Import weight</button>
    </div>}
  </section>
}
export function ScaleCard({onWeightSync}: {onWeightSync:WeightImport}){
  const [devices,setDevices]=useState<BluetoothDevice[]>([])
  const [state,setState]=useState('disconnected')
  const [error,setError]=useState('')
  const [candidate,setCandidate]=useState<Reading|null>(null)
  const [live,setLive]=useState<{kg:number;phase:'weighing'|'stable'}|null>(null)
  const [received,setReceived]=useState(0)
  const [valid,setValid]=useState(0)
  const [lastHex,setLastHex]=useState('')
  const [diagnostics,setDiagnostics]=useState(false)
  const [saved,setSaved]=useState('')
  const tracker=useRef(new StableScaleReading())
  const listeners=useRef<Listener[]>([])
  useEffect(()=>{
    if(!isNative())return
    let cancelled=false
    const init=async()=>{
      const a=await cult.addListener('scaleFound',(device:BluetoothDevice)=>{
        if(cancelled)return
        setDevices(prev=>prev.some(x=>x.id===device.id)?prev:[...prev,device])
      })
      const b=await cult.addListener('scaleStatus',(e:{state:string;code?:number})=>{
        if(cancelled)return
        setState(e.state)
        if(e.state==='connecting'||e.state==='disconnected'){setLive(null)}
        if(/error|failed|missing|unavailable|not-detected/.test(e.state))setError('Scale protocol issue: '+e.state+'. Check that this is the standard Cult scale.')
      })
      const c=await cult.addListener('scaleFrame',(e:{hex:string})=>{
        if(cancelled)return
        setReceived(count=>count+1)
        setLastHex(e.hex)
        const frame=decodeCultFrame(e.hex)
        if(!frame)return
        setValid(count=>count+1)
        setLive({kg:frame.kg,phase:frame.phase})
        // A new weigh-in must never leave a previous candidate available to save.
        setCandidate(old=>old && Math.abs(old.kg-frame.kg)<=.05 ? old : null)
        const stable=tracker.current.ingest(frame,Date.now())
        if(stable)setCandidate({kg:stable.kg,bpm:null,impedance:null})
      })
      listeners.current=[a,b,c]
      if(cancelled)listeners.current.forEach(h=>{void h.remove()})
    }
    void init().catch(e=>setError(String(e)))
    return ()=>{cancelled=true;listeners.current.forEach(h=>{void h.remove()});void cult.disconnect().catch(()=>{})}
  },[])
  const scan=async()=>{
    setError('');setDevices([]);setCandidate(null);setLive(null);setSaved('');setReceived(0);setValid(0);setLastHex('');tracker.current.reset()
    try{await cult.scan();setState('scanning')}catch(e){setError(String(e instanceof Error?e.message:e))}
  }
  const connect=async(id:string)=>{
    setError('');setCandidate(null);setLive(null);setSaved('');setReceived(0);setValid(0);setLastHex('');tracker.current.reset()
    try{await cult.connect({id});setState('connecting')}catch(e){setError(String(e instanceof Error?e.message:e))}
  }
  const store=()=>{
    if(!candidate)return
    const id='cult-'+Date.now()
    onWeightSync(candidate.kg,'cult Smart Scale',id,Date.now())
    setSaved(number(candidate.kg)+' kg saved to your Weight tracker')
    setCandidate(null)
  }
  return <section className={box} aria-label="cult smart scale">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-extrabold tracking-[.12em] uppercase text-accent-text">Connected devices</p><h2 className="mt-2 text-xl font-extrabold">cult Smart Scale</h2><p className="mt-1 text-sm text-secondary">Standard 4-electrode scale · Bluetooth LE</p></div><span className="text-xs text-secondary capitalize">{state.replaceAll('-',' ')}</span></div>
    <div className="mt-4 flex flex-wrap gap-2">
      <button className={accent} type="button" disabled={!isNative()} onClick={()=>void scan()}>Scan nearby scales</button>
      <button className={secondary} type="button" disabled={!isNative()} onClick={()=>void cult.disconnect().then(()=>{setState('disconnected');setCandidate(null)})}>Disconnect</button>
    </div>
    {!isNative()&&<p className="mt-2 text-sm text-secondary">Bluetooth connection requires the installed GRIND MODE Android APK.</p>}
    <div className="mt-3 space-y-2">{devices.map(d=><button key={d.id} type="button" onClick={()=>void connect(d.id)} className="flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-elevated p-3 text-left text-sm hover:border-brand-light"><span>{d.name} <small className="block text-secondary">Tap to connect</small></span><span className="text-muted">{d.rssi} dBm</span></button>)}</div>
    {(state==='ready'||live!==null) && <div className="mt-4 rounded-xl border border-brand/40 bg-[#24131e] p-5" aria-label="Live weight reading" aria-live="polite">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <p className="text-xs font-extrabold uppercase tracking-[.13em] text-[#ff90a9]">Live Weight</p>
        <span className="text-xs font-semibold text-[#ffd3dd]">{live?.phase==='weighing'?'Measuring…':live?.phase==='stable'?'Reading settled':'Waiting for scale…'}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-2"><strong className="text-[48px] leading-tight font-extrabold tracking-[-.05em] tabular-nums">{live ? live.kg.toFixed(2) : '—'}</strong><span className="text-lg font-bold text-secondary">kg</span></div>
      <p className="mt-2 text-sm leading-6 text-secondary">{live?'Live data from your cult scale. Stand still to lock a measurement.':'Step onto the scale with bare, dry feet. The weight should update as you move.'}</p>
    </div>}
    {candidate&&<div className="mt-4 rounded-xl border border-brand/50 bg-[#2b1722] p-4"><p className="text-xs text-[#ffacba]">Weight settled · confirm it's yours</p><strong className="mt-2 block text-3xl font-extrabold">{candidate.kg.toFixed(2)} kg</strong><button type="button" className={accent+' mt-3'} onClick={store}>Save this weigh-in</button></div>}
    {(state==='ready'||received>0)&&<div className="mt-3 text-xs text-secondary">
      <button type="button" className="min-h-11 text-[#ff93a8] font-semibold underline underline-offset-4" onClick={()=>setDiagnostics(x=>!x)} aria-expanded={diagnostics}>{diagnostics?'Hide':'Show'} connection diagnostics</button>
      {diagnostics&&<div className="mt-1 rounded-lg bg-elevated p-3 space-y-1">
        <p>Bluetooth status: {state} · Frames received: {received} · Valid weight frames: {valid}</p>
        <p>Last frame: <code className="break-all">{lastHex||'None yet'}</code></p>
        <p>{received===0?'If the scale shows weight but no frames arrive, check the notification subscription or try reconnecting.':'If frames arrive without a weight, the packet format may differ for this scale batch.'}</p>
      </div>}
    </div>}
    {saved&&<p role="status" className="mt-3 text-sm text-[#9ee6c0]">{saved}</p>}
    {error&&<p role="alert" className="mt-3 text-sm text-[#ff9bb0]">{error}</p>}
    <p className="mt-4 text-xs leading-5 text-muted">Unofficial BLE integration. Local, foreground-only scanning. Weight is saved only after your confirmation. Body-fat and muscle estimates are not imported until validated on your device.</p>
  </section>
}
