/** JACKED Offline Friend Pods
 * Serverless invitation, approval and authenticated encrypted progress exchange.
 * Uses the browser Web Crypto API and phone share sheet; no cloud dependencies.
 * Manual exchange, NOT unattended background/Internet synchronization.
 */
import {type PodFlags,type PodMetric,emptyFlags} from './pods-data'
const storeKey='jacked-offline-friend-pods-v1'
const maxText=16000
const prefixes={
 invite:'JACKED-INVITE-1:',
 request:'JACKED-REQUEST-1:',
 approve:'JACKED-APPROVE-1:',
 progress:'JACKED-UPDATE-1:',
 revoke:'JACKED-REVOKE-1:'
}
export type OfflinePeer={
 id:string;name:string;role:'owner'|'friend';podId:string;podName:string;
 friendId?:string;friendName?:string;inviteKey?:string;inviteExpiry?:number;
 secret?:string;phase:'inviting'|'pending'|'paired';pendingFriend?:{id:string;name:string};
 created:number;flags:PodFlags;lastSent?:number;friendUpdate?:{sent:number;metrics:PodMetric;flags:PodFlags};lastApproved?:string;lastRequest?:string
}
const encoder=new TextEncoder(), decoder=new TextDecoder()
function base64u(value:Uint8Array){let binary='';for(let i=0;i<value.length;i+=8192)binary+=String.fromCharCode(...value.subarray(i,i+8192))
 return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')
}
function unbase64u(text:string):Uint8Array<ArrayBuffer>{
 if(!/^[A-Za-z0-9_-]+$/.test(text))throw Error('Invalid pairing code')
 const str=atob(text.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-text.length%4)%4))
 return Uint8Array.from(str,c=>c.charCodeAt(0))
}
function random(n:number){const bytes=new Uint8Array(n);crypto.getRandomValues(bytes);return base64u(bytes)}
function jsonDecode(str:string):any{try{return JSON.parse(decoder.decode(unbase64u(str)))}catch{throw Error('Code is damaged or incomplete. Copy the entire message.')}} 
function encode(prefix:string,obj:unknown){return prefix+base64u(encoder.encode(JSON.stringify(obj)))}
function decode(prefix:string,text:string):any{
 const raw=text.trim()
 const pos=raw.indexOf(prefix)
 if(pos<0||raw.length>maxText)throw Error('This is not the expected JACKED code')
 const portion=raw.slice(pos+prefix.length).split(/\s/)[0]
 if(!portion)throw Error('Paste the complete JACKED code')
 return jsonDecode(portion)
}
function cleanName(name:string){const n=name.trim().slice(0,42);if(!n)throw Error('Enter a name first');return n}
function checkId(s:unknown){if(typeof s!=='string'||!/^[A-Za-z0-9_-]{16,50}$/.test(s))throw Error('Invalid Pod identifier');return s}
function bytes(s:string):Uint8Array<ArrayBuffer>{return unbase64u(s)}
async function aesKey(key:string){
 const raw=bytes(key);if(raw.byteLength!==32)throw Error('Invalid Pod secret')
 return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
}
async function seal(key:string,value:unknown){
 const iv=new Uint8Array(12);crypto.getRandomValues(iv)
 const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aesKey(key),encoder.encode(JSON.stringify(value))))
 return {iv:base64u(iv),ct:base64u(ciphertext)}
}
async function open(key:string,packet:any):Promise<any>{
 try{
  if(!packet||typeof packet.iv!=='string'||typeof packet.ct!=='string')throw Error()
  if(bytes(packet.iv).byteLength!==12)throw Error()
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(packet.iv)},await aesKey(key),bytes(packet.ct))
  return JSON.parse(decoder.decode(data))
 }catch{throw Error('This code does not match your paired Pod, or it was modified.')}
}
async function requestMac(secret:string,input:string){
 const k=await crypto.subtle.importKey('raw',bytes(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return base64u(new Uint8Array(await crypto.subtle.sign('HMAC',k,encoder.encode(input))))
}
const safeFlag=(v:any):PodFlags=>({
 gym:v?.gym===true,habits:v?.habits===true,weight:v?.weight===true,
 goals:v?.goals===true,nutrition:v?.nutrition===true
})
export function readOfflinePod():OfflinePeer|null{
 try{
  const value=localStorage.getItem(storeKey)
  if(!value)return null
  const p=JSON.parse(value)
  return p&&typeof p==='object'&&typeof p.id==='string'&&typeof p.podId==='string'
   ?({...p,flags:safeFlag(p.flags)} as OfflinePeer):null
 }catch{return null}
}
export function saveOfflinePod(p:OfflinePeer|null){
 if(!p)localStorage.removeItem(storeKey)
 else localStorage.setItem(storeKey,JSON.stringify(p))
}
export function createOfflinePod(podName:string,name:string,now=Date.now()):OfflinePeer{
 return {id:random(16),name:cleanName(name),role:'owner',podId:random(16),
  podName:cleanName(podName),inviteKey:random(32),inviteExpiry:now+48*3600000,
  phase:'inviting',created:now,flags:{...emptyFlags}}
}
export function invitation(p:OfflinePeer):string{
 if(p.role!=='owner'||p.phase!=='inviting'||!p.inviteKey||!p.inviteExpiry)throw Error('No invitation available')
 if(Date.now()>p.inviteExpiry)throw Error('This invitation expired. Create a new Pod.')
 return encode(prefixes.invite,{v:1,p:p.podId,n:p.podName,o:p.name,k:p.inviteKey,e:p.inviteExpiry})
}
export function previewInvite(text:string,now=Date.now()){
 const obj=decode(prefixes.invite,text)
 if(obj?.v!==1||!Number.isFinite(obj.e)||obj.e<=now||obj.e>now+8*86400000)throw Error('Invitation expired or invalid')
 checkId(obj.p)
 if(typeof obj.k!=='string'||bytes(obj.k).byteLength!==32)throw Error('Invitation secret is invalid')
 return {podId:obj.p,podName:cleanName(obj.n),ownerName:cleanName(obj.o),secret:obj.k,expiry:obj.e}
}
export async function joinOfflinePod(text:string,myName:string,now=Date.now()):Promise<{pod:OfflinePeer;request:string}>{
 const invite=previewInvite(text,now)
 const id=random(16),name=cleanName(myName)
 const signature=await requestMac(invite.secret,invite.podId+'|'+id+'|'+name)
 const p:OfflinePeer={id,name,role:'friend',podId:invite.podId,podName:invite.podName,
  friendName:invite.ownerName,inviteKey:invite.secret,inviteExpiry:invite.expiry,phase:'pending',
  created:now,flags:{...emptyFlags}}
 const request=encode(prefixes.request,{v:1,p:p.podId,f:id,n:name,h:signature})
 return {pod:{...p,lastRequest:request},request}
}
export async function verifyRequest(owner:OfflinePeer,text:string):Promise<{id:string;name:string}>{
 if(owner.role!=='owner'||owner.phase!=='inviting'||!owner.inviteKey)throw Error('Create a new invitation first')
 const req=decode(prefixes.request,text)
 if(req.v!==1||req.p!==owner.podId)throw Error('Request is not for your Pod')
 const id=checkId(req.f),name=cleanName(req.n)
 const expected=await requestMac(owner.inviteKey,owner.podId+'|'+id+'|'+name)
 if(expected!==req.h)throw Error('Join request could not be verified')
 if(owner.inviteExpiry&&Date.now()>owner.inviteExpiry)throw Error('Invitation has expired')
 return {id,name}
}
export async function approveRequest(owner:OfflinePeer,friend:{id:string;name:string}):Promise<{pod:OfflinePeer;approval:string}>{
 if(owner.phase!=='inviting'||!owner.inviteKey)throw Error('This invitation is no longer active')
 const secret=random(32)
 const answer={v:1,p:owner.podId,f:friend.id,o:owner.id,s:secret}
 const encrypted=await seal(owner.inviteKey,answer)
 const approval=encode(prefixes.approve,{v:1,p:owner.podId,...encrypted})
 return {pod:{...owner,phase:'paired',friendId:friend.id,friendName:friend.name,secret,
   inviteKey:undefined,inviteExpiry:undefined,pendingFriend:undefined,lastApproved:approval},
   approval}
}
export async function receiveApproval(friend:OfflinePeer,text:string):Promise<OfflinePeer>{
 if(friend.role!=='friend'||friend.phase!=='pending'||!friend.inviteKey)throw Error('Join a Pod before accepting approval')
 const pkt=decode(prefixes.approve,text)
 const msg=await open(friend.inviteKey,pkt)
 if(msg.v!==1||msg.p!==friend.podId||msg.f!==friend.id||typeof msg.s!=='string'||bytes(msg.s).byteLength!==32)
  throw Error('Approval is for someone else or a different Pod')
 return {...friend,secret:msg.s,friendId:checkId(msg.o),phase:'paired',inviteKey:undefined,inviteExpiry:undefined}
}
export async function createProgressCode(p:OfflinePeer,metrics:PodMetric,flags:PodFlags,now=Date.now()):Promise<string>{
 if(p.phase!=='paired'||!p.secret)throw Error('Pair with a friend first')
 const approved:PodMetric={}
 const f=safeFlag(flags)
 if(f.gym&&metrics.gym)approved.gym=metrics.gym
 if(f.habits&&metrics.habits)approved.habits=metrics.habits
 if(f.weight&&metrics.weight)approved.weight=metrics.weight
 if(f.goals&&metrics.goals)approved.goals=metrics.goals
 if(f.nutrition&&metrics.nutrition)approved.nutrition=metrics.nutrition
 const ciphertext=await seal(p.secret,{v:1,p:p.podId,from:p.id,sent:now,flags:f,metrics:approved})
 return encode(prefixes.progress,{v:1,p:p.podId,...ciphertext})
}
export async function importProgressCode(p:OfflinePeer,text:string,now=Date.now()):Promise<OfflinePeer>{
 if(p.phase!=='paired'||!p.secret||!p.friendId)throw Error('Pair with a friend first')
 const pkt=decode(prefixes.progress,text)
 const msg=await open(p.secret,pkt)
 if(msg.v!==1||msg.p!==p.podId||msg.from!==p.friendId)throw Error('This update was not sent by your paired friend')
 if(!Number.isFinite(msg.sent)||msg.sent>now+5*60000||msg.sent<now-60*86400000)throw Error('Update is too old or has an invalid timestamp')
 if(p.friendUpdate&&msg.sent<=p.friendUpdate.sent)throw Error('This update was already imported or an earlier update')
 if(!msg.metrics||typeof msg.metrics!=='object'||Array.isArray(msg.metrics))throw Error('Invalid progress format')
 const f=safeFlag(msg.flags)
 const filtered:PodMetric={}
 for(const category of ['gym','habits','weight','goals','nutrition'] as const){
  const obj=msg.metrics[category]
  if(f[category]&&obj&&typeof obj==='object'&&!Array.isArray(obj)) (filtered as any)[category]=obj
 }
 // No progress photos, money, medical data or other unselected properties are stored.
 return {...p,friendUpdate:{sent:msg.sent,flags:f,metrics:filtered}}
}
export async function createRevokeCode(p:OfflinePeer):Promise<string>{
 if(!p.secret||p.phase!=='paired')throw Error('No active pairing')
 const encrypted=await seal(p.secret,{v:1,p:p.podId,from:p.id,revoke:true})
 return encode(prefixes.revoke,{v:1,p:p.podId,...encrypted})
}
export async function verifyRevokeCode(p:OfflinePeer,text:string):Promise<boolean>{
 if(!p.secret||!p.friendId)return false
 const msg=await open(p.secret,decode(prefixes.revoke,text))
 return msg.v===1&&msg.p===p.podId&&msg.from===p.friendId&&msg.revoke===true
}
export function codeKind(text:string){
 const t=text.trim();return Object.entries(prefixes).find(([,prefix])=>t.includes(prefix))?.[0]||null
}
