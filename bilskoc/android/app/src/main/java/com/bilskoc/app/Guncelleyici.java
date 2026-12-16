package com.bilskoc.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Kendi kendini güncelleme. Yeni sürüm YALNIZCA Bilskoç sitesinden (BuildConfig.SITE_ADRESI,
 * Cloudflare Pages) denetlenir ve indirilir; başka bir sunucuya (GitHub dahil) bağlanılmaz.
 * Akış: surum.json okunur → daha yeni ise APK arka planda indirilir ve SHA-256 ile doğrulanır →
 * uygulamada “Güncelle” düğmesi çıkar → Android kurulum ekranı açılır.
 */
class Guncelleyici {

    interface Dinleyici {
        void guncellemeHazir(String surumAdi, String notlar);
    }

    private static final long DENETIM_ARALIGI_MS = 3L * 60 * 60 * 1000;

    private final Activity etkinlik;
    private final Dinleyici dinleyici;
    private final SharedPreferences tercih;
    private final ExecutorService is = Executors.newSingleThreadExecutor();
    private volatile boolean calisiyor = false;
    private volatile File hazirApk = null;
    private boolean izinBekleniyor = false;

    Guncelleyici(Activity etkinlik, Dinleyici dinleyici) {
        this.etkinlik = etkinlik;
        this.dinleyici = dinleyici;
        this.tercih = etkinlik.getSharedPreferences("guncelleme", Context.MODE_PRIVATE);
    }

    void denetle(boolean elle) {
        if (calisiyor) return;
        long simdi = System.currentTimeMillis();
        if (!elle && hazirApk == null && simdi - tercih.getLong("son", 0) < DENETIM_ARALIGI_MS) return;
        if (hazirApk != null && hazirApk.exists()) {
            dinleyici.guncellemeHazir(tercih.getString("hazirAd", ""), tercih.getString("hazirNot", ""));
            return;
        }
        calisiyor = true;
        is.execute(() -> {
            try {
                denetleVeIndir(elle);
                tercih.edit().putLong("son", System.currentTimeMillis()).apply();
            } catch (Exception e) {
                if (elle) bildir("Güncelleme denetlenemedi: " + e.getMessage());
            } finally {
                calisiyor = false;
            }
        });
    }

    private void denetleVeIndir(boolean elle) throws Exception {
        URL site = new URL(BuildConfig.SITE_ADRESI.endsWith("/") ? BuildConfig.SITE_ADRESI : BuildConfig.SITE_ADRESI + "/");
        JSONObject s = new JSONObject(new String(getir(new URL(site, "surum.json?t=" + System.currentTimeMillis()), 256 * 1024), "UTF-8"));
        int yeniKod = s.getInt("surumKodu");
        if (yeniKod <= BuildConfig.VERSION_CODE) {
            if (elle) bildir("Bilskoç güncel (" + BuildConfig.VERSION_NAME + ").");
            return;
        }
        String surumAdi = s.optString("surumAdi", String.valueOf(yeniKod));
        String notlar = s.optString("notlar", "");
        String beklenenOzet = s.optString("sha256", "").toLowerCase(Locale.ROOT);
        URL apkAdresi = new URL(site, s.optString("apk", "indir/Bilskoc.apk"));
        // Güvenlik: APK yalnızca Bilskoç sitesinin kendisinden ve HTTPS ile indirilir
        if (!"https".equals(apkAdresi.getProtocol()) || !site.getHost().equalsIgnoreCase(apkAdresi.getHost())) {
            throw new SecurityException("APK adresi Bilskoç sitesinde değil");
        }

        File klasor = new File(etkinlik.getExternalFilesDir(null), "guncelleme");
        //noinspection ResultOfMethodCallIgnored
        klasor.mkdirs();
        File hedef = new File(klasor, "Bilskoc-" + yeniKod + ".apk");
        if (!(hedef.exists() && (beklenenOzet.isEmpty() || beklenenOzet.equals(sha256(hedef))))) {
            if (elle) bildir("Yeni sürüm bulundu, indiriliyor…");
            File gecici = new File(klasor, "indiriliyor.tmp");
            indir(apkAdresi, gecici);
            if (!beklenenOzet.isEmpty() && !beklenenOzet.equals(sha256(gecici))) {
                //noinspection ResultOfMethodCallIgnored
                gecici.delete();
                throw new SecurityException("İndirilen dosya doğrulanamadı");
            }
            if (!gecici.renameTo(hedef)) throw new IllegalStateException("Dosya kaydedilemedi");
        }
        File[] eskiler = klasor.listFiles();
        if (eskiler != null) for (File f : eskiler) if (!f.equals(hedef)) //noinspection ResultOfMethodCallIgnored
            f.delete();

        hazirApk = hedef;
        tercih.edit().putString("hazirAd", surumAdi).putString("hazirNot", notlar).apply();
        dinleyici.guncellemeHazir(surumAdi, notlar);
    }

    /** “Güncelle” düğmesine basılınca: gerekirse izin ister, sonra Android kurulum ekranını açar. */
    void kur() {
        File apk = hazirApk;
        if (apk == null || !apk.exists()) {
            bildir("Güncelleme henüz hazır değil.");
            denetle(true);
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !etkinlik.getPackageManager().canRequestPackageInstalls()) {
            izinBekleniyor = true;
            bildir("Bilskoç'un güncelleme kurabilmesi için izni açıp geri dönün.");
            Intent izin = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + etkinlik.getPackageName()));
            etkinlik.startActivity(izin);
            return;
        }
        Uri u = FileProvider.getUriForFile(etkinlik, etkinlik.getPackageName() + ".dosyalar", apk);
        Intent kurulum = new Intent(Intent.ACTION_VIEW);
        kurulum.setDataAndType(u, "application/vnd.android.package-archive");
        kurulum.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        etkinlik.startActivity(kurulum);
    }

    /** Ayarlardan izin verilip uygulamaya dönülünce kuruluma kaldığı yerden devam eder. */
    void devamEdildi() {
        if (izinBekleniyor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && etkinlik.getPackageManager().canRequestPackageInstalls()) {
            izinBekleniyor = false;
            kur();
        }
    }

    private void bildir(String mesaj) {
        etkinlik.runOnUiThread(() -> Toast.makeText(etkinlik, mesaj, Toast.LENGTH_LONG).show());
    }

    private static HttpURLConnection baglan(URL adres) throws Exception {
        HttpURLConnection b = (HttpURLConnection) adres.openConnection();
        b.setConnectTimeout(15000);
        b.setReadTimeout(30000);
        b.setInstanceFollowRedirects(false);
        b.setRequestProperty("User-Agent", "Bilskoc/" + BuildConfig.VERSION_NAME);
        int kod = b.getResponseCode();
        if (kod != 200) throw new IllegalStateException("Sunucu yanıtı " + kod);
        return b;
    }

    private static byte[] getir(URL adres, int sinir) throws Exception {
        HttpURLConnection b = baglan(adres);
        try (InputStream g = b.getInputStream(); ByteArrayOutputStream c = new ByteArrayOutputStream()) {
            byte[] tampon = new byte[8192];
            int n;
            while ((n = g.read(tampon)) > 0) {
                c.write(tampon, 0, n);
                if (c.size() > sinir) throw new IllegalStateException("Yanıt çok büyük");
            }
            return c.toByteArray();
        } finally {
            b.disconnect();
        }
    }

    private static void indir(URL adres, File hedef) throws Exception {
        HttpURLConnection b = baglan(adres);
        try (InputStream g = b.getInputStream(); FileOutputStream c = new FileOutputStream(hedef)) {
            byte[] tampon = new byte[64 * 1024];
            int n;
            long toplam = 0;
            while ((n = g.read(tampon)) > 0) {
                c.write(tampon, 0, n);
                toplam += n;
                if (toplam > 200L * 1024 * 1024) throw new IllegalStateException("Dosya çok büyük");
            }
        } finally {
            b.disconnect();
        }
    }

    private static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream g = new FileInputStream(f)) {
            byte[] tampon = new byte[64 * 1024];
            int n;
            while ((n = g.read(tampon)) > 0) md.update(tampon, 0, n);
        }
        StringBuilder s = new StringBuilder();
        for (byte x : md.digest()) s.append(String.format(Locale.ROOT, "%02x", x));
        return s.toString();
    }
}
