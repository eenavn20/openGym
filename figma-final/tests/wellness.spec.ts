import {test, expect} from '@playwright/test'
import {decodeCultFrame,StableScaleReading} from '../src/scale-protocol'

test('Cult protocol rejects bad markers/checksums and waits for stable validated weight',()=>{
  const bytes=[0xcf,72,0,0x9a,0x10,0x0,0x0,0,0,1,0]
  bytes[10]=bytes.slice(0,10).reduce((v,x)=>v^x,0)
  const hex=bytes.map(x=>x.toString(16).padStart(2,'0')).join('')
  expect(decodeCultFrame('0000000000000000000000')).toBe(null)
  expect(decodeCultFrame(hex.slice(0,-2)+'00')).toBe(null)
  const reading=decodeCultFrame(hex)
  expect(reading).not.toBe(null)
  expect(reading?.kg).toBe(42.5)
  expect(reading?.bpm).toBe(72)
  expect(reading?.phase).toBe('weighing')
  const stable=new StableScaleReading()
  expect(stable.ingest(reading,1000)).toBe(null)
  expect(stable.ingest(reading,1400)).toBe(null)
  expect(stable.ingest(reading,2100)?.kg).toBe(42.5)
  expect(stable.ingest(reading,3000)).toBe(null)
})
test.beforeEach(async({page})=>{await page.goto('/');await page.evaluate(()=>localStorage.clear());await page.reload()})
test('wellness shows missing-data state, manual sleep persists, no fabricated steps',async({page})=>{
  await expect(page.getByRole('heading',{name:'Wellness Index'})).toBeVisible()
  await expect(page.getByText(/log at least 3 habits/i)).toBeVisible()
  await expect(page.getByText("Today's steps")).toBeVisible()
  await expect(page.getByText('Health Connect works in the installed Android APK')).toBeVisible()
  await page.getByRole('spinbutton',{name:'Sleep duration in hours'}).fill('7.5')
  await page.getByRole('button',{name:'Save sleep'}).click()
  await expect(page.getByText('7.5 h',{exact:true}).first()).toBeVisible()
  await page.reload()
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
  for(const pageName of ['Overview','Weight']){
    await page.getByRole('navigation',{name:'Fitness tracker'}).getByRole('button',{name:pageName}).click()
    const size=await page.evaluate(()=>({documentWidth:document.documentElement.scrollWidth,viewWidth:window.innerWidth}))
    expect(size.documentWidth).toBeLessThanOrEqual(size.viewWidth+2)
  }
})
