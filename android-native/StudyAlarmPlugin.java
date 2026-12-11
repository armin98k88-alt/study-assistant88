package com.studyassistant.app;

import android.Manifest;
import android.app.AlarmManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "StudyAlarm",
    permissions = {
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications")
    }
)
public class StudyAlarmPlugin extends Plugin {
    @PluginMethod
    public void sync(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissionForAlias("notifications", call, "syncAfterPermission");
            return;
        }
        performSync(call);
    }

    @PermissionCallback
    private void syncAfterPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            JSObject result = new JSObject();
            result.put("permissionDenied", true);
            result.put("scheduled", 0);
            call.resolve(result);
            return;
        }
        performSync(call);
    }

    private void performSync(PluginCall call) {
        try {
            JSONArray notifications = call.getArray("notifications");
            if (notifications == null) notifications = new JSONArray();
            AlarmManager manager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
            boolean exactAllowed = Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms();
            AlarmScheduler.replace(getContext(), notifications, exactAllowed);
            JSObject result = new JSObject();
            result.put("scheduled", notifications.length());
            result.put("exactAlarmPermissionRequired", !exactAllowed);
            result.put("mode", exactAllowed ? "exact" : "inexact-fallback");
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not register study alarms: " + error.getMessage(), error);
        }
    }
}
