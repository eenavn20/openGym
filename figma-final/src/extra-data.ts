/** Local-first companion data. Existing JACKED (formerly GRIND MODE) log remains untouched. */
export const ADDON_KEY='grind-mode-addons-v1'
export type SetRecord={exercise:string;reps:number;kg:number;rir?:number}
export type Workout={id:string;date:string;title:string;sets:SetRecord[];minutes?:number}
export type MacroMeal={id:string;date:string;name:string;calories:number;protein:number;carbs:number;fat:number}
export type Measurements={id:string;date:string;waist?:number;chest?:number;arm?:number;thigh?:number;hip?:number}
export type ProgressPhoto={id:string;date:string;data:string;note?:string}
export type Habit={id:string;title:string;active:boolean;checkins:string[]}
export type Expense={id:string;date:string;title:string;amount:number;kind:'expense'|'income'}
export type SkillSession={id:string;date:string;skill:string;minutes:number;note?:string}
export type Goal={id:string;title:string;category:string;targetDate?:string;percent:number;completed:boolean}
export type TransformationPlan={startKg:number;midKg:number;endKg:number}
export type DailyReview={appetite:string;energy:string;digestion:string;recovery:string;note:string}
export type Data={
 transformation?:{plan?:TransformationPlan;reviews:Record<string,DailyReview>};
 workouts:Workout[];meals:MacroMeal[];measurements:Measurements[];photos:ProgressPhoto[];
 habits:Habit[];expenses:Expense[];skills:SkillSession[];goals:Goal[];loanStart:number;loanPaid:number;
 settings:{stepGoal:number;proteinGoal:number;calorieGoal:number;savingsGoal:number;monthlyBudget:number;reminderTime:string;aiEndpoint:string}
}
export const blank:Data={workouts:[],meals:[],measurements:[],photos:[],habits:[],expenses:[],skills:[],goals:[],
 loanStart:200000,loanPaid:0,
 settings:{stepGoal:8000,proteinGoal:120,calorieGoal:3500,savingsGoal:5000,monthlyBudget:20000,reminderTime:'07:00',aiEndpoint:''}}
export function loadData():Data{
 try{
  const raw=localStorage.getItem(ADDON_KEY)
  if(!raw)return structuredClone(blank)
  const d=JSON.parse(raw) as Partial<Data>
  const arrays=['workouts','meals','measurements','photos','habits','expenses','skills','goals'] as const
  const out={...structuredClone(blank),...d,settings:{...blank.settings,...d.settings}}
  for(const key of arrays)if(!Array.isArray(out[key]))(out as unknown as Record<string,unknown>)[key]=[]
  return out
 }catch{return structuredClone(blank)}
}
export function saveData(d:Data){localStorage.setItem(ADDON_KEY,JSON.stringify(d))}
export function dayOf(date=new Date()){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')}
export const makeId=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(16).slice(2)
export const number=(n:number)=>n.toLocaleString('en-IN',{maximumFractionDigits:1})
export function streakOf(checkins:string[], today=dayOf()){
 const history=new Set(checkins)
 let streak=0;const d=new Date(today+'T12:00:00')
 if(!history.has(today))d.setDate(d.getDate()-1)
 for(let i=0;i<365&&history.has(dayOf(d));i++,d.setDate(d.getDate()-1))streak++
 return streak
}
export function summarizeWeek(d:Data, reference=new Date()){
 const from=new Date(reference);from.setDate(from.getDate()-6);const earliest=dayOf(from)
 const workouts=d.workouts.filter(x=>x.date>=earliest&&x.date<=dayOf(reference))
 const meals=d.meals.filter(x=>x.date>=earliest&&x.date<=dayOf(reference))
 const checked=d.habits.reduce((n,h)=>n+h.checkins.filter(x=>x>=earliest&&x<=dayOf(reference)).length,0)
 return {workouts:workouts.length,sets:workouts.reduce((n,w)=>n+w.sets.length,0),
  volume:workouts.reduce((n,w)=>n+w.sets.reduce((total,s)=>total+s.kg*s.reps,0),0),
  meals:meals.length,protein:meals.reduce((n,m)=>n+m.protein,0),checked}
}
export const backupKeys=[
 'grind-mode-tracker-local-v3',ADDON_KEY,'grind-manual-sleep-v1','grind-health-connect-opt-in-v1','grind-shadow-chat-v1',
 'jacked-profile-v1','jacked-onboarding-finished-v1','jacked-appearance-v1'
] as const
export function backupData(now=new Date()):string{
 const values:Record<string,string>={}
 for(const key of backupKeys){const value=localStorage.getItem(key);if(value!==null)values[key]=value}
 return JSON.stringify({app:'JACKED',version:1,created:now.toISOString(),values},null,2)
}
export function validateBackup(text:string):Record<string,string>{
 if(text.length>8000000)throw Error('Backup file too large')
 const parsed=JSON.parse(text) as {app?:string;version?:number;values?:Record<string,unknown>}
 if((parsed.app!=='JACKED'&&parsed.app!=='GRIND MODE')||parsed.version!==1||!parsed.values||typeof parsed.values!=='object')throw Error('Not a JACKED backup')
 const valid:Record<string,string>={}
 for(const key of backupKeys)if(Object.hasOwn(parsed.values,key)){
  const value=parsed.values[key];if(typeof value!=='string'||value.length>7000000)throw Error('Invalid backup entry: '+key)
  if(key===ADDON_KEY||key==='grind-mode-tracker-local-v3')JSON.parse(value)
  valid[key]=value
 }
 if(!Object.keys(valid).length)throw Error('Backup contains no records')
 return valid
}
