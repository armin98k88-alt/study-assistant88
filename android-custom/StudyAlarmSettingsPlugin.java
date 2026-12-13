package com.studyassistant.app;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
@CapacitorPlugin(name="StudyAlarmSettings")
public class StudyAlarmSettingsPlugin extends Plugin {
 @PluginMethod public void openAppNotificationSettings(PluginCall call) {
  try {
   Intent intent;
   if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.O) {
    intent=new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
    intent.putExtra(Settings.EXTRA_APP_PACKAGE,getContext().getPackageName());
   } else intent=new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getContext().getPackageName()));
   intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);getContext().startActivity(intent);call.resolve();
  } catch(Exception error) { call.reject("باز کردن تنظیمات اعلان‌های برنامه ناموفق بود.",error); }
 }
 @PluginMethod public void openChannelNotificationSettings(PluginCall call) {
  if(Build.VERSION.SDK_INT<Build.VERSION_CODES.O) { openAppNotificationSettings(call); return; }
  try {
   String channelId=call.getString("channelId","study-alarms-v2");
   Intent intent=new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
   intent.putExtra(Settings.EXTRA_APP_PACKAGE,getContext().getPackageName());
   intent.putExtra(Settings.EXTRA_CHANNEL_ID,channelId);
   intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);getContext().startActivity(intent);call.resolve();
  } catch(Exception error) { call.reject("باز کردن تنظیمات کانال هشدار ناموفق بود.",error); }
 }
}