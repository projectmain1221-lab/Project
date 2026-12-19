// Bilskoç sesli okuma — Cloudflare Pages Function (/api/ses)
//   GET ?durum=1   → { hazir }  (ElevenLabs anahtarı var mı)
//   GET ?m=<cümle> → audio/mpeg. Daha önce üretildiyse D1'den gelir; yoksa ElevenLabs ile üretilir ve saklanır.
//                    Uygulama buraya yalnızca kendi (klasik) cümlelerini gönderir: video anlatımı, koçun sabit sözleri,
//                    soru metinleri ve kural açıklamaları. Yapay zekâ yanıtları hiç gönderilmez (cihaz sesiyle okunur).
//                    Sabit cümleler (video-metinleri.js, klasik-cumleler.js) yalnızca aylık sınıra tabidir; içinde sayı/renk
//                    değişen açıklamalar ayrıca aile başına günlük sınıra tabidir. Aynı cümle bir daha ücretlendirilmez.
import { json, secenekler, oturum, sha256, CORS } from '../../lib/hesap-ortak.js';
import { sesAyari, sesUret } from '../../lib/ses-saglayici.js';
import { VIDEO_CUMLELERI } from '../../public/app/js/video-metinleri.js';
import { KLASIK_CUMLELER } from '../../public/app/js/klasik-cumleler.js';

const EN_UZUN = 400;           // sabit cümleler için
const EN_UZUN_DEGISKEN = 220;  // değişken açıklama cümleleri için
const GUNLUK_KARAKTER = 2500;  // aile başına günde yeni üretilecek değişken cümle karakteri (sabit cümleler sayılmaz)
const AYLIK_KARAKTER = 9000;   // bütün site için ayda (ElevenLabs ücretsiz planı 10.000 kredi); ayar:api.elevenlabsAylik ile değişir
const ay = () => new Date().toISOString().slice(0, 7);
// ElevenLabs kredisi bittiyse birkaç saat yeniden denemeyiz; uygulama o sürede cihaz sesini kullanır
// Bekleme işareti hatayı veren sese bağlıdır: ses değişince yeni ses hemen denenir.
async function krediBitti(env, ses) { if (!env.BILSKOC_KV) return false; const d = await env.BILSKOC_KV.get('ses:dolu'); return !!d && d.startsWith(ses + '|'); }

export const onRequestOptions = secenekler;

const sesYaniti = (govde) => new Response(govde, {
  headers: { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=31536000, immutable', ...CORS },
});

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const ayar = await sesAyari(env);
  if (url.searchParams.has('durum')) return json({ hazir: !!(ayar.anahtar && env.DB) && !(await krediBitti(env, ayar.ses)) });
  const metin = String(url.searchParams.get('m') || '').replace(/\s+/g, ' ').trim();
  if (!metin || metin.length > EN_UZUN) return json({ hata: 'Geçersiz metin.' }, 400);
  if (!env.DB) return json({ hata: 'Ses bu sunucuda kapalı.' }, 503);
  const ozet = await sha256(`${ayar.ses}|${ayar.model}|${metin}`);
  const onbellekAnahtari = new Request(`https://ses.bilskoc.onbellek/v2/${ozet}`);
  const onbellek = typeof caches !== 'undefined' ? caches.default : null;
  if (onbellek) { const c = await onbellek.match(onbellekAnahtari); if (c) return c; }
  const kayit = await env.DB.prepare('SELECT ses FROM sesler WHERE ozet = ?').bind(ozet).first();
  if (kayit) {
    // D1 BLOB'u dizi ya da ArrayBuffer olarak döner; ikisini de bayt dizisine çevir
    const yanit = sesYaniti(new Uint8Array(kayit.ses));
    if (onbellek && waitUntil) waitUntil(onbellek.put(onbellekAnahtari, yanit.clone()));
    return yanit;
  }
  const sabit = VIDEO_CUMLELERI.has(metin) || KLASIK_CUMLELER.has(metin);
  // Değişken cümleler kısa, düz metin olmalı (bağlantı, kod vb. seslendirilmez)
  if (!sabit && (metin.length > EN_UZUN_DEGISKEN || /https?:|www\.|[<>{}\\]/i.test(metin))) return json({ hata: 'Bu cümle seslendirilmez; cihaz sesi kullanılır.' }, 403);
  if (!ayar.anahtar) return json({ hata: 'ElevenLabs anahtarı yok.' }, 503);
  if (await krediBitti(env, ayar.ses)) return json({ hata: 'Ses kredisi bitti.' }, 429);
  if (!env.BILSKOC_KV) return json({ hata: 'Ses bu sunucuda kapalı.' }, 503);
  // Sabit cümleler az ve sınırlı: ilk duyan kişide (girişsiz de) bir kez üretilir. Değişkenler için günlük aile sınırı.
  let kotaAnahtari = null, kullanilan = 0;
  if (!sabit) {
    const o = await oturum(request, env).catch(() => null);
    kotaAnahtari = `seskota:${o ? o.kullanici : 'misafir'}:${new Date().toISOString().slice(0, 10)}`;
    kullanilan = Number(await env.BILSKOC_KV.get(kotaAnahtari)) || 0;
    if (kullanilan + metin.length > GUNLUK_KARAKTER) return json({ hata: 'Bugünlük ses hakkı doldu.' }, 403); // 403: yalnızca bu cümle cihaz sesiyle; sabit cümleler sürer
  }
  const ayAnahtari = `seskota:ay:${ay()}`;
  const ayKullanilan = Number(await env.BILSKOC_KV.get(ayAnahtari)) || 0;
  if (ayKullanilan + metin.length > (ayar.aylik || AYLIK_KARAKTER)) return json({ hata: 'Bu ayın ses hakkı doldu.' }, 429);
  let ses;
  try { ses = await sesUret(ayar, metin); } catch (e) {
    // Kota/kredi bitti ya da anahtar geçersiz: 6 saat bekle (her istekte boşuna denemeyelim)
    // "Aynı anda en fazla N istek" hatası geçicidir: bekleme işareti koyma, istemci bu cümleyi cihaz sesiyle okur
    const esZamanli = /concurrent|too many/i.test(e.message);
    if (!esZamanli && ([401, 402, 429].includes(e.durum) || /quota|credit|library voices|subscription/i.test(e.message))) await env.BILSKOC_KV.put('ses:dolu', `${ayar.ses}|${e.message.slice(0, 200)}`, { expirationTtl: 6 * 3600 });
    return json({ hata: 'Ses üretilemedi: ' + e.message }, 502);
  }
  await env.BILSKOC_KV.put(ayAnahtari, String(ayKullanilan + metin.length), { expirationTtl: 40 * 86400 });
  await env.DB.prepare('INSERT OR REPLACE INTO sesler (ozet, ses, metin, olusturma) VALUES (?, ?, ?, ?)').bind(ozet, ses, metin, Date.now()).run();
  if (kotaAnahtari) await env.BILSKOC_KV.put(kotaAnahtari, String(kullanilan + metin.length), { expirationTtl: 2 * 86400 });
  return sesYaniti(ses);
}
