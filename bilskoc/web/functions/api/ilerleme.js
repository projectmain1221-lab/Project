// Bilskoç ilerleme kaydı — Cloudflare Pages Function (/api/ilerleme)
// GET → { veri, guncelleme }   PUT { veri, guncelleme } → { tamam }
// Yalnızca giriş yapmış kullanıcı (Authorization: Bearer <jeton>) kendi kaydına erişir.
import { json, secenekler, oturumKullanicisi } from '../../lib/hesap-ortak.js';

const EN_BUYUK = 5 * 1024 * 1024;

export const onRequestOptions = secenekler;

export async function onRequestGet({ request, env }) {
  if (!env.BILSKOC_KV) return json({ hata: 'Hesap sistemi bu sunucuda kurulu değil.' }, 503);
  const kullanici = await oturumKullanicisi(request, env);
  if (!kullanici) return json({ hata: 'Oturum süresi doldu, yeniden giriş yapın.' }, 401);
  const kayit = await env.BILSKOC_KV.get('ilerleme:' + kullanici);
  return json(kayit ? { kullanici, ...JSON.parse(kayit) } : { kullanici, veri: null, guncelleme: 0 });
}

export async function onRequestPut({ request, env }) {
  if (!env.BILSKOC_KV) return json({ hata: 'Hesap sistemi bu sunucuda kurulu değil.' }, 503);
  const kullanici = await oturumKullanicisi(request, env);
  if (!kullanici) return json({ hata: 'Oturum süresi doldu, yeniden giriş yapın.' }, 401);
  const ham = await request.text();
  if (ham.length > EN_BUYUK) return json({ hata: 'Kayıt çok büyük.' }, 413);
  let g;
  try { g = JSON.parse(ham); } catch { return json({ hata: 'Geçersiz kayıt.' }, 400); }
  if (!g || typeof g.veri !== 'object' || !g.veri || !g.veri.profil) return json({ hata: 'Geçersiz kayıt.' }, 400);
  const guncelleme = Number(g.guncelleme) || Date.now();
  await env.BILSKOC_KV.put('ilerleme:' + kullanici, JSON.stringify({ veri: g.veri, guncelleme }));
  return json({ tamam: true, guncelleme });
}
