function schedule(player,zone,now){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now)
 const {year,month,day,hour,minute}=Object.fromEntries(parts.map(v=>[v.type,v.value]))
 const date=[year,month,day].join('-'),time=hour+':'+minute
 const dow=new Date(date+'T12:00Z').getUTCDay()
 const p=player.prefs,events=[]
 const quiet=p.quiet>p.wake?time>=p.quiet||time<p.wake:time>=p.quiet&&time<p.wake
 const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
 const due=t=>minutes(time)>=minutes(t)&&minutes(time)-minutes(t)<15
 if(!quiet&&p.days.includes(dow)&&player.lastWorkout!==date){
  if(p.remind&&due(p.time))events.push(['daily','Your five-game workout is ready.'])
  const yesterday=new Date(Date.parse(date)-86400000).toISOString().slice(0,10)
  if(p.protect&&player.lastPlay===yesterday&&due(p.evening))events.push(['streak','Play today to continue your streak.'])
 }
 if(!quiet&&p.report&&p.weekly===dow&&due('10:00'))events.push(['weekly','Your weekly report is ready in Progress.'])
 return {quiet,date,events}
}
module.exports={schedule}
