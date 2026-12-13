(function () {
  const STORAGE_KEY = 'study_assistant_native_alarm_ids_v2';
  const CHANNEL_ID = 'study-alarms-v2';
  const getPlugin = () => window.Capacitor?.Plugins?.LocalNotifications;
  async function getStatus() {
    const plugin = getPlugin();
    if (!plugin) return { available: false };
    let display = {display:'prompt'}, exact = {exact_alarm:'denied'};
    let enabled = {enabled:null}, channels = {channels:[]};
    try { display = await plugin.checkPermissions(); } catch (e) { console.warn('Notification permission check:', e); }
    try { exact = await plugin.checkExactNotificationSetting(); } catch (e) { console.warn('Exact alarm permission check:', e); }
    try { enabled = await plugin.areEnabled(); } catch (e) { console.warn('Notifications enabled check:', e); }
    try { channels = await plugin.listChannels(); } catch (e) { console.warn('Notification channel check:', e); }
    const channel = (channels?.channels || []).find(item => item.id === CHANNEL_ID);
    return { available:true, displayPermission:display?.display || 'prompt',
      exactPermission:exact?.exact_alarm || 'denied', exactAllowed:exact?.exact_alarm === 'granted',
      notificationsEnabled:typeof enabled?.value === 'boolean' ? enabled.value : null,
      channelImportance:Number.isFinite(channel?.importance) ? channel.importance : null, channelId:CHANNEL_ID };
  }
  async function requestPermissions() {
    const plugin = getPlugin();
    if (!plugin) return {available:false};
    let permission = await plugin.checkPermissions();
    if (permission?.display !== 'granted') permission = await plugin.requestPermissions();
    if (permission?.display !== 'granted') return {...(await getStatus()), permissionDenied:true};
    const exact = await plugin.checkExactNotificationSetting();
    if (exact?.exact_alarm !== 'granted') await plugin.changeExactNotificationSetting();
    return getStatus();
  }
  async function createStudyChannel(plugin) {
    await plugin.createChannel({id:CHANNEL_ID,name:'هشدارهای مطالعه',
      description:'اعلان شروع و پایان برنامه‌های درسی',importance:5,
      vibration:true,lights:true,lightColor:'#4f46e5'});
  }
  async function sync(notifications) {
    const plugin = getPlugin();
    if (!plugin) return {available:false};
    let previousIds=[];
    try {
      const current = JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');
      const legacy = JSON.parse(localStorage.getItem('study_assistant_native_alarm_ids_v1')||'[]');
      previousIds = [...new Set([...(Array.isArray(current)?current:[]), ...(Array.isArray(legacy)?legacy:[])])];
    } catch (_) { previousIds=[]; }
    const status=await getStatus();
    if(status.displayPermission!=='granted'||status.notificationsEnabled===false)
      return {permissionDenied:status.displayPermission!=='granted',notificationsDisabled:status.notificationsEnabled===false,scheduled:0,...status};
    if(!notifications.length) {
      if(previousIds.length) await plugin.cancel({notifications:previousIds.map(id=>({id}))});
      localStorage.setItem(STORAGE_KEY,'[]');
      localStorage.setItem('study_assistant_native_alarm_ids_v1','[]');
      return {scheduled:0,exactAlarm:status.exactAllowed,pendingCount:0};
    }
    await createStudyChannel(plugin);
    const safe=notifications.slice().sort((a,b)=>a.schedule.at.getTime()-b.schedule.at.getTime())
      .slice(0,450).map(item=>({...item,channelId:CHANNEL_ID,isExactNotification:status.exactAllowed,foreground:false}));
    const result=await plugin.schedule({notifications:safe});
    const ids=safe.map(item=>item.id), keep=new Set(ids);
    const cleanupIds = [...new Set([...previousIds.filter(id=>!keep.has(id)), ...ids.filter(id=>previousIds.includes(id))])];
    if(cleanupIds.length) await plugin.cancel({notifications:cleanupIds.map(id=>({id}))});
    localStorage.setItem(STORAGE_KEY,JSON.stringify(ids));
    localStorage.setItem('study_assistant_native_alarm_ids_v1','[]');
    let pendingCount=ids.length;
    try { const pending=await plugin.getPending(); if(Array.isArray(pending?.notifications)) pendingCount=pending.notifications.length; } catch (_) {}
    return {scheduled:ids.length,pendingCount,exactAlarm:status.exactAllowed,truncated:notifications.length>ids.length,warning:result?.warning||null};
  }
  async function scheduleTest() {
    const plugin=getPlugin();
    if(!plugin) return {available:false};
    const status=await getStatus();
    if(status.displayPermission!=='granted'||status.notificationsEnabled===false)
      return {...status,permissionDenied:status.displayPermission!=='granted',notificationsDisabled:status.notificationsEnabled===false};
    await createStudyChannel(plugin);
    const id=Math.floor(Date.now()%2000000000)+1;
    await plugin.schedule({notifications:[{id,title:'آزمایش اعلان دستیار مطالعه',
      body:'اگر این پیام را می‌بینی، اعلان اندروید دریافت شده است.',
      schedule:{at:new Date(Date.now()+15000),allowWhileIdle:true},
      channelId:CHANNEL_ID,isExactNotification:status.exactAllowed,foreground:true}]});
    return {scheduled:true,exactAlarm:status.exactAllowed,delaySeconds:15};
  }
  async function openNotificationSettings(channel=false) {
    const settings=window.Capacitor?.Plugins?.StudyAlarmSettings;
    if(!settings) return {available:false};
    if(channel&&typeof settings.openChannelNotificationSettings==='function') {
      await settings.openChannelNotificationSettings({channelId:CHANNEL_ID}); return {opened:true,channel:true};
    }
    if(typeof settings.openAppNotificationSettings==='function') {
      await settings.openAppNotificationSettings(); return {opened:true,channel:false};
    }
    return {available:false};
  }
  window.NativeStudyAlarmBridge={getStatus,requestPermissions,sync,scheduleTest,openNotificationSettings};
})();