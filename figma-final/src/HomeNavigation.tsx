import {useEffect,useRef,useState} from 'react'
import {AppearancePicker,type Appearance} from './Appearance'

export type NavigationPage='overview'|'weight'|'diet'|'gym'|'water'|'wellness'|
  'workouts'|'macros'|'habits'|'goals'|'insights'|'friends'|'settings'|'creator'
type IconName='grid'|'scale'|'food'|'gym'|'water'|'heart'|'target'|'chart'|'users'|'settings'|'sparkles'
type Item={page:NavigationPage;label:string;icon:IconName}
const paths:Record<IconName,string>={
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 scale:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M7 10a5 5 0 0 1 10 0 M12 10l2-2',
 food:'M4 3v5a3 3 0 0 0 6 0V3 M7 3v18 M20 3c-3 0-5 3-5 7v3h5 M20 3v18',
 gym:'M6 5v14 M3 8v8 M18 5v14 M21 8v8 M6 12h12 M1 12h2 M21 12h2',
 water:'M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Z M8 15a4 4 0 0 0 4 4',
 heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z M12 6v12 M6 12h12',
 chart:'M3 3v18h18 M8 17V9 M12 17V6 M16 17v-4 M20 17V4',
 users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
 settings:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 sparkles:'M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z',
}
function Icon({name,size=19}:{name:IconName;size?:number}){
 return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
 stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
const daily:Item[]=[
 {page:'overview',label:'Overview',icon:'grid'},
 {page:'diet',label:'Nutrition',icon:'food'},
 {page:'workouts',label:'Workouts',icon:'gym'},
 {page:'water',label:'Hydration',icon:'water'},
 {page:'habits',label:'Habits',icon:'target'},
]
const trackers:Item[]=[
 {page:'overview',label:'Overview',icon:'grid'},
 {page:'weight',label:'Weight',icon:'scale'},
 {page:'diet',label:'Nutrition',icon:'food'},
 {page:'gym',label:'Gym',icon:'gym'},
 {page:'water',label:'Hydration',icon:'water'},
 {page:'wellness',label:'Wellness',icon:'heart'},
]
const tools:Item[]=[
 {page:'workouts',label:'Workouts',icon:'gym'},
 {page:'macros',label:'Macros',icon:'food'},
 {page:'habits',label:'Habits',icon:'target'},
 {page:'goals',label:'Goals & Skills',icon:'chart'},
 {page:'insights',label:'Insights',icon:'chart'},
 {page:'friends',label:'Friend Progress',icon:'users'},
]
const account:Item[]=[
 {page:'settings',label:'Settings & Backup',icon:'settings'},
 {page:'creator',label:'Creator & About',icon:'sparkles'},
]

export function HomeNavigation({currentPage,onNavigate,appearance,onAppearanceChange}:{
 currentPage:NavigationPage
 onNavigate:(value:NavigationPage)=>void
 appearance:Appearance
 onAppearanceChange:(value:Appearance)=>void
}){
 const [open,setOpen]=useState(false)
 const [logoFailed,setLogoFailed]=useState(false)
 const triggerRef=useRef<HTMLButtonElement>(null)
 const drawerRef=useRef<HTMLElement>(null)
 useEffect(()=>{
  if(!open)return
  const overflow=document.body.style.overflow
  const trigger=triggerRef.current,drawer=drawerRef.current
  document.body.style.overflow='hidden'
  drawer?.querySelector<HTMLButtonElement>('[aria-label="Close menu"]')?.focus()
  const onKey=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();setOpen(false);return}
   if(event.key!=='Tab'||!drawer)return
   const focusable=Array.from(drawer.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled])'))
   if(!focusable.length)return
   if(event.shiftKey&&document.activeElement===focusable[0]){event.preventDefault();focusable[focusable.length-1].focus()}
   else if(!event.shiftKey&&document.activeElement===focusable[focusable.length-1]){event.preventDefault();focusable[0].focus()}
  }
  window.addEventListener('keydown',onKey)
  return()=>{document.body.style.overflow=overflow;window.removeEventListener('keydown',onKey);trigger?.focus()}
 },[open])
 const go=(target:NavigationPage)=>{setOpen(false);onNavigate(target)}
 const menuButtons=(items:Item[])=>items.map(item=><button key={item.page} type="button"
   aria-current={currentPage===item.page?'page':undefined}
   onClick={()=>go(item.page)}
   className={'jacked-menu-item flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors '+
     (currentPage===item.page?'bg-streak-start text-[#ffd3dc]':'text-ink hover:bg-surface')}>
   <span className="text-accent-text"><Icon name={item.icon}/></span>{item.label}
 </button>)
 return <>
  <header className="jacked-glass-nav sticky top-0 z-40 border-b border-card-line bg-elevated/95 backdrop-blur-md">
   <div className="mx-auto flex w-full max-w-[1480px] items-center justify-between px-4 pt-3 pb-2 sm:px-7 lg:px-10">
    <div className="flex items-center gap-2.5">
     <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-strong bg-[#26141e]">
      {logoFailed?<span className="font-extrabold text-white">J</span>:<img alt="" src="./grind-mode.svg" width="29" height="29" onError={()=>setLogoFailed(true)}/>}
     </span>
     <span className="text-[20px] font-extrabold tracking-tight text-ink">JACKED</span>
    </div>
    <button ref={triggerRef} type="button" aria-label="Open menu" aria-expanded={open}
     aria-controls="jacked-slideout-menu" onClick={()=>setOpen(true)}
     className="grid size-11 place-items-center rounded-xl border border-line bg-surface text-ink hover:border-brand-light">
     <span aria-hidden="true" className="text-[27px] leading-none">⋮</span>
    </button>
   </div>
   <nav aria-label="Daily navigation" className="mx-auto grid w-full max-w-[740px] grid-cols-5 gap-1 px-3 pb-2 sm:gap-2 sm:px-5">
    {daily.map(item=><button type="button" key={item.page}
     aria-current={currentPage===item.page?'page':undefined}
     onClick={()=>go(item.page)}
     className={'jacked-nav-item flex min-h-[55px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-0.5 py-1 text-[10px] font-bold transition-colors sm:flex-row sm:gap-2 sm:text-sm '+
       (currentPage===item.page?'border-strong bg-streak-start text-[#ffd3dc]':'border-transparent text-secondary hover:bg-surface hover:text-ink')}>
     <Icon name={item.icon}/><span>{item.label}</span>
    </button>)}
   </nav>
  </header>
  <div id="jacked-slideout-menu" aria-hidden={!open} inert={!open}
   className={'fixed inset-0 z-[100] transition-[visibility,opacity] duration-200 '+
     (open?'visible opacity-100':'invisible pointer-events-none opacity-0')}>
   <button type="button" aria-label="Dismiss menu" onClick={()=>setOpen(false)}
     className="absolute inset-0 h-full w-full bg-black/65"/>
   <aside ref={drawerRef} role="dialog" aria-label="All JACKED sections" aria-modal={open}
    className={'jacked-glass-drawer '+(open?'jacked-drawer-open ':'')+'absolute inset-y-0 right-0 flex w-[min(370px,94vw)] flex-col border-l border-card-line bg-elevated text-ink shadow-2xl transition-transform duration-300 ease-out '+
      (open?'translate-x-0':'translate-x-full')}>
    <div className="flex shrink-0 items-center justify-between border-b border-card-line px-5 py-4">
     <div><p className="text-lg font-extrabold">JACKED</p><p className="text-xs text-secondary">All sections</p></div>
     <button type="button" aria-label="Close menu" onClick={()=>setOpen(false)}
      className="grid size-11 place-items-center rounded-xl border border-line bg-surface text-xl text-ink">×</button>
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
     <p className="mb-2 px-3 text-xs font-extrabold uppercase tracking-widest text-muted">Trackers</p>
     <nav aria-label="Fitness tracker" className="grid gap-1">{menuButtons(trackers)}</nav>
     <p className="mb-2 mt-5 px-3 text-xs font-extrabold uppercase tracking-widest text-muted">Growth tools</p>
     <nav aria-label="Growth tools" className="grid gap-1">{menuButtons(tools)}</nav>
     <p className="mb-2 mt-5 px-3 text-xs font-extrabold uppercase tracking-widest text-muted">Account</p>
     <nav aria-label="Account and settings" className="grid gap-1">{menuButtons(account)}</nav>
     <div className="mt-5 rounded-xl border border-card-line bg-card p-3">
      <p className="mb-2 text-sm font-bold">Appearance</p>
      <AppearancePicker appearance={appearance} onChange={onAppearanceChange}/>
      <p className="mt-2 text-xs text-secondary">Your choice is saved on this device.</p>
     </div>
    </div>
   </aside>
  </div>
 </>
}
