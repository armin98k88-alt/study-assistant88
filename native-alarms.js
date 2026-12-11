(function () {
  const getPlugin = () => window.Capacitor?.Plugins?.StudyAlarm;

  async function sync(notifications) {
    const plugin = getPlugin();
    if (!plugin) return { available: false };
    const payload = notifications.map(item => ({
      id: item.id,
      title: item.title,
      body: item.body,
      at: item.at
    }));
    return await plugin.sync({ notifications: payload });
  }

  window.NativeStudyAlarmBridge = { sync };
})();
