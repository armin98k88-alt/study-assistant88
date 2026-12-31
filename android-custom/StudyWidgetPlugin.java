package com.studyassistant.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "StudyWidget")
public class StudyWidgetPlugin extends Plugin {
    @PluginMethod
    public void updateWidget(PluginCall call) {
        String subject = call.getString("subject", "هنوز برنامه‌ای ثبت نشده");
        String time = call.getString("time", "--:--");
        String status = call.getString("status", "برای برنامه‌ریزی آماده‌ای؟");
        long startAtMillis = call.getLong("startAtMillis", 0L);
        int todayMinutes = call.getInt("todayMinutes", 0);

        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences("darsyar_home_widget", Context.MODE_PRIVATE);
        prefs.edit()
            .putString("subject", subject)
            .putString("time", time)
            .putString("status", status)
            .putLong("startAtMillis", startAtMillis)
            .putInt("todayMinutes", todayMinutes)
            .apply();

        Intent update = new Intent(context, StudyHomeWidgetProvider.class);
        update.setAction(StudyHomeWidgetProvider.ACTION_REFRESH);
        context.sendBroadcast(update);

        JSObject result = new JSObject();
        result.put("updated", true);
        call.resolve(result);
    }
}
