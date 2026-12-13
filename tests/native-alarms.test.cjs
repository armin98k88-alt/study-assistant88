const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','native-alarms.js'),'utf8');
function harness(options={}) {
 const store=new Map(),scheduled=[],cancelled=[];
 const display=options.display||'granted',exact=options.exact||'granted';
 const value=options.enabled===undefined?true:options.enabled;
 const plugin={
  checkPermissions:async()=>({display}),requestPermissions:async()=>({display}),
  checkExactNotificationSetting:async()=>({exact_alarm:exact}),changeExactNotificationSetting:async()=>({exact_alarm:exact}),
  areEnabled:async()=>({value}),listChannels:async()=>({channels:[{id:'study-alarms-v2',importance:options.importance??5}]}),
  createChannel:async()=>{},schedule:async({notifications})=>{scheduled.push(...notifications);return{notifications};},
  cancel:async({notifications})=>{cancelled.push(...notifications);},getPending:async()=>({notifications:scheduled})
 };
 const window={Capacitor:{Plugins:{LocalNotifications:plugin,StudyAlarmSettings:{openAppNotificationSettings:async()=>({opened:true}),openChannelNotificationSettings:async()=>({opened:true})}}}};
 const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))};
 vm.runInNewContext(source,{window,localStorage,console,Date,Set,JSON,Math});
 return {bridge:window.NativeStudyAlarmBridge,scheduled,cancelled};
}
(async()=>{
 const h=harness(),status=await h.bridge.getStatus();
 assert.equal(status.displayPermission,'granted');assert.equal(status.exactAllowed,true);assert.equal(status.notificationsEnabled,true);
 const result=await h.bridge.sync([{id:2,title:'later',schedule:{at:new Date(Date.now()+60000)}},{id:1,title:'sooner',schedule:{at:new Date(Date.now()+30000)}}]);
 assert.equal(result.scheduled,2);assert.deepEqual(h.scheduled.map(n=>n.id),[1,2]);
 assert.equal(h.scheduled[0].channelId,'study-alarms-v2');assert.equal(h.scheduled[0].isExactNotification,true);assert.equal(h.scheduled[0].foreground,false);
 const fallback=harness({exact:'denied'}),fr=await fallback.bridge.sync([{id:3,title:'approx',schedule:{at:new Date(Date.now()+60000)}}]);
 assert.equal(fr.exactAlarm,false);assert.equal(fallback.scheduled[0].isExactNotification,false);assert.equal(fallback.scheduled[0].isExactMandatory,undefined);
 const denied=harness({display:'denied'}),dr=await denied.bridge.sync([{id:4,title:'blocked',schedule:{at:new Date(Date.now()+60000)}}]);
 assert.equal(dr.permissionDenied,true);assert.equal(denied.scheduled.length,0);
 const disabled=harness({enabled:false}),xr=await disabled.bridge.scheduleTest();
 assert.equal(xr.notificationsDisabled,true);assert.equal(disabled.scheduled.length,0);
 console.log('Notification bridge tests passed (exact, inexact fallback, permission denial, channel and ordering).');
})().catch(error=>{console.error(error);process.exitCode=1;});