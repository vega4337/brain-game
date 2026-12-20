import {rareMind} from './rare.js'
import {guide,learned,remember} from './guide.js'
import {language,lang,t,say} from './i18n.js'
import {games,keys,levels,day,mean,overall,stats,plan,daily,fmt,difficulty,fresh} from './model.js'
import {load,save,clean,download} from './store.js'
import {icon,art,esc} from './art.js'
import {btn,metrics,select,home,library,progress,family,profile} from './views.js'
import {play,tone,unlock} from './play.js'
import {cloud,connect,sync,league,subscribe,logout} from './cloud.js'
import {reminders,calendar,readSchedule} from './schedule.js'

const $=q=>document.querySelector(q),main=$('main'),dialog=$('dialog')
let data,p,page='Home',category='All',period=7,filter='All',count=12,options,last,stop,advance,toastTimer,worker,update,remote=[]
const base=location.href.split(/[?#]/)[0]
const message=msg=>{
 clearTimeout(toastTimer)
 $('#toast').textContent=msg
 toastTimer=setTimeout(()=>$('#toast').textContent='',3900)
}
function modal(html){
 dialog.innerHTML=`<div class="stack">${html}${btn('close',t('Close'),'plain')}</div>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function problem(error){
 console.error(error)
 const msg=lang==='es'&&error.code?.startsWith?.('auth/')?({'auth/invalid-credential':'Revisa tu correo y contraseña.','auth/email-already-in-use':'Ese correo ya está registrado.','auth/weak-password':'Usa una contraseña de al menos seis caracteres.','auth/popup-blocked':'Permite ventanas emergentes para continuar.'}[error.code]||'No se pudo iniciar sesión. Vuelve a intentarlo.'):t(error.message)||t('Something went wrong. Try again.')
 if(dialog.open){
  dialog.querySelector('.danger.note')?.remove()
  dialog.insertAdjacentHTML('afterbegin',`<p class="danger note">`+esc(msg)+`</p>`)
  dialog.scrollTop=0
 }else message(msg)
}
function render(next=page){
 clearTimeout(advance);stop?.();stop=null
 dialog.close()
 document.body.classList.remove('play')
 language(p.prefs.language)
 worker?.active?.postMessage({language:lang})
 $('nav').ariaLabel=t('Main')
 document.body.dataset.theme=p.prefs.theme
 const s=stats(p)
 if(next!==page)window.scrollTo(0,0)
 page=next
 $('header').innerHTML=`<div class="brand"><img src="icon.svg" alt="">MindSprint</div><div class="row"><div class="languages">${['en','es'].map(code=>`<button data-action="lang:${code}" aria-label="${code==='es'?'Español':'English'}" aria-pressed="${lang===code}">${code.toUpperCase()}</button>`).join('')}</div><span class="pill">${icon('streak')} ${s.streak}<span>${say('day','día')}${s.streak===1?'':'s'}</span></span>${btn('tab:Profile',esc([...p.name][0].toUpperCase()),'avatar')}</div>`
 $('nav').innerHTML=['Home','Games','Progress','Profile'].map(k=>btn('tab:'+k,icon(k)+t(k),page===k?'current':'')).join('')
 main.innerHTML=({
 Home:()=>home(p,s),Games:()=>library(s,category),Progress:()=>progress(p,period,filter,count),
 Profile:()=>profile(p,s,data.players,cloud.status),Family:()=>family(data.players,remote)
 })[page]()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(const el of main.querySelectorAll('.metrics strong')){
   const n=Number(el.textContent)
   if(!Number.isInteger(n)||n<2)continue
   const start=performance.now()
   function animate(t){
    const u=Math.min(1,Math.max(0,(t-start)/380))
    el.textContent=Math.round(n*(1-(1-u)**3))
    if(u<1&&el.isConnected)requestAnimationFrame(animate)
   }
   requestAnimationFrame(animate)
  }
 }
 if(update)main.insertAdjacentHTML('afterbegin',btn('update',t('Update available · Install now')))
}
async function persist(upload=true){
 try{await save(data)}catch(e){
  modal(`<h2>${t('Device storage is full or unavailable')}</h2><p>${t('Save a backup before closing the app.')}</p>`+btn('backup',t('Download backup')));return
 }
 if(upload&&cloud.user)push()
}
let syncing=false,dirty=false
async function push(){
 if(syncing){dirty=true;return}
 syncing=true
 try{
  do{
   dirty=false
   await sync(data)
   await save(data)
  }while(dirty)
 }catch(e){cloud.status='Sync pending · retry online';console.warn(e)}
 finally{syncing=false}
 if(!stop&&!dialog.open&&$('nav').innerHTML&&(page==='Profile'||(p.prefs.language&&p.prefs.language!==lang)))render()
}
function switchTo(id){
 p=data.players.find(x=>x.id===id)||data.players[0]
 data.active=p.id;language(p.prefs.language)
 worker?.active?.postMessage({language:lang})
}
function intro(game,extra={}){
 const d=extra.d||difficulty(p,game)
 options={game,d,seed:crypto.randomUUID(),...extra}
 prepare(!!extra.challenge)
}
function prepare(challenge=false){
 const {game,d,target}=options
 const known=learned(p,game)
 const explain=()=>guide(dialog,options,{
  known,leave:()=>render(),begin:hide=>{
   if(hide&&!known){remember(p,game);persist()}
   start()
  }
 })
 if(!known)return explain()
 if(!challenge)return start()
 modal(`<h2>${t(games[game][0])}</h2><small>${t(levels[d-1])} · ${t('Challenge')}</small>
  ${target!=null?`<b>${t('Score to beat · ')}${target}</b>`:''}
  ${btn('start',t('Start'),'primary')}${btn('instructions',say('How to play','Cómo jugar'))}`)
}
function workout(){
 const date=day(),list=plan(p,date),step=p.sessions.filter(s=>s.workout===date).length
 if(step>=5)return report()
 modal(`<h2>${t('Today’s sprint')}</h2><p>${t('Up to 55 seconds per game, ending with five reaction trials. Each completed round is saved.')}</p>
 ${list.map((k,i)=>`<div class="entry">${art(k)}<div>${t(games[k][0])}<small>${learned(p,k)?t(levels[difficulty(p,k)-1]):say('Tutorial before playing','Tutorial antes de jugar')}</small></div>${i<step?'✓':i+1}</div>`).join('')}
 ${btn('runwork',step?t('Resume workout'):t('Begin workout'),'primary')}`)
 options={workout:date,plan:list,step}
}
function nextGame(){
 const {workout,plan,step}=options
 const game=plan[step]
 options={game,d:difficulty(p,game),seed:crypto.randomUUID(),workout,plan,step}
 clearTimeout(advance)
 prepare()
}
function start(){
 language(p.prefs.language)
 const help=(offer,resume)=>guide(dialog,options,{resuming:true,offer,begin:resume,leave:resume})
 unlock();dialog.close();clearTimeout(advance)
 $('header').innerHTML=$('nav').innerHTML=''
 document.body.classList.add('play')
 window.scrollTo(0,0)
 stop=play(main,{...options,help,prefs:p.prefs},finish,()=>{stop=null;render()})
 if(options.workout)main.insertAdjacentHTML('afterbegin',`<small>${say('Workout','Entrenamiento')} · ${options.step+1} / 5</small>`)
}
function finish(result){
 stop=null
 if(!result.correct&&!result.wrong){
  render('Home');message(t('No responses recorded. Try the round again.'));return
 }
 const before=stats(p),now=Date.now()
 const {workout,step,plan,challenge,duel,target}=options
 last={...result,t:now,id:crypto.randomUUID(),day:day(now),seed:options.seed}
 if(workout)Object.assign(last,{workout,step,plan})
 if(challenge)last.challenge=challenge
 p.sessions.push(last)
 const after=stats(p),record=result.score>(before.records[result.game]||0)
 const awards=after.badges.filter((b,i)=>b[2]&&!before.badges[i][2]).map(b=>t(b[0]))
 const notice=awards.length&&p.prefs.badges?t('Unlocked · ')+awards.join(' · '):''
 if(record&&p.prefs.sound)tone(970,.36)
 if(record&&p.prefs.haptics)navigator.vibrate?.([20,60,20])
 persist()
 if(workout&&step===4)return report(workout,notice)
 const versus=target==null?'':result.score===target?t('Tie game'):result.score>target?t('You won!'):t('Target · ')+fmt(target)
 const {game,accuracy,score,avgMs,bestMs,depth}=result
 let action=btn('again',t('Play again'),'primary')+btn('share',t('Share challenge ')+icon('share'))+btn('card',t('Save result card'))
 if(duel)action=btn('pass',t('Pass to ')+esc(data.players.find(q=>q.id===duel).name),'primary')
 if(workout){
  options.step++
  action=`<p>${say('Up next','A continuación')} · ${t(games[plan[step+1]][0])}</p>`+btn('runwork',t('Continue in 5 seconds'),'primary')+btn('pause',t('Pause countdown'))
  advance=setTimeout(nextGame,5000)
 }
 main.innerHTML=`<div class="panel stack center">${art(game)}<h2>${t(games[game][0])}</h2><strong class="win">${fmt(score)}</strong>
 <b>${versus|| (record?t('New personal best!'):t('Round complete'))}</b>
 <p>${notice}</p><small>+${fmt(after.xp-before.xp)} XP · ${t(levels[result.d-1])} · ${result.correct} ${say('correct','aciertos')} · ${result.wrong} ${say('missed','errores')}</small>
 <small>${bestMs?t('Fastest · ')+bestMs+' ms':depth?t('Longest sequence · ')+depth:t('Best run · ')+result.streak}</small></div>
 ${metrics([[accuracy+'%',t('Accuracy')],[avgMs?avgMs+' ms':null,t('Response')],[result.index,t('Index')]])}
 ${action}${btn('tab:Home',workout?t('Save & leave'):t('Home'),'plain')}`
 window.scrollTo(0,0)
}
function report(date=day(),notice=''){
 const a=p.sessions.filter(s=>s.workout===date)
 render('Home')
 main.innerHTML=`<div class="scorecard stack"><small>${t("Daily workout").toUpperCase()} · ${date}</small><h1>${t('Sprint complete!')}</h1><p>${notice}</p><strong>${fmt(a.reduce((v,s)=>v+s.score,0))} ${say("points","puntos")}</strong></div>
 ${metrics([[overall(a),t('Index')],[mean(a,'accuracy')+'%',t('Accuracy')],[a.length,t('Games')]])}
 ${a.map(s=>`<div class="entry">${art(s.game)}<div>${t(games[s.game][0])}<small>${s.accuracy}% · ${t("Index")} ${s.index}</small></div><b>${s.score}</b></div>`).join('')}
 ${btn('tab:Progress',t('Review progress'),'primary')}${btn('tab:Home',t('Home'))}`
 window.scrollTo(0,0)
}
function share(){
 const q=new URLSearchParams({g:last.game,d:last.d,seed:last.seed,score:last.score})
 const url=base+'#'+q
 const text=`MindSprint · ${t(games[last.game][0])} · ${last.score} ${say('points at','puntos con')} ${last.accuracy}% ${say('accuracy. Can you beat me?','de precisión. ¿Puedes superarme?')}`
 if(navigator.share)return navigator.share({title:'MindSprint',text,url}).catch(e=>{if(e.name!=='AbortError')copy(url)})
 return copy(url)
}
async function copy(url){
 try{await navigator.clipboard.writeText(url);message(t('Challenge copied'))}
 catch{modal(`<p>${t('Copy this challenge link')}</p><input readonly value="${esc(url)}">`)}
}
function card(){
 const c=document.createElement('canvas');c.width=1080;c.height=1080
 const ctx=c.getContext('2d')
 const fill=ctx.createLinearGradient(0,0,1080,1080);fill.addColorStop(0,'#725afb');fill.addColorStop(1,'#211b61')
 ctx.fillStyle=fill;ctx.fillRect(0,0,1080,1080)
 for(let i=0;i<9;i++){
  ctx.beginPath();ctx.strokeStyle='#ffffff45';ctx.lineWidth=4;ctx.arc(1130,1000,180+i*29,0,Math.PI*2);ctx.stroke()
 }
 function draw(x,y,n,color='white'){ctx.fillStyle=color;ctx.font='bold '+n+'px sans-serif';ctx.fillText(x,80,y,920)}
 draw('MindSprint   /   '+last.day,129,45)
 draw(t(games[last.game][0]),355,77)
 draw(fmt(last.score)+' pts',565,161,'#dafa79')
 draw(last.accuracy+'% '+t('Accuracy')+'   ·   '+last.index+' '+t('Index'),705,48)
 draw(t('Can you beat me?'),968,50)
 const a=document.createElement('a');a.download='MindSprint.png';a.href=c.toDataURL();a.click()
}
function account(){
 if(!cloud.enabled)return modal(`<h2>${t('Device storage')}</h2><p>${t('Cloud accounts are not configured for this deployment. You can transfer progress using a backup.')}</p>`+btn('backup',t('Save backup')))
 if(cloud.user)return modal(`<h2>${esc(cloud.user.email)}</h2><p>${esc(t(cloud.status))}</p><p>${t('Only linked players sync. Signing out keeps local copies on this device.')}</p>
 ${p.owner===cloud.user.uid?btn('sync',t('Sync now')):btn('link',t('Link this player to my account'))}
 ${btn('logout',t('Sign out'))}`)
 modal(`<h2>${t('Sync your progress')}</h2><p>${t('Use a trusted device. Cloud players remain available locally after sign-out.')}</p>
 ${btn('google',t('Continue with Google'))}<input type="email" id="login" autocomplete="email" placeholder="${t('Email')}">
 <input type="password" id="password" autocomplete="current-password" placeholder="${t('Password')}">
 ${btn('signin',t('Sign in'),'primary')}${btn('signup',t('Create account'))}${btn('forgot',t('Send password reset'))}`)
}
function openRare(q){
 dialog.close()
 clearTimeout(advance)
 $('header').innerHTML=$('nav').innerHTML=''
 document.body.classList.add('play','rm')
 stop=rareMind(main,p,data.players,persist,copy,()=>render(),q)
}
async function action(a,v,el){
 switch(a){
 case 'rare':openRare();break
 case 'lang':
  p.prefs.language=v;p.changed=Date.now();render();await persist();break
 case 'resetGuides':
  p.prefs.guides=[];p.changed=Date.now();await persist()
  message(say('Tutorials will appear next time you play.','Verás los tutoriales la próxima vez que juegues.'));break
 case 'close':dialog.close();break
 case 'tab':render(v);break
 case 'category':category=v;render();break
 case 'period':period=+v;count=12;render();break
 case 'more':count+=12;render();break
 case 'intro':intro(v);break
 case 'daily':intro(daily(),{d:2,seed:'D'+day(),challenge:'D'+day()});break
 case 'workout':workout();break
 case 'runwork':nextGame();break
 case 'pause':clearTimeout(advance);$('[data-action="runwork"]').textContent=t('Continue');el.remove();break
 case 'report':report();break
 case 'instructions':guide(dialog,options,{known:true,begin:start,leave:()=>render()});break
 case 'start':start();break
 case 'again':if(!options.challenge)options.seed=crypto.randomUUID();start();break
 case 'share':await share();break
 case 'card':card();break
 case 'family':
  render('Family')
  if(p.room&&cloud.user&&p.owner===cloud.user.uid){
   remote=await league(p)
   if(page==='Family'&&!dialog.open)render()
  }
  break
 case 'room':
  if(!cloud.user||p.owner!==cloud.user.uid)return account()
  modal(`<h2>${t('Private league')}</h2><p>${t('Anyone with the code can see player names and scores. Share it only with family.')}</p>
  <input id="room" placeholder="${t('League code')}" value="${esc(p.room||'')}">
  ${btn('join',t('Join & share scores'))}${btn('create',t('Create league'))}${p.room?btn('leave',t('Leave league')):''}`);break
 case 'create':case 'join':case 'leave':{
  if(!cloud.user||p.owner!==cloud.user.uid)throw Error(t('Sign in again'))
  const id=a==='create'?crypto.randomUUID():$('#room').value.trim()
  if(a!=='leave'&&!/^[a-f0-9-]{36}$/.test(id))throw Error(t('Enter the full league code'))
  if(p.room)await league(p,true)
  p.changed=Date.now()
  p.room=a==='leave'?'':id;remote=[]
  await persist();render('Family')
  if(p.room){await action('family');await action('room')}
  break
 }
 case 'duel':{
  const list=data.players.filter(x=>x!==p)
  if(!list.length)return action('add')
  modal(`<h2>${t('Pass & play')}</h2><p>${esc(p.name)} ${say('goes first. Both players receive the same prompts at Intermediate.','empieza. Ambos jugadores reciben las mismas pruebas en nivel intermedio.')}</p>
  ${select('opponent',list.map(x=>[x.id,x.name]))}${select('game',keys.map(k=>[k,t(games[k][0])]))}
  ${btn('first',t('Start match'),'primary')}`);break
 }
 case 'first':intro($('#game').value,{duel:$('#opponent').value,d:2,challenge:'duel'});break
 case 'pass':
  switchTo(options.duel);await persist(false)
  intro(last.game,{seed:last.seed,d:2,target:last.score,challenge:'duel'});break
 case 'add':case 'edit':
  modal(`<h2>${a==='add'?t('New local player'):t('Edit player')}</h2>
  <input id="name" maxlength="24" placeholder="${t('Name')}" value="${a==='add'?'':esc(p.name)}">
  <input id="email" type="email" maxlength="160" placeholder="${t('Results email (optional)')}" value="${a==='add'?'':esc(p.email)}">
  ${btn('save:'+a,t('Save player'),'primary')}`);break
 case 'save':{
  const name=$('#name').value.trim(),email=$('#email').value.trim()
  if(!name||!$('#email').checkValidity())throw Error(t('Check the name and email'))
  if(v==='add'){p=fresh(name);data.players.push(p);data.active=p.id;remote=[]}
  p.name=name;p.email=email;p.changed=Date.now();await persist();render('Profile');break
 }
 case 'backup':{
  const players=data.players.map(({owner,room,...q})=>q)
  download('MindSprint-'+day()+'.json',JSON.stringify({version:5,players}));break
 }
 case 'restore':modal(`<h2>${t('Restore backup')}</h2><p>${t('This adds new local players and keeps your current profiles.')}</p><input id="restore" type="file" accept=".json">`);break
 case 'reset':
  if(p.owner)return modal(`<p>${t('Linked scores are protected. Start a fresh local player to keep your synced history.')}</p>`+btn('add',t('Add player')))
  modal(`<h2>${say('Reset','¿Reiniciar puntuaciones de')} ${esc(p.name)}?</h2><p>${t('This clears this local player’s scores, workouts and records. Save a backup first.')}</p>${btn('backup',t('Save backup'))}${btn('confirm',t('Clear scores'),'danger')}`);break
 case 'confirm':p.sessions=[];p.legacy={};await persist();render();break
 case 'email':{
  const s=stats(p)
  const body=[p.name+' · MindSprint',s.plays+say(' plays · ',' partidas · ')+s.score+say(' points · ',' puntos · ')+s.streak+say(' day streak',' días de racha'),t('Index')+' '+(overall(p.sessions)??'—'),...keys.map(k=>t(games[k][0])+say(' best ',' récord ')+(s.records[k]||0)),...p.sessions.slice(-10).map(x=>x.day+' '+t(games[x.game][0])+' '+x.score+' pts · '+x.accuracy+'%')].join('\n')
  location.href='mailto:'+encodeURIComponent(p.email)+'?subject='+encodeURIComponent(say('MindSprint results','Resultados de MindSprint'))+'&body='+encodeURIComponent(body);break
 }
 case 'install':
  modal(`<h2>${t('Install MindSprint')}</h2><p>${t('On iPhone, open this page in Safari. Tap Share → Add to Home Screen, turn on Open as Web App, then tap Add.')}</p>
  <p>${t('On Android or desktop, choose Install from your browser menu. Open once online to prepare offline play. A Home Screen app may have separate storage, so save a backup before switching.')}</p>
  <b>${worker?.active?t('Offline files installed'):t('Offline files not ready')}</b>
  ${btn('backup',t('Save backup'))}${btn('check',t('Check for updates'))}`);break
 case 'check':await worker?.update();dialog.close();message(update?t('Update available'):t('Update check requested'));break
 case 'update':update.postMessage('activate');break
 case 'cloud':account();break
 case 'google':case 'signin':case 'signup':case 'forgot':
  await connect(a,$('#login').value.trim(),$('#password').value)
  dialog.close();message(a==='forgot'?t('Check your email'):t('Signed in · open Account to link a local player'));break
 case 'link':
  if(p.owner&&p.owner!==cloud.user.uid)throw Error(t('This player belongs to another account'))
  p.owner=cloud.user.uid;p.changed=Date.now();await persist();dialog.close();render();break
 case 'sync':dialog.close();await push();break
 case 'logout':await logout();remote=[];render();break
 case 'reminders':modal(reminders(p.prefs,cloud.user&&p.owner===cloud.user.uid));break
 case 'schedule':case 'calendar':case 'notify':case 'disable':{
  const prefs=readSchedule(p.prefs)
  if(a==='notify'||a==='disable')await subscribe(p,prefs,a==='notify')
  p.prefs=prefs;p.changed=Date.now()
  if(a==='calendar')calendar(p)
  await persist();dialog.close();message(a==='notify'?t('Push enabled'):a==='disable'?t('Push disabled'):t('Schedule saved'));break
 }
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]')
 if(!b||b.disabled)return
 const [name,value]=b.dataset.action.split(':')
 action(name,value,b).catch(problem)
})
document.addEventListener('change',async e=>{
 try{
  const {id,value,checked,files}=e.target
  if(id==='filter'){filter=value;count=12;return render()}
  if(id==='players'){remote=[];switchTo(value);render();return persist(false)}
  if(id==='restore'&&files[0]){
   const raw=JSON.parse(await files[0].text())
   if(raw.version!==5||!raw.players?.length)throw Error(t('Choose a MindSprint backup'))
   const added=raw.players.map(clean);data.players.push(...added);switchTo(added[0].id)
   await persist(false);render('Profile');return
  }
  if(!['level','theme','sound','haptics'].includes(id))return
  if(id==='theme'&&+value>=2&&stats(p).level<(value-1)*3){message(say('Reach level ','Alcanza el nivel ')+(value-1)*3+say(' to unlock',' para desbloquear'));return render()}
  p.prefs[id]=e.target.type==='checkbox'?checked:+value;p.changed=Date.now()
  await persist();render()
 }catch(err){problem(err)}
})
async function init(){
 try{data=await load()}catch(e){
  main.innerHTML=`<h2>${t('Storage unavailable')}</h2><p>${t('Allow website storage, then reload to protect your progress.')}</p>`;return
 }
 switchTo(data.active);render()
 let displayedDay=day()
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&displayedDay!==day()&&!dialog.open&&!stop&&$('nav').innerHTML){
   displayedDay=day();render()
  }
 })
 const q=new URLSearchParams(location.hash.slice(1))
 if(q.has('rare')){
  openRare(q)
  history.replaceState(null,'',base)
 }else if(keys.includes(q.get('g'))&&/^[1-5]$/.test(q.get('d'))&&/^[\w-]{1,60}$/.test(q.get('seed')||'')&&/^\d{1,9}$/.test(q.get('score'))){
  intro(q.get('g'),{d:+q.get('d'),seed:q.get('seed'),target:+q.get('score'),challenge:'shared'})
  history.replaceState(null,'',base)
 }
 if('serviceWorker' in navigator){
  let refreshing=false
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(update&&!refreshing&&!stop){refreshing=true;location.reload()}
  })
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
   worker=reg
   navigator.serviceWorker.ready.then(r=>r.active.postMessage({language:lang}))
   const ready=w=>{update=w;if(!stop&&!dialog.open&&$('nav').innerHTML)render()}
   if(reg.waiting)ready(reg.waiting)
   reg.onupdatefound=()=>{
    const w=reg.installing
    w.onstatechange=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)ready(w)}
   }
  }).catch(()=>message(t('Offline files unavailable. Reopen online to retry.')))
 }
 const online=()=>connect('init',null,null,()=>{if(cloud.user)push();else if(!stop&&!dialog.open&&page==='Profile'&&$('nav').innerHTML)render()}).catch(()=>{cloud.status='Offline · retry online'})
 if(cloud.enabled){
  online()
  window.addEventListener('online',()=>cloud.user?push():online())
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cloud.user&&!stop)push()})
 }
}
init().catch(problem)
