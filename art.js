import {language,lang,t,say} from './i18n.js'
import {games,categories,mean,overall,day,avg} from './model.js'
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const paths={
 Home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
 Games:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 Progress:'M4 20V12M12 20V4M20 20V9',
 Profile:'M4 21Q4 14 12 14T20 21 M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7',
 arrow:'M4 12H20M14 6 20 12 14 18',next:'M9 5 16 12 9 19',
 streak:'M11 2Q18 6 17 12L20 9Q24 22 12 22T6 7L9 12Q12 8 11 2Z',
 trophy:'M6 3H18V8Q18 16 12 16T6 8ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 16V21M7 21H17',
 clock:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M12 6V12L16 14',
 share:'M12 3V15M7 8 12 3 17 8M4 13V21H20V13',
 bolt:'M14 2 4 14H11L10 22 20 10H13Z',
 family:'M2 20Q2 14 9 14T16 20 M12 8A3 3 0 1 1 6 8A3 3 0 1 1 12 8 M16 5Q22 8 16 11 M17 14Q22 15 22 20'
}
export const icon=k=>`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
export function art(k){
 const shapes={
  Memory:Array.from({length:9},(_,i)=>`<rect x="${8+i%3*19}" y="${8+Math.floor(i/3)*19}" width="15" height="15" rx="4" opacity="${[1,.32,.55,.55,1,.32,.32,.55,1][i]}"/>`).join(''),
  Focus:`<circle cx="32" cy="22" r="19"/><circle cx="21" cy="42" r="18" opacity=".65"/><circle cx="43" cy="42" r="18" opacity=".4"/>`,
  Reaction:`<path d="M35 4 9 38H28L23 61 56 23H37L46 4Z"/>`,
  Math:`<path stroke="currentColor" stroke-width="7" stroke-linecap="round" d="M8 17H26M17 8V26 M39 17H56M10 40 24 54M10 54 24 40M39 42H56M39 52H56"/>`,
  Recall:`<text x="1" y="47" font-size="39" font-weight="900" letter-spacing="-3">123</text>`,
  Chimp:`<circle cx="12" cy="30" r="11"/><circle cx="52" cy="30" r="11"/><circle cx="32" cy="32" r="26"/><path fill="#202231" d="M32 23C11 7 6 36 18 40C14 58 50 58 46 40C58 36 53 7 32 23"/><circle cx="23" cy="31" r="3"/><circle cx="41" cy="31" r="3"/><path stroke="currentColor" stroke-width="3" fill="none" d="M25 42Q32 49 39 42"/>`,
  Dual:`<rect x="4" y="5" width="38" height="38" rx="9" opacity=".55"/><circle cx="41" cy="41" r="20"/><path stroke="#202231" stroke-width="5" d="M31 41H51M41 31V51"/>`,
  Switch:`<path d="M4 18H40V7L60 23 40 39V28H4Z"/><path opacity=".6" d="M60 46H24V57L4 41 24 25V36H60Z"/>`
 }
 return `<span class="art" style="--ink:${games[k][2]}"><svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">${shapes[k]}</svg></span>`
}
// A curved set of lanes converging on a finish flag.
export function track(){
 return `<svg class="track" viewBox="0 0 220 223" aria-hidden="true">
 <g fill="#dafa79"><path d="m96 38 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/><circle cx="69" cy="84" r="3"/><circle cx="204" cy="13" r="2"/></g>
 <path d="M152 83 165 20" stroke="white" stroke-width="4"/><path fill="#dbfa76" d="M164 19Q178 14 189 23T218 24L210 58Q193 62 182 54T158 52Z"/>
 <path d="M156 76C-4 97 156 130 27 230H257C282 123 45 101 184 76Z" fill="#3829a8"/>
 ${Array.from({length:8},(_,i)=>`<path d="M${155+i*4} 76C${i*6} 97 ${156+i*19} ${130-i*4} ${26+i*33} 230" stroke="${i===1?'#dbfa76':'#c6c0ff'}" stroke-width="${i===1?5:1.7}" fill="none"/>`).join('')}
 <g transform="matrix(.74 .05 .33 .6 75 102)">${Array.from({length:22},(_,i)=>`<rect x="${i%11*7}" y="${i<11?0:7}" width="7" height="7" fill="${i%2?'white':'#231955'}"/>`).join('')}</g></svg>`
}
export function radar(rows){
 const groups=categories(rows)
 const point=(i,r)=>[130+Math.sin(i*Math.PI/3)*r,104-Math.cos(i*Math.PI/3)*r].join(',')
 const poly=values=>`<polygon points="${values.map((v,i)=>point(i,v)).join(' ')}"/>`
 return `<svg class="radar" viewBox="0 0 260 210" role="img" aria-label="${t('Index by skill')}">
 <g stroke="currentColor" opacity=".19" fill="none">${[17,34,51,68].map(v=>poly(groups.map(()=>v))).join('')}</g>
 <g stroke="var(--accent)" fill="var(--accent)" fill-opacity=".32" stroke-width="2">${poly(groups.map(([,v])=>v*.68))}</g>
 ${groups.map(([k,v],i)=>{
  const [x,y]=point(i,91).split(',')
  return `<text x="${x}" y="${y-2}" text-anchor="middle" fill="currentColor" font-size="10">${t(k)}<tspan x="${x}" dy="13" font-weight="bold">${v??'—'}</tspan></text>`
 }).join('')}</svg>`
}
export function chart(a){
 if(a.length<2)return `<p>${t('Play twice to see your trend.')}</p>`
 const data=a.slice(-100),points=data.map((s,i)=>[5+i*310/(data.length-1),94-.87*s.index].join(',')).join(' ')
 return `<svg viewBox="0 0 320 100" class="trend" aria-label="${t('Index over time')}"><path stroke="currentColor" opacity=".13" d="M5 7H315M5 50H315M5 94H315"/><polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" points="${points}"/></svg>
 <small>${data[0].day} → ${data.at(-1).day} · ${say("Last","Últimas")} ${data.length} ${say("plays","partidas")}</small>`
}
export function insight(a){
 if(a.length<2)return t('Finish a few games to see personal insights here.')
 const recent=a.at(-1),same=a.filter(s=>s.game===recent.game),out=[]
 if(same.length>1){
  const diff=recent.index-mean(same.slice(-6,-1),'index')
  out.push(lang==="es"?`En ${t(games[recent.game][0])}, tu último índice quedó ${Math.abs(diff)} puntos ${diff>=0?"por encima":"por debajo"} de tu promedio anterior.`:`Your last ${t(games[recent.game][0])} index was ${Math.abs(diff)} points ${diff>=0?'above':'below'} your previous average.`)
 }
 const groups=categories(a).filter(x=>x[1]!==null).sort((x,y)=>y[1]-x[1])
 if(groups.length>=2)out.push(lang==='es'?`Tu punto fuerte es ${t(groups[0][0]).toLowerCase()}. Te vendría bien practicar más la ${t(groups.at(-1)[0]).toLowerCase()}.`:'Strongest skill · '+groups[0][0]+'. Try more '+groups.at(-1)[0].toLowerCase()+' practice.')
 const periods=['morning','afternoon','evening'].map((label,i)=>[label,same.filter(s=>{
  const h=new Date(s.t).getHours();return (h<12?0:h<18?1:2)===i
 })]).filter(x=>x[1].length>=3).sort((x,y)=>mean(y[1],'index')-mean(x[1],'index'))
 if(periods.length>=2)out.push(lang==='es'?'Tu mejor promedio en este juego es por la '+({morning:'mañana',afternoon:'tarde',evening:'noche'})[periods[0][0]]+'.':'Your best average for this game is in the '+periods[0][0]+'.')
 return out.join(' ')||t('Repeat a game to establish a baseline.')
}
