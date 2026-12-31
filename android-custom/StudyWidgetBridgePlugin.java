package com.studyassistant.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.JSObject;

@CapacitorPlugin(name = "StudyWidgetBridge")
public class StudyWidgetBridgePlugin extends Plugin {
    private static final String PREFS = "darsyar_home_widget";

    @PluginMethod
    public void update(PluginCall call) {
        String subject = call.getString("subjectName", "مطالعه بعدی مشخص نیست");
        String startTime = call.getString("startTime", "--:--");
        String status = call.getString("status", "برای برنامه‌ریزی، درس‌یار را باز کن");
        long targetAt = call.getLong("targetAt", 0L);
        int todayMinutes = Math.max(0, Math.min(1440, call.getInt("todayMinutes", 0)));

        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean saved = prefs.edit()
                .putString("subject", subject)
                .putString("startTime", startTime)
                .putString("status", status)
                .putLong("targetAt", targetAt)
                .putInt("todayMinutes", todayMinutes)
                .commit();
        if (!saved) {
            call.reject("ذخیره اطلاعات ویجت ناموفق بود.");
            return;
        }
        refreshWidgets(getContext());
        call.resolve();
    }

    @PluginMethod
    public void getLaunchAction(PluginCall call) {
        String action = getActivity().getIntent().getStringExtra("darsyar_widget_action");
        if (action == null) action = "";
        getActivity().getIntent().removeExtra("darsyar_widget_action");
        JSObject result = new JSObject();
        result.put("action", action);
        call.resolve(result);
    }

    static void refreshWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, DarsyarWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        if (ids.length > 0) {
            new DarsyarWidgetProvider().onUpdate(context, manager, ids);
        }
    }
}
