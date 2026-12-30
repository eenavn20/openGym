import {test,expect} from '@playwright/test'
import {blank} from '../src/extra-data'
import {
 emptyFlags,normalizeConfig,buildPodMetrics,togetherStreak,safeMetricsLabel,type PodFlags
} from '../src/pods-data'

test.beforeEach(async({page})=>{
 await page.goto('/')
 await page.evaluate(()=>localStorage.clear())
 await page.reload()
})

async function openFriends(page:any){
 await page.getByRole('navigation',{name:'Growth tools'}).getByRole('button',{name:'Friend Progress'}).click()
}

test('Friend Pods is added without hiding legacy offline reports, water, Ember or Creator',async({page})=>{
 await openFriends(page)
 await expect(page.getByRole('heading',{name:'Private Friend Pod'})).toBeVisible()
 await expect(page.getByRole('button',{name:'Open cloud setup'})).toBeVisible()
 await expect(page.getByRole('heading',{name:'One-time friend report'})).toBeVisible()
 await page.getByRole('button',{name:'Open cloud setup'}).click()
 await expect(page.getByRole('heading',{name:'Connect your private cloud'})).toBeVisible()
 await page.getByRole('navigation',{name:'Fitness tracker'}).getByRole('button',{name:'Hydration'}).click()
 await expect(page.getByRole('heading',{name:'Hydration'}).first()).toBeVisible()
 await page.getByRole('button',{name:/JACKED.*By Naveen/i}).click()
 await expect(page.getByText('Created by Naveen.')).toBeVisible()
})
test('Connecting a public cloud without an auth account does not disclose local progress',async({page})=>{
 await openFriends(page)
 await page.getByRole('button',{name:'Open cloud setup'}).click()
 await page.getByRole('textbox',{name:'Supabase Project URL'}).fill('https://example-pods.supabase.co')
 await page.getByRole('textbox',{name:'Public publishable key'}).fill('sb_publishable_jacked_test_only_12345678901234567890')
 await page.getByRole('button',{name:'Connect Supabase'}).click()
 await expect(page.getByRole('heading',{name:'Sign in to Friend Pods'})).toBeVisible()
 await expect(page.getByRole('heading',{name:'Create or join a Pod'})).toHaveCount(0)
 await page.reload();await openFriends(page)
 await page.getByRole('button',{name:'Open cloud setup'}).click()
 await expect(page.getByRole('heading',{name:'Sign in to Friend Pods'})).toBeVisible()
})
test('Reject unsafe or secret backend configuration',()=>{
 expect(()=>normalizeConfig('http://demo.supabase.co','sb_publishable_12345678901234567890')).toThrow()
 expect(()=>normalizeConfig('https://demo.supabase.co','sb_secret_1234567890123456789012')).toThrow()
 expect(()=>normalizeConfig('https://evil.com','sb_publishable_12345678901234567890')).toThrow()
 const privilegedJwt='eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.signature'
 expect(()=>normalizeConfig('https://demo.supabase.co',privilegedJwt)).toThrow(/legacy anon JWT/i)
 expect(normalizeConfig('https://demo.supabase.co/','sb_publishable_12345678901234567890').url).toBe('https://demo.supabase.co')
})
test('Pod metrics default to sharing nothing and selectively omit personal data',()=>{
 const data={...structuredClone(blank),
  workouts:[{id:'w1',date:'2026-12-30',title:'Strength',sets:[{exercise:'Squat',reps:8,kg:40}]}],
  habits:[{id:'h1',title:'Stretch',active:true,checkins:['2026-12-30','2026-12-29']}],
  goals:[{id:'g1',title:'Practice',category:'Skills',percent:100,completed:true}],
  meals:[{id:'m1',date:'2026-12-30',name:'Lunch',calories:700,protein:40,carbs:90,fat:20}],
  expenses:[{id:'secret',date:'2026-12-30',title:'Private money',amount:100,kind:'expense' as const}],
  photos:[{id:'photo',date:'2026-12-30',data:'PRIVATE_PHOTO_BYTES'}]
 }
 const entries=[{id:'weight',date:'2026-12-30',kind:'weight' as const,value:42}]
 const date=new Date('2026-12-30T12:00:00')
 expect(buildPodMetrics(data,entries,emptyFlags,date)).toEqual({})
 const flags:PodFlags={gym:true,habits:true,weight:false,goals:false,nutrition:false}
 const metric=buildPodMetrics(data,entries,flags,date)
 expect(metric.gym?.sets).toBe(1)
 expect(metric.habits?.done).toBe(1)
 expect(metric.weight).toBeUndefined()
 expect(metric.goals).toBeUndefined()
 expect(metric.nutrition).toBeUndefined()
 expect(JSON.stringify(metric)).not.toContain('PRIVATE_PHOTO_BYTES')
 expect(JSON.stringify(metric)).not.toContain('Private money')
 const whenWeightAllowed=buildPodMetrics(data,entries,{...flags,weight:true},date)
 expect(whenWeightAllowed.weight?.kg).toBe(42)
})
test('Shared streak counts actual overlapping activity days and refuses missing shares',()=>{
 const now=new Date('2026-12-30T12:00:00')
 const p1={gym:{sessions:2,sets:4,days:['2026-12-29','2026-12-30']}}
 const p2={habits:{done:1,total:3,days:['2026-12-29','2026-12-30']}}
 expect(togetherStreak(p1,p2,now)).toBe(2)
 expect(togetherStreak(p1,{},now)).toBeNull()
 expect(safeMetricsLabel({gym:p1.gym})[0].value).toBe('2')
})

test('A rejoined friend must opt in again: sharing consent is tied to membership timestamp',async({page})=>{
 const result=await page.evaluate(async()=>{
  const moduleUrl='/src/pods-data.ts'
  const m=await import(/* @vite-ignore */ moduleUrl)
  m.saveConsent('test-user','test-pod','membership-first',{flags:{gym:true,habits:true,weight:false,goals:false,nutrition:false},active:true})
  return [m.savedConsent('test-user','test-pod','membership-first').active,
    m.savedConsent('test-user','test-pod','membership-second').active]
 })
 expect(result).toEqual([true,false])
})
