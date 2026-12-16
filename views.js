import {games,keys,levels,day,mean,avg,overall,stats,plan,standing,daily,fmt,difficulty,themes} from './model.js'
import {icon,art,esc,track,chart,radar,insight} from './art.js'

export const btn=(a,title,cls='')=>`<button class="${cls}" data-action="${a}">${title}</button>`
export const metrics=items=>`<div class="panel metrics">${items.map(([v,k])=>`<div><strong>${v??'—'}</strong><small>${k}</small></div>`).join('')}</div>`
export const select=(id,items,value)=>`<select aria-label="${id}" id="${id}">${items.map(([k,n])=>`<option value="${k}" ${String(k)===String(value)?'selected':''}>${esc(n)}</option>`).join('')}</select>`
export const tabs=(action,items,value)=>`<div class="strip">${items.map(([k,n])=>btn(action+':'+k,n,k===value?'selected':'')).join('')}</div>`
export const line=(action,img,title,sub)=>btn(action,`${img}<span>${title}<small>${sub}</small></span>${icon('next')}`,'line')
export const heading=(title,action,label)=>`<div class="row"><h2>${title}</h2>${btn(action,label,'plain')}</div>`
const grid=(ks,s)=>`<div class="grid">${ks.map(k=>btn('intro:'+k,`${art(k)}${keys.indexOf(k)>4?'<span class="pill">NEW</span>':''}<b>${games[k][0]}</b><small>${s.records[k]?'Best · '+fmt(s.records[k]):games[k][1]}</small>`)).join('')}</div>`
export const dailyLine=()=>line('daily',art(daily()),'Daily challenge',games[daily()][0]+' · Same round for everyone')
export function home(p,s){
 const done=p.sessions.filter(x=>x.workout===day()),finished=s.workouts.has(day())
 const recent=[...new Set([...p.sessions].reverse().map(x=>x.game).concat(['Chimp','Dual','Switch','Memory']))].slice(0,4)
 return `<div class="hero">${track()}
 <div class="eyebrow">${icon('bolt')} Daily workout</div>
 <h1>${finished?'Workout complete':done.length?'Keep going':"Today’s sprint"}</h1>
 <p>${finished?'5 of 5 complete':done.length?done.length+' of 5 done':'5 games · ~5 min'}</p>
 ${btn(finished?'report':'workout',(finished?'View results':done.length?'Resume':'Start workout')+icon('arrow'))}</div>
 <button class="panel metrics dashboard" data-action="tab:Progress">
 <div><strong>${overall(p.sessions)??'—'}</strong><small>Sprint index</small></div>
 <div><strong>${fmt(s.plays)}</strong><small>Plays</small></div>
 <div><strong class="meter" style="--xp:${s.xp%1000/10}%">${s.level}</strong><small>Level</small></div></button>
 ${dailyLine()}
 ${heading(p.sessions.length?'Play again':'Try a game','tab:Games','All games '+icon('arrow'))}
 ${grid(recent,s)}
 ${line('family',icon('family'),'Family league','Weekly standings and head-to-head play')}`
}
export function library(s,category){
 const labels=['All',...new Set(keys.map(k=>games[k][1]))]
 return `<h1>Games</h1>${tabs('category',labels.map(v=>[v,v]),category)}
 ${grid(keys.filter(k=>category==='All'||games[k][1]===category),s)}
 ${dailyLine()}${line('family',icon('family'),'Play together','Pass the phone or send a challenge')}`
}
export function progress(p,period,game,count){
 const all=p.sessions.filter(s=>game==='All'||s.game===game)
 const rows=period?all.filter(s=>s.day>=day(Date.now(),1-period)):all
 const previous=period?all.filter(s=>s.day<day(Date.now(),1-period)&&s.day>=day(Date.now(),1-2*period)):all.slice(0,Math.floor(all.length/2))
 const current=overall(period?rows:rows.slice(previous.length)),prior=overall(previous)
 const delta=prior?Math.round(100*(current-prior)/prior):null
 const timed=rows.filter(s=>s.avgMs)
 const st=stats(p)
 const spread=Math.round(Math.sqrt(avg(rows.map(s=>(s.index-mean(rows,'index'))**2))))
 const speed=mean(timed,'avgMs')
 const fast=timed.filter(s=>s.avgMs<=speed),slow=timed.filter(s=>s.avgMs>speed)
 return `<div class="row"><h1>Progress</h1>${select('filter',[['All','All games'],...keys.map(k=>[k,games[k][0]])],game)}</div>
 ${tabs('period',[[7,'Week'],[30,'30 days'],[90,'90 days'],[0,'Lifetime']],period)}
 ${metrics([[overall(rows),'Sprint index'],[rows.length?mean(rows,'accuracy')+'%':null,'Accuracy'],[rows.length,'Plays']])}
 <section class="panel stack"><h2>${period===7?'Weekly report':period===30?'Monthly report':period?'90-day report':'Lifetime report'}</h2>
 ${rows.length?`<p>${insight(rows)}</p>
 ${delta!==null?`<b>${delta>0?'+':''}${delta}% index change vs. ${period?'previous period':'first half'}</b>`:''}
 ${chart(rows)}
 ${game==='All'?radar(rows):`<p>Average response · ${speed||'—'} ms<br>Index variation · ${spread} points (lower is steadier)</p>
 ${fast.length&&slow.length?`<p>Faster rounds averaged ${mean(fast,'accuracy')}% accuracy. Slower rounds averaged ${mean(slow,'accuracy')}%.</p>`:''}`}`:'<p>Play a game in this period to start your report.</p>'}
 <small>The Sprint index averages skill scores from up to eight recent plays per game. Unplayed skills are excluded. This measures game performance only.</small>
 </section>
 ${metrics([[fmt(st.score),'Lifetime pts'],[st.best,'Best streak'],[st.workouts.size,'Workouts']])}
 <section class="panel stack"><h2>Personal records</h2>
 ${keys.filter(k=>game==='All'||k===game).map(k=>{
 const r=p.sessions.find(s=>s.game===k&&s.score===st.records[k])
 return `<div class="row"><span>${games[k][0]} <small>${r?.day||''}</small></span><b>${fmt(st.records[k]||0)}</b></div>`
 }).join('')}</section>
 <section class="panel stack"><h2>History</h2>
 ${rows.slice(-count).reverse().map(s=>`<div class="entry">${art(s.game)}<div><b>${games[s.game][0]}</b><small>${s.day} · ${s.accuracy}% · ${s.avgMs||'—'} ms<br>${s.legacy?'Classic':levels[s.d-1]} · Index ${s.index}</small></div><strong>${fmt(s.score)}</strong></div>`).join('')||'<p>No results yet.</p>'}
 ${rows.length>count?btn('more','Show more'):''}</section>
 ${btn('email','Email results '+icon('share'))}`
}
export function family(players,remote=[]){
 const table=[...players.map(standing),...remote].sort((a,b)=>b.total-a.total)
 return `${heading('Family league','tab:Home','Close')}
 <p>Play the daily challenge. Your best score each day counts toward the weekly championship, starting Monday.</p>
 ${dailyLine()}
 <div class="panel stack"><h2>This week</h2>
 <div class="row"><small>Player</small><small>Today / Week</small></div>
 ${table.map((v,i)=>`<div class="row"><b>${i===0&&v.total?icon('trophy'):i+1} &nbsp; ${esc(v.name)}</b><b>${v.today??'—'} / ${fmt(v.total)}</b></div>`).join('')}</div>
 ${btn('duel','Pass & play','primary')}
 ${btn('add','Add local player')}
 ${btn('room','Online family league')}
 <p>Share a result after any game to challenge someone on their own device. Shared scores are for friendly competition.</p>`
}
export function profile(p,s,players,cloud){
 const pref=p.prefs
 const settings=[['sound','Sound effects'],['haptics','Vibration on supported devices']]
 return `${heading('Profile','add','+ Player')}
 ${select('players',players.map(x=>[x.id,x.name]),p.id)}
 <section class="panel stack"><div class="row"><h2>${esc(p.name)}</h2>${btn('edit','Edit','plain')}</div>
 <div class="row"><b>${s.rank} · Level ${s.level}</b><small>${fmt(s.xp)} XP</small></div>
 <div class="bar"><i style="width:${s.xp%1000/10}%"></i></div><small>${1000-s.xp%1000} XP to your next level</small></section>
 ${line('family',icon('family'),'Family league','Standings and head-to-head games')}
 <section class="panel stack"><h2>Preferences</h2>
 <label class="row">Difficulty ${select('level',['Adaptive',...levels].map((x,i)=>[i,x]),pref.level)}</label>
 <label class="row">Theme ${select('theme',themes.map((x,i)=>[i,x+(i>=2&&s.level<(i-1)*3?' · L'+(i-1)*3:'')]),pref.theme)}</label>
 ${settings.map(([k,label])=>`<label class="row">${label}<input type="checkbox" id="${k}" ${pref[k]?'checked':''}></label>`).join('')}
 ${btn('reminders','Workout reminders')}</section>
 ${line('cloud',icon('share'),'Account & sync',esc(cloud))}
 ${line('install',icon('bolt'),'Install MindSprint','Home Screen, offline play and updates')}
 <section class="panel stack"><h2>Achievements · ${s.badges.filter(b=>b[2]).length}/${s.badges.length}</h2>
 ${s.badges.map(([name,info,won])=>`<div class="entry"><span class="${won?'good':'muted'}">${icon(won?'trophy':'bolt')}</span><div><b>${name}</b><small>${info}</small></div>${won?'✓':''}</div>`).join('')}</section>
 <section class="panel stack"><h2>Manage progress</h2><p>Local profiles share this device. Back up before switching browsers or installing on a new device.</p>
 ${btn('backup','Save backup')}${btn('restore','Restore as new profiles')}${btn('email','Email results')}${btn('reset','Reset local scores','danger')}</section>`
}
