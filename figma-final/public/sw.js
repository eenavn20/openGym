/* Offline support for Safari and desktop-browser installations only. */
const CACHE='jacked-v8-premium-shell-1'
const SHELL=['./','./index.html','./grind-mode.svg','./manifest.webmanifest']
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
 event.waitUntil(Promise.all([
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('jacked-')&&key!==CACHE).map(key=>caches.delete(key)))),
  self.clients.claim()
 ]))
})
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE)
  try {
   const response=await fetch(request)
   if(response.ok)await cache.put(request,response.clone())
   return response
  } catch {
   const saved=await cache.match(request)
   if(saved)return saved
   if(request.mode==='navigate')return await cache.match('./index.html')||Response.error()
   return Response.error()
  }
 })())
})
