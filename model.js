export const games = {
 Memory:['Memory Grid','Memory','#aa94ff','Watch the tiles, then repeat the pattern. Each round adds a tile. At Master, repeat it backwards.'],
 Focus:['Focus Colors','Attention','#fbbd68','Tap the ink color. Ignore what the word says. Build a streak for bonus points.'],
 Math:['Speed Math','Arithmetic','#63dbc1','Pick the right answer. Higher levels add multiplication, division, percentages and two-step problems.'],
 Reaction:['Reaction Time','Speed','#d2f975','Tap as soon as you see GO. Five signals. Each early tap adds a 100 ms penalty to your average.'],
 Recall:['Number Recall','Memory','#fb92ba','Watch the digits, then enter them in order. At Master, enter them backwards.'],
 Chimp:['Chimp Test','Spatial','#80c6ff','Study the numbered tiles. Tap 1 to hide the numbers, then tap the rest in order before you forget.'],
 Dual:['Dual Task','Attention','#ff9877','Remember the digits while solving the math problems. Then enter the digits in order.'],
 Switch:['Rule Switch','Flexibility','#e3a2ff','Read the rule above the symbol. Choose its color or its shape. The rule can change every turn.']
}
export const keys=Object.keys(games)
export const levels=['Beginner','Intermediate','Advanced','Expert','Master']
export const ranks=['Rookie','Apprentice','Thinker','Strategist','Specialist','Expert','Master','Grandmaster','Genius','Legend']
export const themes=['Midnight','Daylight','Aurora','Sunset']
export const fmt=n=>Math.round(n).toLocaleString(globalThis.document?.documentElement.lang==='es'?'es-MX':'en-US')
export const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0
export const mean=(a,k)=>Math.round(avg(a.map(s=>s[k])))
export const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
export function day(t=Date.now(),offset=0){
 const d=new Date(t)
 d.setDate(d.getDate()+offset)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function random(seed){
 let h=173
 for(const c of seed) h=Math.imul(h^c.charCodeAt(0),16777619)
 return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}
}
export function daily(date=day()){
 const pool=['Focus','Math','Dual','Switch','Chimp']
 return pool[Math.abs(Math.floor(Date.parse(date)/86400000))%pool.length]
}
export function fresh(name='Player 1'){
 return {id:crypto.randomUUID(),name,email:'',sessions:[],legacy:{},prefs:{
  language:'',guides:[],sound:true,haptics:true,theme:0,level:0,time:'07:30',evening:'19:00',quiet:'21:00',wake:'07:00',
  days:[1,2,3,4,5,6,0],weekly:0,protect:true,report:true,badges:true,challenges:true,remind:true
 }}
}
export function migrate(old){
 const p=fresh(old.player?.name||'Player 1')
 p.email=old.player?.email||''
 Object.assign(p.prefs,old.settings)
 const {sessions=[],player,settings,...legacy}=old
 p.legacy=legacy
 p.sessions=sessions.filter(s=>keys.includes(s.game)).map(s=>({
  ...s,id:'v4-'+s.id,t:+s.id,day:day(+s.id),index:s.brainIndex||0,legacy:true,d:1
 }))
 return p
}
// Compare like tasks. Sequence length, decisions per second and reaction latency
// are independent inputs. Points and XP never feed back into the index.
export function index(s){
 const pace={Math:2600,Focus:950,Switch:1350,Dual:2100}
 let performance
 if(s.game==='Reaction') performance=(600-s.avgMs-100*s.wrong)/4
 else if(pace[s.game]) performance=100*pace[s.game]/Math.max(1,s.avgMs)
 else performance=s.depth*10
 if(!s.correct)return 0
 return clamp(Math.round(.35*s.accuracy+.65*clamp(performance,0,100)+5*(s.d-2)),0,100)
}
export function categories(rows){
 const groups={}
 for(const k of keys){
  const values=rows.filter(s=>s.game===k).slice(-8)
  const group=groups[games[k][1]]??=[]
  if(values.length)group.push(mean(values,'index'))
 }
 return Object.entries(groups).map(([name,a])=>[name,a.length?Math.round(avg(a)):null])
}
export function overall(rows){
 const nums=categories(rows).map(x=>x[1]).filter(x=>x!==null)
 return nums.length?Math.round(avg(nums)):null
}
export function difficulty(p,k){
 if(p.prefs.level)return p.prefs.level
 let d=2
 const runs=p.sessions.filter(s=>s.game===k&&!s.challenge&&!s.legacy)
 for(let i=0;i+2<runs.length;i+=3){
  const block=runs.slice(i,i+3), n=mean(block,'index')
  d=clamp(d+(n>=80&&mean(block,'accuracy')>=85?1:n<53||mean(block,'accuracy')<65?-1:0),1,5)
 }
 return d
}
export function plan(p,date=day()){
 const done=p.sessions.filter(s=>s.workout===date)
 if(done.length)return done[0].plan
 const rng=random(date+p.id)
 const sort=ks=>ks.map(k=>{
  const a=p.sessions.filter(s=>s.game===k).slice(-5)
  return [k,(a.length?mean(a,'index'):48)+rng()*28]
 }).sort((a,b)=>a[1]-b[1]).map(a=>a[0])
 const pool=sort(['Focus','Math','Switch','Dual','Memory','Recall','Chimp'])
 return [...pool.slice(0,4),'Reaction']
}
export function stats(p){
 const a=p.sessions,old=p.legacy,newer=a.filter(s=>!s.legacy)
 const plays=(old.plays||0)+newer.length
 const score=newer.reduce((v,s)=>v+s.score,old.totalScore||0)
 const dates=[...new Set(a.map(s=>s.day))].sort()
 let streak=0,best=old.streak?.longest||0,last
 for(const date of dates){
  streak=last===day(date+'T12:00',-1)?streak+1:1
  if(date===old.streak?.lastDate)streak=Math.max(streak,old.streak.current)
  best=Math.max(best,streak);last=date
 }
 if(!last||last<day(Date.now(),-1))streak=0
 const records={...old.bestScores}
 let count=0,perfect=false,fast=old.bestReactionMs||Infinity,digits=0
 const workouts=new Set()
 for(const s of a){
  if(s.score>(records[s.game]||0)){records[s.game]=s.score;count++}
  if(s.bestMs)fast=Math.min(fast,s.bestMs)
  if(s.game==='Recall')digits=Math.max(digits,s.depth||0)
  if(!s.wrong&&s.correct>=15&&['Math','Focus','Switch'].includes(s.game))perfect=true
  if(s.step===4)workouts.add(s.workout)
 }
 const xp=score+plays*50+workouts.size*200
 const badges=[
  ['First steps','Finish your first game',plays>0],['Lightning','React in under 220 ms',fast<220],
  ['Total recall','Repeat 12 digits',digits>=12],['Flawless','15+ correct in a perfect math, color or rule round',perfect],
  ['On fire','Play 7 days in a row',best>=7],['Century','Finish 100 games',plays>=100],
  ['New heights','Set 5 records',count>=5],['Unstoppable','Complete 30 daily workouts',workouts.size>=30],
  ['Explorer','Play every game',keys.every(k=>a.some(s=>s.game===k))]
 ]
 return {plays,score,records,streak,best,xp,level:1+Math.floor(xp/1000),rank:ranks[Math.min(9,Math.floor(xp/5000))],badges,workouts}
}
export function weekStart(date=day()){
 return day(date+'T12:00',-((new Date(date+'T12:00').getDay()+6)%7))
}
// Only one best result per day counts in a weekly championship.
export function standing(p){
 const dailyScores={}
 for(const s of p.sessions)if(s.challenge==='D'+s.day&&s.day>=weekStart()&&s.day<=day())
  dailyScores[s.day]=Math.max(s.score,dailyScores[s.day]||0)
 return {name:p.name,today:dailyScores[day()]??null,week:weekStart(),total:Object.values(dailyScores).reduce((x,y)=>x+y,0)}
}
