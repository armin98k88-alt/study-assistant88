package com.studyassistant.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

public final class AlarmScheduler {
    private static final String PREFS = "study_alarm_store";
    private static final String ITEMS = "scheduled_items";
    private AlarmScheduler() {}

    public static synchronized void replace(Context context, JSONArray items, boolean exactAllowed) throws Exception {
        JSONArray old = new JSONArray(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(ITEMS, "[]"));
        for (int i = 0; i < old.length(); i++) cancel(context, old.optJSONObject(i));
        JSONArray future = new JSONArray();
        long now = System.currentTimeMillis();
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.optJSONObject(i);
            if (item == null) continue;
            long at = item.optLong("at", 0L);
            if (at <= now) continue;
            schedule(context, item, exactAllowed);
            future.put(item);
        }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(ITEMS, future.toString()).commit();
    }

    public static void restore(Context context) {
        try {
            JSONArray items = new JSONArray(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(ITEMS, "[]"));
            AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            boolean exactAllowed = Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms();
            long now = System.currentTimeMillis();
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item != null && item.optLong("at", 0L) > now) schedule(context, item, exactAllowed);
            }
        } catch (Exception ignored) {}
    }

    private static void schedule(Context context, JSONObject item, boolean exactAllowed) {
        int id = item.optInt("id");
        Intent intent = new Intent(context, StudyAlarmReceiver.class);
        intent.putExtra("id", id);
        intent.putExtra("title", item.optString("title", "یادآوری مطالعه"));
        intent.putExtra("body", item.optString("body", "زمان برنامه درسی فرا رسیده است."));
        PendingIntent pending = PendingIntent.getBroadcast(context, id, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        long at = item.optLong("at", 0L);
        if (Build.VERSION.SDK_INT >= 23) {
            if (exactAllowed) manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
            else manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
        } else if (Build.VERSION.SDK_INT >= 19) {
            manager.setExact(AlarmManager.RTC_WAKEUP, at, pending);
        } else {
            manager.set(AlarmManager.RTC_WAKEUP, at, pending);
        }
    }

    private static void cancel(Context context, JSONObject item) {
        if (item == null) return;
        int id = item.optInt("id");
        Intent intent = new Intent(context, StudyAlarmReceiver.class);
        PendingIntent pending = PendingIntent.getBroadcast(context, id, intent,
            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (pending != null) {
            ((AlarmManager) context.getSystemService(Context.ALARM_SERVICE)).cancel(pending);
            pending.cancel();
        }
    }
}
