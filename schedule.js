import {language,lang,t,say} from './i18n.js'
import {btn,select} from './views.js'
import {download} from './store.js'
const labels=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
export function reminders(p,linked){
 const toggle=(key,name)=>`<label class="row">${name}<input type="checkbox" id="${key}" ${p[key]?'checked':''}></label>`
 return `<h2>${t('Workout reminders')}</h2>
 <div class="row">${labels.map((n,i)=>`<label><small>${t(n).slice(0,2)}</small><br><input aria-label="${t(n)}" type="checkbox" id="day${i}" ${p.days.includes(i)?'checked':''}></label>`).join('')}</div>
 <label class="row">${t('Workout time')}<input type="time" id="time" value="${p.time}"></label>
 ${btn('calendar',t('Download calendar reminder'),'primary')}
 <small>${t('Import the file into your calendar once. Calendar alerts follow a fixed schedule. Delete old events before replacing them.')}</small>
 ${toggle('badges',t('In-game achievement alerts'))}
 <h3>${t('Push notifications')}</h3>
 <p>${linked?t('On iPhone, use the installed Home Screen app. Enable push on each device.'):t('Requires a linked cloud account. Saving preferences alone does not send alerts.')}</p>
 ${toggle('remind',t('Workout reminders'))}${toggle('protect',t('Streak reminder'))}
 <label class="row">${t('Streak time')}<input type="time" id="evening" value="${p.evening}"></label>
 ${toggle('challenges',t('Family challenge scores'))}
 <label class="row">${t("Weekly report")} ${select('weekly',labels.map((x,i)=>[i,t(x)]),p.weekly)}</label>
 ${toggle('report',t('Weekly report alerts'))}
 <label class="row">${t('Quiet from')}<input type="time" id="quiet" value="${p.quiet}"></label>
 <label class="row">${t('Quiet until')}<input type="time" id="wake" value="${p.wake}"></label>
 ${linked?btn('notify',t('Enable push here'))+btn('disable',t('Disable push here')):''}${btn('schedule',t('Save preferences'))}`
}
export function readSchedule(p){
 const read=k=>document.getElementById(k)
 const prefs={...p,days:labels.map((_,i)=>i).filter(i=>read('day'+i).checked),weekly:+read('weekly').value}
 for(const k of ['time','evening','wake','quiet']){
  if(!read(k).value)throw Error(t('Set all times'))
  prefs[k]=read(k).value
 }
 for(const k of ['badges','challenges','protect','remind','report'])prefs[k]=read(k).checked
 return prefs
}
export function calendar(p){
 if(!p.prefs.days.length)throw Error(t('Choose at least one day'))
 const date=new Date()
 const [h,m]=p.prefs.time.split(':')
 date.setHours(+h,+m,0,0)
 while(date<Date.now()||!p.prefs.days.includes(date.getDay()))date.setDate(date.getDate()+1)
 const stamp=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 const start=stamp(new Date(+date-date.getTimezoneOffset()*60000)).slice(0,-1)
 const days=p.prefs.days.map(x=>labels[x].slice(0,2).toUpperCase()).join(',')
 download('MindSprint.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MindSprint//Workout//EN',
 'BEGIN:VEVENT','UID:'+p.id+'@mindsprint','DTSTAMP:'+stamp(new Date()),'DTSTART:'+start,'DURATION:PT5M',
 'RRULE:FREQ=WEEKLY;BYDAY='+days,t('SUMMARY:MindSprint workout'),'URL:'+location.href.split('#')[0],
 'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY',t('DESCRIPTION:Time for MindSprint'),'END:VALARM',
 'END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar')
}
