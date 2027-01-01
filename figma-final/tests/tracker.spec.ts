import {openSection} from './navigation'
import { test,expect } from '@playwright/test'

test.beforeEach(async ({page})=>{await page.goto('/');await page.evaluate(()=>{localStorage.clear();localStorage.setItem('jacked-onboarding-finished-v1','1')});await page.reload()})

test('five reference screens are present, Manrope is loaded, no old navigation',async({page})=>{
  await expect(page.getByRole('heading',{name:'Today’s overview'})).toBeVisible();
  for(const [label,title] of [['Weight','Weight'],['Nutrition','Nutrition'],['Gym','Gym'],['Hydration','Hydration'],['Overview','Today’s overview']] as const){
    await openSection(page,label);
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
  }
  const font=await page.locator('body').evaluate(el=>getComputedStyle(el).fontFamily);
  expect(font).toContain('Inter');
  const heading=await page.getByRole('heading',{name:'Today’s overview'}).evaluate(el=>getComputedStyle(el).fontFamily);
  expect(heading).toContain('Manrope');
  expect(await page.locator('a[href*="history"],a[href*="insights"]').count()).toBe(0)
})

test('check-in makes Ember happy, remains checked in after reload',async({page})=>{
 await expect(page.getByRole('img',{name:/Ember the corgi/}).first()).toBeVisible();
 const checkIn=page.getByRole('button',{name:/check in today/i}).first();
 await expect(checkIn).toBeEnabled();await checkIn.click();
 await expect(page.getByRole('button',{name:'Checked in',exact:true})).toBeVisible();
 await expect(page.getByRole('img',{name:/Ember the corgi grinning with both paws in the air/}).first()).toBeVisible();
 await page.reload();
 await expect(page.getByRole('button',{name:'Checked in',exact:true})).toBeVisible();
 await expect(page.getByRole('img',{name:/Ember the corgi grinning with both paws in the air/}).first()).toBeVisible();
})

test('weight, meals and water entries persist',async({page})=>{
 // This end-to-end test visits several pages twice and exercises persisted logs.
 // Give slow CI software graphics more time; all assertions and clicks are retained.
 test.setTimeout(60000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await openSection(page,'Weight');
 await page.getByRole('button',{name:/log weight/i}).first().click();
 await page.getByRole('dialog').getByLabel('Weight (kg)').fill('42.5');
 await page.getByRole('dialog').getByRole('button',{name:'Log weight'}).click();
 await expect(page.getByText('42.5 kg').first()).toBeVisible();
 await openSection(page,'Nutrition');
 await page.getByRole('button',{name:/log meal/i}).first().click();
 await page.getByRole('dialog').getByLabel('Meal name').fill('Breakfast');
 await page.getByRole('dialog').getByLabel('Calories (kcal)').fill('550');
 await page.getByRole('dialog').getByRole('button',{name:'Log meal'}).click();
 await expect(page.getByRole('listitem').filter({has:page.getByText('Breakfast',{exact:true})})).toBeVisible();
 await openSection(page,'Hydration');
 await page.getByRole('button',{name:'Log 250 milliliters of water'}).click();
 await expect(page.getByText('0.25',{exact:true}).first()).toBeVisible();
 await page.reload();
 await expect(page.getByText('0.25',{exact:true}).first()).toBeVisible();
 await openSection(page,'Nutrition');await expect(page.getByRole('listitem').filter({has:page.getByText('Breakfast',{exact:true})})).toBeVisible();
 await openSection(page,'Weight');await expect(page.getByText('42.5 kg').first()).toBeVisible();
})

test('mobile layout has no horizontal overflow',async({page})=>{
 for(const label of ['Overview','Weight','Nutrition','Gym','Hydration']){
   await openSection(page,label);
   const metrics=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
   expect(metrics.scroll).toBeLessThanOrEqual(metrics.viewport+2);
 }
})
