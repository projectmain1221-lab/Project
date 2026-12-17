// Bilskoç yönetim — Cloudflare Pages Function (/api/yonetim)
// Yalnızca yönetici: D1 "kullanicilar" tablosunda yonetici = 1 olan hesabın veli oturumu.
// POST { islem, ... }:
//   liste                                → bütün hesaplar ve ilerleme özetleri
//   sifreAyarla   { hedef, sifre }       → hesabın şifresini değiştirir
//   pinAyarla     { hedef, pin }         → çocuk PIN'ini değiştirir
//   hesabaGir     { hedef }              → o hesabın veli paneline girmek için 1 saatlik jeton
//   ilerlemeAl    { hedef }              → { veri, guncelleme }
//   ilerlemeKaydet { hedef, veri }       → ilerlemeyi değiştirir (çocuğun cihazı bir sonraki eşitlemede alır)
//   hesapSil      { hedef }
//   anahtarDurumu                        → Gemini / Groq anahtarlarının durumu
//   anahtarKaydet { gemini?, groq? }     → anahtarları dener ve KV "ayar:api" kaydına yazar ("" = sil)
import {
  json, secenekler, yoneticiOturumu, kullaniciGetir, sifreYaz, pinYaz, oturumAc, PIN_KURALI, ilerlemeOku, ilerlemeYaz, ilerlemeSil, veliAyarOku,
} from '../../lib/hesap-ortak.js';
import { anahtarDene } from '../../lib/yz-saglayici.js';

export const onRequestOptions = secenekler;
const EN_BUYUK = 5 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
  if (!env.BILSKOC_KV || !env.DB) return json({ hata: 'Yönetim bu sunucuda kapalı.' }, 503);
  const o = await yoneticiOturumu(request, env);
  if (!o) return json({ hata: 'Bu bölüm yalnızca yönetici içindir.' }, 403);
  const ham = await request.text();
  if (ham.length > EN_BUYUK) return json({ hata: 'İstek çok büyük.' }, 413);
  let g;
  try { g = JSON.parse(ham); } catch { return json({ hata: 'Geçersiz istek.' }, 400); }
  const kv = env.BILSKOC_KV;

  if (g.islem === 'liste') {
    const { results } = await env.DB.prepare('SELECT kullanici_adi, gorunen_ad, yonetici, olusturma, son_giris, pin_ozet IS NOT NULL AS pin_var FROM kullanicilar ORDER BY olusturma DESC LIMIT 500').all();
    const hesaplar = await Promise.all(results.map(async (k) => {
      const i = await ilerlemeOku(env, k.kullanici_adi);
      const v = i && i.veri;
      const gunler = v ? Object.values(v.gunler || {}) : [];
      return {
        kullanici: k.kullanici_adi, gorunenAd: k.gorunen_ad, yonetici: Number(k.yonetici) === 1, pinVar: !!k.pin_var,
        olusturma: k.olusturma, sonGiris: k.son_giris,
        cocukAdi: v ? v.profil && v.profil.ad : null, yildiz: v ? v.yildiz || 0 : 0,
        soru: gunler.reduce((a, x) => a + (x.soru || 0), 0), dogru: gunler.reduce((a, x) => a + (x.dogru || 0), 0),
        gun: gunler.length, guncelleme: i ? i.guncelleme : 0,
      };
    }));
    return json({ hesaplar });
  }

  if (g.islem === 'anahtarDurumu' || g.islem === 'anahtarKaydet') {
    const kayit = JSON.parse((await kv.get('ayar:api')) || '{}');
    const sonuc = {};
    for (const s of ['gemini', 'groq']) {
      const ortam = s === 'gemini' ? env.GEMINI_API_KEY : env.GROQ_API_KEY;
      if (g.islem === 'anahtarKaydet' && typeof g[s] === 'string') {
        const yeni = g[s].trim();
        if (!yeni) { delete kayit[s]; sonuc[s] = { var: !!ortam }; continue; }
        if (!/^[\x21-\x7e]{10,300}$/.test(yeni)) { sonuc[s] = { var: !!(ortam || kayit[s]), tamam: false, hata: 'anahtar biçimi geçersiz' }; continue; }
        const d = await anahtarDene(s, yeni);
        if (d.tamam) kayit[s] = yeni;
        sonuc[s] = { var: !!(ortam || kayit[s]), ...d };
      } else {
        const anahtar = ortam || kayit[s];
        sonuc[s] = anahtar ? { var: true, ...(await anahtarDene(s, anahtar)) } : { var: false };
      }
      if (sonuc[s].var) sonuc[s].son4 = String(ortam || kayit[s] || '').slice(-4);
    }
    if (g.islem === 'anahtarKaydet') await kv.put('ayar:api', JSON.stringify({ ...kayit, zaman: new Date().toISOString(), kaydeden: o.kullanici }));
    return json({ tamam: true, ...sonuc });
  }

  const hedef = String(g.hedef || '').trim().toLocaleLowerCase('tr');
  const k = hedef && (await kullaniciGetir(env, hedef));
  if (!k) return json({ hata: 'Hesap bulunamadı.' }, 404);

  if (g.islem === 'sifreAyarla') {
    const sifre = String(g.sifre || '');
    if (!sifre || sifre.length > 100) return json({ hata: 'Şifreyi yazın.' }, 400);
    await sifreYaz(env, hedef, sifre);
    return json({ tamam: true });
  }
  if (g.islem === 'pinAyarla') {
    const pin = String(g.pin || '');
    if (!PIN_KURALI.test(pin)) return json({ hata: 'PIN 4-6 rakam olmalı.' }, 400);
    await pinYaz(env, hedef, pin);
    return json({ tamam: true });
  }
  if (g.islem === 'hesabaGir') {
    const jeton = await oturumAc(env, hedef, 'veli', 60 * 60, { yonetici: o.kullanici });
    return json({ jeton, kullanici: hedef, rol: 'veli' });
  }
  if (g.islem === 'ilerlemeAl') {
    return json((await ilerlemeOku(env, hedef)) || { veri: null, guncelleme: 0 });
  }
  if (g.islem === 'ilerlemeKaydet') {
    if (!g.veri || typeof g.veri !== 'object' || !g.veri.profil) return json({ hata: 'Geçersiz ilerleme (profil alanı yok).' }, 400);
    const guncelleme = Date.now();
    const veliAyar = await veliAyarOku(env, hedef);
    const veri = { ...g.veri, guncelleme, veliAyarZamani: Math.max(Number(g.veri.veliAyarZamani) || 0, (veliAyar && veliAyar.zaman) || 0) };
    if (!(await ilerlemeYaz(env, hedef, veri, guncelleme))) return json({ hata: 'İlerleme çok büyük.' }, 413);
    return json({ tamam: true, guncelleme });
  }
  if (g.islem === 'hesapSil') {
    if (hedef === o.kullanici) return json({ hata: 'Kendi hesabınızı buradan silemezsiniz.' }, 400);
    await env.DB.batch(['kullanicilar', 'ilerlemeler', 'veli_ayarlari'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE kullanici_adi = ?`).bind(hedef)));
    return json({ tamam: true });
  }
  return json({ hata: 'Bilinmeyen işlem.' }, 400);
}
