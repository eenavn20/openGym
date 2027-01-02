import {test,expect} from '@playwright/test'
import {openSection} from './navigation'
test('nutrition body fuel tracks the actual calorie log even without WebGL',async({page})=>{
 await page.goto('/')
 await page.evaluate(()=>{localStorage.clear();localStorage.setItem('jacked-onboarding-finished-v1','1')})
 await page.reload()
 await openSection(page,'Nutrition')
 await expect(page.getByRole('heading',{name:'Live Body Fuel'})).toBeVisible()
 await page.getByRole('button',{name:/^Egg\s/}).click()
 await expect(page.getByText('78 kcal logged',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:/^Egg\s/}).click()
 await expect(page.getByText('156 kcal logged',{exact:true})).toBeVisible()
 const saved=await page.evaluate(()=>({base:JSON.parse(localStorage.getItem('grind-mode-tracker-local-v3')||'[]'),extra:JSON.parse(localStorage.getItem('grind-mode-addons-v1')||'{}')}))
 expect(saved.base.filter((x:{kind:string;name?:string})=>x.kind==='diet'&&x.name?.includes('Egg (1 egg)'))).toHaveLength(2)
 expect(saved.extra.meals).toHaveLength(2)
})
