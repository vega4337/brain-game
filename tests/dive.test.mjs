import test from 'node:test'
import assert from 'node:assert/strict'
import {topics,variants,match,score,mergeKnowledge} from '../rare-engine.js'
import {checkUnknown,fingerprint,interpret} from '../rare-ai.js'
import {clean} from '../store.js'
import {ocean} from '../rare-ocean.js'

const trip=topics('en')[2]
const color=topics('en').find(t=>t.title==='A color')
const twice=variants(color,'en').find(q=>q.rule.includes('at least twice'))
const noCall=()=>{throw Error('Unexpected call')}
const accepted={valid:true,name:'packing cube',points:60}
test('packing inherits clothing, preserving the original travel deck',()=>{
 const item=match(trip,'jeans','en').answer
 assert.equal(score(trip,item),30)
 assert.equal(match(trip,'vaqueros','en').answer,item)
 assert.ok(match(trip,'lint roller','en').answer)
 assert.ok(!match(trip,'blue whale','en').answer)
})
test('word constraints apply to the standard name for local and online answers',()=>{
 assert.ok(match(twice,'purple','en').answer)
 assert.ok(match(twice,'azul','en').excluded)
 assert.equal(interpret(twice,{...accepted,name:'chartreuse'}).pts,60)
 assert.equal(interpret(twice,{...accepted,name:'cyan'}).source,'spelling')
 assert.throws(()=>interpret(twice,{...accepted,points:99}))
 assert.throws(()=>interpret(twice,{}))
})
test('deduplicate in-flight checks, cache the award without names, reuse offline',async()=>{
 const user={},calls=[],writes=[]
 const opts={online:true,ask:async (...args)=>{calls.push(args);return accepted},
  cache:async (id,points)=>{if(points)writes.push({id,points})}}
 const submit=word=>checkUnknown(trip,word,'en',user,opts)
 const results=await Promise.all([submit('packing cube'),submit('Packing    Cube')])
 assert.deepEqual(results.map(r=>r.pts),[60,60])
 assert.equal(calls.length,1)
 assert.ok(calls[0][1])
 assert.equal(writes.length,1)
 assert.match(writes[0].id,/^[a-f0-9]{64}$/)
 assert.deepEqual(user.learnedRare,[writes[0].id+':60'])
 const restored=clean({...user,name:'Test',sessions:[]})
 assert.equal((await checkUnknown(trip,'packing cube','en',restored,{online:false})).pts,60)
})
test('hash separates questions, rules and languages',async()=>{
 const id=await fingerprint(color,'green','en')
 for(const [q,l] of [[trip,'en'],[twice,'en'],[color,'es']])assert.notEqual(await fingerprint(q,'green',l),id)
})
test('a shared hit skips the model and a denied read still allows a check',async()=>{
 const shared=await checkUnknown(trip,'wool gloves','en',{},{online:true,cache:async()=>30,ask:noCall})
 assert.equal(shared.pts,30)
 const fresh=await checkUnknown(trip,'cube set','en',{},{online:true,cache:async()=>{throw Error('disabled')},ask:async()=>accepted})
 assert.equal(fresh.pts,60)
})
test('privacy, offline and opt-out paths avoid sending any data',async()=>{
 let calls=0
 const opts={online:true,ask:()=>calls++,cache:()=>calls++}
 const run=(s,o)=>checkUnknown(trip,s,'en',{},{...opts,...o})
 assert.equal((await run('mail@example.com')).source,'private')
 assert.equal((await run('555-555-5555')).source,'private')
 assert.equal((await run('sun lamp',{online:false})).pending,true)
 assert.equal((await run('sun lamp',{enabled:false})).pending,true)
 assert.equal(calls,0)
})
test('a timeout does not poison retries and rejected answers do not enter shared storage',async()=>{
 const player={},cache=async()=>undefined,opts={online:true,cache,ask:async()=>{throw Error('Timeout')}}
 const check=()=>checkUnknown(trip,'qzxv','en',player,opts)
 await assert.rejects(check(),/Timeout/)
 opts.ask=async()=>({valid:false,points:0})
 assert.equal((await check()).source,'rejected')
 assert.equal(player.learnedRare,undefined)
 opts.ask=noCall
 assert.equal((await check()).pts,0)
})
test('backups reject invalid point tiers and bound the profile cache',()=>{
 const ids=Array.from({length:250},(_,i)=>i.toString(16).padStart(64,'0')+':85')
 assert.deepEqual(mergeKnowledge(ids,ids,['bad',ids[0].slice(0,65)+'700']),ids.slice(-200))
})
test('sub descends and rises, escapes typed text and suspends unverified scores',()=>{
 assert.match(ocean(10,100,'<b>','Top','gold'),/--pitch:10deg/)
 assert.match(ocean(100,10,'new','Common','blue'),/--pitch:-10deg/)
 assert.match(ocean(10,10,'<b>','Common','blue'),/&lt;b&gt;/)
 assert.doesNotMatch(ocean(60,null,'new','Unverified','gray'),/\+0/)
})
