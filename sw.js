const version='mindsprint-v5-08'
const files=['./rare-ocean.js','./rare.js','./rare-engine.js','./rare-data.js','./rare-ai.js','./rare-art.svg','./rare.css','./','./index.html','./style.css','./app.js','./views.js','./model.js','./play.js','./store.js',
 './guide.js','./i18n.js','./art.js','./schedule.js','./cloud.js','./config.js','./icon.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png']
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
// Localize existing scheduler payloads too, without requiring a backend upgrade.
const messages={
 daily:'Tu entrenamiento de cinco juegos está listo.',
 streak:'Juega hoy para mantener tu racha.',
 weekly:'Tu informe semanal está listo en Progreso.',
 challenge:'Alguien de tu familia jugó el reto de hoy. Consulta la clasificación.'
}
const localeKey=new URL('notification-locale',self.registration.scope).href
self.addEventListener('message',e=>{
 const lang=e.data?.language
 if(lang==='es'||lang==='en')e.waitUntil(caches.open(version).then(c=>c.put(localeKey,new Response(lang))))
})
self.addEventListener('push',e=>e.waitUntil((async()=>{
 const m=e.data?.json().data||{}
 const locale=await (await caches.match(localeKey))?.text()||navigator.language
 const kind=m.kind||'daily'
 const body=locale.startsWith('es')&&Object.hasOwn(messages,kind)?messages[kind]:m.body||'Your workout is ready.'
 await self.registration.showNotification('MindSprint',{body,icon:'./icon-192.png',tag:kind})
})()))
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil((async()=>{
  const list=await self.clients.matchAll({type:'window'})
  const w=list.find(c=>c.url.startsWith(self.registration.scope))
  if(w)return w.focus()
  return self.clients.openWindow(self.registration.scope)
 })())
})
