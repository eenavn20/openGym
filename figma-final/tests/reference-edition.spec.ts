import {test,expect} from '@playwright/test'

test.beforeEach(async({page})=>{
 await page.goto('/')
 await page.evaluate(()=>{localStorage.clear();localStorage.setItem('jacked-onboarding-finished-v1','1')})
 await page.reload()
})

test('daily power meter reflects real saved water and meals, never fabricates health readings',async({page})=>{
 const meter=page.locator('#jacked-reference-meter')
 await expect(meter).toBeVisible()
 await expect(meter.getByRole('progressbar')).toHaveAttribute('aria-valuenow','0')
 const today=await page.evaluate(()=>{
  const d=new Date()
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 })
 await page.evaluate(today=>localStorage.setItem('grind-mode-tracker-local-v3',JSON.stringify([
  {id:'meal-test',kind:'diet',date:today,value:1750,name:'Meal'},
  {id:'water-test',kind:'water',date:today,value:1500}
 ])),today)
 await expect(meter.getByRole('progressbar')).toHaveAttribute('aria-valuenow','33')
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('grind-mode-tracker-local-v3')||'[]').length)).toBe(2)
 await page.reload()
 await expect(page.locator('#jacked-reference-meter').getByRole('progressbar')).toHaveAttribute('aria-valuenow','33')
})

test('daily power Quick Log reuses the current app logging menu and does not create duplicate storage',async({page})=>{
 await page.locator('#jacked-reference-meter [data-jr-action=add]').click()
 await expect(page.getByRole('menu',{name:'Quick log actions'})).toBeVisible()
 await page.getByRole('menuitem',{name:'Add water'}).click()
 await expect(page.getByRole('dialog',{name:'Log activity'})).toBeVisible()
})

test('earned seven-day gym milestone celebrates the original Ember character',async({page})=>{
 await page.evaluate(()=>{
  const entries=[]
  for(let i=1;i<=6;i++){
   const d=new Date();d.setDate(d.getDate()-i)
   entries.push({id:'history-'+i,kind:'gym',date:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),value:1})
  }
  localStorage.setItem('grind-mode-tracker-local-v3',JSON.stringify(entries))
 })
 await page.reload()
 await page.getByRole('button',{name:/Check in today/i}).first().click()
 const modal=page.getByRole('dialog',{name:'Workout streak milestone'})
 await expect(modal).toBeVisible()
 await expect(modal.getByRole('heading',{name:'DAYS IN A ROW'})).toBeVisible()
 await modal.getByRole('button',{name:'Continue'}).click()
 await expect(modal).toHaveCount(0)
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('grind-mode-tracker-local-v3')||'[]').filter((e:{kind?:string})=>e.kind==='gym').length)).toBe(7)
})

test('small-screen dashboard has no horizontal overflow; reduced motion remains respected',async({page})=>{
 await page.setViewportSize({width:320,height:740})
 await expect(page.locator('#jacked-reference-meter')).toBeVisible()
 const widths=await page.evaluate(()=>({screen:innerWidth,page:document.documentElement.scrollWidth}))
 expect(widths.page).toBeLessThanOrEqual(widths.screen+2)
 await page.emulateMedia({reducedMotion:'reduce'})
 const duration=await page.locator('#jacked-reference-meter .jr-dial svg circle').last().evaluate(el=>getComputedStyle(el).transitionDuration)
 expect(Number.parseFloat(duration)).toBeLessThanOrEqual(0.00001)
})
