import {useState,type ChangeEvent,type Dispatch,type SetStateAction,type FormEvent} from 'react'
import {type Data,type SetRecord,dayOf,makeId,number} from './extra-data'
import {panel,primary,secondary,field,label,Metric} from './ExtraFeatures'
import {FoodScanner} from './FoodScanner'
type Props={data:Data;setData:Dispatch<SetStateAction<Data>>}
export function Workouts({data,setData}:Props){
 const [name,setName]=useState('Strength training')
 const [exercise,setExercise]=useState('')
 const [reps,setReps]=useState('8')
 const [weight,setWeight]=useState('0')
 const [sets,setSets]=useState<SetRecord[]>([])
 const [msg,setMsg]=useState('')
 const addSet=(e:FormEvent)=>{
  e.preventDefault();const r=Number(reps),kg=Number(weight)
  if(!exercise.trim()||!Number.isInteger(r)||r<1||r>200||!Number.isFinite(kg)||kg<0||kg>700)return
  setSets(p=>[...p,{exercise:exercise.trim().slice(0,60),reps:r,kg}])
  setMsg('Set added');setExercise('')
 }
 const finish=()=>{
  if(!sets.length)return
  setData(p=>({...p,workouts:[{id:makeId(),date:dayOf(),title:name.trim().slice(0,64)||'Training',sets},...p.workouts]}))
  setSets([]);setMsg('Workout saved to history')
 }
 const records=new Map<string,number>()
 data.workouts.forEach(w=>w.sets.forEach(s=>records.set(s.exercise,Math.max(records.get(s.exercise)||0,s.kg))))
 const week=data.workouts.filter(w=>Date.now()-new Date(w.date+'T12:00:00').getTime()<=7*86400000)
 return <div className="space-y-5">
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
   <Metric caption="Workouts this week" value={String(week.length)}/>
   <Metric caption="Recorded sets" value={String(data.workouts.reduce((n,w)=>n+w.sets.length,0))}/>
   <Metric caption="Total training volume" value={number(data.workouts.reduce((n,w)=>n+w.sets.reduce((sum,s)=>sum+s.reps*s.kg,0),0))+' kg'}/>
  </div>
  <section className={panel}><h2 className="text-xl font-extrabold">Build today's workout</h2>
   <p className="mt-1 text-sm text-secondary">Log exercises, repetitions and weights. Save the session when finished.</p>
   <label className={label+' mt-4'}>Workout name<input className={field} value={name} maxLength={64} onChange={e=>setName(e.target.value)}/></label>
   <form className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_100px_100px_auto] sm:items-end" onSubmit={addSet}>
    <label className={label+' col-span-2 sm:col-span-1'}>Exercise<input required placeholder="Bench press" maxLength={60} className={field} value={exercise} onChange={e=>setExercise(e.target.value)}/></label>
    <label className={label}>Reps<input aria-label="Reps" required type="number" min="1" max="200" step="1" className={field} value={reps} onChange={e=>setReps(e.target.value)}/></label>
    <label className={label}>Weight (kg)<input aria-label="Weight for set in kg" required type="number" min="0" max="700" step=".25" className={field} value={weight} onChange={e=>setWeight(e.target.value)}/></label>
    <button className={secondary+' col-span-2 sm:col-span-1'} type="submit">Add set</button>
   </form>
   {sets.length>0&&<div className="mt-4 divide-y divide-card-line rounded-xl border border-card-line">{sets.map((s,i)=><div key={i} className="flex items-center justify-between gap-3 p-3 text-sm"><span className="font-semibold">{s.exercise} · {s.reps} × {number(s.kg)} kg</span><button className="min-h-11 min-w-11 text-accent-text" onClick={()=>setSets(p=>p.filter((_,j)=>i!==j))} aria-label={'Remove set '+(i+1)}>Remove</button></div>)}</div>}
   <div className="mt-4 flex flex-wrap items-center gap-3"><button disabled={!sets.length} className={primary} onClick={finish}>Finish workout ({sets.length} sets)</button><span role="status" className="text-sm text-secondary">{msg}</span></div>
  </section>
  <div className="grid gap-4 md:grid-cols-2"><section className={panel}><h2 className="text-lg font-extrabold">Personal records</h2>{records.size?<ul className="mt-3 space-y-2">{[...records.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([title,kg])=><li className="flex justify-between gap-3 text-sm" key={title}><span>{title}</span><strong>{number(kg)} kg</strong></li>)}</ul>:<p className="mt-3 text-sm text-secondary">Log a workout to see your strongest lifts.</p>}</section>
  <section className={panel}><h2 className="text-lg font-extrabold">Workout history</h2>{data.workouts.length?<ul className="mt-2 space-y-2">{data.workouts.slice(0,20).map(w=><li key={w.id} className="border-b border-card-line py-2 text-sm"><div className="flex justify-between gap-3"><strong>{w.title}</strong><span className="text-muted">{w.date}</span></div><p className="text-xs text-secondary">{w.sets.length} sets · {number(w.sets.reduce((n,s)=>n+s.kg*s.reps,0))} kg volume</p></li>)}</ul>:<p className="mt-3 text-sm text-secondary">Your finished workouts will appear here.</p>}</section></div>
 </div>
}
export function Macros({data,setData,onLogCalories}:Props&{onLogCalories:(name:string,kcal:number)=>void}){
 const [name,setName]=useState('');const [calories,setCalories]=useState('');const [protein,setProtein]=useState('');const [carbs,setCarbs]=useState('');const [fat,setFat]=useState('')
 const [mealSlot,setMealSlot]=useState('Breakfast')
 const quickFoods=[
  {name:'Egg',unit:'1 egg',target:5,k:78,p:6.3,c:.6,f:5.3},
  {name:'Chicken breast (cooked)',unit:'50 g',target:5,k:83,p:15.5,c:0,f:1.8},
  {name:'Whole milk',unit:'100 ml',target:5,k:61,p:3.2,c:4.8,f:3.3},
  {name:'Banana',unit:'1 medium',target:3,k:105,p:1.3,c:27,f:.4},
  {name:'Mixed nuts & dry fruits',unit:'15 g',target:2,k:90,p:2.7,c:4,f:7},
  {name:'Plain curd',unit:'150 g',target:1,k:92,p:5.3,c:7,f:5},
  {name:'Dry oats',unit:'20 g',target:2,k:78,p:3.4,c:13.3,f:1.4},
 ]
 const quickLog=(food:typeof quickFoods[number])=>{
  const title=mealSlot+' · '+food.name+' ('+food.unit+')'
  setData(d=>({...d,meals:[{id:makeId(),date:dayOf(),name:title,calories:food.k,protein:food.p,carbs:food.c,fat:food.f},...d.meals]}))
  onLogCalories(title,food.k)
 }
 const meals=data.meals.filter(m=>m.date===dayOf())
 const sum=(key:'calories'|'protein'|'carbs'|'fat')=>meals.reduce((n,m)=>n+m[key],0)
 const submit=(e:FormEvent)=>{
  e.preventDefault();const p=Number(protein)||0,c=Number(carbs)||0,f=Number(fat)||0,k=calories.trim()?Number(calories):Math.round(p*4+c*4+f*9)
  if(!name.trim()||![p,c,f,k].every(x=>Number.isFinite(x)&&x>=0&&x<=10000)||k<=0)return
  const title=name.trim().slice(0,80)
  setData(d=>({...d,meals:[{id:makeId(),date:dayOf(),name:title,calories:k,protein:p,carbs:c,fat:f},...d.meals]}))
  onLogCalories(title,k)
  setName('');setCalories('');setProtein('');setCarbs('');setFat('')
 }
 return <div className="space-y-5">
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
   <Metric caption="Calories today" value={number(sum('calories'))+' kcal'}/>
   <Metric caption="Protein" value={number(sum('protein'))+' g'} description={'Goal '+data.settings.proteinGoal+' g'}/>
   <Metric caption="Carbs" value={number(sum('carbs'))+' g'}/>
   <Metric caption="Fat" value={number(sum('fat'))+' g'}/>
  </div>
  <section className={panel}><h2 className="text-xl font-extrabold">Quick food log</h2><p className="mt-1 text-sm text-secondary">Tap a food to log the portion shown. Nutrition values are estimates. For a milkshake, log its ingredients once.</p>
   <label className={label+' mt-3'}>Meal<select className={field} value={mealSlot} onChange={e=>setMealSlot(e.target.value)}>{['Pre-workout','Post-workout','Breakfast','Lunch','Filler snacks','Evening meal','Dinner','Night milkshake','Before bed'].map(m=><option key={m}>{m}</option>)}</select></label>
   <div className="mt-3 grid grid-cols-2 gap-2">{quickFoods.map(food=><button type="button" key={food.name} className={secondary+' min-h-16 flex-col items-start text-left'} onClick={()=>quickLog(food)}><span>{food.name}</span><span className="text-xs text-secondary">+ {food.unit} · {food.k} kcal</span><span className="text-xs text-accent-text">{meals.filter(m=>m.name.endsWith(' · '+food.name+' ('+food.unit+')')).length} / {food.target} quick portions</span></button>)}</div>
  </section>
  <FoodScanner endpoint={data.settings.aiEndpoint} onEndpoint={value=>setData(d=>({...d,settings:{...d.settings,aiEndpoint:value}}))} onUse={v=>{setName(v.name);setCalories(String(v.calories));setProtein(String(v.protein));setCarbs(String(v.carbs));setFat(String(v.fat))}}/>
  <section className={panel}><h2 className="text-xl font-extrabold">Log calories and macros</h2><p className="mt-1 text-sm text-secondary">Meals logged here also update your main Nutrition calorie tracker.</p>
   <form onSubmit={submit} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
    <label className={label+' col-span-2 sm:col-span-4'}>Meal name<input required maxLength={80} placeholder="Chicken, rice and vegetables" className={field} value={name} onChange={e=>setName(e.target.value)}/></label>
    {([{caption:'Calories (kcal)',value:calories,set:setCalories},{caption:'Protein (g)',value:protein,set:setProtein},{caption:'Carbs (g)',value:carbs,set:setCarbs},{caption:'Fat (g)',value:fat,set:setFat}] as const).map(({caption,value,set})=><label key={caption} className={label}>{caption}<input aria-label={caption} min="0" max="10000" step=".1" type="number" placeholder="0" className={field} value={value} onChange={e=>set(e.target.value)}/></label>)}
    <div className="col-span-2 sm:col-span-4"><button className={primary} type="submit">Log meal & update calories</button></div>
   </form>
  </section>
  <section className={panel}><h2 className="text-xl font-extrabold">Today's macro meals</h2>
   {meals.length?<ul className="mt-3 divide-y divide-card-line">{meals.map(m=><li className="flex justify-between gap-3 py-3 text-sm" key={m.id}><div><strong>{m.name}</strong><p className="text-xs text-secondary">{number(m.protein)}g protein · {number(m.carbs)}g carbs · {number(m.fat)}g fat</p></div><strong>{number(m.calories)} kcal</strong></li>)}</ul>:<p className="mt-3 text-sm text-secondary">No macro meals yet. The original calorie log is kept separately.</p>}
  </section>
 </div>
}
const SIZE=520
function compress(file:File):Promise<string>{
 return new Promise((resolve,reject)=>{
  if(!file.type.startsWith('image/')||file.size>8*1024*1024){reject(new Error('Choose an image smaller than 8 MB'));return}
  const objectUrl=URL.createObjectURL(file)
  const img=new Image()
  img.onload=()=>{try{
   const scale=Math.min(1,SIZE/Math.max(img.naturalWidth,img.naturalHeight))
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing unavailable')
   ctx.drawImage(img,0,0,canvas.width,canvas.height)
   const result=canvas.toDataURL('image/webp',.62)
   URL.revokeObjectURL(objectUrl)
   if(result.length>280000)throw Error('Compressed photo too large')
   resolve(result)
  }catch(e){URL.revokeObjectURL(objectUrl);reject(e)}}
  img.onerror=()=>{URL.revokeObjectURL(objectUrl);reject(Error('Image could not be opened'))}
  img.src=objectUrl
 })
}
export function BodyProgress({data,setData}:Props){
 const [numbers,setNumbers]=useState({chest:'',waist:'',arm:'',thigh:'',hip:''})
 const [error,setError]=useState('')
 const submit=(e:FormEvent)=>{
  e.preventDefault();const values:Record<string,number>={}
  for(const [k,v] of Object.entries(numbers)){if(!v)continue;const n=Number(v);if(!Number.isFinite(n)||n<=0||n>300)return;values[k]=n}
  if(!Object.keys(values).length)return
  setData(d=>({...d,measurements:[{id:makeId(),date:dayOf(),...values},...d.measurements]}));setNumbers({chest:'',waist:'',arm:'',thigh:'',hip:''})
 }
 const addPhoto=async(e:ChangeEvent<HTMLInputElement>)=>{
  const file=e.target.files?.[0];if(!file)return
  try{const dataUrl=await compress(file)
   if(data.photos.length>=18)throw Error('Photo limit reached. Export a backup before adding more.')
   setData(d=>({...d,photos:[{id:makeId(),date:dayOf(),data:dataUrl},...d.photos]}));setError('')
  }catch(e){setError(String(e instanceof Error?e.message:e))}finally{e.target.value=''}
 }
 return <div className="space-y-5">
  <section className={panel}><h2 className="text-xl font-extrabold">Body measurements</h2><p className="mt-1 text-sm text-secondary">Record measurements in centimetres to see physical progress beyond the scale.</p>
   <form onSubmit={submit} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
    {(['chest','waist','arm','thigh','hip'] as const).map(key=><label className={label} key={key}>{key[0].toUpperCase()+key.slice(1)} (cm)<input type="number" min="1" max="300" step=".1" className={field} value={numbers[key]} onChange={e=>setNumbers(d=>({...d,[key]:e.target.value}))}/></label>)}
    <div className="col-span-2 sm:col-span-5"><button className={primary}>Save measurements</button></div>
   </form>
  </section>
  <section className={panel}><h2 className="text-xl font-extrabold">Progress photos</h2><p className="mt-1 text-sm text-secondary">Private on-device photos, compressed to reduce storage use. Up to 18 photos; included in backup exports.</p>
   <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-[#c90f34] px-4 text-sm font-bold text-white">Add progress photo<input type="file" className="sr-only" aria-label="Add progress photo" accept="image/*" onChange={addPhoto}/></label>
   {!!error&&<p role="alert" className="mt-3 text-[#ff9fb1]">{error}</p>}
   {data.photos.length>0&&<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{data.photos.map(p=><div key={p.id} className="overflow-hidden rounded-xl bg-elevated"><img src={p.data} alt={'Progress photo '+p.date} className="aspect-[3/4] w-full object-cover" loading="lazy"/><div className="flex items-center justify-between gap-2 p-2 text-xs"><span>{p.date}</span><button className="min-h-11 text-accent-text" onClick={()=>{if(window.confirm('Delete this progress photo?'))setData(d=>({...d,photos:d.photos.filter(x=>x.id!==p.id)}))}}>Delete</button></div></div>)}</div>}
  </section>
  <section className={panel}><h2 className="text-xl font-extrabold">Measurement history</h2>
  {data.measurements.length?<div className="mt-3 overflow-x-auto"><table className="w-full min-w-[440px] text-left text-sm"><thead><tr className="text-secondary"><th className="p-2">Date</th><th className="p-2">Chest</th><th className="p-2">Waist</th><th className="p-2">Arm</th><th className="p-2">Thigh</th></tr></thead><tbody>{data.measurements.slice(0,30).map(m=><tr key={m.id} className="border-t border-card-line"><td className="p-2">{m.date}</td>{(['chest','waist','arm','thigh'] as const).map(k=><td key={k} className="p-2">{m[k]??'—'}</td>)}</tr>)}</tbody></table></div>:<p className="mt-2 text-sm text-secondary">Add your first measurement to begin.</p>}
  </section>
 </div>
}
