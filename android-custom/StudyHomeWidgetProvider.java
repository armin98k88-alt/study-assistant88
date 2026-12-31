package com.studyassistant.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;
import java.util.Locale;

public class StudyHomeWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_REFRESH = "com.studyassistant.app.WIDGET_REFRESH";
    private static final String ACTION_OPEN = "com.studyassistant.app.WIDGET_OPEN";
    private static final String ACTION_START = "com.studyassistant.app.WIDGET_START";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        scheduleRefresh(context);
        updateAll(context, manager);
    }

    @Override
    public void onEnabled(Context context) {
        scheduleRefresh(context);
    }

    @Override
    public void onDisabled(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null) alarms.cancel(refreshPendingIntent(context));
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null) return;
        String action = intent.getAction();
        if (ACTION_REFRESH.equals(action)) {
            updateAll(context, AppWidgetManager.getInstance(context));
        } else if (ACTION_OPEN.equals(action) || ACTION_START.equals(action)) {
            Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                if (ACTION_START.equals(action)) launch.putExtra("darsyar_widget_action", "start_study");
                context.startActivity(launch);
            }
        }
    }

    private static PendingIntent refreshPendingIntent(Context context) {
        Intent intent = new Intent(context, StudyHomeWidgetProvider.class).setAction(ACTION_REFRESH);
        return PendingIntent.getBroadcast(context, 4909, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }

    private static void scheduleRefresh(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        long first = System.currentTimeMillis() + 60_000L;
        alarms.setInexactRepeating(AlarmManager.RTC, first, 60_000L, refreshPendingIntent(context));
    }

    private static PendingIntent actionPendingIntent(Context context, String action, int requestCode) {
        Intent intent = new Intent(context, StudyHomeWidgetProvider.class).setAction(action);
        return PendingIntent.getBroadcast(context, requestCode, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }

    public static void updateAll(Context context, AppWidgetManager manager) {
        ComponentName component = new ComponentName(context, StudyHomeWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        SharedPreferences prefs = context.getSharedPreferences("darsyar_home_widget", Context.MODE_PRIVATE);
        String subject = prefs.getString("subject", "هنوز برنامه‌ای ثبت نشده");
        String time = prefs.getString("time", "--:--");
        String status = prefs.getString("status", "برای برنامه‌ریزی آماده‌ای؟");
        long startAt = prefs.getLong("startAtMillis", 0L);
        int todayMinutes = prefs.getInt("todayMinutes", 0);

        String countdown = "برنامه بعدی";
        if (startAt > 0L) {
            long diff = startAt - System.currentTimeMillis();
            if (diff <= 0L) countdown = "زمان مطالعه رسیده!";
            else {
                long totalMinutes = (diff + 59_999L) / 60_000L;
                long hours = totalMinutes / 60L;
                long minutes = totalMinutes % 60L;
                countdown = hours > 0 ? String.format(Locale.US, "%d ساعت و %d دقیقه", hours, minutes)
                                      : String.format(Locale.US, "%d دقیقه", minutes);
            }
        }

        for (int id : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.study_home_widget);
            views.setTextViewText(R.id.widget_countdown, countdown);
            views.setTextViewText(R.id.widget_subject, subject);
            views.setTextViewText(R.id.widget_time, time);
            views.setTextViewText(R.id.widget_today_minutes, todayMinutes + " دقیقه");
            views.setTextViewText(R.id.widget_status, status);
            views.setOnClickPendingIntent(R.id.widget_start_button, actionPendingIntent(context, ACTION_START, 4910 + id));
            views.setOnClickPendingIntent(R.id.widget_open_button, actionPendingIntent(context, ACTION_OPEN, 4920 + id));
            manager.updateAppWidget(id, views);
        }
    }
}
