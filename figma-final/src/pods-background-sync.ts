import {type BaseEntry} from './ExtraFeatures'
import {loadData} from './extra-data'
import {getCloudConfig,savedConsent,buildPodMetrics,type PodListItem,type PodData} from './pods-data'
import {getPodClient} from './pods-client'

/** Foreground-only, opt-in sync. No background service. Never uploads archived or
 * unselected app data, and never runs without a stored explicit Pod consent.
 *
 * Supports updates from all JACKED tabs: when the user logs while the Pod
 * screen is closed, this lightweight timer syncs when online (about 25 s).
 */
export function startForegroundPodSync(entries:()=>BaseEntry[]):()=>void{
 let stopped=false
 let running=false
 async function sync(){
  if(stopped||running||document.visibilityState==='hidden'||!navigator.onLine)return
  const cfg=getCloudConfig()
  if(!cfg)return
  running=true
  try{
   const client=getPodClient(cfg)
   const {data:{user},error}=await client.auth.getUser()
   if(error||!user||stopped)return
   const {data:raw,error:podsErr}=await client.rpc('jacked_list_pods')
   if(podsErr||!Array.isArray(raw)||stopped)return
   for(const pod of raw as PodListItem[]){
    if(stopped||pod.myStatus!=='active')continue
    const permission=savedConsent(user.id,pod.id)
    if(!permission.active||!Object.values(permission.flags).some(Boolean))continue
    // Recheck membership, which could have been revoked since last foreground run.
    const {data:dash,error:dashErr}=await client.rpc('jacked_pod_dashboard',{p_pod_id:pod.id})
    if(dashErr||!dash||(dash as PodData).myStatus!=='active')continue
    await client.rpc('jacked_publish_progress',{
     p_pod_id:pod.id,
     p_flags:permission.flags,
     p_payload:buildPodMetrics(loadData(),entries(),permission.flags)
    })
   }
  }catch{
   // The app stays usable offline; reopening Pods exposes explicit sync errors.
  }finally{running=false}
 }
 void sync()
 const timer=window.setInterval(()=>{void sync()},25000)
 const visible=()=>{if(document.visibilityState==='visible')void sync()}
 window.addEventListener('online',visible);document.addEventListener('visibilitychange',visible)
 return()=>{stopped=true;clearInterval(timer);window.removeEventListener('online',visible);document.removeEventListener('visibilitychange',visible)}
}
