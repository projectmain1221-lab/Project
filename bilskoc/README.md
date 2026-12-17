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
│   ├── functions/api/hesap.js     giriş yap / kayıt ol (Cloudflare KV)
│   ├── functions/api/ilerleme.js  hesaba bağlı ilerleme kaydı (Cloudflare KV)
│   ├── lib/hesap-ortak.js         şifre özeti (PBKDF2), oturum, CORS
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

## Hesap ve ilerleme kaydı

Veli, uygulamada kullanıcı adı ve şifreyle hesap açar (e-posta istenmez). Hesap açıksa ilerleme her kayıttan
birkaç saniye sonra `/api/ilerleme` ile Cloudflare KV'ye yazılır; başka cihazda aynı hesapla girince geri gelir.
Hesap açmayanlar için her şey eskisi gibi yalnızca cihazda kalır.

- KV ad alanı `bilskoc-hesaplar`, Pages projesine `BILSKOC_KV` adıyla bağlıdır (`wrangler.toml`).
- Şifreler düz metin saklanmaz: 16 baytlık tuz + PBKDF2-SHA256 (100 000 tur). Oturum jetonunun da yalnızca özeti tutulur.
- 15 dakikada 10 hatalı girişten sonra o kullanıcı adı geçici olarak kilitlenir.
- E-posta olmadığı için unutulan şifre sıfırlanamaz; yeni hesap açılır.

## İmza anahtarı

`android/bilskoc.keystore` aile içi kullanım için depoda durur (parola: `bilskoc-aile`). Android, güncellemenin
aynı anahtarla imzalanmasını ister; bu yüzden bu dosyayı silmeyin. Depo herkese açıksa, başkası da aynı anahtarla
APK imzalayabilir — ama telefon güncellemeyi yalnızca sizin sitenizden indirdiği için pratikte risk düşüktür.
Daha sıkı güvenlik isterseniz yeni bir anahtar üretip `BILSKOC_KEYSTORE` ve `BILSKOC_KEYSTORE_SIFRE`
ortam değişkenleriyle verin (uygulamayı bir kez kaldırıp yeniden kurmanız gerekir).

## Geliştirme

```
cd bilskoc/web
npx wrangler pages dev public --kv BILSKOC_KV   # site + /api yerelde
node test/uretecler.mjs            # soru üreteçleri testi
```
