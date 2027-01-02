import {chromium,test,expect} from '@playwright/test'
import {openSection} from './navigation'

// The fallback test alone cannot catch GPU shader compilation failures.
test('Live Body Fuel renders with normal motion and real WebGL',async({baseURL},testInfo)=>{
 test.setTimeout(120000)
 const launch=testInfo.project.use.launchOptions
 const browser=await chromium.launch({...launch,args:[...(launch?.args??[]).filter(a=>a!=='--disable-gpu'),'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({baseURL,viewport:testInfo.project.use.viewport,isMobile:testInfo.project.use.isMobile,hasTouch:testInfo.project.use.hasTouch,reducedMotion:'no-preference'})
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error'&&/shader|webgl|THREE\./i.test(message.text()))errors.push(message.text())})
  await page.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype
   const draw=proto.drawElements
   let draws=0
   Object.defineProperty(window,'__jackedWebGLDraws',{get:()=>draws})
   proto.drawElements=function(...args:Parameters<typeof draw>){draws++;return draw.apply(this,args)}
  })
  await page.goto('/')
  await page.evaluate(()=>{localStorage.clear();localStorage.setItem('jacked-onboarding-finished-v1','1')})
  await page.reload()
  expect(await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))).toBe(true)
  await openSection(page,'Nutrition')
  await expect(page.getByRole('heading',{name:'Live Body Fuel'})).toBeVisible({timeout:30000})
  await expect(page.getByRole('button',{name:'Pause motion'})).toBeVisible({timeout:30000})
  await expect(page.locator('canvas')).toBeVisible({timeout:30000})
  await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'__jackedWebGLDraws') as number),{timeout:30000}).toBeGreaterThan(0)
  expect(errors).toEqual([])
  await page.getByRole('button',{name:/^Egg\s/}).click()
  await expect(page.getByText('78 kcal logged',{exact:true})).toBeVisible({timeout:30000})
  await page.getByRole('button',{name:/^Egg\s/}).click()
  await expect(page.getByText('156 kcal logged',{exact:true})).toBeVisible({timeout:30000})
  await page.reload()
  await openSection(page,'Nutrition')
  await expect(page.getByText('156 kcal logged',{exact:true})).toBeVisible({timeout:30000})
  await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'__jackedWebGLDraws') as number),{timeout:30000}).toBeGreaterThan(0)
  expect(errors).toEqual([])
 }finally{await browser.close()}
})
