import deck from './rare-data.js'
import {random} from './model.js'

export const points=[10,30,60,85,100]
export const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]/g,'')
const memo=new Map()
export function topics(lang){
 if(memo.has(lang))return memo.get(lang)
 const j=lang==='es'?1:0
 const result=deck.map(([group,en,es,rows],id)=>{
  const answers=rows.map(([a,b,x,y],i)=>{
   const names=(j&&b?b:a).split('/')
   const name=names[0]
   return {i,name,key:normalize(name),rank:j?y:x,aliases:[...new Set([...names,a.split('/')[0],...a.split('/'),...b.split('/')].map(normalize).filter(Boolean))]}
  })
  return {id,group,title:j?es:en,answers}
 })
 // Inherit whole categories. Keep existing IDs stable for old profiles.
 for(const [to,from] of [[2,38],[22,21],[39,13],[39,15],[39,19],[39,16]]){
  const target=result[to],keys=new Set(target.answers.flatMap(a=>a.aliases))
  for(const a of result[from].answers){
   if(a.aliases.some(k=>keys.has(k)))continue
   target.answers.push({...a,i:1000+from*100+a.i,rank:Math.round(16+.78*a.rank)})
   for(const k of a.aliases)keys.add(k)
  }
 }
 memo.set(lang,result)
 return result
}
// Only keep distinct subsets with several legitimate answers. Letter rules
// use the displayed language, so a shared challenge carries its language.
const optionsByTopic=new WeakMap()
export function variants(topic,lang){
 const cached=optionsByTopic.get(topic)
 if(cached?.lang===lang)return cached.list
 const list=[{...topic,rule:'',code:topic.id+'-0'}],sets=new Set()
 const add=(en,es,test)=>{
  const answers=topic.answers.filter(a=>test(a.key))
  const key=answers.map(a=>a.i).join()
  if(answers.length<5||answers.length===topic.answers.length||sets.has(key))return
  sets.add(key)
  list.push({...topic,answers,fits:test,rule:lang==='es'?es:en,code:topic.id+'-'+list.length})
 }
 for(const l of 'aeiorsntulcmdpbghfvy'){
  add('Contains '+l.toUpperCase(),'Contiene '+l.toUpperCase(),s=>s.includes(l))
  if(topic.answers.filter(a=>a.key.includes(l)).length>=4)
   add('Leave out the letter '+l.toUpperCase(),'Sin la letra '+l.toUpperCase(),s=>!s.includes(l))
 }
 for(const n of [4,5,6,7,8,9,10]){
  add(n+' letters or fewer',n+' letras o menos',s=>s.length<=n)
  add(n+' letters or more',n+' letras o más',s=>s.length>=n)
 }
 for(const [a,b] of ['af','gl','mr','sz','am','nz']){
  const span=(a+'–'+b).toUpperCase()
  add('Starts with '+span,'Empieza con '+span,s=>s[0]>=a&&s[0]<=b)
 }
 add('Use the same letter at least twice, anywhere in the name','Usa una misma letra al menos dos veces en el nombre',s=>new Set(s).size<s.length)
 add('Use each letter only once','Usa cada letra una sola vez',s=>new Set(s).size===s.length)
 optionsByTopic.set(topic,{list,lang})
 return list
}
function shuffle(a,rng){
 const copy=a.slice()
 for(let i=copy.length-1;i>0;i--){
  const k=Math.floor(rng()*(i+1))
  ;[copy[i],copy[k]]=[copy[k],copy[i]]
 }
 return copy
}
export function round(lang,seed,recent=[],bonus=[]){
 const rng=random('rare1'+seed),pool=topics(lang)
 const used=new Set(recent.map(c=>Number(c.split('-')[0])))
 const available=shuffle(pool,rng).sort((a,b)=>Number(used.has(a.id))-Number(used.has(b.id)))
 const chosen=[]
 const count=group=>chosen.filter(q=>q.group===group).length
 // Limit geography to one slot. Everyday prompts have the largest bank.
 for(const group of ['Life','Food','Nature','Play',rng()<.75?'Map':'Cities']){
  chosen.push(available.find(q=>q.group===group))
 }
 for(const q of available){
  if(chosen.length===7)break
  if(!['Map','Cities'].includes(q.group)&&!chosen.includes(q)&&count(q.group)<2)chosen.push(q)
 }
 if(bonus.length)chosen[6]=shuffle(bonus,rng)[0]
 // First prompt is always open. Three prompts add a word constraint.
 const mixed=shuffle(chosen,rng)
 const open=mixed.findIndex(q=>!recent.includes(q.id+'-0')&&q.group!=='Cities')
 if(open>0)[mixed[0],mixed[open]]=[mixed[open],mixed[0]]
 return mixed.map((q,i)=>{
  if(q.bonus)return q
  const options=variants(q,lang)
  if((i===0||![1,3,5].includes(i))&&!recent.includes(options[0].code))return options[0]
  const fresh=options.slice(1).filter(o=>!recent.includes(o.code))
  return (fresh.length?shuffle(fresh,rng)[0]:options[0])
 })
}
function typo(x,y){
 if(Math.min(x.length,y.length)<5||Math.abs(x.length-y.length)>1)return false
 if(x.length<y.length)return typo(y,x)
 let i=0
 while(i<x.length&&x[i]===y[i])i++
 if(x.length>y.length)return x.slice(i+1)===y.slice(i)
 return x.slice(i+1)===y.slice(i+1)||(x[i]===y[i+1]&&x[i+1]===y[i]&&x.slice(i+2)===y.slice(i+2))
}
export function match(q,value,lang){
 const raw=normalize(value)
 if(!raw||/\d/.test(raw)&&!q.bonus)return {}
 const all=q.bonus?q.answers:topics(lang)[q.id].answers
 const text=normalize(value.trim().replace(/^(a|an|the|los|las|el|la|una|un|unos|unas)\s+/i,''))
 const forms=new Set([raw,text])
 if(text.length>3&&text.endsWith('s'))forms.add(text.slice(0,-1))
 if(text.length>4&&text.endsWith('es'))forms.add(text.slice(0,-2))
 if(text.endsWith('ies'))forms.add(text.slice(0,-3)+'y')
 if(q.title==='A tree')forms.add(text.replace(/tree$/,''))
 let answer=all.find(a=>a.key===raw)||all.find(a=>a.aliases.some(n=>forms.has(n)))
 if(!answer){
  const close=all.filter(a=>a.aliases.some(n=>typo(text,n)))
  if(close.length===1)answer=close[0]
 }
 if(!answer)return {}
 return q.answers.includes(answer)?{answer}:{excluded:answer}
}
export function score(q,a,runs=[]){
 const responses=runs.flatMap(r=>r.picks).filter(p=>p.startsWith(q.id+':'))
 const count=responses.filter(p=>p===q.id+':'+a.i).length
 // A small prior prevents one early response from dominating. Blend
 // conditional rarity and prior rank, then discount frequent repeat picks.
 const relative=q.answers.filter(b=>b.rank<a.rank).length/(q.answers.length-1)
 const rank=.55*relative+.45*a.rank/100-.65*count/(responses.length+4)
 return points[rank<.19?0:rank<.46?1:rank<.77?2:rank<.93?3:4]
}
export function mergeRare(...lists){
 const valid=lists.flat().filter(r=>r&&/^[a-f0-9-]{36}$/.test(r.id)&&Number.isSafeInteger(r.time)&&
  ['daily','free','family','relax'].includes(r.mode)&&['en','es'].includes(r.lang)&&
  Number.isInteger(r.total)&&r.total>=0&&r.total<=700&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&
  Array.isArray(r.picks)&&r.picks.length<=7&&r.picks.every(k=>/^\d{1,4}:\d{1,5}$/.test(k))&&
  Array.isArray(r.codes)&&r.codes.length===7&&r.codes.every(k=>/^\d{1,4}-\d{1,4}$/.test(k)))
 return [...new Map(valid.map(r=>[r.id,{id:r.id,time:r.time,mode:r.mode,lang:r.lang,total:r.total,date:r.date,picks:r.picks,codes:r.codes}])).values()].sort((a,b)=>a.time-b.time).slice(-80)
}

// Only hashed question/answer IDs and approved score tiers are retained.
export function mergeKnowledge(...lists){
 const scores=new Map()
 for(const list of lists)if(Array.isArray(list))for(const entry of list){
  if(typeof entry==='string'&&/^[a-f0-9]{64}:(10|30|60|85|100)$/.test(entry))scores.set(entry.slice(0,64),entry)
 }
 return Array.from(scores.values()).slice(-200)
}
