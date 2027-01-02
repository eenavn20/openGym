import {useState,useRef,useEffect,type ChangeEvent} from 'react'
import {panel,primary,secondary,field,label} from './ExtraFeatures'
export type FoodEstimate={name:string;grams:number;calories:number;protein:number;carbs:number;fat:number}
type Result={items:FoodEstimate[];notes:string}
const keys=['grams','calories','protein','carbs','fat'] as const
const captions={grams:'Portion (g)',calories:'Calories (kcal)',protein:'Protein (g)',carbs:'Carbs (g)',fat:'Fat (g)'}
const limits={grams:5000,calories:10000,protein:2000,carbs:2000,fat:2000}
const round=(n:number)=>Math.round(n*10)/10
function readResult(raw:unknown):Result{
 if(!raw||typeof raw!=='object')throw Error('Invalid scan response')
 const r=raw as Result
 if(!Array.isArray(r.items)||!r.items.length||r.items.length>12)throw Error('No recognizable food. Try another photo or log manually.')
 for(const item of r.items){
  if(!item||typeof item.name!=='string'||!item.name.trim()||!keys.every(k=>typeof item[k]==='number'&&Number.isFinite(item[k])&&item[k]>=0&&item[k]<=limits[k])||item.grams<=0)throw Error('Invalid nutrition estimate. Try again or log manually.')
 }
 return {items:r.items.map(i=>({...i,name:i.name.trim().slice(0,80)})),notes:typeof r.notes==='string'?r.notes.slice(0,500):''}
}
async function photoData(file:File):Promise<string>{
 if(!file.type.startsWith('image/')||file.size>20*1024*1024)throw Error('Choose an image under 20 MB.')
 const url=URL.createObjectURL(file)
 try{
  const img=new Image();img.src=url;await img.decode()
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Image could not be opened.')
  const scale=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight))
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing is unavailable.')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height)
  const data=canvas.toDataURL('image/jpeg',.72)
  if(!data.startsWith('data:image/jpeg;base64,')||data.length>900000)throw Error('Photo is too large after compression. Try a smaller photo.')
  return data
 }finally{URL.revokeObjectURL(url)}
}
export function FoodScanner({endpoint,onEndpoint,onUse}:{endpoint:string;onEndpoint:(s:string)=>void;onUse:(v:FoodEstimate)=>void}){
 const [open,setOpen]=useState(false)
 const [connectionOpen,setConnectionOpen]=useState(!endpoint)
 const [photo,setPhoto]=useState('')
 const [hint,setHint]=useState('')
 const [code,setCode]=useState('')
 const [items,setItems]=useState<FoodEstimate[]>([])
 const [notes,setNotes]=useState('')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [status,setStatus]=useState('')
 const ctrl=useRef<AbortController|null>(null)
 useEffect(()=>()=>ctrl.current?.abort(),[])
 function clear(){ctrl.current?.abort();setPhoto('');setItems([]);setNotes('');setHint('');setCode('');setError('');setStatus('')}
 async function choose(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];e.target.value='';if(!file)return
  setBusy(true);setError('');setItems([]);setNotes('');setPhoto('');setStatus('')
  try{setPhoto(await photoData(file))}catch(err){setError(err instanceof Error?err.message:'Cannot open photo.')}finally{setBusy(false)}
 }
 async function scan(){
  if(busy||!photo)return
  setError('');setStatus('');setItems([]);setNotes('')
  let url:URL
  try{url=new URL(endpoint);if(url.protocol!=='https:'||url.username||url.password)throw Error();url.pathname=url.pathname.replace(/\/$/,'')+'/food-scan';url.search='';url.hash=''}catch{setError('Enter your private HTTPS AI proxy URL.');return}
  if(!code.trim()){setError('Enter your private proxy access code.');return}
  const controller=new AbortController();ctrl.current=controller;const timer=setTimeout(()=>controller.abort(),35000)
  setBusy(true)
  try{
   const response=await fetch(url.toString(),{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+code.trim()},body:JSON.stringify({image:photo.split(',')[1],hint:hint.trim().slice(0,250)}),signal:controller.signal,redirect:'error',credentials:'omit'})
   if(!response.ok)throw Error('Food scanner returned '+response.status+'. Check the private proxy setup or try manual logging.')
   const result=readResult(await response.json());setItems(result.items);setNotes(result.notes)
  }catch(err){setError(err instanceof Error?err.message:'Scan failed.')}finally{clearTimeout(timer);setBusy(false);ctrl.current=null}
 }
 const total=items.reduce((a,i)=>({...a,grams:a.grams+i.grams,calories:a.calories+i.calories,protein:a.protein+i.protein,carbs:a.carbs+i.carbs,fat:a.fat+i.fat}),{name:items.map(i=>i.name).join(', ').slice(0,80),grams:0,calories:0,protein:0,carbs:0,fat:0})
 function change(index:number,key:typeof keys[number],value:string){
  const n=Number(value);if(!Number.isFinite(n)||n<0||n>limits[key])return
  setItems(old=>old.map((i,j)=>{
   if(j!==index)return i
   if(key==='grams'&&n>0&&i.grams>0){const ratio=n/i.grams;const scaled={...i,grams:n,calories:round(i.calories*ratio),protein:round(i.protein*ratio),carbs:round(i.carbs*ratio),fat:round(i.fat*ratio)};return keys.every(k=>scaled[k]<=limits[k])?scaled:i}
   return {...i,[key]:n}
  }))
 }
 const usable=items.length>0&&items.every(i=>i.name.trim()&&i.grams>0)&&total.calories>0&&[total.calories,total.protein,total.carbs,total.fat].every(n=>Number.isFinite(n)&&n<=10000)
 return <section className={panel} aria-label="AI meal scanner">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-accent-text">Smart nutrition</p><h2 className="mt-1 text-xl font-extrabold">Scan food with camera</h2><p className="mt-1 text-sm text-secondary">Photograph your meal and review estimated calories and macros.</p></div><button type="button" className={open?secondary:primary} disabled={busy} onClick={()=>{if(open)clear();setOpen(!open)}}>{open?'Close scanner':'Open scanner'}</button></div>
  {open&&<div className="mt-4 space-y-4">
   <div className="flex flex-wrap gap-2"><label className={primary+' cursor-pointer'}>Take meal photo<input type="file" className="sr-only" accept="image/*" capture="environment" aria-label="Take meal photo" onChange={choose} disabled={busy}/></label><label className={secondary+' cursor-pointer'}>Choose from gallery<input type="file" className="sr-only" accept="image/*" aria-label="Choose meal photo" onChange={choose} disabled={busy}/></label></div>
   {photo&&<img src={photo} alt="Meal photo preview" className="max-h-64 w-full rounded-xl bg-elevated object-contain"/>}
   <label className={label}>Portion or recipe details (optional)<input className={field} value={hint} maxLength={250} onChange={e=>setHint(e.target.value)} placeholder="e.g. 2 dosas, 1 tsp oil, bowl of sambar" disabled={busy}/></label>
   <details open={connectionOpen} onToggle={e=>setConnectionOpen(e.currentTarget.open)} className="rounded-xl border border-card-line p-3"><summary className="cursor-pointer font-bold text-sm">Private AI connection</summary><div className="mt-3 space-y-3"><label className={label}>HTTPS proxy URL<input className={field} type="url" value={endpoint} onChange={e=>onEndpoint(e.target.value)} placeholder="https://your-worker.example" disabled={busy}/></label><label className={label}>Proxy access code (not saved)<input className={field} type="password" autoComplete="off" value={code} onChange={e=>setCode(e.target.value)} disabled={busy}/></label><p className="text-xs text-secondary">Requires your own deployed AI proxy. Never enter a provider API key in the app.</p></div></details>
   <p className="text-xs text-secondary">Selecting a photo stays on your device. Analyze sends only the compressed photo and optional details to your configured proxy and its AI provider. Free AI plans may use inputs to improve their products. Photos are not saved to JACKED or backups.</p>
   <button type="button" className={primary} disabled={!photo||busy} onClick={()=>void scan()}>{busy?'Processing…':'Analyze meal photo'}</button>
   {error&&<p role="alert" className="text-sm text-accent-text">{error}</p>}
   {items.length>0&&<div className="space-y-3" aria-label="Estimated foods">
    <p className="text-sm font-bold">Review your meal estimates</p><p className="text-xs text-secondary">Portions, cooking oil and hidden ingredients cannot be reliably measured from a photo. Edit any values before logging. {notes}</p>
    {items.map((item,index)=><div key={index} className="rounded-xl border border-card-line bg-elevated p-3"><label className={label}>Food {index+1}<input className={field} maxLength={80} value={item.name} onChange={e=>setItems(old=>old.map((v,j)=>j===index?{...v,name:e.target.value}:v))}/></label><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">{keys.map(k=><label key={k} className={label}>{captions[k]}<input className={field} type="number" min="0" max={limits[k]} step=".1" value={item[k]} onChange={e=>change(index,k,e.target.value)}/></label>)}</div><button type="button" className="mt-2 min-h-11 text-xs text-accent-text" onClick={()=>setItems(old=>old.filter((_,j)=>j!==index))}>Remove food</button></div>)}
    <div className="rounded-xl border border-card-line p-3"><strong className="text-xl">{round(total.calories)} kcal (estimated)</strong><p className="text-sm text-secondary">{round(total.protein)} g protein · {round(total.carbs)} g carbs · {round(total.fat)} g fat</p></div>
    <button type="button" className={primary} disabled={!usable} onClick={()=>{onUse({...total,calories:round(total.calories),protein:round(total.protein),carbs:round(total.carbs),fat:round(total.fat)});clear();setStatus('Estimate copied to the meal form. Review and press Log meal to save.')}}>Use estimate in meal log</button>
   </div>}
   {status&&<p role="status" className="text-sm text-secondary">{status}</p>}
  </div>}
 </section>
}
