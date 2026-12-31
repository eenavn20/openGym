import {useEffect,useRef,useState} from 'react'

export type QuickLogKind='weight'|'diet'|'gym'|'water'
const actions: {kind:QuickLogKind;label:string;mark:string}[]=[
 {kind:'water',label:'Add water',mark:'+'},
 {kind:'diet',label:'Log a meal',mark:'◉'},
 {kind:'weight',label:'Record weight',mark:'↗'},
 {kind:'gym',label:'Gym check-in',mark:'✓'},
]

/** A visual shortcut to the *existing* log dialog, not a second data pipeline. */
export function QuickLogMenu({onPick}:{onPick:(kind:QuickLogKind)=>void}){
 const [open,setOpen]=useState(false)
 const trigger=useRef<HTMLButtonElement>(null)
 const firstAction=useRef<HTMLButtonElement>(null)
 useEffect(()=>{
  if(!open)return
  firstAction.current?.focus()
  const key=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();setOpen(false)}
  }
  document.addEventListener('keydown',key)
  return ()=>{document.removeEventListener('keydown',key);trigger.current?.focus()}
 },[open])
 const pick=(kind:QuickLogKind)=>{setOpen(false);onPick(kind)}
 return <div data-testid="jacked-quick-add" className="jacked-quick-root">
  {open&&<button type="button" className="jacked-quick-backdrop" aria-label="Close quick add"
    onClick={()=>setOpen(false)}/>}
  {open&&<div id="jacked-quick-actions" role="menu" aria-label="Quick log actions" className="jacked-quick-actions">
    {actions.map((action,index)=><button ref={index===0?firstAction:undefined} key={action.kind}
      type="button" role="menuitem" className="jacked-quick-action"
      onClick={()=>pick(action.kind)}>
      <span aria-hidden="true" className="jacked-quick-icon">{action.mark}</span>
      {action.label}
    </button>)}
  </div>}
  <button ref={trigger} type="button" className="jacked-quick-trigger"
    aria-label={open?'Close quick add menu':'Quick add'} aria-expanded={open}
    aria-haspopup="menu" aria-controls="jacked-quick-actions"
    onClick={()=>setOpen(previous=>!previous)}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M12 4v16M4 12h16"/>
    </svg>
    <span className="sr-only">Quick add</span>
  </button>
 </div>
}
