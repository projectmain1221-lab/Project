// Bilskoç veli yönetimi — Cloudflare Pages Function (/api/veli)
// Yalnızca veli oturumu. Çocuğun ilerlemesini görür, ayarlarını uzaktan değiştirir, ilerlemeyi sıfırlar.
// Birden fazla çocuk varsa hangisi olduğu ?cocuk=<kimlik> (GET) ya da gövdedeki "cocuk" ile seçilir; yoksa ilk çocuk.
//   GET                          → { ilerleme: { veri, guncelleme }, veliAyar, pinVar, cocuklar, cocuk }
//   PUT  { ayar, cocuk? }        → ayarları kaydeder (çocuğun cihazı bir sonraki eşitlemede uygular)
//   POST { islem: 'sifirla', cocuk? } → sunucudaki ilerlemeyi siler; çocuğun cihazı da sıfırlanır
import {
  json, secenekler, oturum, veliAyariTemizle, kullaniciGetir, ilerlemeOku, ilerlemeSil, veliAyarOku, veliAyarYaz, cocukListesi, cocukGecerli, cocukAdiYaz,
} from '../../lib/hesap-ortak.js';

export const onRequestOptions = secenekler;

async function veliOturumu(request, env) {
  if (!env.BILSKOC_KV || !env.DB) return [null, json({ hata: 'Hesap sistemi bu sunucuda kurulu değil.' }, 503)];
  const o = await oturum(request, env);
  if (!o) return [null, json({ hata: 'Oturum süresi doldu, yeniden giriş yapın.' }, 401)];
  if (o.rol !== 'veli') return [null, json({ hata: 'Bu bölüm yalnızca veli içindir.' }, 403)];
  return [o, null];
}

export async function onRequestGet({ request, env }) {
  const [o, hata] = await veliOturumu(request, env);
  if (hata) return hata;
  const cocuklar = await cocukListesi(env, o.kullanici);
  let cocuk = await cocukGecerli(env, o.kullanici, new URL(request.url).searchParams.get('cocuk'));
  if (!cocuk) cocuk = cocuklar[0].kimlik;
  const [ilerleme, veliAyar, k] = await Promise.all([ilerlemeOku(env, cocuk), veliAyarOku(env, cocuk), kullaniciGetir(env, o.kullanici)]);
  return json({ kullanici: o.kullanici, cocuklar, cocuk, ilerleme: ilerleme || { veri: null, guncelleme: 0 }, veliAyar, pinVar: !!(k && k.pin_ozet), yonetici: !!(k && !o.yonetici && Number(k.yonetici) === 1), yoneticiOlarak: o.yonetici || null });
}

export async function onRequestPut({ request, env }) {
  const [o, hata] = await veliOturumu(request, env);
  if (hata) return hata;
  let g;
  try { g = await request.json(); } catch { return json({ hata: 'Geçersiz istek.' }, 400); }
  const cocuk = await cocukGecerli(env, o.kullanici, g.cocuk);
  if (!cocuk) return json({ hata: 'Çocuk bulunamadı.' }, 404);
  const eski = (await veliAyarOku(env, cocuk)) || {};
  const temiz = veliAyariTemizle(g.ayar);
  const yeni = { ...eski, ayar: { ...(eski.ayar || {}), ...temiz }, zaman: Date.now() };
  await veliAyarYaz(env, cocuk, yeni);
  if (temiz.ad) await cocukAdiYaz(env, cocuk, temiz.ad);
  return json({ tamam: true, veliAyar: yeni });
}

export async function onRequestPost({ request, env }) {
  const [o, hata] = await veliOturumu(request, env);
  if (hata) return hata;
  let g;
  try { g = await request.json(); } catch { return json({ hata: 'Geçersiz istek.' }, 400); }
  if (g.islem !== 'sifirla') return json({ hata: 'Bilinmeyen işlem.' }, 400);
  const cocuk = await cocukGecerli(env, o.kullanici, g.cocuk);
  if (!cocuk) return json({ hata: 'Çocuk bulunamadı.' }, 404);
  const eski = (await veliAyarOku(env, cocuk)) || {};
  const simdi = Date.now();
  const yeni = { ...eski, zaman: simdi, sifirlama: simdi };
  await ilerlemeSil(env, cocuk);
  await veliAyarYaz(env, cocuk, yeni);
  return json({ tamam: true, veliAyar: yeni });
}
