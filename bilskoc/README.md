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
│   ├── functions/api/hesap.js     veli/çocuk girişi, kayıt, PIN, şifre (Cloudflare D1)
│   ├── functions/api/ilerleme.js  hesaba bağlı ilerleme kaydı (Cloudflare KV)
│   ├── functions/api/veli.js      veli: ilerlemeyi gör, ayarları uzaktan değiştir, sıfırla
│   ├── functions/api/yonetim.js   yönetici paneli (hesaplar, şifreler, ilerleme, API anahtarları)
│   ├── lib/hesap-ortak.js         şifre özeti (PBKDF2), oturum, D1 hesap tablosu, CORS
│   ├── lib/yz-saglayici.js        Gemini + Groq çağrıları, model seçimi, harmanlama
│   ├── sema.sql                   D1 hesap tablosu (yonetici sütunu)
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

Uygulama yapay zekâ olmadan tamamen çalışır. Anahtar varsa: Gemini ve Groq aynı isteğe ayrı ayrı yanıt yazar, Gemini
ikisini harmanlayıp tek yanıt verir (yanlış sorunun "başka türlü anlat"ı, resim yorumu, veli analizi). Model adları
sağlayıcının model listesinden kendiliğinden seçilir (`GEMINI_MODEL`, `GROQ_MODEL`, `GROQ_GORSEL_MODEL` ile sabitlenebilir).

Anahtarlar iki yoldan biriyle girilir:
- Uygulamada **Veli → Yönetici paneli → Yapay zekâ anahtarları** (KV'de `ayar:api` kaydına yazılır), ya da
- Cloudflare Pages projesinin **Settings → Variables and Secrets** bölümüne `GEMINI_API_KEY` ve `GROQ_API_KEY`.

Kullanım yalnızca giriş yapmış hesaplara açıktır ve hesap başına günde 120 istekle sınırlıdır. Çocuğun adı gönderilmez.
`ANTHROPIC_API_KEY` tanımlı ve Gemini/Groq yoksa Claude kullanılır.

## Hesaplar: veli, çocuk ve yönetici

- **Veli hesabı**: kullanıcı adı + şifre (e-posta yok). Hesap açarken çocuk için 4-6 haneli bir PIN belirlenir.
- **Çocuk girişi**: aynı kullanıcı adı + PIN. Çocuğun cihazında ilerleme her kayıttan birkaç saniye sonra sunucuya yazılır;
  veli paneli bu cihazda veli şifresiyle açılır.
- **Veli cihazı**: veli kendi telefonunda girip "Ben kullanacağım"ı seçerse çocuğun ilerlemesini görür, adını, sınav
  tarihini, alanlarını ve ses ayarlarını uzaktan değiştirir, ilerlemeyi sıfırlayabilir; değişiklik çocuğun cihazına geçer.
- **Yönetici**: D1 veritabanı `bilskoc`, tablo `kullanicilar`, sütun `yonetici` (1 = yönetici). Yönetici bütün hesapları
  görür, şifre ve PIN değiştirir, herhangi bir hesaba girer, ilerlemeyi (JSON) düzenler, hesap siler ve yapay zekâ
  anahtarlarını girer. Cloudflare panelinde: Storage & Databases → D1 → bilskoc → kullanicilar.

Teknik:

- Hesaplar D1'de (`sema.sql`), oturumlar ve ilerleme KV'de (`bilskoc-hesaplar`). Bağlamalar: `DB`, `BILSKOC_KV` (`wrangler.toml`).
- Şifre ve PIN: 16 baytlık tuz + PBKDF2-SHA256 (100 000 tur). Oturum jetonunun yalnızca özeti tutulur.
- 15 dakikada 10 hatalı şifre (PIN için 6) denemesinden sonra o kullanıcı adı geçici olarak kilitlenir.
- Yerelde: `npx wrangler d1 execute bilskoc --local --file sema.sql` sonra `npx wrangler pages dev public`.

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
