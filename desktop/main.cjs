'use strict'
const {app,BrowserWindow,net,protocol,shell}=require('electron')
const {resolve,sep,extname,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const {existsSync}=require('node:fs')
protocol.registerSchemesAsPrivileged([{scheme:'jacked',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}])
app.setAppUserModelId('com.jacked.desktop')
const ROOT=resolve(__dirname,'web')
const ENTRY='jacked://app/index.html'
function safeFile(url){
 const path=decodeURIComponent(new URL(url).pathname)
 const relative=path==='/'?'index.html':path.replace(/^\/+/,'')
 const resolved=resolve(ROOT,relative)
 if(resolved!==ROOT&&!resolved.startsWith(ROOT+sep))return null
 if(!extname(resolved))return join(resolved,'index.html')
 return resolved
}
app.whenReady().then(()=>{
 protocol.handle('jacked',request=>{
  const target=safeFile(request.url)
  if(!target||!existsSync(target))return new Response('Not found',{status:404})
  return net.fetch(pathToFileURL(target).toString())
 })
 const win=new BrowserWindow({width:1180,height:820,minWidth:390,minHeight:620,title:'JACKED',icon:join(__dirname,'jacked.ico'),backgroundColor:'#08090D',autoHideMenuBar:true,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}})
 win.webContents.setWindowOpenHandler(({url})=>{
  if(/^https:\/\//i.test(url))void shell.openExternal(url)
  return {action:'deny'}
 })
 win.webContents.on('will-navigate',(event,url)=>{
  if(!url.startsWith('jacked://app/')){
   event.preventDefault()
   if(/^https:\/\//i.test(url))void shell.openExternal(url)
  }
 })
 void win.loadURL(ENTRY)
})
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
