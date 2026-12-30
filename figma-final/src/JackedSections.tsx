import type {ReactNode} from 'react'

type Route = {
  id:string
  label:string
  desc:string
  eyebrow?:string
  mark:string
}
const menuGroups:{title:string;subtitle:string;items:Route[]}[]=[
 {title:'Training',subtitle:'Track every session and build momentum',items:[
  {id:'workouts',label:'Workout tracker',desc:'Sets, reps, strength and records',mark:'TR'},
  {id:'gym',label:'Gym check-ins & Ember',desc:'Attendance, streak and companion',mark:'GY'}]},
 {title:'Body & Nutrition',subtitle:'Your measurements and daily fuel',items:[
  {id:'weight',label:'Weight & cult scale',desc:'Live Bluetooth readings and weight charts',mark:'WT'},
  {id:'body',label:'Body measurements & photos',desc:'Progress photos and circumference history',mark:'BD'},
  {id:'diet',label:'Nutrition',desc:'Calorie summary and manual food log',mark:'NU'},
  {id:'macros',label:'Advanced macros',desc:'Protein, carbs, fat and meal records',mark:'MA'},
  {id:'water',label:'Hydration',desc:'Water goals and quick logging',mark:'HY'}]},
 {title:'Wellness & Growth',subtitle:'Recovery, consistency and goals',items:[
  {id:'wellness',label:'Wellness & Recovery',desc:'Health Connect, steps, sleep and index',mark:'WE'},
  {id:'habits',label:'Habits',desc:'Daily habits and streak tracking',mark:'HA'},
  {id:'goals',label:'Goals & Skills',desc:'2027 milestones and practice time',mark:'GO'},
  {id:'insights',label:'Insights',desc:'Reports and performance trends',mark:'IN'}]},
 {title:'Personal & Settings',subtitle:'Your private tools and app details',items:[
  {id:'finance',label:'Finances',desc:'Budget, expenses and repayments',mark:'FI'},
  {id:'shadow',label:'Shadow AI',desc:'Personal coach and optional Gemini',mark:'AI'},
  {id:'settings',label:'Settings & Backup',desc:'Goals, reminders, data export and recovery',mark:'SE'},
  {id:'creator',label:'Creator & About',desc:'The story and person behind JACKED',mark:'BY'}]},
]
export const allRoutes=menuGroups.flatMap(group=>group.items)
const card='rounded-[18px] border border-[#2b2d36] bg-[#16181f] p-4 text-left transition-colors hover:border-[#823348] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff627a]'
export function RouteButton({item,onNavigate}: {item:Route;onNavigate:(id:string)=>void}) {
 return <button type="button" className={card+' flex min-h-[75px] w-full items-center gap-3'} onClick={()=>onNavigate(item.id)} aria-label={item.label}>
  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#502637] bg-[#2b1622] text-[11px] font-extrabold tracking-wider text-[#ff8599]">{item.mark}</span>
  <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-[#f8f8fb]">{item.label}</span><span className="mt-1 block text-xs leading-5 text-[#a2a4b0]">{item.desc}</span></span>
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#90939f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
 </button>
}
export function MoreHub({onNavigate}: {onNavigate:(id:string)=>void}) {
 return <section aria-label="All JACKED features" className="max-w-[920px] space-y-5">
  <div className="rounded-[22px] border border-[#49202e] bg-gradient-to-br from-[#23131d] to-[#111218] px-5 py-5">
   <p className="text-[11px] font-extrabold uppercase tracking-[.16em] text-[#ff607b]">Your complete toolkit</p>
   <h2 className="mt-2 text-[23px] font-extrabold text-white">Every feature, in its place.</h2>
   <p className="mt-2 max-w-lg text-sm leading-6 text-[#adb0bd]">Nothing has been removed. Open a category to find your existing trackers, devices, goals and personal tools.</p>
  </div>
  {menuGroups.map((group,i)=><details key={group.title} className="group rounded-[18px] border border-[#2e3039] bg-[#13151b]" open={i===0}>
   <summary className="flex min-h-[65px] cursor-pointer select-none items-center justify-between gap-3 px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ff647c]">
    <span><span className="block text-base font-extrabold text-white">{group.title}</span><span className="mt-1 block text-xs text-[#a4a6b1]">{group.subtitle}</span></span>
    <span aria-hidden="true" className="text-xl font-light text-[#ff637b] transition-transform group-open:rotate-45">+</span>
   </summary>
   <div className="grid gap-2 border-t border-[#2b2d35] px-3 pb-3 pt-3 sm:grid-cols-2">{group.items.map(item=><RouteButton key={item.id} item={item} onNavigate={onNavigate}/>)}</div>
  </details>)}
 </section>
}
export function BodyHub({latest,water,calories,onNavigate}:{latest:number|undefined;water:number;calories:number;onNavigate:(id:string)=>void}) {
 return <section aria-label="Body center" className="max-w-[930px] space-y-4">
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
   {[{label:'Last weight',value:latest===undefined?'—':latest.toFixed(2)+' kg'},{label:'Water today',value:(water/1000).toFixed(2)+' L'},{label:'Calories logged',value:calories.toLocaleString('en-IN')+' kcal'}].map(metric=><div key={metric.label} className="rounded-[18px] border border-[#2e3039] bg-[#181a22] p-4">
     <p className="text-xs font-bold text-[#a8aab6]">{metric.label}</p><p className="mt-2 text-[21px] font-extrabold tracking-tight text-white">{metric.value}</p>
    </div>)}
  </div>
  <div className="grid gap-3 sm:grid-cols-2">
   {allRoutes.filter(item=>['weight','body','diet','macros','water'].includes(item.id)).map(item=><RouteButton key={item.id} item={item} onNavigate={onNavigate}/>)}
  </div>
 </section>
}
export function CreatorPage({onNavigate}: {onNavigate:(id:string)=>void}) {
 return <section aria-label="About the creator" className="mx-auto max-w-[720px] space-y-4">
  <div className="relative overflow-hidden rounded-[26px] border border-[#6a2b40] bg-gradient-to-br from-[#30131f] via-[#19121b] to-[#0e1016] px-5 py-8 text-center sm:px-9 sm:py-12">
   <div className="mx-auto grid size-[90px] place-items-center rounded-[24px] border border-[#763449] bg-[#24111b] shadow-[0_18px_50px_rgba(0,0,0,.28)]">
    <img src="./grind-mode.svg" alt="JACKED skull logo" width="61" height="61"/>
   </div>
   <p className="mt-6 text-[11px] font-bold uppercase tracking-[.27em] text-[#ff91a4]">The person behind the app</p>
   <h2 className="mt-3 text-[33px] font-extrabold tracking-[-.06em] text-white sm:text-[44px]">Created by Naveen.</h2>
   <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#c8bdc5]">JACKED is a personal space for progress — training, health, discipline, skills and goals, all working together.</p>
   <div className="mx-auto mt-6 h-[2px] w-16 rounded-full bg-[#ff4768]"/>
   <p className="mt-5 text-[13px] font-extrabold tracking-[.15em] text-white">JACKED</p>
   <p className="mt-1 text-[10px] font-bold uppercase tracking-[.19em] text-[#bfa4af]">Build yourself, every day.</p>
  </div>
  <div className="grid gap-3 sm:grid-cols-2">
   <div className="rounded-[18px] border border-[#30303a] bg-[#171921] p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#ff7189]">Creator</p><p className="mt-2 text-lg font-extrabold text-white">Naveen</p><p className="mt-1 text-sm leading-6 text-[#aeb0bc]">Concept, direction and personal vision for JACKED.</p></div>
   <div className="rounded-[18px] border border-[#30303a] bg-[#171921] p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#ff7189]">Built for</p><p className="mt-2 text-lg font-extrabold text-white">Personal progress</p><p className="mt-1 text-sm leading-6 text-[#aeb0bc]">Offline-first tracking, optional device integrations and private records.</p></div>
  </div>
  <div className="rounded-[18px] border border-[#30303a] bg-[#171921] p-5">
   <h3 className="text-base font-extrabold text-white">About JACKED</h3>
   <p className="mt-2 text-sm leading-6 text-[#aeb0bc]">Preview edition. Your fitness, body, nutrition, wellness, Ember and Shadow AI tools remain available. Your tracking information stays on this device unless you choose to export or connect an external service.</p>
   <button type="button" className="mt-4 min-h-11 rounded-lg border border-[#683348] px-4 text-sm font-bold text-[#ff849a]" onClick={()=>onNavigate('settings')}>Settings, privacy & backups</button>
  </div>
 </section>
}
