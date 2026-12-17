#!/usr/bin/env bash
# Bilskoç'u derler ve Cloudflare Pages'e yayınlar. GitHub'a hiç dokunmaz.
#
#   ./yayinla.sh            → APK derle + siteyi (APK ve surum.json ile) Cloudflare'e yükle
#   ./yayinla.sh --yalniz-derle  → sadece APK derle ve web/public içine koy (yükleme yok)
#
# Gerekenler: Java 17, Android SDK (ANDROID_HOME), Node.js 18+.
# Cloudflare girişi: bir kez `npx wrangler login`  ya da  CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID.
#
# Ayarlar (isteğe bağlı ortam değişkenleri):
#   BILSKOC_SITE      Sitenin tam adresi. Uygulama güncellemeleri YALNIZCA buradan alır.
#                     Varsayılan https://bilskoc.bozkurtnecim.workers.dev (Cloudflare Workers).
#                     pages.dev Türkiye'de erişime kapalı olduğu için asıl adres workers.dev'dir;
#                     site ayrıca Pages'e de yüklenir. Kendi alan adınızı bağlarsanız onu yazın.
#   BILSKOC_PROJE     Cloudflare Pages proje adı (varsayılan: bilskoc)
#   BILSKOC_NOTLAR    Bu sürümün kısa notu (uygulamadaki güncelleme kartında görünür)
set -euo pipefail

KOK="$(cd "$(dirname "$0")" && pwd)"
PROJE="${BILSKOC_PROJE:-bilskoc}"
export BILSKOC_SITE="${BILSKOC_SITE:-https://bilskoc.bozkurtnecim.workers.dev}"
BILSKOC_SITE="${BILSKOC_SITE%/}"

# Sürüm: 2026-01-01'den beri geçen dakika → her yayında artar
export BILSKOC_SURUM_KODU=$(( ($(date +%s) - 1767225600) / 60 ))
export BILSKOC_SURUM_ADI="$(TZ=Europe/Istanbul date +%Y.%m.%d.%H%M)"
NOTLAR="${BILSKOC_NOTLAR:-Yeni sorular ve iyileştirmeler.}"

echo "▶ Bilskoç ${BILSKOC_SURUM_ADI} (kod ${BILSKOC_SURUM_KODU}) derleniyor — site: ${BILSKOC_SITE}"

cd "$KOK/android"
if [ -x ./gradlew ]; then GRADLE=./gradlew; else GRADLE=gradle; fi
$GRADLE --no-daemon -q assembleRelease

APK="$KOK/android/app/build/outputs/apk/release/app-release.apk"
GENEL="$KOK/web/public"
mkdir -p "$GENEL/indir"
cp "$APK" "$GENEL/indir/Bilskoc.apk"
OZET=$( (sha256sum "$GENEL/indir/Bilskoc.apk" 2>/dev/null || shasum -a 256 "$GENEL/indir/Bilskoc.apk") | cut -d' ' -f1)

node -e '
const [kod, ad, ozet, notlar] = process.argv.slice(1);
const s = { surumKodu: Number(kod), surumAdi: ad, apk: "indir/Bilskoc.apk", sha256: ozet, notlar, tarih: new Date().toISOString() };
require("fs").writeFileSync(process.argv[5], JSON.stringify(s, null, 2) + "\n");
' "$BILSKOC_SURUM_KODU" "$BILSKOC_SURUM_ADI" "$OZET" "$NOTLAR" "$GENEL/surum.json"
echo "✓ APK ve surum.json hazır (sha256 ${OZET:0:12}…)"

if [ "${1:-}" = "--yalniz-derle" ]; then exit 0; fi

# Tarayıcı sürümü de aynı sürüm adını göstersin (yayından sonra eski haline döner)
SURUM_JS="$GENEL/app/surum.js"
ESKI_SURUM_JS="$(cat "$SURUM_JS")"
trap 'printf "%s\n" "$ESKI_SURUM_JS" > "$SURUM_JS"' EXIT
printf "window.BILSKOC_SURUM = '%s';\n" "$BILSKOC_SURUM_ADI" > "$SURUM_JS"

cd "$KOK/web"
[ -d node_modules ] || npm install --no-audit --no-fund
# Proje yoksa oluştur (varsa hata verir, sorun değil)
npx wrangler pages project create "$PROJE" --production-branch main >/dev/null 2>&1 || true
npx wrangler pages deploy public --project-name "$PROJE" --branch main --commit-dirty=true || echo "⚠ Pages yüklemesi başarısız (workers.dev ile devam)"
# Asıl adres: Cloudflare Workers (workers.dev). CLOUDFLARE_API_TOKEN ve CLOUDFLARE_ACCOUNT_ID gerekir.
if [ -n "${CLOUDFLARE_API_TOKEN:-}" ] && [ -n "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  node araclar/yayinla-worker.mjs "$BILSKOC_SURUM_ADI"
else
  echo "⚠ CLOUDFLARE_API_TOKEN/CLOUDFLARE_ACCOUNT_ID yok: workers.dev güncellenmedi"
fi
echo "✓ Yayınlandı: ${BILSKOC_SITE}  — açık uygulamalar birkaç saat içinde (ya da Veli Paneli → 'Güncellemeyi denetle' ile hemen) yeni sürümü alır."
