import {foodScan} from './food-scan.mjs'
/**
 * Optional personal Gemini backend for Shadow AI.
 * No API key is embedded in GRIND MODE; configure Worker secrets.
 * Explicit Bearer access code is required. Do not deploy with empty secrets.
 */
const json=(data,status=200,origin='')=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json;charset=utf-8','cache-control':'no-store',...(origin?{'access-control-allow-origin':origin,'vary':'Origin'}:{})}})
function allowed(origin,env){
 const permitted=(env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean)
 return origin&&permitted.includes(origin)?origin:''
}
function eq(a,b){
 if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false
 let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i)
 return diff===0
}
export default {
 async fetch(request,env){
  const origin=request.headers.get('Origin')||''
  const cors=allowed(origin,env)
  if(origin&&!cors)return json({error:'Origin not allowed'},403)
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{
   'access-control-allow-origin':cors,'access-control-allow-methods':'POST,OPTIONS',
   'access-control-allow-headers':'content-type,authorization',
   'access-control-max-age':'3600','vary':'Origin'
  }})
  if(request.method!=='POST')return json({error:'POST required'},405,cors)
  if(!env.SHADOW_ACCESS_TOKEN||env.SHADOW_ACCESS_TOKEN.length<20)return json({error:'Proxy secrets not configured'},503,cors)
  const bearer=request.headers.get('Authorization')||''
  if(!bearer.startsWith('Bearer ')||!eq(bearer.slice(7),env.SHADOW_ACCESS_TOKEN))return json({error:'Unauthorized'},401,cors)
  if(new URL(request.url).pathname.endsWith('/food-scan'))return foodScan(request,env,json,cors)
  if(!env.GEMINI_API_KEY)return json({error:'Gemini chat not configured'},503,cors)
  if(Number(request.headers.get('content-length')||0)>20000)return json({error:'Request too large'},413,cors)
  let content
  try{content=await request.text();if(content.length>20000)throw Error('too long')}catch{return json({error:'Request too large'},413,cors)}
  let input
  try{input=JSON.parse(content)}catch{return json({error:'Invalid JSON'},400,cors)}
  if(input.app!=='GRIND MODE'||typeof input.message!=='string'||input.message.length<1||input.message.length>1500)return json({error:'Invalid input'},400,cors)
  const history=Array.isArray(input.history)?input.history.slice(-8).filter(x=>typeof x?.text==='string'&&(x.role==='you'||x.role==='shadow')).map(x=>({role:x.role,text:x.text.slice(0,750)})):[]
  const summary=input.summary&&typeof input.summary==='object'?{
   workouts:Number(input.summary.workouts)||0,
   meals:Number(input.summary.meals)||0,
   proteinToday:Number(input.summary.proteinToday)||0
  }:{}
  const prompt=[
    'You are Shadow, the concise, encouraging training, habits, nutrition and discipline coach in GRIND MODE.',
    'Use only the provided app summary; never make up biometric data or claim access to devices.',
    'Do not diagnose, prescribe medicine, prescribe extreme calorie goals or give financial guarantees.',
    'If asked for dangerous health changes, recommend appropriate professional help.',
    'Reply in friendly, actionable English. Keep it under 250 words.',
    'APP SUMMARY: '+JSON.stringify(summary),
    'RECENT CHAT: '+JSON.stringify(history),
    'USER: '+input.message
  ].join('\n')
  const model=(env.GEMINI_MODEL||'gemini-2.5-flash').replace(/[^a-zA-Z0-9._-]/g,'')
  let response
  try{response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
   method:'POST',headers:{'content-type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
   body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:.5,maxOutputTokens:500}}),
   signal:AbortSignal.timeout(23000)
  })}catch{return json({error:'Gemini connection failed'},502,cors)}
  if(!response.ok)return json({error:'Gemini server error',status:response.status},502,cors)
  let result
  try{result=await response.json()}catch{return json({error:'Invalid Gemini response'},502,cors)}
  const reply=result?.candidates?.[0]?.content?.parts?.filter(x=>typeof x?.text==='string').map(x=>x.text).join('\n')||''
  if(!reply)return json({error:'No reply received; model may have blocked the request'},502,cors)
  return json({reply:reply.slice(0,5000)},200,cors)
 }
}
