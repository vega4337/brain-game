const {onSchedule}=require('firebase-functions/v2/scheduler')
const {initializeApp}=require('firebase-admin/app')
const {getFirestore}=require('firebase-admin/firestore')
const {getMessaging}=require('firebase-admin/messaging')
const {schedule}=require('./logic.cjs')
initializeApp()
const db=getFirestore()
// One low-volume scheduler for family deployments, no public HTTP endpoint.
exports.dailyReminders=onSchedule({schedule:'every 15 minutes',maxInstances:1},async()=>{
 const devices=await db.collectionGroup('devices').get()
 for(const doc of devices.docs){
  if(!/^users\/[^/]+\/players\/[^/]+\/devices\/[^/]+$/.test(doc.ref.path))continue
  const device=doc.data()
  try{
   const player=(await doc.ref.parent.parent.get()).data()
   if(!player)continue
   const now=new Date()
   const plan=schedule(player,device.zone,now)
   if(plan.quiet)continue
   if(player.room&&player.prefs.challenges&&/^[a-f0-9-]{36}$/.test(player.room)){
    const board=await db.collection('leagues/'+player.room+'/scores').get()
    const rival=board.docs.map(x=>x.data()).find(x=>x.uid!==doc.ref.path.split('/')[1]&&x.date===plan.date&&x.today!=null)
    if(rival)plan.events.push(['challenge','A family member played today’s challenge. See the standings.'])
   }
   for(const [kind,body] of plan.events){
    const key='sent_'+kind
    if(device[key]===plan.date)continue
    await getMessaging().send({token:device.token,data:{kind,body},webpush:{headers:{TTL:'1800'}}})
    await doc.ref.update({[key]:plan.date})
   }
  }catch(e){
   if(e.code==='messaging/registration-token-not-registered')await doc.ref.delete()
   else console.warn('Reminder skipped',e.code||e.name)
  }
 }
})
