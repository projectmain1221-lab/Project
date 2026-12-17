#!/usr/bin/env bash
# Bilskoç web sitesini Cloudflare Pages'e yayınlar (dosyaları _worker.js içine gömerek; asset yüklemesi gerekmez).
# Gerekenler: CLOUDFLARE_API_TOKEN (Pages düzenleme izni), CLOUDFLARE_ACCOUNT_ID. Kullanım: araclar/yayinla-cf.sh "<sürüm>" "<not>"
set -euo pipefail
WEB="$(cd "$(dirname "$0")/.." && pwd)"
SURUM="${1:-$(date -u +%Y.%m.%d.%H%M)}"; NOT="${2:-Bilskoç $SURUM}"
GECICI="$(mktemp -d)"; trap 'rm -rf "$GECICI"' EXIT
node "$WEB/araclar/paketle.mjs" "$WEB/public" "$WEB/functions" "$GECICI/cikti" "$SURUM"
( cd "$GECICI" && WRANGLER_SEND_METRICS=false "$WEB/node_modules/.bin/wrangler" pages functions build \
    --build-output-directory "$GECICI/cikti/paket" --outfile "$GECICI/_worker.bundle" \
    --compatibility-date 2026-12-01 --compatibility-flags nodejs_compat )
curl -sf -X POST "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/bilskoc/deployments" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" --form-string 'manifest={}' --form-string branch=main \
  --form-string commit_dirty=true --form-string "commit_message=$NOT" -F "_worker.bundle=@$GECICI/_worker.bundle;filename=_worker.bundle" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);console.log(j.success?"Yayınlandı: "+j.result.url:JSON.stringify(j.errors))})'
