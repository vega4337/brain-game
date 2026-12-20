import test from 'node:test'
import assert from 'node:assert/strict'
import * as modules from 'node:module'
import {appCheckSiteKey} from '../config.js'

// Resolve just the CDN SDK imports in this test worker. No tokens or network calls.
test('App Check and RareMind', {skip:!modules.registerHooks}, async t=>{
 const events=[]
 globalThis.fakeFirebase={events,verified:true}
 globalThis.location={hostname:'vega4337.github.io'}
 Object.defineProperty(navigator,'onLine',{value:true,configurable:true})
 const modulesByName={
  app:'export function initializeApp(){events.push("app");return {}}',
  'app-check':`
   export class ReCaptchaEnterpriseProvider {constructor(key){this.key=key}}
   export function initializeAppCheck(app,config){
    events.push(["check",config.provider.key,config.isTokenAutoRefreshEnabled])
    return {}
   }
   export async function getToken(){
    events.push("verify")
    if(!mock.verified)throw Error("unregistered")
    return {token:"stub"}
   }`,
  auth:`export function getAuth(){events.push("auth");return {}}
   export function onAuthStateChanged(auth,callback){callback({uid:"user"})}`,
  firestore:'export function getFirestore(){events.push("db");return {}}',
  ai:`export class GoogleAIBackend {}
   export function getAI(){return {}}
   export function getGenerativeModel(ai,config){mock.model=config.model;
    return {async generateContent(){events.push("generate");if(mock.failure)throw Error(mock.failure);return {response:{text:()=>'{"valid":true}'}}}}
   }`
 }
 const hook=modules.registerHooks({resolve(url,ctx,next){
  const name=url.match(/^https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/firebase-([\w-]+)\.js$/)?.[1]
  if(!name)return next(url,ctx)
  const source='const mock=globalThis.fakeFirebase,events=mock.events;'+modulesByName[name]
  return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(source)}
 }})
 t.after(()=>{
  hook.deregister()
  delete globalThis.fakeFirebase
  delete globalThis.location
  delete navigator.onLine
 })
 const {connect,askRare}=await import('../cloud.js?production')
 await Promise.all([connect('init'),connect('init')])
 assert.deepEqual(events,['app',['check',appCheckSiteKey,true],'auth','db'])
 globalThis.fakeFirebase.verified=false
 await assert.rejects(askRare('unlisted example',true),{code:'rare/app-check'})
 assert.equal(events.at(-1),'verify')
 assert.ok(!events.includes('generate'))
 globalThis.fakeFirebase.verified=true
 assert.deepEqual(await askRare('weekly pack'),{valid:true})
 assert.deepEqual(events.slice(-2),['verify','generate'])
 assert.equal(globalThis.fakeFirebase.model,'gemini-4-hydrogen')
 await askRare('example',true)
 assert.equal(globalThis.fakeFirebase.model,'gemini-3.5-flash-lite')
 for(const [error,code] of [['429 quota','limit'],['403 Forbidden','permission'],['404','unavailable'],['Network','model']]){
  globalThis.fakeFirebase.failure=error
  await assert.rejects(askRare('unlisted example',true),{code:'rare/'+code})
 }
 delete globalThis.fakeFirebase.failure
 globalThis.location.hostname='localhost'
 const local=await import('../cloud.js?local')
 await local.connect('init')
 await assert.rejects(local.askRare('test'),{code:'rare/app-check'})
 assert.deepEqual(events.slice(-3),['app','auth','db'])
})
