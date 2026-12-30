import {test,expect} from '@playwright/test'
import {openSection} from './navigation'
import {validateBackup} from '../src/extra-data'

test.beforeEach(async({page})=>{
 await page.goto('/')
 await page.evaluate(()=>localStorage.clear())
 await page.reload()
})
test('new Android user sees Welcome to JACKED and can finish the four-step profile',async({page})=>{
 await expect(page.getByRole('heading',{name:'WELCOME TO JACKED'})).toBeVisible()
 await expect(page.getByText('No extra account is needed.')).toBeVisible()
 await page.getByRole('button',{name:'Set up my profile'}).click()
 await page.getByRole('button',{name:'Female',exact:true}).click()
 await page.getByRole('button',{name:'Next'}).click()
 await page.getByRole('spinbutton',{name:'Height (cm)'}).fill('165')
 await page.getByRole('spinbutton',{name:'Current weight (kg)'}).fill('42.5')
 await page.getByRole('button',{name:'Next'}).click()
 await page.getByRole('button',{name:/Get stronger/}).click()
 await page.getByRole('spinbutton',{name:'Target weight (kg, optional)'}).fill('58')
 await page.getByRole('button',{name:'Save & open JACKED'}).click()
 await expect(page.getByRole('heading',{name:'Today’s overview'})).toBeVisible()
 const stored=await page.evaluate(()=>({
  p:JSON.parse(localStorage.getItem('jacked-profile-v1')||'{}'),
  entries:JSON.parse(localStorage.getItem('grind-mode-tracker-local-v3')||'[]')
 }))
 expect(stored.p.gender).toBe('female')
 expect(stored.p.goal).toBe('strength')
 expect(stored.p.targetWeightKg).toBe(58)
 expect(stored.entries.some((x:any)=>x.kind==='weight'&&x.value===42.5)).toBe(true)
 await page.reload()
 await expect(page.getByRole('heading',{name:'Today’s overview'})).toBeVisible()
 await openSection(page,'Settings & Backup')
 await expect(page.getByRole('heading',{name:'Your JACKED profile'})).toBeVisible()
 await expect(page.getByRole('spinbutton',{name:'Height (cm)'})).toHaveValue('165')
 await expect(page.getByRole('heading',{name:'Android automatic backup'})).toBeVisible()
})
test('existing JACKED history is untouched when welcome is skipped',async({page})=>{
 await page.evaluate(()=>{
  localStorage.setItem('grind-mode-tracker-local-v3',JSON.stringify([
   {id:'already-recorded',kind:'weight',date:'2026-12-30',value:42}
  ]))
 })
 await page.reload()
 await expect(page.getByRole('heading',{name:'WELCOME TO JACKED'})).toBeVisible()
 await page.getByRole('button',{name:'Continue to JACKED'}).click()
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('grind-mode-tracker-local-v3')||'[]'))
 expect(data).toHaveLength(1)
 expect(data[0].id).toBe('already-recorded')
 await page.reload()
 await expect(page.getByRole('heading',{name:'Today’s overview'})).toBeVisible()
 await expect(page.getByRole('heading',{name:'WELCOME TO JACKED'})).toHaveCount(0)
})
test('backup and restore whitelist includes profile without dropping old categories',async({page})=>{
 await page.evaluate(()=>{
  localStorage.setItem('jacked-profile-v1',JSON.stringify({version:1,gender:'male',age:null,heightCm:165,currentWeightKg:42,targetWeightKg:58,goal:'gain',updatedAt:'2026-12-30T12:00:00Z'}))
  localStorage.setItem('grind-mode-tracker-local-v3',JSON.stringify([{id:'old',kind:'water',date:'2026-12-30',value:250}]))
  localStorage.setItem('jacked-appearance-v1','light')
 })
 await page.getByRole('button',{name:'Continue to JACKED'}).click()
 await openSection(page,'Settings & Backup')
 const pending=page.waitForEvent('download')
 await page.getByRole('button',{name:'Export all app data'}).click()
 const download=await pending
 const {readFile}=await import('node:fs/promises')
 const encoded=await readFile(await download.path(),'utf8')
 const values=validateBackup(encoded)
 expect(JSON.parse(values['jacked-profile-v1']).currentWeightKg).toBe(42)
 expect(JSON.parse(values['grind-mode-tracker-local-v3'])[0].id).toBe('old')
 expect(values['jacked-appearance-v1']).toBe('light')
})
test('welcome has a quick exit on a small phone',async({page})=>{
 await page.getByRole('button',{name:'Continue to JACKED'}).click()
 await expect(page.getByRole('heading',{name:'Today’s overview'})).toBeVisible()
 await expect(page.getByTestId('grind-intro')).toHaveCount(0,{timeout:2000})
 const dim=await page.evaluate(()=>({screen:innerWidth,content:document.documentElement.scrollWidth}))
 expect(dim.content).toBeLessThanOrEqual(dim.screen+2)
})
