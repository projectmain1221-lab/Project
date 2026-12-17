// Bilskoç hesap — Cloudflare Pages Function (/api/hesap)
// Hesaplar Cloudflare D1'de (veritabanı "bilskoc", tablo "kullanicilar"; bkz. sema.sql). Oturumlar KV'de.
// Bir aile = bir veli hesabı. Veli kullanıcı adı + şifreyle girer; çocuk aynı kullanıcı adı + PIN ile girer.
// POST { islem, ... }:
//   kayit         { kullanici, sifre, pin, cocukAdi }  → veli jetonu
//   giris         { kullanici, sifre, gecici? }        → veli jetonu (gecici: 1 saatlik, veli paneli için)
//   cocukGiris    { kullanici, pin, cocuk? }           → çocuk jetonu (birden çok çocuk varsa önce { secim, cocuklar })
//   cocukJetonu   (veli oturumu) { cocuk? }            → bu cihazı çocuğa vermek için çocuk jetonu
//   cocukEkle     (veli oturumu) { ad }                → aynı hesaba bir çocuk daha ekler
//   cocukSil      (veli oturumu) { cocuk }             → eklenen çocuğu ve ilerlemesini siler (ilk çocuk silinmez)
//   pinAyarla     (veli oturumu) { pin }
//   sifreDegistir (veli oturumu) { eski, yeni }
//   durum         (oturum)                             → { kullanici, rol, pinVar, yonetici, cocuklar, cocuk }
//   cikis         (oturum)
// Şifreler ve PIN düz metin saklanmaz; yalnızca tuz ve PBKDF2 özeti durur.
import {
  json, secenekler, sha256, bearer, oturum, oturumAc, hataliSayisi, hataliArttir, veliAyariTemizle,
  kullaniciGetir, ozetli, sifreDogruMu, sifreYaz, pinYaz, PIN_KURALI, veliAyarYaz,
  cocukListesi, cocukGecerli, cocukEkle, cocukSil, EN_FAZLA_COCUK,
} from '../../lib/hesap-ortak.js';

const AD_KURALI = /^[a-z0-9çğıöşü._-]{3,24}$/;
const EN_FAZLA_HATALI = 10;
const EN_FAZLA_HATALI_PIN = 6;

export const onRequestOptions = secenekler;

const adDuzelt = (a) => String(a || '').trim().toLocaleLowerCase('tr');
const simdi = () => new Date().toISOString();

export async function onRequestPost({ request, env }) {
  if (!env.BILSKOC_KV || !env.DB) return json({ hata: 'Hesap sistemi bu sunucuda kurulu değil.' }, 503);
  let g;
  try { g = await request.json(); } catch { return json({ hata: 'Geçersiz istek.' }, 400); }
  const kv = env.BILSKOC_KV;

  if (g.islem === 'cikis') {
    const j = bearer(request);
    if (j) await kv.delete('oturum:' + (await sha256(j)));
    return json({ tamam: true });
  }

  // Oturum gerektiren işlemler
  if (['cocukJetonu', 'pinAyarla', 'sifreDegistir', 'durum', 'cocukEkle', 'cocukSil'].includes(g.islem)) {
    const o = await oturum(request, env);
    if (!o) return json({ hata: 'Oturum süresi doldu, yeniden giriş yapın.' }, 401);
    const k = await kullaniciGetir(env, o.kullanici);
    if (!k) return json({ hata: 'Hesap bulunamadı.' }, 404);
    if (g.islem === 'durum') {
      return json({
        kullanici: o.kullanici, rol: o.rol, pinVar: !!k.pin_ozet, yonetici: !o.yonetici && Number(k.yonetici) === 1, yoneticiOlarak: o.yonetici || null,
        cocuklar: await cocukListesi(env, o.kullanici), cocuk: o.rol === 'cocuk' ? o.cocuk || o.kullanici : null,
      });
    }
    if (o.rol !== 'veli') return json({ hata: 'Bu işlemi yalnızca veli yapabilir.' }, 403);
    if (g.islem === 'cocukJetonu') {
      if (!k.pin_ozet) return json({ hata: 'Önce çocuk için bir PIN belirleyin.' }, 400);
      const cocuk = await cocukGecerli(env, o.kullanici, g.cocuk);
      if (!cocuk) return json({ hata: 'Çocuk bulunamadı.' }, 404);
      return json({ jeton: await oturumAc(env, o.kullanici, 'cocuk', undefined, { cocuk }), kullanici: o.kullanici, rol: 'cocuk', cocuk });
    }
    if (g.islem === 'cocukEkle') {
      const ad = String(g.ad || '').trim().slice(0, 20);
      if (!ad) return json({ hata: 'Çocuğun adını yazın.' }, 400);
      const c = await cocukEkle(env, o.kullanici, ad);
      if (!c) return json({ hata: `Bir hesapta en fazla ${EN_FAZLA_COCUK} çocuk olabilir.` }, 400);
      return json({ tamam: true, cocuk: c, cocuklar: await cocukListesi(env, o.kullanici) });
    }
    if (g.islem === 'cocukSil') {
      const cocuk = await cocukGecerli(env, o.kullanici, g.cocuk);
      if (!cocuk || cocuk === o.kullanici) return json({ hata: 'İlk çocuk silinemez; ilerlemesini sıfırlayabilirsiniz.' }, 400);
      await cocukSil(env, o.kullanici, cocuk);
      return json({ tamam: true, cocuklar: await cocukListesi(env, o.kullanici) });
    }
    if (g.islem === 'pinAyarla') {
      const pin = String(g.pin || '');
      if (!PIN_KURALI.test(pin)) return json({ hata: 'PIN 4-6 rakam olmalı.' }, 400);
      await pinYaz(env, o.kullanici, pin);
      return json({ tamam: true });
    }
    // sifreDegistir (yönetici başka hesaba girmişse eski şifre sorulmaz)
    const yeni = String(g.yeni || '');
    if (yeni.length < 6 || yeni.length > 100) return json({ hata: 'Yeni şifre en az 6 karakter olmalı.' }, 400);
    if (!o.yonetici && !(await sifreDogruMu(String(g.eski || ''), k.sifre_tuz, k.sifre_ozet))) return json({ hata: 'Şu anki şifre yanlış.' }, 401);
    await sifreYaz(env, o.kullanici, yeni);
    return json({ tamam: true });
  }

  const gorunen = String(g.kullanici || '').trim();
  const kullanici = adDuzelt(gorunen);
  if (!AD_KURALI.test(kullanici)) return json({ hata: 'Kullanıcı adı 3-24 karakter olmalı; harf, rakam, nokta, tire ve alt çizgi kullanılabilir.' }, 400);

  if (g.islem === 'cocukGiris') {
    const hataAnahtari = 'hataliPin:' + kullanici;
    const hatali = await hataliSayisi(kv, hataAnahtari);
    if (hatali >= EN_FAZLA_HATALI_PIN) return json({ hata: 'Çok fazla hatalı deneme. 15 dakika sonra tekrar dene.' }, 429);
    const k = await kullaniciGetir(env, kullanici);
    if (!(k && (await sifreDogruMu(String(g.pin || ''), k.pin_tuz, k.pin_ozet)))) {
      await hataliArttir(kv, hataAnahtari, hatali);
      return json({ hata: 'Kullanıcı adı ya da PIN yanlış.' }, 401);
    }
    const cocuklar = await cocukListesi(env, kullanici);
    if (cocuklar.length > 1 && !g.cocuk) return json({ secim: true, cocuklar });
    const cocuk = await cocukGecerli(env, kullanici, g.cocuk);
    if (!cocuk) return json({ hata: 'Çocuk bulunamadı.' }, 404);
    return json({ jeton: await oturumAc(env, kullanici, 'cocuk', undefined, { cocuk }), kullanici, rol: 'cocuk', cocuk, cocuklar });
  }

  const sifre = String(g.sifre || '');
  if (!sifre || sifre.length > 100) return json({ hata: 'Şifreyi yazın.' }, 400);

  if (g.islem === 'kayit') {
    if (sifre.length < 6) return json({ hata: 'Şifre en az 6 karakter olmalı.' }, 400);
    const pin = String(g.pin || '');
    if (!PIN_KURALI.test(pin)) return json({ hata: 'Çocuk PIN’i 4-6 rakam olmalı.' }, 400);
    const s = await ozetli(sifre), p = await ozetli(pin);
    const r = await env.DB.prepare('INSERT OR IGNORE INTO kullanicilar (kullanici_adi, gorunen_ad, yonetici, sifre_tuz, sifre_ozet, pin_tuz, pin_ozet, olusturma, son_giris) VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?)')
      .bind(kullanici, gorunen, s.tuz, s.ozet, p.tuz, p.ozet, simdi(), simdi()).run();
    if (!r.meta || !r.meta.changes) return json({ hata: 'Bu kullanıcı adı alınmış. Başka bir ad deneyin.' }, 409);
    const ayar = veliAyariTemizle({ ad: g.cocukAdi });
    if (ayar.ad) await veliAyarYaz(env, kullanici, { ayar, zaman: Date.now() });
    return json({ jeton: await oturumAc(env, kullanici, 'veli'), kullanici, rol: 'veli', pinVar: true, yonetici: false, cocuklar: [{ kimlik: kullanici, ad: ayar.ad || '' }] });
  }
  if (g.islem === 'giris') {
    const hataAnahtari = 'hatali:' + kullanici;
    const hatali = await hataliSayisi(kv, hataAnahtari);
    if (hatali >= EN_FAZLA_HATALI) return json({ hata: 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.' }, 429);
    const k = await kullaniciGetir(env, kullanici);
    if (!(k && (await sifreDogruMu(sifre, k.sifre_tuz, k.sifre_ozet)))) {
      await hataliArttir(kv, hataAnahtari, hatali);
      return json({ hata: 'Kullanıcı adı ya da şifre yanlış.' }, 401);
    }
    await env.DB.prepare('UPDATE kullanicilar SET son_giris = ? WHERE kullanici_adi = ?').bind(simdi(), kullanici).run();
    const jeton = await oturumAc(env, kullanici, 'veli', g.gecici ? 60 * 60 : undefined);
    return json({ jeton, kullanici, rol: 'veli', pinVar: !!k.pin_ozet, yonetici: Number(k.yonetici) === 1, cocuklar: await cocukListesi(env, kullanici) });
  }
  return json({ hata: 'Bilinmeyen işlem.' }, 400);
}
