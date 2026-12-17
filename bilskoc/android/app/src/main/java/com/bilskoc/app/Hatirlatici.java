package com.bilskoc.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import java.util.Calendar;

/**
 * Günlük çalışma hatırlatması: veli bir saat seçtiyse (ör. 18:30) her gün o saatte
 * "Bilskoç seni bekliyor" bildirimi gösterir. Telefon yeniden başlayınca alarm yeniden kurulur.
 */
public class Hatirlatici extends BroadcastReceiver {
    private static final String KANAL = "gunluk";
    private static final String TERCIH = "bilskoc";
    private static final String ANAHTAR = "hatirlatma";
    private static final String[] MESAJLAR = {
            "Bugünkü görevlerin seni bekliyor. Hadi birlikte biraz çalışalım! 🦉",
            "Serini bozma! Birkaç soru çözüp yıldızlarını topla. ⭐",
            "Beynini çalıştırma zamanı! Bugün hangi bulmacayı çözeceğiz? 🧩",
            "Merhaba! Bugün biraz resim, biraz soru yapalım mı? 🎨",
    };

    /** saat: "SS:DD" ya da "" (kapat) */
    static void kur(Context c, String saat) {
        c.getSharedPreferences(TERCIH, Context.MODE_PRIVATE).edit().putString(ANAHTAR, saat == null ? "" : saat).apply();
        planla(c);
    }

    private static PendingIntent niyet(Context c) {
        Intent i = new Intent(c, Hatirlatici.class).setAction("com.bilskoc.app.HATIRLAT");
        return PendingIntent.getBroadcast(c, 41, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void planla(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = niyet(c);
        am.cancel(pi);
        String saat = c.getSharedPreferences(TERCIH, Context.MODE_PRIVATE).getString(ANAHTAR, "");
        if (saat == null || !saat.matches("\\d{2}:\\d{2}")) return;
        int s = Integer.parseInt(saat.substring(0, 2)), d = Integer.parseInt(saat.substring(3, 5));
        Calendar k = Calendar.getInstance();
        k.set(Calendar.HOUR_OF_DAY, s);
        k.set(Calendar.MINUTE, d);
        k.set(Calendar.SECOND, 0);
        k.set(Calendar.MILLISECOND, 0);
        if (k.getTimeInMillis() <= System.currentTimeMillis() + 60_000) k.add(Calendar.DAY_OF_YEAR, 1);
        // Kesin alarm izni gerekmesin diye "yaklaşık" alarm: birkaç dakika kayabilir, hatırlatma için yeterli
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), pi);
    }

    static void kanalOlustur(Context c) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel k = new NotificationChannel(KANAL, "Günlük hatırlatma", NotificationManager.IMPORTANCE_DEFAULT);
            k.setDescription("Her gün veli tarafından seçilen saatte çalışma hatırlatması");
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(k);
        }
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        String eylem = intent.getAction();
        if ("com.bilskoc.app.HATIRLAT".equals(eylem)) {
            kanalOlustur(c);
            Intent ac = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent acNiyet = PendingIntent.getActivity(c, 42, ac, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            String mesaj = MESAJLAR[Calendar.getInstance().get(Calendar.DAY_OF_YEAR) % MESAJLAR.length];
            NotificationCompat.Builder b = new NotificationCompat.Builder(c, KANAL)
                    .setSmallIcon(R.drawable.bildirim)
                    .setContentTitle("Bilskoç")
                    .setContentText(mesaj)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(mesaj))
                    .setContentIntent(acNiyet)
                    .setAutoCancel(true)
                    .setPriority(NotificationCompat.PRIORITY_DEFAULT);
            try {
                NotificationManagerCompat.from(c).notify(7, b.build());
            } catch (SecurityException ignored) {
                // bildirim izni verilmemiş
            }
        }
        // Her durumda (alarm, açılış, saat değişimi, güncelleme) bir sonraki günü planla
        planla(c);
    }
}
