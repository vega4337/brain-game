import {mergeRare,mergeKnowledge} from './rare-engine.js'
import {fresh,migrate,keys} from './model.js'
let db
export async function load(){
 db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('mindSprint_db',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('library')
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
 const saved=await new Promise((resolve,reject)=>{
  const r=db.transaction('library').objectStore('library').get('profiles')
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
 if(saved)return saved
 let p=fresh()
 try{
  const v=localStorage.getItem('mindSprint_v4')
  if(v)p=migrate(JSON.parse(v))
 }catch{console.warn('Legacy data unreadable. Original left intact.')}
 const data={players:[p],active:p.id}
 await save(data)
 return data
}
export function save(data){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('library','readwrite')
  tx.objectStore('library').put(data,'profiles')
  tx.oncomplete=resolve
  tx.onabort=()=>reject(tx.error)
 })
}
export function clean(raw){
 const p=fresh()
 if(!raw||typeof raw.name!=='string'||!Array.isArray(raw.sessions))throw Error('Invalid profile')
 p.rare=mergeRare(raw.rare||[])
 p.learnedRare=mergeKnowledge(raw.learnedRare)
 p.name=raw.name.slice(0,24)||'Player'
 p.email=String(raw.email||'').slice(0,180)
 for(const [k,v] of Object.entries(p.prefs)){
  const n=raw.prefs?.[k]
  if(typeof v==='boolean'&&typeof n==='boolean')p.prefs[k]=n
  if(k!=='language'&&typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(n))p.prefs[k]=n
  if(typeof v==='number'&&Number.isInteger(n)&&n>=0&&n<=({theme:3,level:5,weekly:6})[k])p.prefs[k]=n
  if(k==='days'&&Array.isArray(n))p.prefs.days=n.filter(x=>Number.isInteger(x)&&x>=0&&x<7)
 }
 p.prefs.language=['en','es'].includes(raw.prefs?.language)?raw.prefs.language:''
 p.prefs.guides=keys.filter(k=>Array.isArray(raw.prefs?.guides)&&raw.prefs.guides.includes(k))
 const num=n=>Number.isSafeInteger(n)&&n>=0?n:0
 const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)?d:null
 const l=raw.legacy||{}
 p.legacy={plays:num(l.plays),totalScore:num(l.totalScore),bestReactionMs:num(l.bestReactionMs),
  bestScores:Object.fromEntries(keys.map(k=>[k,num(l.bestScores?.[k])])),
  streak:{current:num(l.streak?.current),longest:num(l.streak?.longest),lastDate:date(l.streak?.lastDate)}}
 const ids=new Set()
 for(const s of raw.sessions){
  if(!keys.includes(s.game)||!num(s.t)||s.t>8640000000000000||!date(s.day)||typeof s.id!=='string'||!/^[-a-z0-9]{1,70}$/i.test(s.id))throw Error('Invalid session')
  if(ids.has(s.id))continue
  ids.add(s.id)
  const r={id:s.id,game:s.game,day:s.day,t:s.t,legacy:!!s.legacy}
  for(const k of ['score','index','correct','wrong','accuracy','depth','avgMs','bestMs','streak','d'])r[k]=num(s[k])
  if(r.d<1||r.d>5||r.index>100||r.accuracy>100)throw Error('Invalid score')
  if(typeof s.challenge==='string'&&/^[\w-]{1,60}$/.test(s.challenge))r.challenge=s.challenge
  if(date(s.workout)&&num(s.step)<5&&Array.isArray(s.plan)&&s.plan.length===5&&s.plan.every(k=>keys.includes(k)))
   Object.assign(r,{workout:s.workout,plan:s.plan,step:num(s.step)})
  p.sessions.push(r)
 }
 p.sessions.sort((a,b)=>a.t-b.t)
 return p
}
export function download(name,data,type='application/json'){
 const url=URL.createObjectURL(new Blob([data],{type}))
 const a=document.createElement('a')
 a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
