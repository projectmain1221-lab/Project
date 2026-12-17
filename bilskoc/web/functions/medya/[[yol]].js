// Bilskoç medya dosyaları (baykuşun hazır sesleri, tanıtım videoları) — KV "medya:<yol>"
// Büyük dosyalar Pages paketine sığmadığı için KV'de durur. Video için "Range" isteklerini destekler.
const TUR = { mp3: 'audio/mpeg', mp4: 'video/mp4', webm: 'video/webm', jpg: 'image/jpeg', png: 'image/png', json: 'application/json; charset=utf-8', vtt: 'text/vtt; charset=utf-8' };

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const yol = decodeURIComponent(url.pathname.replace(/^\/medya\//, ''));
  if (!/^[a-z0-9][a-z0-9/_.-]{0,120}$/i.test(yol) || yol.includes('..') || !env.BILSKOC_KV) return new Response('Bulunamadı', { status: 404 });
  const { value, metadata } = await env.BILSKOC_KV.getWithMetadata('medya:' + yol, { type: 'arrayBuffer', cacheTtl: 3600 });
  if (!value) return new Response('Bulunamadı', { status: 404 });
  const tur = (metadata && metadata.tur) || TUR[yol.split('.').pop()] || 'application/octet-stream';
  const basliklar = {
    'content-type': tur, 'accept-ranges': 'bytes', 'access-control-allow-origin': '*',
    'cache-control': yol.startsWith('ses/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
  };
  const boyut = value.byteLength;
  const aralik = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  if (aralik && (aralik[1] || aralik[2])) {
    let bas = aralik[1] ? Number(aralik[1]) : boyut - Number(aralik[2]);
    let son = aralik[1] && aralik[2] ? Math.min(Number(aralik[2]), boyut - 1) : boyut - 1;
    if (bas < 0) bas = 0;
    if (bas >= boyut || bas > son) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${boyut}` } });
    return new Response(value.slice(bas, son + 1), { status: 206, headers: { ...basliklar, 'content-range': `bytes ${bas}-${son}/${boyut}`, 'content-length': String(son - bas + 1) } });
  }
  return new Response(value, { headers: { ...basliklar, 'content-length': String(boyut) } });
}
export const onRequestHead = onRequestGet;
