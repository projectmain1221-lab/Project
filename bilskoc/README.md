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
│   ├── functions/api/yonetim.js   yönetici paneli (hesaplar, şifreler, ilerleme, API anahtarları, yedekler)
│   ├── functions/api/ses.js       baykuşun sesi (ElevenLabs; her cümle bir kez üretilip D1'de saklanır)
│   ├── functions/api/_middleware.js  günde bir kez otomatik yedek (D1 → KV)
│   ├── functions/medya/[[yol]].js video sahne görselleri, hazır sesler, (varsa) MP4'ler — KV "medya:<yol>"
│   ├── lib/yedek.js               yedek al / listele / geri yükle
│   ├── lib/ses-saglayici.js       ElevenLabs "Sarah" (sakin kadın sesi, uygulamanın kendi cümleleri)
│   ├── araclar/paketle.mjs        Cloudflare'e tek _worker.js olarak yükleme paketi
│   ├── lib/hesap-ortak.js         şifre özeti (PBKDF2), oturum, D1 hesap tablosu, CORS
│   ├── lib/yz-saglayici.js        Gemini + Groq çağrıları, model seçimi, harmanlama
│   ├── sema.sql                   D1 hesap tablosu (yonetici sütunu)
│   └── test/uretecler.mjs     soru üreteçlerinin testi
├── android/               WebView kabuğu + kendini güncelleme
└── yayinla.sh             APK'yı derler, siteyle birlikte Cloudflare'e yükler
```

## Adres: workers.dev (pages.dev Türkiye'de kapalı)

`*.pages.dev` alanının tamamı 25 Kasım 2025'ten beri Türkiye'den erişime kapalı. Bu yüzden site asıl olarak
**https://bilskoc.bozkurtnecim.workers.dev** adresinde (Cloudflare Workers) yayınlanır: `web/araclar/yayinla-worker.mjs`.
Aynı kod, aynı D1 veritabanı ve KV kullanılır; Pages kopyası (bilskoc.pages.dev) yurt dışından açılmaya devam eder.
Uygulamanın ve APK'nın varsayılan sunucusu workers.dev adresidir. Eski (pages.dev'e bakan) APK kendini
güncelleyemez: yeni APK bir kez workers.dev adresinden indirilip üstüne kurulmalıdır (veriler silinmez).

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

## Baykuşun sesi

ElevenLabs yoksa baykuşu cihazın Türkçe sesi okur (sakin ayar: hız 0,9, doğal perde, varsa kadın sesi).

**ElevenLabs uygulamanın kendi (klasik) cümlelerini okur** (hazır sakin kadın sesi **Sarah**, `eleven_multilingual_v2`; ücretsiz planda kütüphane sesleri API ile kullanılamadığı için hazır ses seçildi):
- Videolar (`app/js/video-metinleri.js`), koçun sabit sözleri ve sık tekrar eden soru metinleri
  (`app/js/klasik-cumleler.js`, `node araclar/klasik-cumleler.mjs` ile üretilir) yalnızca aylık sınıra tabidir.
- İçinde sayı/renk değişen kural açıklamaları da Sarah sesiyle okunur; duyuldukları an üretilir (aile başına günde
  en fazla 2.500 yeni karakter, aşılırsa o cümleyi cihaz sesi okur).
- **Yapay zekâ yanıtları ElevenLabs'e gönderilmez**: Sarah önce "Yapay zekâdan destek alıyorum." der, yanıtı cihazın
  Türkçe sesi okur.
- Her cümle bir kez üretilir, D1 `sesler` tablosunda saklanır; sonraki dinlemeler ücretsizdir. Video ve koç sesleri
  istenirse **Yönetici paneli → 🎬 Video ve koç seslerini şimdi hazırla** ile önceden üretilir.
- Anahtar: Cloudflare'de Worker `bilskoc` → Settings → Variables and Secrets → `ELEVENLABS_API_KEY` (Secret),
  ya da Yönetici paneli → ElevenLabs alanı. Kredi ya da aylık sınır biterse uygulama cihaz sesine geçer.
- Video metni değişirse yalnızca değişen cümleler yeniden üretilir.

## Videolar

"Bilskoç'u tanıyın" ve "Nasıl kullanılır?" videoları tanıtım sitesinde ve uygulamada (**🎬 Nasıl kullanılır?**) bulunur.
Sahneler (`app/js/video-oynatici.js`) baykuşu, uygulama ekranlarını ve altyazıyı gösterir; anlatımı baykuşun sesi okur.
Ekran görüntüleri `web/medya/video/ekran/` altında; `araclar/medya-yukle.sh` ile KV'ye (`medya:video/ekran/*.jpg`) yüklenir. KV'ye `medya:video/tanitim.mp4` (ya da `kullanim.mp4`) konursa
oynatıcı onun yerine o MP4'ü gösterir.

## Diğer özellikler

- **Hata defteri**: yanlış sorular (tür, seviye, tohum olarak) deftere yazılır; 1, 3 ve 7 gün sonra aynı soru yeniden sorulur.
- **Sınav provası**: tam ekran (Android'de sistem çubukları gizlenir), soru başına 50 sn, süre çubuğu, geri dönüş yok.
- **Resim provası** (35 dk) ve **sözlü prova** (mikrofonla cevap; Groq Whisper ile yazıya döküm + yapay zekâ geri bildirimi).
- **Ekran süresi ve mola**: veli günlük süre sınırı koyar, her N dakikada 2 dk mola; veli uzaktan "+15 dk" verebilir.
- **Günlük hatırlatma**: veli saat seçer, çocuğun Android telefonunda her gün bildirim çıkar.
- **Günlük rapor**: veli panelinde; WhatsApp ya da başka uygulamayla paylaşılır.
- **Birden fazla çocuk**: veli hesabına 6 çocuğa kadar; çocuk girişte adını seçer. Kimlikler: `veli`, `veli#2`, `veli#3`…
- **Otomatik yedek**: her gün ilk istekte bütün tablolar KV'ye (`yedek:YYYY-MM-DD`, 30 gün). Yönetici panelinde
  indir / geri yükle (geri yüklemeden önce şimdiki hâl ayrıca yedeklenir). D1 Time Travel de 30 gün geriye döner.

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
