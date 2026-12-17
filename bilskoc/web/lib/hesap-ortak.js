// Bilskoç hesap işlemleri için ortak yardımcılar (Cloudflare KV: BILSKOC_KV)
export const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
  'access-control-allow-headers': 'content-type, authorization',
  'access-control-max-age': '86400',
};
export const json = (veri, durum = 200) => new Response(JSON.stringify(veri), {
  status: durum,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS },
});
export const secenekler = () => new Response(null, { status: 204, headers: CORS });

const hex = (tampon) => [...new Uint8Array(tampon)].map((b) => b.toString(16).padStart(2, '0')).join('');
const hexten = (s) => new Uint8Array(s.match(/../g).map((h) => parseInt(h, 16)));
export const rastgeleHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async (metin) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin)));

// Şifre özeti: PBKDF2-SHA256, 100 000 tur, 16 baytlık tuz
export async function sifreOzeti(sifre, tuzHex) {
  const anahtar = await crypto.subtle.importKey('raw', new TextEncoder().encode(sifre), 'PBKDF2', false, ['deriveBits']);
  const bitler = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: hexten(tuzHex), iterations: 100000 }, anahtar, 256);
  return hex(bitler);
}
// Zamanlama farkı sızdırmayan karşılaştırma
export function esitMi(a, b) {
  if (a.length !== b.length) return false;
  let f = 0;
  for (let i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return f === 0;
}

export const OTURUM_SURESI = 60 * 60 * 24 * 365; // 1 yıl

// Authorization: Bearer <jeton> → kullanıcı adı (yoksa null)
export async function oturumKullanicisi(request, env) {
  const m = /^Bearer\s+([0-9a-f]{64})$/i.exec(request.headers.get('authorization') || '');
  if (!m) return null;
  return env.BILSKOC_KV.get('oturum:' + (await sha256(m[1].toLowerCase())));
}
