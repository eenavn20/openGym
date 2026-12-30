import {useState,type Dispatch,type SetStateAction,type FormEvent} from 'react'
import {type Data,dayOf,makeId,streakOf,number} from './extra-data'
import {panel,primary,secondary,field,label,Metric} from './ExtraFeatures'
type Props={data:Data;setData:Dispatch<SetStateAction<Data>>}
export function Habits({data,setData}:Props){
 const [name,setName]=useState('')
 const today=dayOf()
 const active=data.habits.filter(h=>h.active)
 const checked=active.filter(h=>h.checkins.includes(today)).length
 const add=(e:FormEvent)=>{
  e.preventDefault();const title=name.trim().slice(0,55)
  if(!title||data.habits.some(h=>h.title.toLowerCase()===title.toLowerCase()))return
  setData(d=>({...d,habits:[...d.habits,{id:makeId(),title,active:true,checkins:[]}]}));setName('')
 }
 const toggle=(id:string)=>{
  setData(d=>({...d,habits:d.habits.map(h=>h.id!==id?h:{...h,checkins:h.checkins.includes(today)?h.checkins.filter(day=>day!==today):[...h.checkins,today]})}))
 }
 return <div className="space-y-5">
  <div className="grid grid-cols-2 gap-3">
   <Metric caption="Today's habits" value={checked+' / '+active.length}/>
   <Metric caption="Daily completion" value={active.length?Math.round(checked/active.length*100)+'%':'—'}/>
  </div>
  <section className={panel}><h2 className="text-xl font-extrabold">Daily discipline</h2><p className="mt-1 text-sm text-secondary">Tap a habit when complete. Your streaks are stored on this device.</p>
   <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={add}><label className={label+' flex-1 min-w-[170px]'}>New habit<input className={field} placeholder="Read 10 pages" maxLength={55} value={name} onChange={e=>setName(e.target.value)} required/></label><button className={primary}>Add habit</button></form>
   {active.length?<ul className="mt-4 space-y-2">{active.map(h=><li key={h.id} className="flex items-center justify-between gap-2 rounded-xl border border-card-line bg-elevated p-3">
     <label className="flex min-w-0 flex-1 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-[#ff304e]" checked={h.checkins.includes(today)} onChange={()=>toggle(h.id)}/><span className="min-w-0 break-words font-semibold">{h.title}<span className="block text-xs font-medium text-secondary">{streakOf(h.checkins)}-day streak</span></span></label>
     <button type="button" className="min-h-11 rounded-lg px-2 text-xs text-accent-text" onClick={()=>setData(d=>({...d,habits:d.habits.map(x=>x.id===h.id?{...x,active:false}:x)}))}>Archive</button>
   </li>)}</ul>:<div className="mt-4 text-sm text-secondary">No habits yet. Add your own or choose a starter habit below.</div>}
   {!active.length&&<div className="mt-3 flex flex-wrap gap-2">{['Workout or recovery','Read 10 pages','Practice a skill','Follow bedtime routine'].map(t=><button key={t} type="button" className={secondary+' text-xs'} onClick={()=>setData(d=>({...d,habits:d.habits.some(h=>h.title===t)?d.habits:[...d.habits,{id:makeId(),title:t,active:true,checkins:[]}]}))}>{t}</button>)}</div>}
  </section>
  <section className={panel}><h2 className="text-lg font-bold">Consistency over perfection</h2><p className="mt-2 text-sm leading-6 text-secondary">Rest days are part of training. Make recovery a habit, and use your check-in streaks to support—not replace—your goals.</p></section>
 </div>
}
export function Finances({data,setData}:Props){
 const [title,setTitle]=useState('')
 const [kind,setKind]=useState<'expense'|'income'>('expense')
 const [amount,setAmount]=useState('')
 const [payment,setPayment]=useState('')
 const month=dayOf().slice(0,7)
 const rows=data.expenses.filter(x=>x.date.startsWith(month))
 const expenses=rows.filter(x=>x.kind==='expense').reduce((n,e)=>n+e.amount,0)
 const income=rows.filter(x=>x.kind==='income').reduce((n,e)=>n+e.amount,0)
 const balance=income-expenses
 const loanLeft=Math.max(0,data.loanStart-data.loanPaid)
 const add=(e:FormEvent)=>{
  e.preventDefault();const n=Number(amount)
  if(!title.trim()||!Number.isFinite(n)||n<=0||n>10000000)return
  setData(d=>({...d,expenses:[{id:makeId(),title:title.trim().slice(0,80),amount:n,kind,date:dayOf()},...d.expenses]}))
  setTitle('');setAmount('')
 }
 const repay=(e:FormEvent)=>{
  e.preventDefault();const n=Number(payment)
  if(!Number.isFinite(n)||n<=0||n>loanLeft)return
  setData(d=>({...d,loanPaid:Math.min(d.loanStart,d.loanPaid+n)}));setPayment('')
 }
 return <div className="space-y-5">
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
   <Metric caption="Income this month" value={'₹'+number(income)}/>
   <Metric caption="Expenses" value={'₹'+number(expenses)}/>
   <Metric caption="Net cashflow" value={'₹'+number(balance)}/>
   <Metric caption="Loan remaining" value={'₹'+number(loanLeft)}/>
  </div>
  <section className={panel}><h2 className="text-xl font-extrabold">Expenses & savings</h2><p className="mt-1 text-sm text-secondary">Private monthly budget log; no bank account connection.</p>
   <form onSubmit={add} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-[130px_1fr_150px_auto] sm:items-end">
    <label className={label}>Type<select className={field} value={kind} onChange={e=>setKind(e.target.value as 'income'|'expense')}><option value="expense">Expense</option><option value="income">Income</option></select></label>
    <label className={label}>Description<input className={field} required maxLength={80} placeholder="Groceries" value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <label className={label}>Amount (₹)<input aria-label="Transaction amount" className={field} required type="number" min="1" step=".01" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    <button className={primary+' col-span-2 sm:col-span-1'}>Add entry</button>
   </form>
   <div className="mt-4 grid grid-cols-2 gap-3"><Metric caption="Monthly budget" value={'₹'+number(data.settings.monthlyBudget)} description={expenses>data.settings.monthlyBudget?'Over budget':'Remaining ₹'+number(Math.max(0,data.settings.monthlyBudget-expenses))}/><Metric caption="Savings goal" value={'₹'+number(data.settings.savingsGoal)} description="Set your goals in Settings"/></div>
   {rows.length?<ul className="mt-4 divide-y divide-card-line">{rows.slice(0,30).map(x=><li className="flex items-center justify-between gap-3 py-2 text-sm" key={x.id}><div><strong>{x.title}</strong><p className="text-xs text-secondary">{x.date}</p></div><span className={x.kind==='income'?'text-[#a3e6bc]':'text-ink'}>{x.kind==='income'?'+':'−'}₹{number(x.amount)}</span></li>)}</ul>:<p className="mt-4 text-sm text-secondary">No transactions logged this month.</p>}
  </section>
  <section className={panel}><h2 className="text-xl font-extrabold">Loan repayment plan</h2>
   <div className="mt-3 grid grid-cols-2 gap-3"><label className={label}>Starting balance (₹)<input aria-label="Starting loan balance" type="number" min="0" max="10000000" step="1" className={field} value={data.loanStart} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n)&&n>=0&&n<=10000000)setData(d=>({...d,loanStart:n,loanPaid:Math.min(d.loanPaid,n)}))}}/></label><Metric caption="Repaid so far" value={'₹'+number(data.loanPaid)}/></div>
   <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface"><div className="h-full bg-brand transition-[width]" style={{width:(data.loanStart?Math.min(100,data.loanPaid/data.loanStart*100):100)+'%'}}/></div>
   <form onSubmit={repay} className="mt-4 flex flex-wrap items-end gap-2"><label className={label+' flex-1 min-w-[160px]'}>Record repayment (₹)<input className={field} type="number" aria-label="Record repayment amount" min="1" max={loanLeft} step=".01" required value={payment} onChange={e=>setPayment(e.target.value)}/></label><button disabled={loanLeft<=0} className={primary}>Log repayment</button></form>
   <p className="mt-3 text-xs text-secondary">This tracks payments you enter; it doesn't calculate interest or synchronize with lenders.</p>
  </section>
 </div>
}
