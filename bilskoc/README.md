# Bilskoç

2. sınıf öğrencisini BİLSEM **genel yetenek** ve **resim** değerlendirmesine hazırlayan koç uygulaması.
Tek bir web uygulaması (`web/public/app`) hem tarayıcıda hem de Android APK'nın içinde çalışır.

```
bilskoc/
├── web/
│   ├── public/            Cloudflare Pages'e yüklenen site
│   │   ├── index.html     tanıtım + APK indirme sayfası
│   │   └── app/           uygulamanın kendisi (derleme adımı yok, düz ES modülleri)
│   ├── functions/api/koc.js   isteğe bağlı yapay zekâ koçu (Cloudflare Pages Function)
│   └── test/uretecler.mjs     soru üreteçlerinin testi
├── android/               WebView kabuğu + kendini güncelleme
└── yayinla.sh             APK'yı derler, siteyle birlikte Cloudflare'e yükler
```

## Güncelleme nasıl çalışır (GitHub kullanılmaz)

1. `yayinla.sh` APK'yı derler, `web/public/indir/Bilskoc.apk` ve `web/public/surum.json` dosyalarını üretir,
   siteyi Cloudflare Pages'e yükler.
2. Telefondaki uygulama açıldığında (en çok 3 saatte bir) **yalnızca Cloudflare'deki siteden** `surum.json`'ı okur.
   Yeni sürüm varsa APK'yı arka planda indirir, SHA-256 ile doğrular ve “Güncelle” düğmesi gösterir.
3. Uygulama hiçbir zaman GitHub'a bağlanmaz; GitHub Releases kullanılmaz. APK adresi sitenin dışını gösterirse indirme reddedilir.

## İlk kurulum (bir kez)

1. Cloudflare hesabı açın (ücretsiz).
2. Bilgisayarda: Java 17, Node.js 18+ ve Android SDK (Android Studio ile gelir) kurulu olsun.
3. `cd bilskoc/web && npm install && npx wrangler login`
4. `cd .. && ./yayinla.sh`
5. Cloudflare size `https://bilskoc.pages.dev` dışında bir adres verdiyse (ad başkası tarafından alınmışsa
   `bilskoc-xyz.pages.dev` gibi) ya da kendi alan adınızı bağladıysanız:
   `BILSKOC_SITE=https://gercek-adres ./yayinla.sh` ile **yeniden** yayınlayın. Uygulama güncellemeleri bu adresten arar.

Sonraki her güncelleme için sadece `./yayinla.sh` yeterli. İsterseniz not ekleyin:
`BILSKOC_NOTLAR="Yeni katlama soruları" ./yayinla.sh`

### İsteğe bağlı: otomatik yayın

`.github/workflows/bilskoc.yml` her değişiklikte APK'nın derlendiğini denetler. `main` dalında ve depo ayarlarında
`CLOUDFLARE_API_TOKEN` ile `CLOUDFLARE_ACCOUNT_ID` sırları tanımlıysa siteyi doğrudan Cloudflare'e yükler
(GitHub'da APK saklanmaz). Bu sırları tanımlamazsanız hiçbir şey yayınlanmaz; yerel betik yeter.

## Yapay zekâ koçu (isteğe bağlı)

Uygulama yapay zekâ olmadan tamamen çalışır. Resim yorumu ve veli analizi için Cloudflare Pages projesinin
**Settings → Variables and Secrets** bölümüne ekleyin:

- `ANTHROPIC_API_KEY` — Claude API anahtarı
- `BILSKOC_KOD` — (önerilir) aile kodu; uygulamada Veli → Yapay zekâ koçu bölümüne aynı kod yazılır, başkaları kullanamaz.

Çocuğun adı yapay zekâya gönderilmez.

## İmza anahtarı

`android/bilskoc.keystore` aile içi kullanım için depoda durur (parola: `bilskoc-aile`). Android, güncellemenin
aynı anahtarla imzalanmasını ister; bu yüzden bu dosyayı silmeyin. Depo herkese açıksa, başkası da aynı anahtarla
APK imzalayabilir — ama telefon güncellemeyi yalnızca sizin sitenizden indirdiği için pratikte risk düşüktür.
Daha sıkı güvenlik isterseniz yeni bir anahtar üretip `BILSKOC_KEYSTORE` ve `BILSKOC_KEYSTORE_SIFRE`
ortam değişkenleriyle verin (uygulamayı bir kez kaldırıp yeniden kurmanız gerekir).

## Geliştirme

```
cd bilskoc/web
npx wrangler pages dev public      # site + /api/koc yerelde
node test/uretecler.mjs            # soru üreteçleri testi
```
