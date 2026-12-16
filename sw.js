const version='mindsprint-v5-02'
const files=['./','./index.html','./style.css','./app.js','./views.js','./model.js','./play.js','./store.js',
 './art.js','./schedule.js','./cloud.js','./config.js','./icon.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png']
const paths=new Set(files.map(p=>new URL(p,self.registration.scope).pathname))
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files.map(p=>new Request(p,{cache:'reload'}))))))
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('mindsprint-v5-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==location.origin||!paths.has(u.pathname))return
 e.respondWith(caches.open(version).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
self.addEventListener('push',e=>{
 const m=e.data?.json().data||{}
 e.waitUntil(self.registration.showNotification('MindSprint',{body:m.body||'Your workout is ready.',icon:'./icon-192.png',tag:m.kind||'daily'}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil((async()=>{
  const list=await self.clients.matchAll({type:'window'})
  const w=list.find(c=>c.url.startsWith(self.registration.scope))
  if(w)return w.focus()
  return self.clients.openWindow(self.registration.scope)
 })())
})
