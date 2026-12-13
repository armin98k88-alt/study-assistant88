package com.studyassistant.app;

import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;
import java.util.Locale;

@CapacitorPlugin(name = "StudyFileSaver")
public class StudyFileSaverPlugin extends Plugin {
    @PluginMethod
    public void saveImage(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("ذخیره مستقیم در پوشه عمومی تصاویر به اندروید ۱۰ یا بالاتر نیاز دارد.");
            return;
        }

        String encoded = call.getString("data");
        String requestedName = call.getString("fileName", "Study_Report.png");
        if (encoded == null || encoded.isEmpty()) {
            call.reject("محتوای تصویر دریافت نشد.");
            return;
        }

        String safeName = requestedName.replaceAll("[^A-Za-z0-9._-]", "_");
        if (!safeName.toLowerCase(Locale.ROOT).endsWith(".png")) safeName += ".png";

        byte[] bytes;
        try {
            bytes = Base64.decode(encoded, Base64.DEFAULT);
        } catch (IllegalArgumentException error) {
            call.reject("داده تصویر معتبر نیست.", error);
            return;
        }
        if (bytes.length < 8 || bytes[0] != (byte) 0x89 || bytes[1] != 0x50 ||
                bytes[2] != 0x4E || bytes[3] != 0x47) {
            call.reject("فایل دریافتی تصویر PNG معتبر نیست.");
            return;
        }

        Uri imageUri = null;
        try {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, safeName);
            values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            values.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Study Assistant");
            values.put(MediaStore.Images.Media.IS_PENDING, 1);

            imageUri = getContext().getContentResolver().insert(
                    MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (imageUri == null) throw new IllegalStateException("Android did not create an image entry.");

            try (OutputStream output = getContext().getContentResolver().openOutputStream(imageUri, "w")) {
                if (output == null) throw new IllegalStateException("Could not open the image output stream.");
                output.write(bytes);
                output.flush();
            }

            ContentValues published = new ContentValues();
            published.put(MediaStore.Images.Media.IS_PENDING, 0);
            getContext().getContentResolver().update(imageUri, published, null, null);

            JSObject result = new JSObject();
            result.put("uri", imageUri.toString());
            result.put("fileName", safeName);
            call.resolve(result);
        } catch (Exception error) {
            if (imageUri != null) {
                try { getContext().getContentResolver().delete(imageUri, null, null); }
                catch (Exception ignored) { }
            }
            call.reject("ذخیره تصویر در پوشه تصاویر گوشی ناموفق بود.", error);
        }
    }
}
