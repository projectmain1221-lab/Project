// Bilskoç ilerleme kaydı — Cloudflare Pages Function (/api/ilerleme)
// GET → { veri, guncelleme, veliAyar }   PUT { veri, guncelleme } → { tamam }
// Yalnızca giriş yapmış aile (Authorization: Bearer <jeton>) kendi kaydına erişir. Kayıtlar D1'de.
// Çocuk oturumu jetondaki çocuğun kaydına, veli oturumu ?cocuk=<kimlik> ile seçtiği çocuğa erişir.
// veliAyar: velinin uzaktan değiştirdiği ayarlar ({ ayar, zaman, sifirlama }); çocuğun cihazı eşitlemede uygular.
import { json, secenekler, oturum, ilerlemeOku, ilerlemeYaz, veliAyarOku, hedefCocuk } from '../../lib/hesap-ortak.js';

const EN_BUYUK = 5 * 1024 * 1024;

export const onRequestOptions = secenekler;

export async function onRequestGet({ request, env }) {
  if (!env.BILSKOC_KV || !env.DB) return json({ hata: 'Hesap sistemi bu sunucuda kurulu değil.' }, 503);
  const o = await oturum(request, env);
  if (!o) return json({ hata: 'Oturum süresi doldu, yeniden giriş yapın.' }, 401);
  const cocuk = await hedefCocuk(env, o, new URL(request.url).searchParams.get('cocuk'));
  if (!cocuk) return json({ hata: 'Çocuk bulunamadı.' }, 404);
  const [kayit, veliAyar] = await Promise.all([ilerlemeOku(env, cocuk), veliAyarOku(env, cocuk)]);
  return json({ kullanici: o.kullanici, rol: o.rol, cocuk, ...(kayit || { veri: null, guncelleme: 0 }), veliAyar });
}

export async function onRequestPut({ request, env }) {
  if (!env.BILSKOC_KV || !env.DB) return json({ hata: 'Hesap sistemi bu sunucuda kurulu değil.' }, 503);
  const o = await oturum(request, env);
  if (!o) return json({ hata: 'Oturum süresi doldu, yeniden giriş yapın.' }, 401);
  const cocuk = await hedefCocuk(env, o, new URL(request.url).searchParams.get('cocuk'));
  if (!cocuk) return json({ hata: 'Çocuk bulunamadı.' }, 404);
  const ham = await request.text();
  if (ham.length > EN_BUYUK) return json({ hata: 'Kayıt çok büyük.' }, 413);
  let g;
  try { g = JSON.parse(ham); } catch { return json({ hata: 'Geçersiz kayıt.' }, 400); }
  if (!g || typeof g.veri !== 'object' || !g.veri || !g.veri.profil) return json({ hata: 'Geçersiz kayıt.' }, 400);
  // Veli uzaktan sıfırladıysa, sıfırlamayı henüz görmemiş cihazın eski kaydı geri yazılmasın
  const veliAyar = await veliAyarOku(env, cocuk);
  if (veliAyar && veliAyar.sifirlama && (Number(g.veri.veliAyarZamani) || 0) < veliAyar.sifirlama) {
    return json({ hata: 'Veli ilerlemeyi sıfırladı; önce eşitleme gerekli.', yenidenEsitle: true }, 409);
  }
  const guncelleme = Number(g.guncelleme) || Date.now();
  // temel: cihazın en son gördüğü sunucu kaydının sürümü. Arada başka biri (yönetici, başka cihaz) yazdıysa
  // üzerine yazılmaz; cihaz önce yeni kaydı alır.
  const mevcut = await ilerlemeOku(env, cocuk);
  const temel = g.temel === undefined || g.temel === null ? null : Number(g.temel) || 0;
  if (mevcut && (temel === null ? mevcut.guncelleme > guncelleme : mevcut.guncelleme !== temel)) {
    return json({ hata: 'Sunucudaki kayıt değişmiş; önce eşitleme gerekli.', yenidenEsitle: true, sunucuOncelikli: true }, 409);
  }
  if (!(await ilerlemeYaz(env, cocuk, g.veri, guncelleme))) return json({ hata: 'Kayıt çok büyük.' }, 413);
  return json({ tamam: true, guncelleme });
}
