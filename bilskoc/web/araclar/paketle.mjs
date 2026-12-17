// Bilskoç: public/ ve functions/ içeriğini tek bir Pages "_worker.js" dosyasına gömer.
// Neden: dosyalar ayrı ayrı yüklenmeden (yalnızca Cloudflare API'siyle) yayın yapılabilsin.
// Kullanım: node araclar/paketle.mjs <public> <functions> <çıkış> <sürüm>
//   functions/api/<ad>.js          → /api/<ad>   (onRequestGet/Post/Put/Options…)
//   functions/api/_middleware.js   → bütün /api/ isteklerinden önce
//   functions/medya/[[yol]].js     → /medya/*    (büyük dosyalar KV'den)
// Ardından: wrangler pages functions build --build-output-directory <çıkış>/paket --outfile _worker.bundle
import fs from 'fs'; import path from 'path';
const [genel, fonksiyonlar, cikis, surumAdi] = process.argv.slice(2).map((x, i) => (i < 3 ? path.resolve(x) : x));
const apiKlasoru = path.join(fonksiyonlar, 'api');
const gomulu = path.join(cikis, 'gomulu'), paket = path.join(cikis, 'paket');
fs.rmSync(cikis, { recursive: true, force: true }); fs.mkdirSync(gomulu, { recursive: true }); fs.mkdirSync(paket);
const TUR = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', apk: 'application/vnd.android.package-archive', txt: 'text/plain; charset=utf-8', vtt: 'text/vtt; charset=utf-8' };
const dosyalar = [];
(function gez(d) { for (const a of fs.readdirSync(d, { withFileTypes: true })) { const t = path.join(d, a.name); a.isDirectory() ? gez(t) : dosyalar.push(t); } })(genel);
const ice = [], tablo = [];
const apiler = fs.readdirSync(apiKlasoru).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => f.slice(0, -3));
const ara = path.join(apiKlasoru, '_middleware.js');
const medya = path.join(fonksiyonlar, 'medya', '[[yol]].js');
dosyalar.filter((f) => !/\/_headers$|\/_redirects$/.test(f)).forEach((f, i) => {
  const yol = '/' + path.relative(genel, f).split(path.sep).join('/');
  let icerik = fs.readFileSync(f);
  if (yol === '/app/surum.js') icerik = Buffer.from(`window.BILSKOC_SURUM = '${surumAdi}';\n`);
  fs.writeFileSync(path.join(gomulu, i + '.bin'), icerik);
  ice.push(`import d${i} from '../gomulu/${i}.bin';`);
  tablo.push(`  ${JSON.stringify(yol)}: [d${i}, ${JSON.stringify(TUR[path.extname(f).slice(1)] || 'application/octet-stream')}],`);
});
fs.writeFileSync(path.join(paket, '_worker.js'), `${ice.join('\n')}
${apiler.map((a, i) => `import * as api${i} from ${JSON.stringify(path.join(apiKlasoru, a + '.js'))};`).join('\n')}
${fs.existsSync(ara) ? `import * as araKatman from ${JSON.stringify(ara)};` : 'const araKatman = null;'}
${fs.existsSync(medya) ? `import * as medyaApi from ${JSON.stringify(medya)};` : 'const medyaApi = null;'}
const API = { ${apiler.map((a, i) => `${JSON.stringify('/api/' + a)}: api${i}`).join(', ')} };
const DOSYALAR = {\n${tablo.join('\n')}\n};
function calistir(modul, request, env, ctx) {
  const m = request.method;
  const isle = modul['onRequest' + m.charAt(0) + m.slice(1).toLowerCase()] || modul.onRequest;
  if (!isle) return new Response('Yöntem desteklenmiyor', { status: 405 });
  return isle({ request, env, ctx, params: {}, waitUntil: (p) => ctx.waitUntil(p) });
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const api = API[url.pathname];
    if (api) {
      if (araKatman && araKatman.onRequest) {
        return araKatman.onRequest({ request, env, ctx, params: {}, waitUntil: (p) => ctx.waitUntil(p), next: () => calistir(api, request, env, ctx) });
      }
      return calistir(api, request, env, ctx);
    }
    if (medyaApi && url.pathname.startsWith('/medya/')) return calistir(medyaApi, request, env, ctx);
    let p; try { p = decodeURIComponent(url.pathname); } catch { p = url.pathname; }
    if (!p.endsWith('/') && !DOSYALAR[p] && DOSYALAR[p + '/index.html']) return Response.redirect(url.origin + p + '/' + url.search, 308);
    if (p.endsWith('/')) p += 'index.html';
    const d = DOSYALAR[p];
    if (!d) return new Response('Sayfa bulunamadı', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    const h = new Headers({ 'Content-Type': d[1], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    if (p.startsWith('/indir/')) h.set('Content-Disposition', 'attachment; filename="Bilskoc.apk"');
    if (p === '/surum.json') h.set('Access-Control-Allow-Origin', '*');
    return new Response(request.method === 'HEAD' ? null : d[0], { headers: h });
  },
};
`);
console.log(dosyalar.length, 'dosya gömüldü');
