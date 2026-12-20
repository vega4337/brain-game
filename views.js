import {language,lang,t,say} from './i18n.js'
import {games,keys,levels,day,mean,avg,overall,stats,plan,standing,daily,fmt,difficulty,themes} from './model.js'
import {icon,art,esc,track,chart,radar,insight} from './art.js'

export const btn=(a,title,cls='')=>`<button class="${cls}" data-action="${a}">${title}</button>`
export const metrics=items=>`<div class="panel metrics">${items.map(([v,k])=>`<div><strong>${v??'—'}</strong><small>${k}</small></div>`).join('')}</div>`
export const select=(id,items,value)=>`<select aria-label="${lang==="es"?({players:"Jugadores",level:"Dificultad",theme:"Tema",filter:"Juego",weekly:"Día",opponent:"Rival",game:"Juego"})[id]:id}" id="${id}">${items.map(([k,n])=>`<option value="${k}" ${String(k)===String(value)?'selected':''}>${esc(n)}</option>`).join('')}</select>`
export const tabs=(action,items,value)=>`<div class="strip">${items.map(([k,n])=>btn(action+':'+k,n,k===value?'selected':'')).join('')}</div>`
export const line=(action,img,title,sub)=>btn(action,`${img}<span>${title}<small>${sub}</small></span>${icon('next')}`,'line')
export const heading=(title,action,label)=>`<div class="row"><h2>${title}</h2>${btn(action,label,'plain')}</div>`
const grid=(ks,s)=>`<div class="grid">${ks.map(k=>btn('intro:'+k,`${art(k)}${keys.indexOf(k)>4?`<span class="pill">${t('NEW')}</span>`:''}<b>${t(games[k][0])}</b><small>${s.records[k]?t('Best · ')+fmt(s.records[k]):t(games[k][1])}</small>`)).join('')}</div>`
const rareLine=()=>btn('rare','<img src="rare-art.svg" alt=""><span>RareMind<small>'+say('Find the rarest answer','Busca la respuesta más rara')+'</small></span>'+icon('next'),'rm-link')
export const dailyLine=()=>line('daily',art(daily()),t('Daily challenge'),t(games[daily()][0])+t(' · Same round for everyone'))
export function home(p,s){
 const done=p.sessions.filter(x=>x.workout===day()),finished=s.workouts.has(day())
 const recent=[...new Set([...p.sessions].reverse().map(x=>x.game).concat(['Chimp','Dual','Switch','Memory']))].slice(0,4)
 return `<div class="hero">${track()}
 <div class="eyebrow">${icon('bolt')} ${t('Daily workout')}</div>
 <h1>${finished?t('Workout complete'):done.length?t('Keep going'):t("Today’s sprint")}</h1>
 <p>${finished?t('5 of 5 complete'):done.length?done.length+t(' of 5 done'):t('5 games · ~5 min')}</p>
 ${btn(finished?'report':'workout',(finished?t('View results'):done.length?t('Resume'):t('Start workout'))+icon('arrow'))}</div>
 <button class="panel metrics dashboard" data-action="tab:Progress">
 <div><strong>${overall(p.sessions)??'—'}</strong><small>${t('Sprint index')}</small></div>
 <div><strong>${fmt(s.plays)}</strong><small>${t('Plays')}</small></div>
 <div><strong class="meter" style="--xp:${s.xp%1000/10}%">${s.level}</strong><small>${t('Level')}</small></div></button>
 ${rareLine()}
 ${dailyLine()}
 ${heading(p.sessions.length?t('Play again'):t('Try a game'),'tab:Games',t('All games ')+icon('arrow'))}
 ${grid(recent,s)}
 ${line('family',icon('family'),t('Family league'),t('Weekly standings and head-to-head play'))}`
}
export function library(s,category){
 const labels=['All',...new Set(keys.map(k=>games[k][1]))]
 return `<h1>${t('Games')}</h1>${tabs('category',labels.map(v=>[v,t(v)]),category)}
 ${category==='All'?rareLine():''}
 ${grid(keys.filter(k=>category==='All'||games[k][1]===category),s)}
 ${dailyLine()}${line('family',icon('family'),t('Play together'),t('Pass the phone or send a challenge'))}`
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
 return `<div class="row"><h1>${t('Progress')}</h1>${select('filter',[['All',t('All games')],...keys.map(k=>[k,t(games[k][0])])],game)}</div>
 ${tabs('period',[[7,t('Week')],[30,t('30 days')],[90,t('90 days')],[0,t('Lifetime')]],period)}
 ${metrics([[overall(rows),t('Sprint index')],[rows.length?mean(rows,'accuracy')+'%':null,t('Accuracy')],[rows.length,t('Plays')]])}
 <section class="panel stack"><h2>${period===7?t('Weekly report'):period===30?t('Monthly report'):period?t('90-day report'):t('Lifetime report')}</h2>
 ${rows.length?`<p>${insight(rows)}</p>
 ${delta!==null?`<b>${delta>0?'+':''}${delta}% ${say("index change vs.","de cambio respecto a")} ${period?t('previous period'):t('first half')}</b>`:''}
 ${chart(rows)}
 ${game==='All'?radar(rows):`<p>${say("Average response","Tiempo medio")} · ${speed||'—'} ms<br>${say("Index variation","Variación del índice")} · ${spread} ${say("points (lower is steadier)","puntos (menos variación indica mayor constancia)")}</p>
 ${fast.length&&slow.length?`<p>${say("Faster rounds averaged","Precisión en rondas rápidas ·")} ${mean(fast,'accuracy')}%${say(" accuracy. Slower rounds averaged"," · En rondas lentas ·")} ${mean(slow,'accuracy')}%.</p>`:''}`}`:`<p>${t('Play a game in this period to start your report.')}</p>`}
 <small>${t('The Sprint index averages skill scores from up to eight recent plays per game. Unplayed skills are excluded. This measures game performance only.')}</small>
 </section>
 ${metrics([[fmt(st.score),t('Lifetime pts')],[st.best,t('Best streak')],[st.workouts.size,t('Workouts')]])}
 <section class="panel stack"><h2>${t('Personal records')}</h2>
 ${keys.filter(k=>game==='All'||k===game).map(k=>{
 const r=p.sessions.find(s=>s.game===k&&s.score===st.records[k])
 return `<div class="row"><span>${t(games[k][0])} <small>${r?.day||''}</small></span><b>${fmt(st.records[k]||0)}</b></div>`
 }).join('')}</section>
 <section class="panel stack"><h2>${t('History')}</h2>
 ${rows.slice(-count).reverse().map(s=>`<div class="entry">${art(s.game)}<div><b>${t(games[s.game][0])}</b><small>${s.day} · ${s.accuracy}% · ${s.avgMs||'—'} ms<br>${s.legacy?t('Classic'):t(levels[s.d-1])} · ${t('Index')} ${s.index}</small></div><strong>${fmt(s.score)}</strong></div>`).join('')||`<p>${t('No results yet.')}</p>`}
 ${rows.length>count?btn('more',t('Show more')):''}</section>
 ${btn('email',t('Email results ')+icon('share'))}`
}
export function family(players,remote=[]){
 const table=[...players.map(standing),...remote].sort((a,b)=>b.total-a.total)
 return `${heading(t('Family league'),'tab:Home',t('Close'))}
 <p>${t('Play the daily challenge. Your best score each day counts toward the weekly championship, starting Monday.')}</p>
 ${rareLine()}
 ${dailyLine()}
 <div class="panel stack"><h2>${t('This week')}</h2>
 <div class="row"><small>${t('Player')}</small><small>${t('Today / Week')}</small></div>
 ${table.map((v,i)=>`<div class="row"><b>${i===0&&v.total?icon('trophy'):i+1} &nbsp; ${esc(v.name==='Player 1'?t(v.name):v.name)}</b><b>${v.today??'—'} / ${fmt(v.total)}</b></div>`).join('')}</div>
 ${btn('duel',t('Pass & play'),'primary')}
 ${btn('add',t('Add local player'))}
 ${btn('room',t('Online family league'))}
 <p>${t('Share a result after any game to challenge someone on their own device. Shared scores are for friendly competition.')}</p>`
}
export function profile(p,s,players,cloud){
 const pref=p.prefs
 const settings=[['sound',t('Sound effects')],['haptics',t('Vibration on supported devices')]]
 return `${heading(t('Profile'),'add',t('+ Player'))}
 ${select('players',players.map(x=>[x.id,x.name==='Player 1'?t(x.name):x.name]),p.id)}
 <section class="panel stack"><div class="row"><h2>${esc(p.name==='Player 1'?t(p.name):p.name)}</h2>${btn('edit',t('Edit'),'plain')}</div>
 <div class="row"><b>${t(s.rank)} · ${t("Level")} ${s.level}</b><small>${fmt(s.xp)} XP</small></div>
 <div class="bar"><i style="width:${s.xp%1000/10}%"></i></div><small>${1000-s.xp%1000} ${say("XP to your next level","XP para el siguiente nivel")}</small></section>
 ${line('family',icon('family'),t('Family league'),t('Standings and head-to-head games'))}
 <section class="panel stack"><h2>${t('Preferences')}</h2>
 <label class="row">${t("Difficulty")} ${select('level',[t('Adaptive'),...levels].map((x,i)=>[i,t(x)]),pref.level)}</label>
 <label class="row">${t("Theme")} ${select('theme',themes.map((x,i)=>[i,t(x)+(i>=2&&s.level<(i-1)*3?' · L'+(i-1)*3:'')]),pref.theme)}</label>
 ${settings.map(([k,label])=>`<label class="row">${label}<input type="checkbox" id="${k}" ${pref[k]?'checked':''}></label>`).join('')}
 ${btn('resetGuides',say('Reset tutorials','Restablecer tutoriales'))}
 ${btn('reminders',t('Workout reminders'))}</section>
 ${line('cloud',icon('share'),t('Account & sync'),esc(t(cloud)))}
 ${line('install',icon('bolt'),t('Install MindSprint'),t('Home Screen, offline play and updates'))}
 <section class="panel stack"><h2>${say("Achievements","Logros")} · ${s.badges.filter(b=>b[2]).length}/${s.badges.length}</h2>
 ${s.badges.map(([name,info,won])=>`<div class="entry"><span class="${won?'good':'muted'}">${icon(won?'trophy':'bolt')}</span><div><b>${t(name)}</b><small>${t(info)}</small></div>${won?'✓':''}</div>`).join('')}</section>
 <section class="panel stack"><h2>${t('Manage progress')}</h2><p>${t('Local profiles share this device. Back up before switching browsers or installing on a new device.')}</p>
 ${btn('backup',t('Save backup'))}${btn('restore',t('Restore as new profiles'))}${btn('email',t('Email results'))}${btn('reset',t('Reset local scores'),'danger')}</section>`
}
