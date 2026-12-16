import {games,levels} from './model.js'
import {t,say} from './i18n.js'
import {art} from './art.js'

export const learned=(p,k)=>!!p.prefs.guides?.includes(k)
export function remember(p,k){
 if(!learned(p,k)){
  p.prefs.guides=[...(p.prefs.guides||[]),k]
  p.changed=Date.now()
 }
}
const button=(action,label,cls='')=>`<button type="button" data-guide="${action}" class="${cls}">${label}</button>`
const ink=(word,color)=>`<b class="sampleInk" style="color:${color}">${word}</b>`
export function example(k,d){
 const back=d===5
 const samples={
  Memory:['▣ → ◈ → ●',back?'● → ◈ → ▣':'▣ → ◈ → ●'],
  Recall:['7 · 3 · 9',back?'9 → 3 → 7':'7 → 3 → 9'],
  Focus:[ink(t('Blue'),'#ff646b'),t('Red')],
  Math:['8 + 4','12'],
  Reaction:[t('Wait…'),ink(t('GO'),'#cefa78'),say('Tap!','¡Toca!')],
  Chimp:['③ ① ②','① → ② → ③'],
  Dual:[`7 · 3 · 9`,'8 + 4 = 12','7 → 3 → 9'],
  Switch:[ink('■','#58adff'),say('Color → Blue','Color → Azul'),say('Shape → Square','Forma → Cuadrado')]
 }
 const labels={
  Dual:[say('Remember','Memoriza'),say('Solve','Resuelve'),say('Enter the original digits','Marca los números originales')],
  Switch:[say('Look','Observa'),say('If asked for color','Si pide el color'),say('If asked for shape','Si pide la forma')],
  Reaction:[say('Wait','Espera'),say('Signal','Señal'),say('Action','Acción')]
 }
 return samples[k].map((text,i)=>`<div class="lesson"><small>${(labels[k]||[say('Example','Ejemplo'),say('Your answer','Tu respuesta')])[i]}</small><b>${text}</b></div>`).join('')
}

// A separate, fixed example. Never write a run or consume a challenge's random stream.
export function guide(dialog,{game:k,d,target},{begin,leave,offer=false,resuming=false,known=false}){
 let timer,hide=true,position=0,stage=0,answer=[],done=false
 const back=d===5&&['Recall','Memory'].includes(k)
 const title=`<div class="row">${art(k)}<div><small>${t(levels[d-1])}</small><h2>${t(games[k][0])}</h2></div></div>`
 function show(content){
  clearTimeout(timer)
  dialog.innerHTML=`<div class="stack guide">${title}${content}</div>`
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 function close(go){
  clearTimeout(timer)
  dialog.onclick=null;dialog.oncancel=null;dialog.onchange=null
  dialog.close()
  if(go)begin(hide)
  else leave()
 }
 function actions(){
  return `${!resuming&&!known?`<label class="remember"><input type="checkbox" ${hide?'checked':''}>${say('Skip this tutorial next time','Omitir este tutorial la próxima vez')}</label>`:''}
  ${button('begin',resuming?say('Keep playing','Seguir jugando'):say('Start game','Empezar partida'),'primary')}
  ${!resuming?button('leave',t('Close'),'plain'):''}`
 }
 function explain(){
  show(`<p>${t(games[k][3])}</p><div class="lessons">${example(k,d)}</div>
   ${target!=null?`<b>${t('Score to beat · ')}${target}</b>`:''}
   ${button('practice',say('Try an untimed practice round','Practicar sin límite de tiempo'))}
   ${actions()}`)
 }
 function success(){
  done=true
  show(`<h2 class="good">${say('You got it!','¡Lo lograste!')}</h2><p>${say('Practice complete. Your score is unchanged.','Práctica completada. Tu puntuación no ha cambiado.')}</p>
   ${button('practice',say('Practice again','Practicar de nuevo'))}${actions()}`)
 }
 function practice(){
  const sample=(instruction,html)=>show(`<small>${say('Practice · No timer or points','Práctica · Sin tiempo ni puntos')}</small>
   <b>${instruction}</b>${html}<div role="status" class="guideStatus"></div>
   ${button('explain',say('Back to instructions','Volver a las instrucciones'),'plain')}`)
  const choices=items=>`<div class="choices">${items.map(([id,label])=>button('pick-'+id,label)).join('')}</div>`
  const digits=[7,3,9]
  if(k==='Reaction'){
   answer=['go']
   sample(t('Wait for GO'),button('pick-wait',t('Wait…'),'waiting'))
   timer=setTimeout(()=>sample(say('Tap the green button','Toca el botón verde'),button('pick-go',t('GO'),'primary')),1400)
   return
  }
  if(k==='Memory'||k==='Chimp'){
   const cells=k==='Chimp'?[2,6,4]:[0,4,7]
   answer=(back?[...cells].reverse():cells).map(String)
   const tile=i=>{
    const n=cells.indexOf(i)
    if(k==='Chimp'&&n<0)return '<span></span>'
    const visible=k==='Chimp'?position===0:stage===0
    return `<button aria-label="${t('Tile ')}${i+1}" data-guide="pick-${i}" ${!stage&&k==='Memory'?'disabled':''} class="${answer.slice(0,position).includes(String(i))?'marked':''}">${visible&&n>=0?n+1:''}</button>`
   }
   sample(k==='Chimp'?(position?say('Tap the next hidden number','Toca el siguiente número oculto'):t('Tap 1 to hide the numbers')):
    !stage?say('Remember these three positions in order.','Memoriza estas tres posiciones en orden.'):back?t('Your turn · reverse order'):t('Your turn · same order'),
    `<div class="pad">${Array.from({length:9},(_,i)=>tile(i)).join('')}</div>`+(!stage&&k==='Memory'?button('next',say('Hide the numbers','Ocultar números'),'primary'):''))
   return
  }
  if(k==='Recall'||k==='Dual'){
   if(!stage)return sample(say('Memorize these digits.','Memoriza estos números.'),`<strong class="demo">7　3　9</strong>`+button('next',say('Ready','Listo'),'primary'))
   if(k==='Recall'||stage===2){
    answer=(back?[...digits].reverse():digits).map(String)
    return sample(back?t('Your turn · reverse order'):say('Enter the original digits in order.','Marca los números originales en orden.'),
     `<b class="demo">${answer.map((x,i)=>i<position?x:'_').join('　')}</b><div class="pad">${[1,2,3,4,5,6,7,8,9,0].map(x=>button('pick-'+x,x)).join('')}</div>`)
   }
  }
  if(k==='Math'||k==='Dual'){
   answer=['12']
   return sample(k==='Math'?t('Solve'):t('Keep the digits in mind'),'<strong class="demo">8 + 4</strong>'+choices([10,12,9,15].map(x=>[x,x])))
  }
  const shape=k==='Switch'&&stage
  answer=[shape?'square':k==='Focus'?'red':'blue']
  sample(k==='Focus'?t('Choose the ink color'):shape?say('Choose the SHAPE','Elige la FORMA'):say('Choose the COLOR','Elige el COLOR'),
   '<strong class="demo">'+(k==='Focus'?ink(t('Blue'),'#ff646b'):ink('■','#58adff'))+'</strong>'+
   choices(shape?[['circle',t('Circle')],['square',t('Square')]]:[['red',t('Red')],['blue',t('Blue')]]))
 }
 dialog.oncancel=e=>{e.preventDefault();close(false)}
 dialog.onchange=e=>{hide=e.target.checked}
 dialog.onclick=e=>{
  const b=e.target.closest('[data-guide]')
  if(!b||b.disabled)return
  const action=b.dataset.guide
  if(action==='leave'||action==='begin')return close(action==='begin')
  if(action==='explain')return explain()
  if(action==='practice'){stage=position=0;done=false;return practice()}
  if(action==='next'){stage++;return practice()}
  if(!action.startsWith('pick-')||done)return
  if(action.slice(5)!==answer[position]){
   const note=dialog.querySelector('.guideStatus')
   note.textContent=k==='Reaction'?t('Wait for GO'):k==='Focus'?say('Look at the letters. They are red.','Fíjate en las letras. Son rojas.'):k==='Dual'&&stage===2?say('Recall 7, 3, 9. Try again.','Recuerda el 7, el 3 y el 9. Inténtalo de nuevo.'):t('Try again')
   const hint=dialog.querySelector('[data-guide="pick-'+answer[position]+'"]')
   if(hint)hint.classList.add('hint')
   return
  }
  if(++position<answer.length)return practice()
  if((k==='Switch'&&!stage)||(k==='Dual'&&stage===1)){position=0;stage++;return practice()}
  success()
 }
 if(offer)show(`<h2>${say('Need a refresher?','¿Quieres repasar?')}</h2>
  ${button('explain',say('Show me how','Ver instrucciones'))}${button('begin',say('Keep playing','Seguir jugando'),'primary')}`)
 else explain()
}
