package com.bilskoc.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Bilskoç Android kabuğu: web uygulamasını (assets/app) çevrimdışı açar,
 * Türkçe sesli okuma, fotoğraf seçme ve kendi kendini güncelleme sağlar.
 */
public class MainActivity extends ComponentActivity {

    private static final String ADRES = "https://appassets.androidplatform.net/assets/app/index.html";

    private WebView webView;
    private TextToSpeech tts;
    private boolean ttsHazir = false;
    private Guncelleyici guncelleyici;
    private ValueCallback<Uri[]> dosyaGeriDonus;
    private Uri fotoUri;
    private PermissionRequest bekleyenIzin;

    // Mikrofon izni (sözlü prova): sayfa isteyince Android izni sorulur, sonuca göre sayfaya verilir
    private final ActivityResultLauncher<String> mikrofonIzni = registerForActivityResult(
            new ActivityResultContracts.RequestPermission(), verildi -> {
                if (bekleyenIzin == null) return;
                if (verildi) bekleyenIzin.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                else bekleyenIzin.deny();
                bekleyenIzin = null;
            });
    private final ActivityResultLauncher<String> bildirimIzni = registerForActivityResult(
            new ActivityResultContracts.RequestPermission(), verildi -> { });

    private final ActivityResultLauncher<Intent> dosyaSecici = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(), sonuc -> {
                if (dosyaGeriDonus == null) return;
                Uri[] secilen = null;
                if (sonuc.getResultCode() == RESULT_OK) {
                    Intent veri = sonuc.getData();
                    if (veri != null && veri.getData() != null) {
                        secilen = new Uri[]{veri.getData()};
                    } else if (fotoUri != null) {
                        secilen = new Uri[]{fotoUri};
                    }
                }
                dosyaGeriDonus.onReceiveValue(secilen);
                dosyaGeriDonus = null;
            });

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        setContentView(webView);

        WebSettings ayar = webView.getSettings();
        ayar.setJavaScriptEnabled(true);
        ayar.setDomStorageEnabled(true);
        ayar.setMediaPlaybackRequiresUserGesture(false);
        ayar.setAllowFileAccess(false);
        ayar.setAllowContentAccess(true);
        ayar.setTextZoom(100);

        final WebViewAssetLoader yukleyici = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest istek) {
                return yukleyici.shouldInterceptRequest(istek.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest istek) {
                Uri u = istek.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException ignored) {
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest istek) {
                runOnUiThread(() -> {
                    boolean ses = false;
                    for (String k : istek.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(k)) ses = true;
                    if (!ses || !"appassets.androidplatform.net".equals(istek.getOrigin().getHost())) {
                        istek.deny();
                        return;
                    }
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        istek.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    } else {
                        if (bekleyenIzin != null) bekleyenIzin.deny();
                        bekleyenIzin = istek;
                        mikrofonIzni.launch(Manifest.permission.RECORD_AUDIO);
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> geriDonus, FileChooserParams params) {
                if (dosyaGeriDonus != null) dosyaGeriDonus.onReceiveValue(null);
                dosyaGeriDonus = geriDonus;
                Intent secim = new Intent(Intent.ACTION_GET_CONTENT);
                secim.addCategory(Intent.CATEGORY_OPENABLE);
                String[] turler = params.getAcceptTypes();
                boolean gorsel = turler.length > 0 && turler[0] != null && turler[0].startsWith("image");
                secim.setType(gorsel ? "image/*" : "*/*");
                Intent zincir = Intent.createChooser(secim, gorsel ? "Resmini seç" : "Dosya seç");
                fotoUri = null;
                if (gorsel) {
                    try {
                        File klasor = new File(getCacheDir(), "foto");
                        //noinspection ResultOfMethodCallIgnored
                        klasor.mkdirs();
                        File foto = new File(klasor, "resim-" + System.currentTimeMillis() + ".jpg");
                        fotoUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".dosyalar", foto);
                        Intent kamera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        kamera.putExtra(MediaStore.EXTRA_OUTPUT, fotoUri);
                        kamera.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        zincir.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{kamera});
                    } catch (Exception ignored) {
                        fotoUri = null;
                    }
                }
                try {
                    dosyaSecici.launch(zincir);
                } catch (ActivityNotFoundException e) {
                    dosyaGeriDonus = null;
                    return false;
                }
                return true;
            }
        });

        tts = new TextToSpeech(this, durum -> {
            if (durum == TextToSpeech.SUCCESS) {
                int sonuc = tts.setLanguage(new Locale("tr", "TR"));
                ttsHazir = sonuc != TextToSpeech.LANG_MISSING_DATA && sonuc != TextToSpeech.LANG_NOT_SUPPORTED;
                tts.setSpeechRate(0.9f); // sakin
                tts.setPitch(1.0f);      // doğal perde (yüksek perde ürkütücü gelebilir)
            }
        });

        guncelleyici = new Guncelleyici(this, (surumAdi, notlar) -> runOnUiThread(() ->
                webView.evaluateJavascript("window.bilskocGuncelleme && window.bilskocGuncelleme("
                        + jsMetin(surumAdi) + "," + jsMetin(notlar) + ")", null)));

        webView.addJavascriptInterface(new Kopru(), "BilskocAndroid");

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                webView.evaluateJavascript("window.bilskocGeri ? window.bilskocGeri() : false", sonuc -> {
                    if (!"true".equals(sonuc)) finish();
                });
            }
        });

        Hatirlatici.planla(this);

        if (savedInstanceState != null) webView.restoreState(savedInstanceState);
        else webView.loadUrl(ADRES);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    protected void onResume() {
        super.onResume();
        guncelleyici.devamEdildi();
        guncelleyici.denetle(false);
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        webView.destroy();
        super.onDestroy();
    }

    private static String jsMetin(String s) {
        if (s == null) return "''";
        StringBuilder b = new StringBuilder("'");
        for (char c : s.toCharArray()) {
            if (c == '\'' || c == '\\') b.append('\\').append(c);
            else if (c == '\n') b.append("\\n");
            else if (c < 32 || c == '<' || c == '>') b.append(String.format(Locale.ROOT, "\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('\'').toString();
    }

    /** Web uygulamasının çağırdığı yerel işlevler (window.BilskocAndroid) */
    private class Kopru {
        @JavascriptInterface
        public void konus(String metin) {
            if (ttsHazir && metin != null) {
                tts.speak(metin, TextToSpeech.QUEUE_FLUSH, null, "bilskoc");
            }
        }

        @JavascriptInterface
        public void sustur() {
            if (tts != null) tts.stop();
        }

        @JavascriptInterface
        public String surum() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public String siteAdresi() {
            return BuildConfig.SITE_ADRESI;
        }

        @JavascriptInterface
        public void guncellemeDenetle() {
            guncelleyici.denetle(true);
        }

        @JavascriptInterface
        public void guncellemeyiKur() {
            runOnUiThread(() -> guncelleyici.kur());
        }

        /** Günlük hatırlatma saati ("SS:DD"; boş: kapalı) */
        @JavascriptInterface
        public void hatirlatmaKur(String saat) {
            runOnUiThread(() -> {
                Hatirlatici.kur(MainActivity.this, saat);
                if (saat != null && !saat.isEmpty() && Build.VERSION.SDK_INT >= 33
                        && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    bildirimIzni.launch(Manifest.permission.POST_NOTIFICATIONS);
                }
            });
        }

        /** Günlük raporu WhatsApp vb. ile paylaş */
        @JavascriptInterface
        public void paylas(String metin) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, metin);
                try {
                    startActivity(Intent.createChooser(i, "Raporu paylaş"));
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(MainActivity.this, "Paylaşılacak uygulama bulunamadı", Toast.LENGTH_SHORT).show();
                }
            });
        }

        /** Sınav provası: tam ekran (durum ve gezinme çubukları gizlenir) */
        @JavascriptInterface
        public void tamEkran(boolean acik) {
            runOnUiThread(() -> {
                WindowInsetsControllerCompat k = WindowCompat.getInsetsController(getWindow(), webView);
                k.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if (acik) k.hide(WindowInsetsCompat.Type.systemBars());
                else k.show(WindowInsetsCompat.Type.systemBars());
            });
        }

        @JavascriptInterface
        public void dosyaKaydet(String ad, String icerik) {
            runOnUiThread(() -> {
                try {
                    String temizAd = ad.replaceAll("[^A-Za-z0-9._-]", "_");
                    byte[] bayt = icerik.getBytes(StandardCharsets.UTF_8);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        ContentValues d = new ContentValues();
                        d.put(MediaStore.Downloads.DISPLAY_NAME, temizAd);
                        d.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                        d.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                        Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, d);
                        if (u == null) throw new IllegalStateException("kayıt yeri yok");
                        try (OutputStream o = getContentResolver().openOutputStream(u)) {
                            if (o == null) throw new IllegalStateException("yazılamadı");
                            o.write(bayt);
                        }
                        Toast.makeText(MainActivity.this, "Yedek İndirilenler klasörüne kaydedildi: " + temizAd, Toast.LENGTH_LONG).show();
                    } else {
                        File klasor = getExternalFilesDir(null);
                        File f = new File(klasor, temizAd);
                        try (FileOutputStream o = new FileOutputStream(f)) {
                            o.write(bayt);
                        }
                        Toast.makeText(MainActivity.this, "Yedek kaydedildi: " + f.getAbsolutePath(), Toast.LENGTH_LONG).show();
                    }
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Yedek kaydedilemedi: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
        }
    }
}
