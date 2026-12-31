package com.studyassistant.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.widget.RemoteViews;

public class DarsyarWidgetProvider extends AppWidgetProvider {
    private static final String PREFS = "darsyar_home_widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String subject = prefs.getString("subject", "مطالعه بعدی مشخص نیست");
        String startTime = prefs.getString("startTime", "--:--");
        String status = prefs.getString("status", "برای برنامه‌ریزی، درس‌یار را باز کن");
        long targetAt = prefs.getLong("targetAt", 0L);
        int todayMinutes = prefs.getInt("todayMinutes", 0);
        long remaining = targetAt - System.currentTimeMillis();

        for (int id : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.darsyar_widget);
            views.setTextViewText(R.id.widget_subject, subject);
            views.setTextViewText(R.id.widget_start_time, startTime);
            views.setTextViewText(R.id.widget_today_minutes, toPersianDigits(todayMinutes) + " دقیقه");
            if (targetAt > 0 && remaining > 0) {
                long base = SystemClock.elapsedRealtime() + remaining;
                views.setChronometer(R.id.widget_countdown, base, "%s", true);
                views.setChronometerCountDown(R.id.widget_countdown, true);
                views.setViewVisibility(R.id.widget_countdown, android.view.View.VISIBLE);
                views.setTextViewText(R.id.widget_status, "تا مطالعه بعدی");
            } else {
                views.setViewVisibility(R.id.widget_countdown, android.view.View.GONE);
                views.setTextViewText(R.id.widget_status, status);
            }

            Intent openIntent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
            if (openIntent != null) {
                openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                PendingIntent open = PendingIntent.getActivity(context, id * 10 + 1, openIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                views.setOnClickPendingIntent(R.id.widget_open_app, open);

                Intent startIntent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
                if (startIntent != null) {
                    startIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                    startIntent.putExtra("darsyar_widget_action", "start_study");
                    PendingIntent start = PendingIntent.getActivity(context, id * 10 + 2, startIntent,
                            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                    views.setOnClickPendingIntent(R.id.widget_start_study, start);
                }
            }
            manager.updateAppWidget(id, views);
        }
    }

    private static String toPersianDigits(int value) {
        return String.valueOf(value).replace('0','۰').replace('1','۱').replace('2','۲')
                .replace('3','۳').replace('4','۴').replace('5','۵').replace('6','۶')
                .replace('7','۷').replace('8','۸').replace('9','۹');
    }
}
