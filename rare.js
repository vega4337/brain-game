import {lang} from './i18n.js'
import {day} from './model.js'
import {esc} from './art.js'
import {tone,unlock} from './play.js'
import {points,match,round,score,mergeRare} from './rare-engine.js'
import {weekly,review} from './rare-ai.js'
import {cloud} from './cloud.js'

const palette=['#aeb4d0','#9cd7ff','#7cebc5','#cca6ff','#ffab83','#ffdf87']
const color=n=>palette[points.indexOf(n)+1]
const total=rows=>rows.reduce((s,r)=>s+r.pts,0)
const button=(k,label,cls='')=>`<button type="button" data-rm="${k}" class="${cls}">${label}</button>`
export function rareMind(root,player,players,persist,copy,exit,params){
 const link=params?.get('rare'),shared=/^[a-f0-9-]{36}$/.test(link)||/^\d{4}-\d\d-\d\d$/.test(link)
 const language=shared&&['en','es'].includes(params.get('l'))?params.get('l'):lang
 const t=(a,b)=>language==='es'?b:a
 const target=shared?Math.min(700,Math.max(0,Number(params.get('score'))||0)):0
 const tiers=t(['Miss','Common','Familiar','Unusual','Rare','Stellar'],['Sin puntos','Común','Familiar','Inusual','Rara','Estelar'])
 const names={daily:t('Daily challenge','Reto diario'),free:t('Unlimited','Ilimitado'),family:t('Family challenge','Reto familiar'),relax:t('Relaxed','Sin prisa')}
 const labels=t({}, {Life:'Vida',Nature:'Naturaleza',Play:'Ocio',World:'Mundo',Map:'Geografía',Cities:'Ciudades',Food:'Comida',Science:'Ciencia',Bonus:'Extra'})
 let mode,seed,questions,rows=[],timer,deadline,history,playing=false,revision=0,bonus=[],date,challenge=shared
 const solo=()=>mode==='free'||mode==='relax'
 const runs=()=>mergeRare(player.rare||[]).filter(r=>r.lang===language)
 const head=(right='')=>`<div class="row">${button('exit','‹ MindSprint','rm-back')}<span class="rm-brand"><i>✦</i> RareMind</span>${right}</div>`
 const draw=html=>{
  clearInterval(timer);revision++
  root.innerHTML=`<section class="rare" lang="${language}">${html}</section>`
  window.scrollTo(0,0)
 }
 const label=n=>tiers[points.indexOf(n)+1]
 const steps=()=>`<div class="rm-steps">${questions.map((_,i)=>`<span class="${i===rows.length?'now':''}" style="${rows[i]?'background:'+color(rows[i].pts):''}"></span>`).join('')}</div>`
 function lobby(){
  playing=false
  const records=runs()
  const best=Math.max(0,...records.filter(r=>r.date===day()&&r.mode==='daily').map(r=>r.total))
  const sub=(a,b)=>a+'<small>'+b+'</small>'
  draw(head()+`<img class="rm-cover" src="rare-art.svg" alt="">
   <div class="rm-intro"><h1>RareMind</h1><p>${t('Think of a correct answer few people would pick.','Piensa en una respuesta correcta que pocos elegirían.')}</p></div>
   ${challenge?button('join',sub(t('Accept challenge','Aceptar reto'),t('Beat ','Supera ')+target+' / 700 · '+language.toUpperCase()),'rm-go rm-daily')+button('dismiss',t('Other modes','Otros modos'),'rm-skip'):
    button('daily',sub(names.daily+' →',t('7 questions · 25s each','7 preguntas · 25 s cada una')+(best?' · '+t('Best ','Récord ')+best:'')),'rm-go rm-daily')+
    `<div class="rm-modes">${button('free',sub(names.free,t('Fresh round · 25s','Nueva ronda · 25 s')))}${button('relax',sub(names.relax,t('No timer','Sin reloj')))}${button('family',sub(names.family,t('Play, then send the same seven questions','Juega y envía las mismas siete preguntas')))}</div>`}
   ${records.length?`<p>${t('Recent best','Mejor reciente')} · ${Math.max(...records.map(r=>r.total))} / 700 &nbsp; · &nbsp; ${t('Last','Última')} ${records.at(-1).total}</p>`:''}
   <details><summary>${t('How to play & scoring','Cómo jugar y puntuar')}</summary>
   <p>${t('Type one answer per prompt. Some rounds add a spelling rule. We check the standard name in the round’s language, ignoring spaces and accents.','Escribe una respuesta por pregunta. Algunas tienen una regla de letras. Se usa el nombre habitual en el idioma de la partida, sin espacios ni acentos.')}</p>
   ${points.map(n=>`<div class="rm-answer" style="color:${color(n)}"><div>✦ ${label(n)}</div><b>${n}</b></div>`).join('')}
   <p>${t('Scores estimate rarity from word frequency and typical answers. In solo modes, repeated picks from recent games on this device also earn less. Daily and family scores use the same scale for everyone. The offline list can miss valid answers.','Estimamos la rareza según la frecuencia de las palabras y las respuestas típicas. En solitario, las respuestas repetidas en este dispositivo también valen menos. Los retos usan la misma escala para todos. La lista sin conexión puede omitir respuestas válidas.')}</p></details>
   ${!challenge&&cloud.user?`<details><summary>${t('Optional AI · Solo modes','IA opcional · En solitario')}</summary><p>${t('Get a weekly pack from Gemini for this visit. You can also ask Gemini to check an unlisted answer by sending the prompt and that answer. Avoid personal information. AI can make mistakes.','Obtén preguntas semanales de Gemini para esta visita. Puedes pedir a Gemini que revise una respuesta enviando la pregunta y tu respuesta. Evita datos personales. La IA puede equivocarse.')}</p><div class="rm-actions">${button('pack',bonus.length?t('Weekly pack ready ✓','Preguntas listas ✓'):t('Load weekly pack','Cargar preguntas semanales'))}</div></details>`:''}`)
 }
 function begin(kind,key){
  unlock()
  date=day();mode=kind;seed=key||(mode==='daily'?date:crypto.randomUUID())
  rows=[]
  history=solo()?players.flatMap(p=>mergeRare(p.rare||[]).filter(r=>r.lang===language).slice(-30)):[]
  const recent=solo()?runs().slice(-5).flatMap(r=>r.codes):[]
  questions=round(language,seed,recent,solo()?bonus:[])
  ask()
 }
 function ask(){
  const q=questions[rows.length],timed=mode!=='relax'
  playing=true
  draw(head(`<b>${total(rows)} pts</b>`)+steps()+`<div class="row"><b>${t('Question','Pregunta')} ${rows.length+1} / 7</b><strong id="rm-clock">${timed?'25s':'∞'}</strong></div>
   ${timed?'<div class="rm-time"><div></div></div>':''}
   <div class="rm-question"><div class="rm-tag">✦ ${esc(labels[q.group]||q.group)}${q.bonus?' · AI':''}</div><h2 id="rm-title">${esc(q.title)}</h2>${q.rule?`<b class="rm-rule" id="rm-rule">${esc(q.rule)}</b>`:''}</div>
   <form><input type="text" aria-labelledby="rm-title${q.rule?' rm-rule':''}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="send" maxlength="60" placeholder="${t('Your answer','Tu respuesta')}">
   <button class="rm-go" type="submit">${t('Submit','Enviar')} →</button></form>${button('skip',t('Skip','Saltar'),'rm-skip')}`)
  const input=root.querySelector('input')
  input.focus({preventScroll:true})
  root.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   if(timed&&Date.now()>=deadline)return finish('',true)
   if(input.value.trim())finish(input.value.trim())
  }
  if(timed){
   deadline=Date.now()+25000
   const bar=root.querySelector('.rm-time div'),clock=root.querySelector('#rm-clock')
   timer=setInterval(()=>{
    const left=deadline-Date.now()
    if(left<=0)return finish('',true)
    clock.textContent=Math.ceil(left/1000)+'s'
    bar.style.transform='scaleX('+left/25000+')'
    if(left<=5000)bar.style.background='#ff998c'
   },90)
  }
 }
 function finish(raw,timeout=false){
  if(!playing)return
  playing=false
  const q=questions[rows.length],{answer,excluded}=match(q,raw,language)
  const pts=answer?score(q,answer,history):0
  rows.push({q,raw,answer,excluded,pts,timeout})
  if(player.prefs.sound)tone(pts?440+pts*5:190)
  if(player.prefs.haptics&&navigator.vibrate)navigator.vibrate(22)
  reveal()
 }
 function reveal(){
  const {q,raw,answer,excluded,pts,timeout,reviewed}=rows.at(-1)
  const sample=q.answers.filter(a=>a!==answer).sort((a,b)=>b.rank-a.rank)[0]
  const reason=timeout?t('Time’s up','Se acabó el tiempo'):!raw?t('Skipped','Omitida'):excluded?t('Doesn’t fit the rule','No cumple la regla'):reviewed?t('Not accepted by AI','IA no aceptó'):t('Not on the list','Fuera de la lista')
  draw(head(`<b>${total(rows)} pts</b>`)+steps()+`<small>${esc(q.title)} ${esc(q.rule)}</small>
  <div class="rm-result" role="status" style="--tier:${color(pts)}"><div class="rm-tag" style="color:var(--tier)">${pts?label(pts):reason}${reviewed?' · AI':''}</div>
  <div class="rm-medal">+${pts}</div><h2>${esc(answer?.name||excluded?.name||raw||'—')}</h2>
  ${raw&&answer&&raw.toLowerCase()!==answer.name.toLowerCase()?`<small>${t('You typed','Escribiste')} “${esc(raw)}”</small>`:''}
  <div class="rm-answer"><div><small>${t('Another possibility','Otra posibilidad')}</small>${esc(sample.name)}</div><b>+${score(q,sample,history)}</b></div></div>
  <div class="rm-actions">${button('next',(rows.length===7?t('See results','Ver resultados'):t('Next question','Siguiente pregunta'))+' →','rm-go')}
  ${solo()&&cloud.user&&raw&&!pts&&!excluded&&!q.rule&&!reviewed?button('review',t('Send answer to Gemini for review','Enviar respuesta a Gemini para revisión')):''}
  </div>`)
 }
 function result(){
  const sum=total(rows)
  player.rare=mergeRare(player.rare||[],[{id:crypto.randomUUID(),time:Date.now(),total:sum,mode,lang:language,date,
   codes:rows.map(r=>r.q.code),picks:rows.filter(r=>r.answer&&!r.q.bonus).map(r=>r.q.id+':'+r.answer.i)}])
  persist()
  draw(head()+`<div class="rm-result"><div class="rm-tag">${names[mode]}</div><div class="rm-medal" style="--tier:var(--gold)">${sum}<small> / 700</small></div>
   <p>${challenge?(sum>target?t('You won!','¡Ganaste!'):sum===target?t('Tie','Empate'):t('Target','Meta'))+' · '+target:rows.filter(r=>r.pts).length+t(' of 7 scored',' de 7 con puntos')}</p></div>
   <div class="rm-actions">${!solo()?button('share',t('Share challenge','Compartir reto'),'rm-go'):button(mode,t('New round','Nueva ronda'),'rm-go')}${button('menu',t('More modes','Más modos'))}</div>
   ${rows.map(r=>`<div class="rm-answer"><span style="color:${color(r.pts)}">✦</span><div><small>${esc(r.q.title)} · ${esc(r.q.rule||label(r.pts))}</small>${esc(r.answer?.name||r.raw||'—')}</div><b style="color:${color(r.pts)}">+${r.pts}</b></div>`).join('')}`)
 }
 async function click(e){
  const b=e.target.closest('[data-rm]')
  if(!b||b.disabled)return
  const k=b.dataset.rm
  if(k==='exit'){exit();return}
  if(k==='menu'||k==='dismiss'){challenge=false;return lobby()}
  if(k==='join')return begin('family',link)
  if(Object.hasOwn(names,k))return begin(k)
  if(k==='skip')return finish('')
  if(k==='next')return rows.length===7?result():ask()
  if(k==='share'){
   const url=location.href.split(/[?#]/)[0]+'#'+new URLSearchParams({rare:seed,l:language,score:total(rows)})
   if(navigator.share){
    try{await navigator.share({title:'RareMind',text:'RareMind · '+total(rows)+'/700',url});return}
    catch(e){if(e.name==='AbortError')return}
   }
   return copy(url)
  }
  if(k!=='pack'&&k!=='review')return
  const current=revision
  b.disabled=true;b.textContent=t('Checking…','Consultando…')
  try{
   if(k==='pack'){
    const pack=await weekly(language)
    if(current!==revision)return
    bonus=pack;b.textContent=t('Weekly pack ready ✓','Preguntas listas ✓')
   }else{
    const row=rows.at(-1),n=await review(row.q,row.raw)
    if(current!==revision)return
    row.reviewed=true;row.pts=n;reveal()
   }
  }catch(error){
   if(current!==revision)return
   b.disabled=false
   b.textContent=error?.code==='rare/app-check'
    ?t('App Check failed · Tap to retry','Falló App Check · Toca para reintentar')
    :t('AI unavailable · Tap to retry','IA no disponible · Toca para reintentar')
  }
 }
 root.addEventListener('click',click)
 lobby()
 return ()=>{
  revision++;clearInterval(timer);root.removeEventListener('click',click)
  document.body.classList.remove('rm')
 }
}
