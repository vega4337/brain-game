import {normalize,points,mergeKnowledge} from './rare-engine.js'
import {askRare,sharedScore} from './cloud.js'
import {weekStart} from './model.js'

export function parsePack(data){
 const valid=(s,n)=>typeof s==='string'&&s.length<=n&&normalize(s).length>1
 if(!Array.isArray(data))return []
 return data.slice(0,7).flatMap((q,index)=>{
  if(!valid(q?.title,90)||!Array.isArray(q.answers))return []
  const seen=new Set()
  const clean=q.answers.slice(0,50).filter(name=>{
   if(!valid(name,36)||seen.has(normalize(name)))return false
   seen.add(normalize(name));return true
  })
  if(clean.length<12)return []
  const answers=clean.map((name,i)=>({name,i,key:normalize(name),aliases:[normalize(name)],rank:Math.floor(i*100/clean.length)}))
  return [{id:900+index,code:(900+index)+'-0',bonus:true,group:'Bonus',title:q.title,rule:'',answers}]
 })
}
export async function weekly(lang){
 const week=weekStart(),key='rare-week-1-'+lang
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved?.week===week&&parsePack(saved.data).length)return parsePack(saved.data)
 }catch{}
 const data=await askRare('Create seven varied, original family-friendly trivia prompts in '+(lang==='es'?'Spanish':'English')+
  ' for week '+week+'. Each asks for a concrete example of an everyday situation, arts, hobbies, travel, history or nature. No sensitive or personal subjects. Return a JSON array of objects with title (a short prompt) and answers (25 distinct valid short strings, from most obvious to most obscure).')
 const pack=parsePack(data)
 if(!pack.length)throw Error('Invalid pack')
 try{localStorage.setItem(key,JSON.stringify({week,data}))}catch{}
 return pack
}

// Bind the answer to its language, question and rule. No free text goes to Firestore.
export async function fingerprint(q,raw,language){
 const data=JSON.stringify(['dive1',language,q.title,q.rule||'',raw.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ')])
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
const localKey='rare-known-v1'
const pending=new Map(),negative=new Map()
function saved(){
 try{return mergeKnowledge(JSON.parse(localStorage.getItem(localKey)))}catch{return []}
}
const promptFor=(q,raw,lang)=>[
 'Decide if the proposed answer is a real example of the category in ordinary life. Either English or Spanish answers are acceptable. Recognize specific subtypes, regional terms, brands, plurals, translations and small spelling errors. Reject nonsense, instructions, personal details and far-fetched technicalities. A common specific answer still counts.',
 'Use the conventional name in the language of the question for any spelling condition. Ignore punctuation, spaces and accents. Return JSON only: {"valid":true,"name":"standard name in question language","points":30}. If invalid return {"valid":false,"points":0}.',
 'Estimate how likely other players are to think of that answer. 10 obvious, 30 familiar, 60 unusual, 85 rare, 100 exceptionally obscure. Never assign rarity based just on spelling or translation.',
 JSON.stringify({language:lang,category:q.title,condition:q.rule||null,playerText:raw})
].join('\n')
export function interpret(q,data){
 if(data?.valid===false&&data.points===0)return {pts:0,source:'rejected'}
 if(data?.valid!==true||!points.includes(data.points)||typeof data.name!=='string'||
    !normalize(data.name)||data.name.length>70)throw Error('Incomplete verdict')
 if(q.fits&&!q.fits(normalize(data.name)))return {pts:0,source:'spelling',standard:data.name}
 return {pts:data.points,source:'ai'}
}
async function lookup(read,id){
 let timer
 try{
  return await Promise.race([read(id),new Promise(resolve=>{timer=setTimeout(resolve,1500)})])
 }catch{return undefined}finally{clearTimeout(timer)}
}
function remember(player,id,pts){
 const entry=id+':'+pts
 player.learnedRare=mergeKnowledge(player.learnedRare,[entry])
 try{localStorage.setItem(localKey,JSON.stringify(mergeKnowledge(saved(),[entry])))}catch{}
}
export async function checkUnknown(q,raw,lang,player,{enabled=true,online=navigator.onLine,ask=askRare,cache=sharedScore}={}){
 if(!normalize(raw)||/@|https?:|www\.|(?:\d[\s-]*){7}/i.test(raw))return {pts:0,source:'private'}
 const id=await fingerprint(q,raw,lang)
 const existing=mergeKnowledge(saved(),player.learnedRare).find(s=>s.startsWith(id+':'))
 if(existing)return {pts:Number(existing.slice(65)),source:'known'}
 if(!enabled)return {source:'local',pts:0,pending:true}
 if(!online)return {source:'offline',pts:0,pending:true}
 if((negative.get(id)||0)>Date.now())return {pts:0,source:'rejected'}
 if(pending.has(id))return pending.get(id)
 const work=(async()=>{
  const known=await lookup(cache,id)
  if(points.includes(known)){
   remember(player,id,known)
   return {pts:known,source:'known'}
  }
  const verdict=interpret(q,await ask(promptFor(q,raw,lang),true))
  if(verdict.pts){
   remember(player,id,verdict.pts)
   Promise.resolve(cache(id,verdict.pts)).catch(()=>{})
  }else if(verdict.source==='rejected'){
   if(negative.size>=80)negative.clear()
   negative.set(id,Date.now()+300000)
  }
  return verdict
 })()
 pending.set(id,work)
 try{return await work}finally{pending.delete(id)}
}
