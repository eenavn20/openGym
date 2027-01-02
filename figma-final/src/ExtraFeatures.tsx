import {useEffect,useState} from 'react'
import {type Data, loadData,saveData} from './extra-data'
import {Workouts,Macros} from './FitnessTools'
import {Habits} from './HabitFinance'
import {GoalSkills} from './GoalSkills'
import {Transformation} from './Transformation'
import {Insights} from './InsightsShadow'
import {FriendProgress} from './FriendProgress'
import {Settings} from './MoreSettings'
import {type Appearance} from './Appearance'

export type ToolPage='workouts'|'macros'|'habits'|'insights'|'settings'|'goals'|'friends'
export type BaseEntry={id:string;kind:'weight'|'diet'|'gym'|'water';date:string;value:number;name?:string}
export type ToolProps={data:Data;setData:React.Dispatch<React.SetStateAction<Data>>;entries:BaseEntry[]}
export const panel='jacked-neu-panel rounded-[20px] border border-card-line bg-card p-4 sm:p-6'
export const primary='jacked-primary inline-flex min-h-11 items-center justify-center rounded-[10px] border border-[#f34c69]/35 bg-gradient-to-br from-brand-dark to-button-end px-4 font-bold text-white disabled:opacity-50'
export const secondary='jacked-secondary inline-flex min-h-11 items-center justify-center rounded-[10px] border border-line bg-surface px-4 font-semibold text-ink disabled:opacity-50'
export const field='min-w-0 w-full min-h-11 rounded-[9px] border border-line bg-elevated px-3 py-2.5 text-ink placeholder:text-muted outline-offset-2'
export const label='flex min-w-0 flex-col gap-1 text-sm font-bold text-secondary'
export function Metric({caption,value,description}:{caption:string;value:string;description?:string}){return <div className="rounded-xl border border-card-line bg-elevated p-3"><p className="text-xs font-bold uppercase tracking-[.06em] text-secondary">{caption}</p><p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums">{value}</p>{description&&<p className="mt-1 text-xs text-muted">{description}</p>}</div>}
export default function ExtraFeatures({page,entries,onLogCalories,appearance,onAppearanceChange}:{page:ToolPage;entries:BaseEntry[];onLogCalories:(name:string,kcal:number)=>void;appearance:Appearance;onAppearanceChange:(value:Appearance)=>void}){
 const [data,setData]=useState<Data>(loadData)
 const [error,setError]=useState('')
 useEffect(()=>{try{saveData(data);setError('')}catch{setError('Device storage is full. Export a backup and remove older photos to free space.')}},[data])
 return <div className="max-w-[1100px]">
  {error&&<p role="alert" className="mb-4 rounded-lg border border-[#ff5a77] bg-[#2d141d] p-3 text-sm text-[#ffc1cc]">{error}</p>}
  {page==='workouts'&&<Workouts data={data} setData={setData}/>}
  {page==='macros'&&<Macros data={data} setData={setData} onLogCalories={onLogCalories}/>}
  {page==='habits'&&<Habits data={data} setData={setData}/>}
  {page==='goals'&&<div className="space-y-5"><Transformation data={data} setData={setData} entries={entries}/><GoalSkills data={data} setData={setData}/></div>}
  {page==='insights'&&<Insights data={data} entries={entries}/>}
  {page==='friends'&&<FriendProgress data={data} entries={entries}/>}
  {page==='settings'&&<Settings data={data} setData={setData} appearance={appearance} onAppearanceChange={onAppearanceChange}/>}
 </div>
}
