import test from 'node:test'
import assert from 'node:assert/strict'
import {topics,variants,match,score,round,mergeRare,points} from '../rare-engine.js'
import {parsePack} from '../rare-ai.js'
import {clean} from '../store.js'
import {fresh} from '../model.js'

for(const lang of ['en','es']){
 test(lang+' prompts have real choices and valid rankings',()=>{
  const all=topics(lang).flatMap(t=>variants(t,lang))
  assert.ok(all.length>1000)
  assert.equal(new Set(all.map(q=>q.code)).size,all.length)
  for(const q of all){
   assert.ok(q.answers.length>=5)
   for(const a of q.answers)assert.ok(a.key&&a.rank>=0&&a.rank<100)
   assert.ok(points.includes(score(q,q.answers[0])))
  }
 })
 test(lang+' shared rounds repeat, solo rounds rotate',()=>{
  const first=round(lang,'2026-12-19')
  assert.deepEqual(first,round(lang,'2026-12-19'))
  const seen=first.map(q=>q.code)
  const next=round(lang,'newseed',seen)
  assert.equal(new Set(next.map(q=>q.id)).size,7)
  assert.ok(next.every(q=>!seen.includes(q.code)))
  assert.ok(!next[0].rule)
  const q=next.find(q=>q.rule)
  const blocked=topics(lang)[q.id].answers.find(a=>!q.answers.includes(a))
  assert.ok(match(q,blocked.name,lang).excluded)
 })
}
test('alternate names, accents, articles, plurals, typo and invalid answer',()=>{
 const q=topics('en')[0]
 for(const name of ['plane','avion','AVIÓN','an airplane','airplanes','airplnae'])
  assert.equal(match(q,name,'en').answer.i,0)
 for(const word of ['','!','not in this list','1234'])assert.deepEqual(match(q,word,'en'),{})
})
test('repeat answers decay in solo play and challenge scores stay fixed',()=>{
 const q=topics('en')[0],a=q.answers.at(-1)
 const baseline=score(q,a)
 assert.ok(score(q,a,Array(10).fill({picks:['0:'+a.i]}))<baseline)
 assert.equal(score(q,a),baseline)
})
test('profile history merges, stays bounded, and survives backup without typed text',()=>{
 const rare=Array.from({length:90},(_,time)=>({id:crypto.randomUUID(),date:'2026-12-19',mode:'daily',time,lang:'en',picks:['1:2'],total:100,codes:Array(7).fill('2-0'),raw:'omit me'}))
 const saved=clean({...fresh(),rare})
 assert.equal(saved.rare.length,80)
 assert.deepEqual(mergeRare(saved.rare,rare,[null,{}]),saved.rare)
 assert.equal(saved.rare[0].time,10)
 assert.ok(!('raw' in saved.rare[0]))
})
test('weekly AI pack rejects missing and duplicate answers',()=>{
 assert.deepEqual(parsePack([null,{}, {title:'Things',answers:Array(30).fill('ball')}]),[])
 const pack=parsePack([{title:'Food',answers:topics('en')[12].answers.map(a=>a.name)}])
 assert.equal(pack.length,1)
 assert.equal(round('en','bonus',[],pack).filter(q=>q.bonus).length,1)
})
