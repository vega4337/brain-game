import {games,levels,random,avg,index} from './model.js'

let audio
export function unlock(){
 try{audio??=new AudioContext();audio.resume()}catch{}
}
export function tone(hz=550,len=.12){
 if(!audio)return
 const osc=audio.createOscillator(),gain=audio.createGain()
 osc.frequency.value=hz;gain.gain.value=.075
 gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+len)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+len)
}
export function problem(d,int){
 let a=int(2,5+d*5),b=int(2,5+d*5)
 if(a<b)[a,b]=[b,a]
 switch(int(1,[0,2,3,4,5,6][d])){
  case 1:return [a+' + '+b,a+b]
  case 2:return [a+' − '+b,a-b]
  case 3:b=int(2,6+2*d);return [a+' × '+b,a*b]
  case 4:return [a*b+' ÷ '+b,a]
  case 5:return [a*5+'% of '+b*20,a*b]
  case 6:return [a+' − '+b+' × 3',a-b*3]
 }
}
// All timers and input handlers belong to just one round.
export function play(root,{game:k,d,seed,workout,prefs},finish,quit){
 const rng=random(seed)
 const int=(lo,hi)=>lo+Math.floor(rng()*(hi-lo+1))
 const pick=a=>a[int(0,a.length-1)]
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){
   const j=int(0,i);[a[i],a[j]]=[a[j],a[i]]
  }
  return a
 }
 const memory=['Chimp','Memory','Recall'].includes(k),reaction=k==='Reaction'
 const seconds=workout?55:memory||reaction?0:k==='Dual'?45:30
 const r={game:k,d,score:0,correct:0,wrong:0,streak:0,depth:0,bestMs:0}
 const timers=new Set(),times=[]
 let lives=3,streak=0,alive=true,accept=null,start=0,deadline=0,clock
 let seq=[],position=0,paid=0,dualCount=0,round=0,signal
 root.innerHTML=`<div class="row"><button class="plain" id="quit">✕ &nbsp; End</button>
 <b>${games[k][0]}</b><small>${levels[d-1]}</small></div>
 <div class="panel arena" style="--ink:${games[k][2]}">
 <div class="row hud"><span id="status"></span><strong id="points">0 pts</strong><b id="time"></b></div>
 <div class="bar"><i id="timer"></i></div>
 <div id="board"></div><div id="feedback" role="status"></div></div>`
 const get=id=>root.querySelector('#'+id),board=get('board')
 function later(fn,ms){
  const id=setTimeout(()=>{timers.delete(id);if(alive)fn()},ms)
  timers.add(id);return id
 }
 function stop(){
  alive=false;accept=null;clearInterval(clock);timers.forEach(clearTimeout)
  board.onclick=null;get('quit').onclick=null
 }
 get('quit').onclick=()=>{stop();quit()}
 function sound(hz){if(prefs.sound)tone(hz)}
 function feedback(msg,good=true){
  get('feedback').textContent=msg
  get('feedback').style.color=good?'var(--good)':'var(--bad)'
 }
 function hud(){
  get('points').textContent=r.score+' pts'
  get('status').textContent=memory?'♥ '.repeat(lives):reaction?'Signal '+Math.min(5,times.length+1)+' / 5':streak+' in a row'
  if(!seconds)get('time').textContent=reaction?(times.length?Math.round(avg(times))+' ms':'Ready'):'Level '+(r.depth?round+1:1)
 }
 function end(){
  if(!alive)return
  stop()
  r.avgMs=Math.round(avg(times))
  if(reaction&&times.length){
   r.bestMs=Math.min(...times)
   r.score=Math.max(0,Math.round((650-r.avgMs-100*r.wrong)*1.4))
  }
  r.accuracy=Math.round(100*r.correct/Math.max(1,r.correct+r.wrong))
  r.index=index(r)
  finish(r)
 }
 function arm(fn){accept=fn;start=performance.now()}
 board.onclick=e=>{
  const b=e.target.closest('[data-v]')
  if(!alive||!accept||!b)return
  if(deadline&&performance.now()>=deadline)return end()
  const fn=accept;accept=null
  fn(+b.dataset.v,Math.max(1,Math.round(performance.now()-start)),b)
 }
 const btn=(v,label,cls='')=>`<button class="${cls}" data-v="${v}">${label}</button>`
 const prompt=(label,content)=>`<small>${label}</small><div class="prompt">${content}</div>`
 const colors=['Red','Blue','Green','Gold','Pink','Violet'],inks=['#ff626a','#58adff','#3ddb95','#ffc53e','#ff86cf','#b69cff']
 function question(){
  feedback('')
  let choices,answer,html
  if(k==='Math'||k==='Dual'){
   const [q,n]=problem(k==='Dual'?Math.max(1,d-1):d,int)
   const wrongs=shuffle(Array.from({length:25},(_,i)=>n-12+i).filter(x=>x!==n&&(n<0||x>=0)))
   choices=shuffle([n,...wrongs.slice(0,3)])
   html=prompt(k==='Dual'?'Keep the digits in mind':'Solve',q)
   answer=choices.indexOf(n)
  }else if(k==='Focus'){
   choices=colors.slice(0,d===1?3:d<=3?4:6)
   answer=int(0,choices.length-1)
   const word=d>=3?pick(choices.filter((_,i)=>i!==answer)):pick(choices)
   html=prompt('Choose the ink color',`<span style="color:${inks[answer]}">${word}</span>`)
   if(d===5){const a=choices[answer];shuffle(choices);answer=choices.indexOf(a)}
  }else{
   const size=d<3?2:d<5?3:4
   const shape=int(0,size-1),color=int(0,size-1),byColor=int(0,1)
   choices=byColor?colors.slice(0,size):['Circle','Square','Triangle','Diamond'].slice(0,size)
   answer=byColor?color:shape
   if(d>=4){const a=choices[answer];shuffle(choices);answer=choices.indexOf(a)}
   html=prompt('Choose the '+(byColor?'COLOR':'SHAPE'),`<span style="color:${inks[color]}">${['●','■','▲','◆'][shape]}</span>`)
  }
  board.innerHTML=html+`<div class="choices">${choices.map((v,i)=>btn(i,v)).join('')}</div>`
  arm((v,ms,b)=>{
   times.push(ms)
   const ok=v===answer
   if(ok){
    r.correct++;streak++;r.streak=Math.max(r.streak,streak)
    r.score+=10+Math.min(20,streak*2);sound(650)
   }else{
    r.wrong++;streak=0;r.score=Math.max(0,r.score-5);sound(160)
    if(prefs.haptics)navigator.vibrate?.(45)
   }
   b.classList.add(ok?'hit':'miss')
   feedback(ok?'Correct':'Answer · '+choices[answer],ok);hud()
   later(k==='Dual'&&--dualCount<=0?input:question,ok?180:420)
  })
 }
 function react(){
  feedback('Wait for GO')
  board.innerHTML=btn(0,'Wait…','signal')
  signal=later(()=>{
   board.innerHTML=btn(0,'GO','signal go')
   arm((v,ms)=>{
    times.push(ms);r.correct++;hud();sound(800)
    board.innerHTML=prompt('Response',ms+' ms')
    feedback(times.length===5?'Finished':'Next signal coming up')
    later(times.length===5?end:react,750)
   })
  },int(1100,3400))
  arm(()=>{
   clearTimeout(signal);timers.delete(signal);r.wrong++;sound(140)
   board.innerHTML=prompt('Too early','+100 ms')
   feedback('Try again',false);later(react,850)
  })
 }
 const side=d===1?3:d>=4?5:4
 const array=n=>Array.from({length:n},(_,i)=>i)
 function grid(chimp=false){
  board.innerHTML=`<div class="tiles" style="--cols:${chimp?5:side}">${array(chimp?25:side*side).map(i=>{
   const j=seq.indexOf(i)
   return chimp&&j===-1?'<span></span>':btn(i,chimp?j+1:'','tile')
  }).join('')}</div>`
  board.querySelectorAll('button').forEach(b=>b.ariaLabel='Tile '+(+b.dataset.v+1))
 }
 function next(){
  position=0;paid=0
  if(k==='Chimp')seq=shuffle(array(25)).slice(0,Math.min(25,2+d+round))
  else if(k==='Dual'){
   dualCount=1+Math.floor(d/2)
   seq=array(1+d).map(()=>int(0,9))
  }else seq.push(int(0,k==='Memory'?side*side-1:9))
  hud();show()
 }
 const backward=d===5&&['Memory','Recall'].includes(k)
 function show(){
  position=0
  if(k==='Chimp'){
   grid(true);feedback('Tap 1 to hide the numbers');arm(tap);return
  }
  feedback(backward?'Watch · you’ll repeat in reverse':'Watch closely')
  if(k==='Memory')grid()
  function flash(i){
   if(i===seq.length)return k==='Dual'?question():input()
   const v=seq[i],tile=board.querySelector('[data-v="'+v+'"]')
   if(k==='Memory')tile.classList.add('lit')
   else board.innerHTML=prompt('Remember',v)
   sound(300+v*26)
   later(()=>{
    if(k==='Memory')tile.classList.remove('lit')
    else board.innerHTML=prompt('Remember','&nbsp;')
    later(()=>flash(i+1),190)
   },700-d*85)
  }
  later(()=>flash(0),320)
 }
 function input(){
  if(k!=='Memory')board.innerHTML=`<div id="dots"></div><div class="pad">${[1,2,3,4,5,6,7,8,9,0].map(x=>btn(x,x)).join('')}</div>`
  feedback(backward?'Your turn · reverse order':'Your turn · same order')
  arm(tap)
 }
 function tap(v,ms,b){
  const target=seq[backward?seq.length-position-1:position]
  if(k==='Chimp'&&!position)board.querySelectorAll('button').forEach(x=>x.textContent='')
  if(v!==target){
   r.wrong++;streak=0;b.classList.add('miss');sound(155)
   if(prefs.haptics)navigator.vibrate?.(60)
   if(memory)lives--
   feedback(k==='Memory'?'Missed tile':'Expected '+(k==='Chimp'?position+1:target),false)
   hud();later(!lives?end:k==='Dual'?next:show,850);return
  }
  sound(300+v*26);b.classList.add('hit')
  if(k==='Chimp')b.disabled=true
  else later(()=>b.classList.remove('hit'),140)
  position++
  if(position>paid){
   paid=position;r.correct++;times.push(ms);r.score+=10
  }
  if(get('dots'))get('dots').textContent=position+' / '+seq.length
  if(position===seq.length){
   r.depth=seq.length;round++;r.score+=25;feedback('Sequence complete')
   later(k==='Chimp'&&seq.length===25?end:next,650)
  }else arm(tap)
  hud()
 }
 function begin(){
  if(seconds){
   deadline=performance.now()+seconds*1000
   const tick=()=>{
    const left=deadline-performance.now()
    if(left<=0)return end()
    get('time').textContent=Math.ceil(left/1000)+' s'
    get('timer').style.width=left/(10*seconds)+'%'
   }
   clock=setInterval(tick,80);tick()
  }
  hud()
  if(reaction)react()
  else if(memory||k==='Dual')next()
  else question()
 }
 function countdown(n){
  if(!n)return begin()
  sound(430);board.innerHTML=prompt('Get ready',n)
  later(()=>countdown(n-1),650)
 }
 countdown(3)
 return stop
}
