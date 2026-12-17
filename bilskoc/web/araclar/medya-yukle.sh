#!/usr/bin/env bash
# web/medya/ altındaki dosyaları (video sahne görselleri, MP4, hazır sesler) Cloudflare KV'ye "medya:<yol>" olarak yükler.
# Kullanım: CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... ./araclar/medya-yukle.sh
# Her dosya 25 MB'tan küçük olmalı (KV sınırı). Site bunları /medya/<yol> adresinden sunar.
set -euo pipefail
cd "$(dirname "$0")/../medya"
KV="${BILSKOC_KV_ID:-83f2c21d811846cdb6d3a8de9b82976a}"
find . -type f | sed 's|^\./||' | while read -r yol; do
  curl -sf -X PUT "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/storage/kv/namespaces/$KV/values/medya:$yol" \
    -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" --data-binary "@$yol" >/dev/null && echo "✓ $yol"
done
