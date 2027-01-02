package com.omran.carpull;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.IBinder;
import android.os.PowerManager;

/** يمنع النظام من إيقاف النسخ إذا فتح المالك تطبيقًا آخر. */
public final class KeepAlive extends Service {
    private PowerManager.WakeLock lock;

    @Override public int onStartCommand(Intent i, int flags, int id) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("copy", "النسخ", NotificationManager.IMPORTANCE_LOW));
        startForeground(1, new Notification.Builder(this, "copy").setSmallIcon(R.drawable.ic_app).setContentTitle("ملفات السيارة: النسخ شغّال").build());
        if (lock == null) {
            lock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "carpull:copy");
            lock.acquire(4 * 3600 * 1000L);
        }
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() { if (lock != null && lock.isHeld()) lock.release(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
