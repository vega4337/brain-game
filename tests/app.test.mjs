import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fresh,migrate,stats,difficulty,standing,plan,day,daily,keys,random,index} from '../model.js'
import {clean} from '../store.js'
import {play,problem} from '../play.js'
import {schedule} from '../functions/logic.cjs'
import {home,library,progress,family,profile} from '../views.js'

test('migration preserves totals, settings, streak and records; backup survives 100 more games',()=>{
 const t=Date.now()
 const p=migrate({plays:160,totalScore:5000,player:{name:'Test'},settings:{sound:false},bestScores:{Memory:300},
 streak:{current:4,longest:8,lastDate:day()},sessions:[{game:'Memory',id:t,score:160,brainIndex:75}]})
 for(let i=0;i<100;i++)p.sessions.push({id:'a'+i,game:'Memory',score:20,d:2,t,day:day()})
 const q=clean(JSON.parse(JSON.stringify(p)))
 assert.equal(q.sessions.length,101)
 assert.equal(q.prefs.sound,false)
 assert.equal(q.sessions[0].index,75)
 assert.equal(stats(q).records.Memory,300)
 assert.equal(stats(q).score,7000)
 assert.equal(stats(q).plays,260)
 assert.equal(stats(q).streak,4)
 assert.equal(stats(q).best,8)
})
test('view templates handle empty history and escape names',()=>{
 const p=fresh('<img onerror=oops>'),s=stats(p)
 for(const html of [home(p,s),library(s,'All'),progress(p,7,'All',12),family([p]),profile(p,s,[p],'Guest')])
  assert.doesNotMatch(html,/undefined|NaN|<img onerror/)
 assert.equal((library(s,'All').match(/intro:/g)||[]).length,8)
})
test('workout stays stable on resume and difficulty responds to performance',()=>{
 const p=fresh(),list=plan(p)
 assert.equal(new Set(list).size,5)
 p.sessions.push({workout:day(),plan:list,game:'Memory',step:0,index:70})
 for(let i=0;i<3;i++)p.sessions.push({game:'Math',index:95,accuracy:100})
 assert.deepEqual(plan(p),list)
 assert.equal(difficulty(p,'Math'),3)
 for(let i=0;i<3;i++)p.sessions.push({game:'Focus',index:20,accuracy:30})
 assert.equal(difficulty(p,'Focus'),1)
 assert.equal(index({game:'Reaction',avgMs:280,wrong:0,accuracy:100,correct:5,d:2}),87)
})
test('daily standings use best only, including zero',()=>{
 const p=fresh()
 for(const score of [10,70,30])p.sessions.push({game:daily(),score,day:day(),challenge:'D'+day()})
 assert.equal(standing(p).total,70)
})
test('arithmetic answers, including division and percentages',()=>{
 const rng=random('test')
 for(let d=1;d<=5;d++)for(let i=0;i<1000;i++){
  const [q,n]=problem(d,(a,b)=>a+Math.floor(rng()*(b-a+1)))
  const [a,op,b]=q.replace('% of',' %').split(' ')
  const expected={'+':+a + +b,'−':a-b*(q.endsWith('× 3')?3:1),'×':a*b,'÷':a/b,'%':a*b/100}
  assert.equal(n,expected[op],q)
 }
})
test('reminders honor local time, quiet hours and completed workouts',()=>{
 const p=fresh(),now=new Date('2026-12-15T13:30:00Z')
 const run=()=>schedule(p,'America/Chicago',now)
 assert.equal(run().events[0][0],'daily')
 p.prefs.wake='08:00';assert.ok(run().quiet)
 p.prefs.wake='07:00';p.lastWorkout='2026-12-15';assert.equal(run().events.length,0)
})
test('offline list covers all imports and only local files',()=>{
 const sw=fs.readFileSync('sw.js','utf8')
 const files=[...sw.matchAll(/'\.\/([^']+)'/g)].map(m=>m[1])
 for(const path of files)assert.ok(fs.existsSync(path),path)
 for(const path of files.filter(x=>x.endsWith('.js'))){
  for(const m of fs.readFileSync(path,'utf8').matchAll(/from '\.\/(.*?)'/g))assert.ok(files.includes(m[1]))
 }
})
// Virtual clock and minimal board adapter. Exercise the same input gate as a tap.
function harness(t,game,d=2){
 let now=0,id=0,finished,queue=new Map()
 const add=(fn,ms,repeat=false)=>{queue.set(++id,{fn,time:now+ms,repeat,ms});return id}
 t.mock.method(globalThis,'setTimeout',(f,n)=>add(f,n))
 t.mock.method(globalThis,'setInterval',(f,n)=>add(f,n,true))
 for(const name of ['clearTimeout','clearInterval'])t.mock.method(globalThis,name,i=>queue.delete(i))
 t.mock.method(performance,'now',()=>now)
 const nodes=new Map()
 function node(q){
  if(!nodes.has(q))nodes.set(q,{style:{},classList:{add(){},remove(){}},querySelector:node,querySelectorAll:()=>[]})
  return nodes.get(q)
 }
 const root=node('main'),board=node('#board')
 const cancel=play(root,{game,d,seed:'suite',prefs:{}},r=>finished=r,()=>{})
 function step(){
  const [i,job]=[...queue].sort((a,b)=>a[1].time-b[1].time)[0]
  now=job.time
  if(job.repeat)job.time+=job.ms;else queue.delete(i)
  job.fn()
 }
 function until(fn){
  for(let i=0;i<2000;i++){if(fn())return;step()}
  assert.fail('Timeout in '+game)
 }
 function tap(v){
  now+=30
  board.onclick({target:{closest:()=>({...node('button'),dataset:{v}})}})
 }
 return {node,board,step,until,tap,cancel,result:()=>finished,queue}
}
for(const game of keys)test(game+' accepts input and cancels all callbacks',t=>{
 const g=harness(t,game)
 g.until(()=>g.board.innerHTML?.includes('data-v')&&!g.board.innerHTML.includes('Get ready'))
 g.tap(0);g.cancel()
 assert.equal(g.queue.size,0)
})
test('five signals, each double tapped, yield exactly five responses',t=>{
 const g=harness(t,'Reaction')
 for(let i=0;i<5;i++){
  g.until(()=>g.board.innerHTML?.includes('>GO<'))
  g.tap(0);g.tap(0)
 }
 g.until(g.result)
 assert.equal(g.result().correct,5)
 assert.equal(g.result().avgMs,30)
})
for(const game of ['Memory','Recall'])test(game+' never pays twice for the same prefix',t=>{
 const g=harness(t,game),rng=random('suite'),n=game==='Memory'?16:10
 const first=Math.floor(rng()*n),second=Math.floor(rng()*n)
 function ready(){g.until(()=>g.node('#feedback').textContent?.startsWith('Your turn'))}
 ready();g.tap(first)
 for(let i=0;i<3;i++){
  ready();g.tap(first);g.tap((second+1)%n)
 }
 g.until(g.result)
 assert.equal(g.result().score,45)
 assert.equal(g.result().correct,2)
})
for(const game of ['Focus','Math','Switch','Dual'])test(game+' finishes on time exactly once',t=>{
 const g=harness(t,game)
 g.until(()=>g.board.innerHTML?.includes('choices'))
 g.tap(0);g.tap(0);g.until(g.result)
 assert.equal(g.result().correct+g.result().wrong,1)
 assert.equal(g.queue.size,0)
})
