package com.studyassistant.app;

import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Locale;

@CapacitorPlugin(name = "StudyFileSaver")
public class StudyFileSaverPlugin extends Plugin {
    @PluginMethod
    public void saveImage(PluginCall call) {
        String data = call.getString("data");
        String requestedName = call.getString("fileName", "Study_Report.png");
        if (data == null || data.isEmpty()) {
            call.reject("Image data is empty.");
            return;
        }
        String safeName = requestedName.replaceAll("[^A-Za-z0-9._-]", "_");
        if (!safeName.toLowerCase(Locale.ROOT).endsWith(".png")) safeName += ".png";

        byte[] bytes;
        try {
            bytes = Base64.decode(data, Base64.DEFAULT);
            if (bytes.length < 8 || bytes[0] != (byte) 0x89 || bytes[1] != 0x50 ||
                bytes[2] != 0x4E || bytes[3] != 0x47) {
                call.reject("The supplied data is not a valid PNG image.");
                return;
            }
        } catch (IllegalArgumentException error) {
            call.reject("Image data could not be decoded.", error);
            return;
        }

        OutputStream output = null;
        Uri savedUri = null;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, safeName);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(MediaStore.Images.Media.RELATIVE_PATH,
                    Environment.DIRECTORY_PICTURES + "/Study Assistant");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);
                savedUri = getContext().getContentResolver().insert(
                    MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (savedUri == null) throw new IllegalStateException("Android did not create an image entry.");
                output = getContext().getContentResolver().openOutputStream(savedUri, "w");
                if (output == null) throw new IllegalStateException("Could not open the image destination.");
                output.write(bytes);
                output.flush();
                output.close();
                output = null;
                ContentValues ready = new ContentValues();
                ready.put(MediaStore.Images.Media.IS_PENDING, 0);
                getContext().getContentResolver().update(savedUri, ready, null, null);
            } else {
                File pictures = getContext().getExternalFilesDir(Environment.DIRECTORY_PICTURES);
                if (pictures == null) throw new IllegalStateException("Pictures directory is unavailable.");
                File directory = new File(pictures, "Study Assistant");
                if (!directory.exists() && !directory.mkdirs()) throw new IllegalStateException("Could not create the report directory.");
                File file = new File(directory, safeName);
                output = new FileOutputStream(file);
                output.write(bytes);
                output.flush();
                output.close();
                output = null;
                savedUri = Uri.fromFile(file);
            }
            JSObject result = new JSObject();
            result.put("uri", savedUri.toString());
            result.put("fileName", safeName);
            call.resolve(result);
        } catch (Exception error) {
            if (output != null) {
                try { output.close(); } catch (Exception ignored) {}
            }
            if (savedUri != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                try { getContext().getContentResolver().delete(savedUri, null, null); } catch (Exception ignored) {}
            }
            call.reject("Could not save report image: " + error.getMessage(), error);
        }
    }
}