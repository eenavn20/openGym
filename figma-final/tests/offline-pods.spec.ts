import {openSection} from './navigation'
import {test,expect} from '@playwright/test'
import {
 createOfflinePod,invitation,joinOfflinePod,verifyRequest,approveRequest,receiveApproval,
 createProgressCode,importProgressCode,createRevokeCode,verifyRevokeCode
} from '../src/offline-pods'

test('free offline Pod protocol: invitation → request → owner approval → encrypted two-way updates',async()=>{
 const owner=createOfflinePod('Strength Buddies','Naveen')
 const code=invitation(owner)
 expect(code).toMatch(/^JACKED-INVITE-1:/)
 const joined=await joinOfflinePod(code,'Friend')
 expect(joined.pod.phase).toBe('pending')
 const verified=await verifyRequest(owner,joined.request)
 expect(verified.name).toBe('Friend')
 const {pod:activeOwner,approval}=await approveRequest(owner,verified)
 const activeFriend=await receiveApproval(joined.pod,approval)
 expect(activeOwner.phase).toBe('paired')
 expect(activeFriend.phase).toBe('paired')
 const flags={gym:true,habits:true,weight:false,goals:false,nutrition:false}
 const ownerMetric={gym:{sessions:3,sets:9,days:['2026-12-30']},
  habits:{done:2,total:3,days:['2026-12-30']},
  weight:{kg:42,date:'2026-12-30'}}
 const payload=await createProgressCode(activeOwner,ownerMetric,flags)
 expect(payload).toMatch(/^JACKED-UPDATE-1:/)
 const decode64=(value:string)=>Uint8Array.from(Buffer.from(value,'base64url'))
 const envelope=JSON.parse(Buffer.from(payload.split(':')[1],'base64url').toString('utf8'))
 expect(Object.keys(envelope).sort()).toEqual(['ct','iv','p','v'])
 expect(envelope.iv).toBeTruthy()
 expect(envelope.ct).toBeTruthy()
 // Inspect synthetic plaintext after decryption rather than looking for random substrings in ciphertext.
 const key=await crypto.subtle.importKey('raw',decode64(activeFriend.secret!),'AES-GCM',false,['decrypt'])
 const plaintext=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(envelope.iv)},key,decode64(envelope.ct))))
 expect(plaintext.metrics).toEqual({gym:ownerMetric.gym,habits:ownerMetric.habits})
 const friendWithUpdate=await importProgressCode(activeFriend,payload)
 expect(friendWithUpdate.friendUpdate?.metrics.gym?.sessions).toBe(3)
 expect(friendWithUpdate.friendUpdate?.metrics.habits?.done).toBe(2)
 expect(friendWithUpdate.friendUpdate?.metrics.weight).toBeUndefined()
 await expect(importProgressCode(friendWithUpdate,payload)).rejects.toThrow(/already imported/)
 const friendMetric={gym:{sessions:2,sets:7,days:['2026-12-30']}}
 const reply=await createProgressCode(activeFriend,friendMetric,{...flags,habits:false})
 const ownerWithUpdate=await importProgressCode(activeOwner,reply)
 expect(ownerWithUpdate.friendUpdate?.metrics.gym?.sets).toBe(7)
 expect(ownerWithUpdate.friendUpdate?.metrics.weight).toBeUndefined()
 const revoke=await createRevokeCode(activeOwner)
 expect(await verifyRevokeCode(activeFriend,revoke)).toBe(true)
 const altered=decode64(envelope.ct);altered[0]^=1
 const tampered='JACKED-UPDATE-1:'+Buffer.from(JSON.stringify({...envelope,ct:Buffer.from(altered).toString('base64url')})).toString('base64url')
 await expect(importProgressCode(activeFriend,tampered)).rejects.toThrow(/modified/)
})

test('free offline Pod prevents wrong-friend import',async()=>{
 const one=createOfflinePod('Pod One','Host A')
 const two=createOfflinePod('Pod Two','Host B')
 const joined=await joinOfflinePod(invitation(one),'Friend')
 const approved=await approveRequest(one,await verifyRequest(one,joined.request))
 const friend=await receiveApproval(joined.pod,approved.approval)
 const another=await createProgressCode(approved.pod,{}, {gym:true,habits:false,weight:false,goals:false,nutrition:false})
 const unrelated=await joinOfflinePod(invitation(two),'Friend')
 await expect(receiveApproval(unrelated.pod,approved.approval)).rejects.toThrow()
 const wrongPod=await approveRequest(two,await verifyRequest(two,unrelated.request))
 await expect(importProgressCode(await receiveApproval(unrelated.pod,wrongPod.approval),another)).rejects.toThrow()
 expect(friend.phase).toBe('paired')
})

test.beforeEach(async({page})=>{
 await page.goto('/')
 await page.evaluate(()=>{localStorage.clear();localStorage.setItem('jacked-onboarding-finished-v1','1')})
 await page.reload()
})
async function openFriends(page:any){
 await openSection(page,'Friend Progress')
}
test('Free Pods are accessible by default with no Supabase account and keep the water animation',async({page})=>{
 await openFriends(page)
 await expect(page.getByRole('heading',{name:'Private Friend Pod'})).toBeVisible()
 await expect(page.getByRole('heading',{name:'Connect your private cloud'})).toHaveCount(0)
 await page.getByRole('textbox',{name:'Offline Pod your name'}).fill('Naveen')
 await page.getByRole('textbox',{name:'Offline Pod name'}).fill('My Gym Pod')
 await page.getByRole('button',{name:'Create free Pod'}).click()
 await expect(page.getByText('My Gym Pod',{exact:true}).first()).toBeVisible()
 await expect(page.getByRole('textbox',{name:'Offline invitation code'})).toHaveValue(/^JACKED-INVITE-1:/)
 await page.reload();await openFriends(page)
 await expect(page.getByRole('textbox',{name:'Offline invitation code'})).toHaveValue(/^JACKED-INVITE-1:/)
 await openSection(page,'Hydration')
 await expect(page.getByRole('heading',{name:'Hydration'}).first()).toBeVisible()
})

test('two independent phone sessions can pair and read consented progress without a cloud service',async({page,browser})=>{
 await openFriends(page)
 await page.getByRole('textbox',{name:'Offline Pod your name'}).fill('Creator')
 await page.getByRole('button',{name:'Create free Pod'}).click()
 const invitationCode=await page.getByRole('textbox',{name:'Offline invitation code'}).inputValue()
 const second=await browser.newContext()
 try{
  const friend=await second.newPage()
  await friend.goto(page.url())
  // A second Android installation needs to clear its one-time welcome first.
  await friend.getByRole('button',{name:'Continue to JACKED'}).click()
  await openFriends(friend)
  await friend.getByRole('textbox',{name:'Offline Pod your name'}).fill('Buddy')
  await friend.getByRole('textbox',{name:'Offline Pod invitation'}).fill(invitationCode)
  await friend.getByRole('button',{name:'Join from invitation'}).click()
  const request=await friend.getByRole('textbox',{name:'Offline join request code'}).inputValue()
  await page.getByRole('textbox',{name:'Offline join request'}).fill(request)
  await page.getByRole('button',{name:'Review request'}).click()
  await expect(page.getByText('Request from Buddy')).toBeVisible()
  await page.getByRole('button',{name:'Approve friend'}).click()
  const approvalCode=await page.evaluate(()=>JSON.parse(localStorage.getItem('jacked-offline-friend-pods-v1')||'{}').lastApproved)
  expect(approvalCode).toMatch(/^JACKED-APPROVE-1:/)
  await friend.getByRole('textbox',{name:'Offline approval code'}).fill(approvalCode)
  await friend.getByRole('button',{name:'Confirm approval'}).click()
  await expect(friend.getByText('Paired',{exact:true})).toBeVisible()
  await page.getByRole('checkbox',{name:'Offline share Gym & workouts'}).check()
  await page.getByRole('button',{name:'Generate encrypted update'}).click()
  const update=await page.getByRole('textbox',{name:'Encrypted progress code'}).inputValue()
  await friend.getByRole('textbox',{name:'Encrypted friend update'}).fill(update)
  await friend.getByRole('button',{name:"Import friend's update"}).click()
  await expect(friend.getByText('Workout sessions')).toBeVisible()
  await expect(friend.getByText('No friend update imported yet.')).toHaveCount(0)
  const {text}=await friend.evaluate(()=>({text:localStorage.getItem('grind-mode-tracker-local-v3')}))
  expect(text===null||typeof text==='string').toBe(true)
 }finally{await second.close()}
})
