import {test,expect} from '@playwright/test'
import {openSection} from './navigation'

test.beforeEach(async({page})=>{
 await page.goto('/')
 await page.evaluate(()=>{localStorage.clear();localStorage.setItem('jacked-onboarding-finished-v1','1')})
 await page.reload()
})

test('premium layers, eight-point spacing and paired Inter/Manrope fonts load without replacing tracker graphics',async({page})=>{
 await expect(page.locator('.jacked-v8-app')).toBeVisible()
 const typography=await page.evaluate(()=>({
  body:getComputedStyle(document.body).fontFamily,
  heading:getComputedStyle(document.querySelector('h1')!).fontFamily,
  grid:getComputedStyle(document.documentElement).getPropertyValue('--jacked-unit').trim(),
  shadow:getComputedStyle(document.querySelector('.jacked-neu-panel')!).boxShadow,
 }))
 expect(typography.body).toContain('Inter')
 expect(typography.heading).toContain('Manrope')
 expect(typography.grid).toBe('8px')
 expect(typography.shadow).not.toBe('none')
 await expect(page.getByRole('img',{name:/Ember the corgi/}).first()).toBeVisible()
 await expect(page.getByRole('meter',{name:'Hydration toward your 3-liter daily goal'}).locator('.animate-water-slosh')).toHaveCount(1)
})

test('bouncy quick add uses the original log dialog and saves hydration',async({page})=>{
 const trigger=page.getByRole('button',{name:'Quick add',exact:true})
 await expect(trigger).toHaveAttribute('aria-expanded','false')
 await trigger.click()
 await expect(page.getByRole('menu',{name:'Quick log actions'})).toBeVisible()
 await expect(page.getByRole('menuitem',{name:'Add water'})).toBeVisible()
 await expect(page.getByRole('menuitem',{name:'Log a meal'})).toBeVisible()
 await page.getByRole('menuitem',{name:'Add water'}).click()
 const dialog=page.getByRole('dialog',{name:'Log activity'})
 await expect(dialog).toBeVisible()
 await dialog.getByLabel('Water (ml)').fill('250')
 await dialog.getByRole('button',{name:'Log water'}).click()
 await expect(page.getByRole('meter',{name:'Hydration toward your 3-liter daily goal'}))
  .toHaveAttribute('aria-valuetext','250 of 3000 milliliters')
 await page.reload()
 await expect(page.getByRole('meter',{name:'Hydration toward your 3-liter daily goal'}))
  .toHaveAttribute('aria-valuetext','250 of 3000 milliliters')
})

test('plus closes on Escape and remains keyboard accessible',async({page})=>{
 await page.getByRole('button',{name:'Quick add',exact:true}).click()
 await expect(page.getByRole('menu',{name:'Quick log actions'})).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(page.getByRole('menu',{name:'Quick log actions'})).toHaveCount(0)
 await expect(page.getByRole('button',{name:'Quick add',exact:true})).toHaveAttribute('aria-expanded','false')
})

test('all existing feature paths and locally stored data remain available after the skin update',async({page})=>{
 await page.evaluate(()=>{
  localStorage.setItem('grind-mode-tracker-local-v3',JSON.stringify([{id:'preserved',kind:'weight',date:'2026-12-29',value:42.3}]))
  localStorage.setItem('grind-shadow-chat-v1','[{"role":"you","text":"existing history"}]')
 })
 await page.reload()
 await openSection(page,'Weight')
 await expect(page.getByText('42.3 kg').first()).toBeVisible()
 await openSection(page,'Friend Progress')
 await expect(page.getByRole('heading',{name:'Friend Progress'}).first()).toBeVisible()
 await openSection(page,'Settings & Backup')
 await expect(page.getByRole('heading',{name:'Private backup & restore'})).toBeVisible()
 expect(await page.evaluate(()=>localStorage.getItem('grind-shadow-chat-v1'))).toContain('existing history')
 const widths=await page.evaluate(()=>({viewport:innerWidth,page:document.documentElement.scrollWidth}))
 expect(widths.page).toBeLessThanOrEqual(widths.viewport+2)
})

test('reduced-motion preference disables nonessential premium animations',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 const reduced=await page.evaluate(()=>getComputedStyle(document.querySelector('.jacked-page-enter')!).animationName)
 expect(reduced).toBe('none')
 await page.getByRole('button',{name:'Quick add',exact:true}).click()
 await expect(page.getByRole('menuitem',{name:'Log a meal'})).toBeVisible()
 const quickAnimation=await page.getByRole('menuitem',{name:'Log a meal'}).evaluate(el=>getComputedStyle(el).animationName)
 expect(quickAnimation).toBe('none')
})
