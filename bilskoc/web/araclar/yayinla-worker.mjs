#!/usr/bin/env node
// Bilskoç sitesini Cloudflare Workers'a yayınlar: https://bilskoc.<hesap>.workers.dev
// (pages.dev Türkiye'de erişime kapalı olduğu için asıl adres budur.)
// Pages ile aynı kod, aynı D1 veritabanı ve KV kullanılır; veriler ortaktır.
// Gerekenler: CLOUDFLARE_API_TOKEN (Workers Scripts düzenleme izni), CLOUDFLARE_ACCOUNT_ID.
// Kullanım: node araclar/yayinla-worker.mjs "<sürüm>"
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const surum = process.argv[2] || new Date().toISOString().slice(0, 16);
const hesap = process.env.CLOUDFLARE_ACCOUNT_ID, jeton = process.env.CLOUDFLARE_API_TOKEN;
if (!hesap || !jeton) { console.error('CLOUDFLARE_ACCOUNT_ID ve CLOUDFLARE_API_TOKEN gerekli'); process.exit(1); }
const AD = process.env.BILSKOC_WORKER || 'bilskoc';
const KV = process.env.BILSKOC_KV_ID || '83f2c21d811846cdb6d3a8de9b82976a';
const D1 = process.env.BILSKOC_D1_ID || '35a53281-23a8-4649-ae5a-5a44a7e2dd84';

const gecici = mkdtempSync(join(tmpdir(), 'bilskoc-worker-'));
try {
  execFileSync('node', [join(WEB, 'araclar/paketle.mjs'), join(WEB, 'public'), join(WEB, 'functions'), join(gecici, 'cikti'), surum], { stdio: 'inherit' });
  // Gömülü dosyalar (.bin) ayrı "Data" modülleri olarak yüklenir; geri kalanı tek dosyada toplanır
  execFileSync(join(WEB, 'node_modules/.bin/esbuild'), [join(gecici, 'cikti/paket/_worker.js'), '--bundle', '--format=esm', '--platform=neutral',
    '--main-fields=module,main', '--external:*.bin', '--external:node:*', '--minify-syntax', `--outfile=${join(gecici, 'worker.js')}`], { stdio: 'inherit' });
  const kod = readFileSync(join(gecici, 'worker.js'), 'utf8').replaceAll('../gomulu/', './gomulu/');

  const form = new FormData();
  form.append('metadata', JSON.stringify({
    main_module: 'worker.js',
    compatibility_date: '2026-12-01',
    compatibility_flags: ['nodejs_compat'],
    bindings: [
      { type: 'kv_namespace', name: 'BILSKOC_KV', namespace_id: KV },
      { type: 'd1', name: 'DB', id: D1 },
    ],
    keep_secrets: true, // panelden eklenen gizli değişkenler (ör. ELEVENLABS_API_KEY) korunur
  }));
  form.append('worker.js', new Blob([kod], { type: 'application/javascript+module' }), 'worker.js');
  for (const f of readdirSync(join(gecici, 'cikti/gomulu'))) {
    form.append(`gomulu/${f}`, new Blob([readFileSync(join(gecici, 'cikti/gomulu', f))], { type: 'application/octet-stream' }), `gomulu/${f}`);
  }
  const API = `https://api.cloudflare.com/client/v4/accounts/${hesap}/workers`;
  const basliklar = { Authorization: `Bearer ${jeton}` };
  const y = await (await fetch(`${API}/scripts/${AD}`, { method: 'PUT', headers: basliklar, body: form })).json();
  if (!y.success) { console.error('Yükleme hatası:', JSON.stringify(y.errors)); process.exit(1); }
  // workers.dev adresini aç
  const s = await (await fetch(`${API}/scripts/${AD}/subdomain`, { method: 'POST', headers: { ...basliklar, 'content-type': 'application/json' }, body: JSON.stringify({ enabled: true, previews_enabled: false }) })).json();
  if (!s.success) console.error('workers.dev açılamadı:', JSON.stringify(s.errors));
  const alt = await (await fetch(`${API}/subdomain`, { headers: basliklar })).json();
  console.log(`Yayınlandı: https://${AD}.${alt.result && alt.result.subdomain}.workers.dev (${surum})`);
} finally {
  rmSync(gecici, { recursive: true, force: true });
}
