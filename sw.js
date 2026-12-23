const CACHE='agnivanam-4.0.5'
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const list=await (await fetch('assets.txt',{cache:'no-store'})).text()
 const cache=await caches.open(CACHE)
 await cache.addAll(list.trim().split(/\s+/))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if((k.startsWith('fireline-')||k.startsWith('unburn-')||k.startsWith('agnivanam-'))&&k!==CACHE)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||u.pathname.startsWith('/api/')||e.request.method!=='GET')return
 e.respondWith((async()=>await caches.match(u.pathname==='/'?'index.html':u.pathname,{ignoreSearch:true})||fetch(e.request))())
})
