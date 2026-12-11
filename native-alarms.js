(function () {
  const STORAGE_KEY = 'study_assistant_native_alarm_ids_v1';
  const getPlugin = () => window.Capacitor?.Plugins?.LocalNotifications;

  async function sync(notifications) {
    const plugin = getPlugin();
    if (!plugin) return { available: false };

    let previousIds = [];
    try {
      previousIds = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(previousIds)) previousIds = [];
    } catch (_) {
      previousIds = [];
    }

    if (previousIds.length) {
      await plugin.cancel({ notifications: previousIds.map(id => ({ id })) });
    }

    if (!notifications.length) {
      localStorage.setItem(STORAGE_KEY, '[]');
      return { scheduled: 0 };
    }

    let permission = await plugin.checkPermissions();
    if (permission.display !== 'granted') {
      permission = await plugin.requestPermissions();
    }
    if (permission.display !== 'granted') {
      return { permissionDenied: true, scheduled: 0 };
    }

    try {
      await plugin.createChannel({
        id: 'study-alarms',
        name: 'هشدارهای مطالعه',
        description: 'اعلان شروع و پایان برنامه‌های درسی',
        importance: 5,
        vibrationEnabled: true,
        lightsEnabled: true
      });
    } catch (error) {
      console.warn('Notification channel setup:', error);
    }

    try {
      if (typeof plugin.checkExactNotificationSetting === 'function' &&
          typeof plugin.changeExactNotificationSetting === 'function') {
        const exact = await plugin.checkExactNotificationSetting();
        if (exact && exact.exactAlarm !== 'granted') {
          await plugin.changeExactNotificationSetting();
          return { exactAlarmPermissionRequired: true, scheduled: 0 };
        }
      }
    } catch (error) {
      console.warn('Exact alarm permission check:', error);
    }

    const safeNotifications = notifications.slice(0, 450);
    const result = await plugin.schedule({ notifications: safeNotifications });
    const ids = safeNotifications.map(item => item.id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));

    if (result?.warnings?.length) {
      console.warn('Android notification scheduling warnings:', result.warnings);
    }
    return { scheduled: ids.length, truncated: notifications.length > ids.length };
  }

  window.NativeStudyAlarmBridge = { sync };
})();
