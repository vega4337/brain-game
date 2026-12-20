import {esc} from './art.js'
import {points} from './rare-engine.js'

// A cutaway of the water column. Positive scores have their own depth marks.
// Move the vehicle separately from the camera and its drifting particles.
const depths=[0,20,80,240,600,1000]
const stop=n=>points.indexOf(n)+1
const level=n=>14+stop(n)*14.4
export function ocean(start,end,text,label,color,waiting=false){
 const suspended=waiting||end===null
 const target=suspended?50:level(end)
 const initial=suspended?50:start===end?target+(end?-12:12):level(start)
 const ticks=depths.map((d,i)=>`<span class="rm-tick ${!suspended&&stop(end)===i?'lit':''}" style="top:${14+i*14.4}%">${d}m</span>`).join('')
 const bubbles=Array.from({length:14},(_,i)=>`<i style="left:${9+(i*23)%89}%;width:${3+i%5*2}px;animation-delay:-${(i*1.7).toFixed(1)}s;animation-duration:${5+i%6}s"></i>`).join('')
 return `<div class="rm-ocean ${suspended?'waiting':''}" role="status" style="--tier:${color};--origin:${initial}%;--target:${target}%;--depth:${stop(end)};--diff:${target-initial};--pitch:${Math.sign(target-initial)*10}deg">
   <div class="rm-current" aria-hidden="true"></div>
   <div class="rm-plankton" aria-hidden="true">${bubbles}</div>
   <div class="rm-measure" aria-hidden="true">${ticks}</div>
   <div class="rm-vessel">
    <svg aria-hidden="true" viewBox="183 55 267 195"><use href="./rare-art.svg#pilot"/></svg>
    <div class="rm-catch"><small>${esc(label)}</small><b>${esc(text||'—')}</b>${end===null?'<strong>—</strong>':waiting?'<strong>•••</strong>':`<strong>+${end}</strong>`}</div>
   </div>
  </div>`
}
