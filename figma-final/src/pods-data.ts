import {type BaseEntry} from './ExtraFeatures'
import {type Data,dayOf,number} from './extra-data'

export type PodFlags={gym:boolean;habits:boolean;weight:boolean;goals:boolean;nutrition:boolean}
export const emptyFlags:PodFlags={gym:false,habits:false,weight:false,goals:false,nutrition:false}
export type PodMetric={
 gym?:{sessions:number;sets:number;days:string[]}
 habits?:{done:number;total:number;days:string[]}
 weight?:{kg:number;date:string}
 goals?:{completed:number;total:number}
 nutrition?:{meals:number;protein:number;calories:number}
}
export type PodMember={userId:string;name:string;status:'pending'|'active';joinedAt?:string}
export type PodProgress={userId:string;flags:PodFlags;payload:PodMetric;updatedAt:string}
export type PodData={id:string;name:string;ownerId:string;myUserId:string;myStatus:'pending'|'active';members:PodMember[];progress:PodProgress[]}
export type PodListItem={id:string;name:string;ownerId:string;myStatus:'pending'|'active';created:string}
export type PodCloudConfig={url:string;key:string}
const configKey='jacked-friend-pods-cloud-v1'
const sharingKey='jacked-friend-pods-consent-v1'
export function normalizeConfig(url:string,key:string):PodCloudConfig{
 const parsed=new URL(url.trim())
 if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash||
    !/^[a-z0-9-]+\.supabase\.co$/i.test(parsed.hostname) || (parsed.pathname!=='/'&&parsed.pathname!==''))
    throw Error('Enter a valid Supabase project URL ending in .supabase.co')
 const cleanKey=key.trim()
 if(cleanKey.length<24||/service_role|sb_secret_/i.test(cleanKey)||cleanKey.startsWith('sb_')&&!cleanKey.startsWith('sb_publishable_'))
  throw Error('Use only the public publishable or legacy anon key, never a service-role/secret key')
 if(cleanKey.includes('.')){
  // Legacy Supabase keys are JWTs; reject a service_role JWT even though its
  // human-readable key does not contain the words service_role.
  try{
   const jwtPayload=JSON.parse(atob(cleanKey.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))
   if(jwtPayload.role!=='anon')throw Error('privileged role')
  }catch{throw Error('Use the legacy anon JWT, not a service-role or invalid JWT')}
 }
 return {url:parsed.origin,key:cleanKey}
}
export function getCloudConfig():PodCloudConfig|null{
 try{
  const stored=localStorage.getItem(configKey)
  if(stored){const cfg=JSON.parse(stored);return normalizeConfig(cfg.url,cfg.key)}
  const url=import.meta.env.VITE_JACKED_SUPABASE_URL||''
  const key=import.meta.env.VITE_JACKED_SUPABASE_PUBLISHABLE_KEY||''
  return url&&key?normalizeConfig(url,key):null
 }catch{return null}
}
export function saveCloudConfig(config:PodCloudConfig|null):void {
 if(config)localStorage.setItem(configKey,JSON.stringify(config))
 else localStorage.removeItem(configKey)
}
export function savedConsent(userId:string,podId:string,joinedAt:string):{flags:PodFlags;active:boolean}{
 try{const raw=JSON.parse(localStorage.getItem(sharingKey)||'{}');const r=raw[userId+':'+podId+':'+joinedAt]
  if(!r||typeof r!=='object')return {flags:{...emptyFlags},active:false}
  return {flags:{...emptyFlags,...r.flags},active:r.active===true}
 }catch{return {flags:{...emptyFlags},active:false}}
}
export function saveConsent(userId:string,podId:string,joinedAt:string,value:{flags:PodFlags;active:boolean}){
 let root:Record<string,unknown>={}
 try{root=JSON.parse(localStorage.getItem(sharingKey)||'{}')}catch{}
 root[userId+':'+podId+':'+joinedAt]=value
 localStorage.setItem(sharingKey,JSON.stringify(root))
}
export function clearConsent(userId:string,podId:string,joinedAt:string){
 try{const root=JSON.parse(localStorage.getItem(sharingKey)||'{}');delete root[userId+':'+podId+':'+joinedAt];localStorage.setItem(sharingKey,JSON.stringify(root))}catch{}
}
function dateRange(today:Date,n=30):Set<string> {
 const s=new Set<string>()
 for(let i=0;i<n;i++){const date=new Date(today);date.setDate(today.getDate()-i);s.add(dayOf(date))}
 return s
}
export function buildPodMetrics(data:Data,entries:BaseEntry[],flags:PodFlags,now=new Date()):PodMetric{
 const today=dayOf(now),range=dateRange(now),lastWeek=[...range].slice(0,7)
 const metrics:PodMetric={}
 if(flags.gym){
  const dates=new Set([
   ...entries.filter(e=>e.kind==='gym'&&range.has(e.date)).map(e=>e.date),
   ...data.workouts.filter(w=>range.has(w.date)).map(w=>w.date)
  ])
  const recent=data.workouts.filter(w=>lastWeek.includes(w.date))
  metrics.gym={sessions:Math.max(new Set(entries.filter(e=>e.kind==='gym'&&lastWeek.includes(e.date)).map(e=>e.date)).size,
    recent.length),sets:recent.reduce((total,w)=>total+w.sets.length,0),days:[...dates].sort()}
 }
 if(flags.habits){
  const active=data.habits.filter(h=>h.active)
  const done=active.filter(h=>h.checkins.includes(today)).length
  const dates=new Set(active.flatMap(h=>h.checkins.filter(d=>range.has(d))))
  metrics.habits={done,total:active.length,days:[...dates].sort()}
 }
 if(flags.weight){
  const weights=entries.filter(e=>e.kind==='weight'&&e.date<=today&&Number.isFinite(e.value)&&e.value>0)
    .sort((a,b)=>a.date.localeCompare(b.date))
  const latest=weights.at(-1)
  if(latest)metrics.weight={kg:latest.value,date:latest.date}
 }
 if(flags.goals)metrics.goals={completed:data.goals.filter(g=>g.completed).length,total:data.goals.length}
 if(flags.nutrition){
  const meals=data.meals.filter(m=>m.date===today)
  metrics.nutrition={meals:meals.length,protein:Math.round(meals.reduce((n,m)=>n+m.protein,0)*10)/10,
    calories:meals.reduce((n,m)=>n+m.calories,0)}
 }
 return metrics
}
export function togetherStreak(a:PodMetric,b:PodMetric,now=new Date()):number|null {
 const days=(p:PodMetric)=>{
  const actual=new Set<string>()
  for(const d of [...(p.gym?.days||[]),...(p.habits?.days||[])])if(/^\d{4}-\d{2}-\d{2}$/.test(d))actual.add(d)
  return actual
 }
 if((!a.gym&&!a.habits)||(!b.gym&&!b.habits))return null
 const x=days(a),y=days(b),d=new Date(now)
 if(!x.has(dayOf(d))||!y.has(dayOf(d)))d.setDate(d.getDate()-1)
 let total=0
 for(let i=0;i<30;i++){const day=dayOf(d);if(!x.has(day)||!y.has(day))break;total++;d.setDate(d.getDate()-1)}
 return total
}
export function safeMetricsLabel(p:PodMetric):Array<{name:string;value:string;description:string}>{
 const result:Array<{name:string;value:string;description:string}>=[]
 if(p.gym)result.push({name:'Workout sessions',value:String(p.gym.sessions),description:String(p.gym.sets)+' sets this week'})
 if(p.habits)result.push({name:'Habits today',value:p.habits.total?p.habits.done+'/'+p.habits.total:'No habits',description:'Completed check-ins'})
 if(p.weight)result.push({name:'Latest weight',value:number(p.weight.kg)+' kg',description:p.weight.date})
 if(p.goals)result.push({name:'Milestones',value:p.goals.completed+'/'+p.goals.total,description:'Goals completed'})
 if(p.nutrition)result.push({name:'Nutrition',value:String(p.nutrition.meals)+' meals',description:number(p.nutrition.protein)+'g protein · '+number(p.nutrition.calories)+' kcal'})
 return result
}
