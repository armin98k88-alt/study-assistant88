import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

let syncTimer = null;
let syncInProgress = false;
let latestAlarms = [];

function stableId(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2147483646 + 1;
}

async function syncNow() {
  if (!Capacitor.isNativePlatform() || syncInProgress) return;
  syncInProgress = true;
  try {
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') {
      const requested = await LocalNotifications.requestPermissions();
      if (requested.display !== 'granted') {
        window.dispatchEvent(new CustomEvent('study-native-alarm-status', {
          detail: { ok: false, reason: 'notifications-denied' }
        }));
        return;
      }
    }

    await LocalNotifications.createChannel({
      id: 'study-schedule',
      name: 'هشدارهای برنامه مطالعه',
      description: 'اعلان شروع و پایان برنامه‌های درسی',
      importance: 5,
      visibility: 1
    });

    const now = new Date();
    const horizon = new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000);
    const notifications = latestAlarms
      .filter(item => item && /^\\d{4}-\\d{2}-\\d{2}$/.test(item.date))
      .flatMap(item => {
        const [year, month, day] = item.date.split('-').map(Number);
        return ['start', 'end'].flatMap(type => {
          const time = type === 'start' ? item.startTime : item.endTime;
          if (!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(time || '')) return [];
          const [hour, minute] = time.split(':').map(Number);
          const at = new Date(year, month - 1, day, hour, minute, 0, 0);
          if (at <= now || at > horizon) return [];
          const isStart = type === 'start';
          return [{
            id: stableId(item.date + '_' + item.id + '_' + type),
            title: isStart ? 'زمان شروع مطالعه فرا رسید! 📚' : 'زمان پایان مطالعه رسید! 🌱',
            body: isStart
              ? 'درس «' + item.subjectName + '» — ' + item.topic
              : 'خسته نباشی! مطالعه «' + item.subjectName + '» — ' + item.topic + ' تمام شد.',
            schedule: { at, allowWhileIdle: true },
            channelId: 'study-schedule',
            isExactNotification: true,
            extra: { taskId: item.id, date: item.date, type }
          }];
        });
      })
      .slice(0, 300);

    await LocalNotifications.cancelAll();
    if (notifications.length) {
      const result = await LocalNotifications.schedule({ notifications });
      if (result.warning) {
        window.dispatchEvent(new CustomEvent('study-native-alarm-status', {
          detail: { ok: false, reason: 'inexact', warning: result.warning.message }
        }));
      } else {
        window.dispatchEvent(new CustomEvent('study-native-alarm-status', {
          detail: { ok: true, count: notifications.length }
        }));
      }
    } else {
      window.dispatchEvent(new CustomEvent('study-native-alarm-status', {
        detail: { ok: true, count: 0 }
      }));
    }
  } catch (error) {
    console.error('Native study alarm sync failed:', error);
    window.dispatchEvent(new CustomEvent('study-native-alarm-status', {
      detail: { ok: false, reason: 'sync-error', message: String(error) }
    }));
  } finally {
    syncInProgress = false;
  }
}

window.StudyNativeAlarms = {
  isAvailable() {
    return Capacitor.isNativePlatform();
  },
  sync(alarms) {
    if (!Capacitor.isNativePlatform()) return;
    latestAlarms = Array.isArray(alarms) ? alarms : [];
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncNow, 700);
  },
  async checkExactPermission() {
    if (!Capacitor.isNativePlatform()) return { exactAlarm: 'not-native' };
    return LocalNotifications.checkExactNotificationSetting();
  },
  async requestExactPermission() {
    if (!Capacitor.isNativePlatform()) return { exactAlarm: 'not-native' };
    return LocalNotifications.changeExactNotificationSetting();
  }
};
