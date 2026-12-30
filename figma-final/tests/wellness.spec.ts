import {test, expect} from '@playwright/test'
import {decodeCultFrame,StableScaleReading} from '../src/scale-protocol'

test('Cult protocol streams weight immediately and accepts stable 0x00 frames',()=>{
  const frame=(kg:number,status:0|1=0)=>{
    const raw=Math.round(kg*100)
    const bytes=[0xcf,0,0,raw&0xff,raw>>8,0,0,0,0,status,0]
    bytes[10]=bytes.slice(0,10).reduce((v,x)=>v^x,0)
    return bytes.map(x=>x.toString(16).padStart(2,'0')).join('')
  }
  expect(decodeCultFrame('0000000000000000000000')).toBe(null)
  const stableFrame=frame(42.5)
  const corrupted=stableFrame.slice(0,-2)+'00'
  expect(decodeCultFrame(corrupted)).toBeNull()
  const live=[42.1,42.3,42.5].map(kg=>decodeCultFrame(frame(kg,1)))
  expect(live.map(f=>f?.kg)).toEqual([42.1,42.3,42.5])
  expect(live[0]?.phase).toBe('weighing')
  const stableReading=decodeCultFrame(stableFrame)
  expect(stableReading?.phase).toBe('stable')
  expect(stableReading?.kg).toBe(42.5)
  expect(stableReading?.bpm).toBeNull()
  expect(stableReading?.impedance).toBeNull()
  const tracker=new StableScaleReading()
  expect(tracker.ingest(live[0]!,1000)).toBeNull()
  expect(tracker.ingest(stableReading,1500)).toBeNull()
  expect(tracker.ingest(stableReading,1800)).toBeNull()
  expect(tracker.ingest(stableReading,2100)?.kg).toBe(42.5)
  expect(tracker.ingest(stableReading,2200)).toBeNull()
  // Every new weigh-in must settle again before being offered to save.
  expect(tracker.ingest(decodeCultFrame(frame(43,1)),2300)).toBeNull()
  expect(tracker.ingest(decodeCultFrame(frame(43,0)),2400)).toBeNull()
  expect(tracker.ingest(decodeCultFrame(frame(43,0)),2500)).toBeNull()
  expect(tracker.ingest(decodeCultFrame(frame(43,0)),2600)?.kg).toBe(43)
})
test.beforeEach(async({page})=>{await page.goto('/');await page.evaluate(()=>localStorage.clear());await page.reload()})
test('wellness shows missing-data state, manual sleep persists, no fabricated steps',async({page})=>{
  await expect(page.getByRole('heading',{name:'Wellness Index'})).toHaveCount(0)
  await page.getByRole('navigation',{name:'Fitness tracker'}).getByRole('button',{name:'Wellness'}).click()
  await expect(page.getByRole('heading',{name:'Wellness Index'})).toBeVisible()
  await expect(page.getByText(/log at least 3 habits/i)).toBeVisible()
  await expect(page.getByText("Today's steps")).toBeVisible()
  await expect(page.getByText('Health Connect works in the installed Android APK')).toBeVisible()
  await page.getByRole('spinbutton',{name:'Sleep duration in hours'}).fill('7.5')
  await page.getByRole('button',{name:'Save sleep'}).click()
  await expect(page.getByText('7.5 h',{exact:true}).first()).toBeVisible()
  await page.reload()
  await page.getByRole('navigation',{name:'Fitness tracker'}).getByRole('button',{name:'Wellness'}).click()
  await expect(page.getByText('7.5 h',{exact:true}).first()).toBeVisible()
  await expect(page.getByText(/log at least 3 habits/i)).toBeVisible()
})
test('scale screen is visible, safe offline, and Android-only',async({page})=>{
  await page.getByRole('navigation',{name:'Fitness tracker'}).getByRole('button',{name:'Weight'}).click()
  await expect(page.getByRole('heading',{name:'cult Smart Scale'})).toBeVisible()
  await expect(page.getByRole('button',{name:'Scan nearby scales'})).toBeDisabled()
  await expect(page.getByText(/requires the installed GRIND MODE Android APK/i)).toBeVisible()
})
test('wellness controls retain responsive layout across screen types',async({page})=>{
  for(const pageName of ['Overview','Weight','Wellness']){
    await page.getByRole('navigation',{name:'Fitness tracker'}).getByRole('button',{name:pageName}).click()
    const size=await page.evaluate(()=>({documentWidth:document.documentElement.scrollWidth,viewWidth:window.innerWidth}))
    expect(size.documentWidth).toBeLessThanOrEqual(size.viewWidth+2)
  }
})
