import {useState,type Dispatch,type SetStateAction,type ChangeEvent} from 'react'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {type Data,backupData,validateBackup,number} from './extra-data'
import {panel,primary,secondary,field,label} from './ExtraFeatures'
import {AppearancePicker, type Appearance} from './Appearance'
import {ProfileSettings} from './ProfileSetup'
type Props={data:Data;setData:Dispatch<SetStateAction<Data>>;appearance:Appearance;onAppearanceChange:(value:Appearance)=>void}
type LocalNotificationsType={
 requestPermissions():Promise<{display:string}>
 schedule(args:{notifications:Array<{id:number;title:string;body:string;schedule:{on:{hour:number;minute:number};repeats:boolean};smallIcon?:string}>}):Promise<unknown>
 cancel(args:{notifications:Array<{id:number}>}):Promise<unknown>
}
const notifications=registerPlugin<LocalNotificationsType>('LocalNotifications')
type Files={writeFile(opts:{path:string;data:string;directory:string}):Promise<unknown>;getUri(opts:{path:string;directory:string}):Promise<{uri:string}>}
type Share={share(opts:{title:string;url:string;dialogTitle:string}):Promise<unknown>}
const files=registerPlugin<Files>('Filesystem'),share=registerPlugin<Share>('Share')
const isNative=()=>Capacitor.isNativePlatform()
const b64=(str:string)=>{const arr=new TextEncoder().encode(str);let raw='';for(let i=0;i<arr.length;i+=8192)raw+=String.fromCharCode(...arr.subarray(i,i+8192));return btoa(raw)}
export function Settings({data,setData,appearance,onAppearanceChange}:Props){
 const [status,setStatus]=useState('')
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const set=(key:keyof Data['settings'],value:string)=>{
  setData(d=>({...d,settings:{...d.settings,[key]:value}}))
 }
 const setNum=(key:'stepGoal'|'proteinGoal'|'calorieGoal'|'savingsGoal'|'monthlyBudget',value:string)=>{
  const n=Number(value);if(Number.isFinite(n)&&n>=0&&n<=1000000)setData(d=>({...d,settings:{...d.settings,[key]:n}}))
 }
 const backup=async()=>{
  setError('');setStatus('');setBusy(true)
  try{
   const content=backupData()
   const filename='JACKED_Backup_'+new Date().toISOString().slice(0,10)+'.json'
   if(isNative()){
    await files.writeFile({path:filename,data:b64(content),directory:'CACHE'})
    const {uri}=await files.getUri({path:filename,directory:'CACHE'})
    await share.share({title:'JACKED private backup',url:uri,dialogTitle:'Save backup to your chosen private location'})
   }else{
    const url=URL.createObjectURL(new Blob([content],{type:'application/json;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),15000)
   }
   setStatus('Backup prepared. Save it somewhere private; it contains your health and progress data.')
  }catch(e){setError('Backup could not be shared: '+String(e instanceof Error?e.message:e))}
  finally{setBusy(false)}
 }
 const restore=async(e:ChangeEvent<HTMLInputElement>)=>{
  const file=e.target.files?.[0];if(!file)return
  setError('');setStatus('')
  try{
   if(file.size>8000000)throw Error('Backup file exceeds 8 MB')
   const values=validateBackup(await file.text())
   if(!window.confirm('Restore backup? This replaces the JACKED data on this device. Export your current data first.'))return
   Object.entries(values).forEach(([k,v])=>localStorage.setItem(k,v))
   window.location.reload()
  }catch(e){setError('Restore failed: '+String(e instanceof Error?e.message:e))}
  finally{e.target.value=''}
 }
 const schedule=async()=>{
  setError('');setStatus('');setBusy(true)
  try{
   if(!isNative())throw Error('Reminders require the installed Android app.')
   const result=await notifications.requestPermissions()
   if(result.display!=='granted')throw Error('Allow notifications in Android settings to enable reminders.')
   const [hour,minute]=data.settings.reminderTime.split(':').map(Number)
   if(!Number.isInteger(hour)||!Number.isInteger(minute)||hour<0||hour>23||minute<0||minute>59)throw Error('Choose a valid reminder time')
   await notifications.cancel({notifications:[{id:18120}]})
   await notifications.schedule({notifications:[{id:18120,title:'JACKED',body:'Check your habits, meals, water and recovery today.',schedule:{on:{hour,minute},repeats:true}}]})
   setStatus('Daily reminder scheduled for '+data.settings.reminderTime+' (subject to Android notification settings).')
  }catch(e){setError(String(e instanceof Error?e.message:e))}
  finally{setBusy(false)}
 }
 const cancel=async()=>{
  try{await notifications.cancel({notifications:[{id:18120}]});setStatus('Daily reminder disabled.')}catch(e){setError(String(e))}
 }
 return <div className="space-y-5">
  <ProfileSettings/>
  <section className={panel}><h2 className="text-xl font-extrabold">Appearance</h2><p className="mt-1 mb-4 text-sm text-secondary">Choose Dark, Light or System. System follows your device. Changing your theme does not change tracked data.</p><AppearancePicker appearance={appearance} onChange={onAppearanceChange}/></section>
  <section className={panel}>
   <h2 className="text-xl font-extrabold">Tracking goals</h2>
   <p className="mt-1 text-sm text-secondary">Custom goals for the new tracking tools. Existing Overview calorie and water defaults remain unchanged in this preview.</p>
   <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
    {([{key:'stepGoal',title:'Step goal/day',unit:'steps'},{key:'proteinGoal',title:'Protein/day',unit:'g'},{key:'calorieGoal',title:'Calorie goal',unit:'kcal'},] as const).map(x=><label className={label} key={x.key}>{x.title}<div className="relative"><input className={field} type="number" min="0" max="1000000" step="1" aria-label={x.title} value={data.settings[x.key]} onChange={e=>setNum(x.key,e.target.value)}/><span className="mt-1 block text-xs text-muted">{x.unit}</span></div></label>)}
   </div>
  </section>
  <section className={panel}><h2 className="text-xl font-extrabold">Daily reminders</h2><p className="mt-1 text-sm text-secondary">One lightweight local notification. No background tracking or internet required.</p>
   <div className="mt-4 flex flex-wrap items-end gap-2"><label className={label}>Reminder time<input aria-label="Reminder time" className={field} type="time" value={data.settings.reminderTime} onChange={e=>set('reminderTime',e.target.value)}/></label><button className={primary} disabled={busy||!isNative()} onClick={()=>void schedule()}>Enable reminder</button><button className={secondary} disabled={!isNative()} onClick={()=>void cancel()}>Disable</button></div>
   {!isNative()&&<p className="mt-2 text-xs text-secondary">Install the Android APK to schedule notifications.</p>}
  </section>
  <section className={panel}>
   <h2 className="text-xl font-extrabold">Android automatic backup</h2>
   <p className="mt-2 text-sm leading-6 text-secondary">JACKED uses Android's built-in app-data backup. On your phone, open Android Settings → Google → Backup (some devices show Settings → System → Backup) and turn backup on for your Google account.</p>
   <p className="mt-2 text-sm leading-6 text-secondary">When Android runs an eligible backup, app data can be restored during a supported reinstall or device setup. It is not instant sync and JACKED cannot confirm that Google has completed a backup.</p>
   <p className="mt-2 text-sm leading-6 text-secondary">Android's per-app cloud-backup limit is 25 MB. Photos and large records may exceed it. Keep a separate manual copy before uninstalling or changing APK signing certificates.</p>
  </section>
  <section className={panel}><h2 className="text-xl font-extrabold">Private backup & restore</h2><p className="mt-1 text-sm leading-6 text-secondary">Export your active tracker records and older archived data in one JSON backup. This includes records from the now-hidden Body & Photos, Finances and Shadow sections, so nothing is lost. Restore it on another device later. The backup is not encrypted: store it privately.</p>
   <div className="mt-4 flex flex-wrap items-center gap-2"><button onClick={()=>void backup()} disabled={busy} className={primary}>Export all app data</button><label className={secondary+' cursor-pointer'}>Restore JSON backup<input type="file" accept=".json,application/json" aria-label="Restore JSON backup" className="sr-only" onChange={e=>void restore(e)}/></label></div>
   <p className="mt-3 text-xs text-muted">Automatic cloud sync is not connected yet; it requires an authenticated cloud account. Export and share to your own cloud storage manually for now.</p>
  </section>
  {status&&<p role="status" className="rounded-lg border border-[#4c8d6a] bg-[#183226] p-3 text-sm text-[#a6f4c8]">{status}</p>}
  {error&&<p role="alert" className="rounded-lg border border-[#8c3449] bg-[#2c151d] p-3 text-sm text-[#ffafc1]">{error}</p>}
  <p className="text-xs text-muted">Local-first and free to use. Optional future cloud syncing may have external usage costs.</p>
 </div>
}
