import {test,expect} from '@playwright/test'

test.beforeEach(async({page})=>{
 await page.goto('/')
 await page.evaluate(()=>localStorage.clear())
 await page.reload()
})
test('renamed JACKED but keeps original tracker navigation and intact water animation',async({page})=>{
 await expect(page).toHaveTitle(/JACKED/)
 await expect(page.getByRole('heading',{name:'Today’s overview'})).toBeVisible()
 const nav=page.getByRole('navigation',{name:'Fitness tracker'})
 for(const label of ['Overview','Weight','Nutrition','Gym','Hydration','Wellness']){
   await expect(nav.getByRole('button',{name:label,exact:true})).toBeVisible()
 }
 await nav.getByRole('button',{name:'Hydration'}).click()
 const meter=page.getByRole('meter',{name:'Hydration toward your 3-liter daily goal'})
 await expect(meter).toBeVisible()
 const animation=meter.locator('.animate-water-slosh')
 await expect(animation).toHaveCount(1)
 await expect(meter).toHaveAttribute('aria-valuenow','0')
 await page.getByRole('button',{name:'Log 250 milliliters of water'}).click()
 await expect(meter).toHaveAttribute('aria-valuetext','250 of 3000 milliliters')
 await expect(meter.locator('.animate-water-slosh')).toHaveCount(1)
 await expect(page.getByText('0.25',{exact:true}).first()).toBeVisible()
 await page.reload()
 await nav.getByRole('button',{name:'Hydration'}).click()
 await expect(meter).toHaveAttribute('aria-valuetext','250 of 3000 milliliters')
})
test('creator page shows By Naveen and routes back to original features',async({page})=>{
 await page.getByRole('button',{name:'Creator & About'}).click()
 await expect(page.getByRole('heading',{name:'Creator & About'})).toBeVisible()
 await expect(page.getByRole('heading',{name:'Created by Naveen.'})).toBeVisible()
 await expect(page.getByText('JACKED · By Naveen').first()).toBeVisible()
 await page.getByRole('button',{name:'Settings, privacy & backups'}).click()
 await expect(page.getByRole('heading',{name:'Settings & Backup'})).toBeVisible()
 await page.getByRole('navigation',{name:'Fitness tracker'}).getByRole('button',{name:'Hydration'}).click()
 await expect(page.getByRole('meter',{name:'Hydration toward your 3-liter daily goal'})).toBeVisible()
})
test('legacy tools and offline tracking remain accessible on small phone',async({page})=>{
 const nav=page.getByRole('navigation',{name:'Growth tools'})
 for(const label of ['Workouts','Macros','Body & Photos','Habits','Goals & Skills','Insights','Finances','Shadow AI','Settings & Backup']){
  await nav.getByRole('button',{name:label,exact:true}).click()
  await expect(page.getByRole('heading',{name:label,exact:true}).first()).toBeVisible()
 }
 await page.getByRole('button',{name:'Creator & About'}).click()
 await expect(page.getByRole('heading',{name:'Created by Naveen.'})).toBeVisible()
 const sizes=await page.evaluate(()=>({viewport:window.innerWidth,scroll:document.documentElement.scrollWidth}))
 expect(sizes.scroll).toBeLessThanOrEqual(sizes.viewport+2)
})
