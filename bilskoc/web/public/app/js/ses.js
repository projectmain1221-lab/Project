// Bilskoç — sesli okuma. Baykuşun sesi ElevenLabs'in sakin, sıcak kadın sesidir ("Sarah"):
//   1) Uygulamanın kendi (klasik) cümleleri — koçun övgüleri, soru metinleri, kural açıklamaları, video anlatımı —
//      Sarah sesiyle okunur. Her cümle sunucuda bir kez üretilip saklanır; sık olanlar önceden hazırdır (klasik-cumleler.js).
//   2) Yapay zekâ yanıtları her seferinde farklı olduğu için ElevenLabs'e gönderilmez: önce Sarah
//      "Yapay zekâdan destek alıyorum." der, sonra yanıtı cihazın Türkçe sesi okur (konusYZ).
//   3) Sunucuda anahtar yoksa, kredi bittiyse ya da internet yoksa cihazın Türkçe sesi kullanılır (Android TTS / Web Speech).
// Seslerin indirilmiş hâli cihazda önbelleğe alınır; aynı cümle ikinci kez indirilmez.
import { yukle } from './depo.js';
import { HAZIR_SESLER } from './ses-hazir.js';
import { apiAdresi, oturumJetonu } from './hesap.js';
import { temizle, cumleler, VIDEO_CUMLELERI } from './video-metinleri.js';
import { KLASIK_CUMLELER } from './klasik-cumleler.js';

export { temizle, cumleler };

const android = () => window.BilskocAndroid;
let turkceSes = null;

function sesSec() {
  if (!('speechSynthesis' in window)) return;
  const sesler = speechSynthesis.getVoices().filter((s) => /^tr/i.test(s.lang));
  // Mümkünse kadın sesi (adında kadın adı/female geçen), yoksa ilk Türkçe ses
  turkceSes = sesler.find((s) => /female|kadın|yelda|seda|filiz|emel|zeynep|aylin/i.test(s.name)) || sesler.find((s) => /tr[-_]TR/i.test(s.lang)) || sesler[0] || null;
}
if ('speechSynthesis' in window) {
  sesSec();
  speechSynthesis.onvoiceschanged = sesSec;
}

// ---------------- ElevenLabs sesleri ----------------
const medyaAdresi = (yol) => apiAdresi('x').replace(/\/api\/x$/, '/medya/') + yol;
let sunucuSesi = null; // sunucuda ElevenLabs anahtarı var mı (null: bilinmiyor)
let durumSorgusu = null;
export function sesDurumunuYenile() {
  if (durumSorgusu) return durumSorgusu;
  durumSorgusu = fetch(apiAdresi('ses') + '?durum=1', { signal: AbortSignal.timeout(6000) })
    .then((c) => c.json()).then((j) => { sunucuSesi = !!j.hazir; })
    .catch(() => { sunucuSesi = null; })
    .finally(() => { setTimeout(() => { durumSorgusu = null; }, 60000); });
  return durumSorgusu;
}
sesDurumunuYenile();

let eskiSilindi = false;
const ONBELLEK = 'bilskoc-ses-v2'; // v1'de boş kaydedilmiş sesler kalmış olabilir
const bellek = new Map(); // cümle → Promise<blob URL>
export const YZ_GIRIS = 'Yapay zekâdan destek alıyorum.';
const EN_UZUN_CUMLE = 220;
const sabitMi = (c) => VIDEO_CUMLELERI.has(c) || KLASIK_CUMLELER.has(c);
// Cümlenin Sarah sesi nereden gelir? (yapay zekâ yanıtları buraya hiç gelmez: konusYZ onları cihaz sesiyle okur)
function kaynak(c) {
  if (HAZIR_SESLER[c]) return { url: medyaAdresi(`ses/${HAZIR_SESLER[c]}.mp3`), yetki: false };
  if (sunucuSesi && c.length <= EN_UZUN_CUMLE) return { url: apiAdresi('ses') + '?m=' + encodeURIComponent(c), yetki: true };
  return null;
}

// ElevenLabs aynı anda en fazla 2 istek kabul ediyor: sunucuya giden istekleri 2'şer 2'şer gönder
let acikIstek = 0;
const kuyruk = [];
async function sirayla(is) {
  if (acikIstek >= 2) await new Promise((r) => kuyruk.push(r));
  acikIstek++;
  try { return await is(); } finally { acikIstek--; const s = kuyruk.shift(); if (s) s(); }
}

function sesIndir(c) {
  if (bellek.has(c)) return bellek.get(c);
  const k = kaynak(c);
  if (!k) return Promise.reject(new Error('ses yok'));
  const s = (async () => {
    let yanit = null;
    if ('caches' in window && !eskiSilindi) { eskiSilindi = true; caches.delete('bilskoc-ses-v1').catch(() => {}); }
    const kutu = 'caches' in window ? await caches.open(ONBELLEK).catch(() => null) : null;
    const anahtar = k.yetki ? apiAdresi('ses') + '?m=' + encodeURIComponent(c) : k.url;
    if (kutu) yanit = await kutu.match(anahtar).catch(() => null);
    if (!yanit) {
      const jeton = k.yetki && oturumJetonu();
      const c2 = await sirayla(() => fetch(k.url, { headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, signal: AbortSignal.timeout(20000) }));
      if (k.yetki && [429, 503].includes(c2.status)) sunucuSesi = false; // kredi/hak bitti: bu oturumda cihaz sesi
      if (!c2.ok || !/audio/.test(c2.headers.get('content-type') || '')) throw new Error('ses yok ' + c2.status);
      if (kutu) await kutu.put(anahtar, c2.clone()).catch(() => {});
      yanit = c2;
    }
    const blob = await yanit.blob();
    if (blob.size < 500) { if (kutu) kutu.delete(anahtar).catch(() => {}); throw new Error('boş ses'); } // boş ses: cihaz sesiyle oku
    return URL.createObjectURL(blob);
  })();
  s.catch(() => bellek.delete(c));
  bellek.set(c, s);
  return s;
}

// Bir metnin seslerini önceden indirir (ör. soru gösterilirken açıklamanın sesi).
// Yalnızca hazır/sabit cümleler önceden indirilir; değişken cümleler (sayı, renk içeren açıklamalar) duyulacağı an
// üretilir, böylece hiç duyulmayacak bir açıklama için kredi harcanmaz.
export function sesiHazirla(metin, zorla = false) {
  if ((!zorla && !yukle().ayarlar.ses) || !metin) return;
  cumleler(temizle(metin)).forEach((c) => { if (HAZIR_SESLER[c] || sabitMi(c)) sesIndir(c).catch(() => {}); });
}

let calan = null;  // şu an çalan Audio
let okumaNo = 0;   // her yeni okumada artar; eski okuma kendini durdurur

// Cümleleri sırayla Sarah sesiyle çalar; sesi gelmeyen cümleyi (kredi bitti, internet yok) cihaz sesi okur
async function elevenOku(parcalar, no) {
  const sesler = parcalar.map((c) => sesIndir(c)); // sırayla iner (en fazla 2 aynı anda), sırayla çalınır
  sesler.forEach((s) => s.catch(() => {}));
  let calamadi = false;
  for (let i = 0; i < parcalar.length; i++) {
    let url = null;
    if (!calamadi) { try { url = await sesler[i]; } catch { url = null; } }
    if (no !== okumaNo) return;
    if (url) {
      const calindi = await new Promise((bitti) => {
        const a = new Audio(url);
        calan = a;
        a.onended = a.onerror = () => bitti(true);
        a.play().catch(() => bitti(false));
      });
      if (no !== okumaNo) return;
      if (calindi) continue;
      calamadi = true; // tarayıcı sesi çalmaya izin vermedi: kalanını cihaz sesi okusun
    }
    await cihazSesi(parcalar[i]);
    if (no !== okumaNo) return;
  }
  calan = null;
}

// Okuma süresi tahmini (bitişi bildirmeyen Android sesi ve ses kapalıyken altyazı için)
export const tahminiSure = (t) => 800 + temizle(t).length * 75;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

function cihazSesi(t) {
  const a = android();
  if (a && a.konus) { a.konus(t); return bekle(tahminiSure(t)); }
  if (!('speechSynthesis' in window)) return bekle(tahminiSure(t));
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'tr-TR';
  if (turkceSes) u.voice = turkceSes;
  u.rate = 0.9;   // sakin ve yavaş
  u.pitch = 1.0;  // doğal (yüksek perde ürkütücü gelebilir)
  return new Promise((r) => {
    let bitti = false;
    const son = () => { if (!bitti) { bitti = true; r(); } };
    u.onend = u.onerror = son;
    setTimeout(son, tahminiSure(t) * 2 + 3000); // bazı tarayıcılar onend göndermez
    speechSynthesis.speak(u);
  });
}

// Uygulamanın kendi metnini baykuşun (Sarah) sesiyle okur; okuma bitince (ya da susturulunca) çözülen bir söz döner.
// Yapay zekâ yanıtları için konusYZ kullanılır.
export function konus(metin, zorla = false) {
  if (!zorla && !yukle().ayarlar.ses) return Promise.resolve();
  const t = temizle(metin);
  if (!t) return Promise.resolve();
  sustur();
  const no = ++okumaNo;
  const parcalar = cumleler(t);
  if (parcalar.some((c) => kaynak(c))) return elevenOku(parcalar, no).catch(() => {});
  return cihazSesi(t);
}

// Yapay zekâya soru gönderilirken: Sarah "Yapay zekâdan destek alıyorum." der (yanıt beklenirken)
let giris = null; // { no, soz }
export function yzDestekDuyur(zorla = false) {
  if (!zorla && !yukle().ayarlar.ses) return;
  const soz = konus(YZ_GIRIS, zorla);
  giris = { no: okumaNo, soz };
}

// Yapay zekâ yanıtını okur: duyuru henüz yapılmadıysa önce Sarah duyurur, bitince yanıtı cihaz sesi okur
export async function konusYZ(metin, zorla = false) {
  if (!zorla && !yukle().ayarlar.ses) return;
  const t = temizle(metin);
  if (!t) return;
  if (!giris || giris.no !== okumaNo) yzDestekDuyur(zorla);
  const g = giris;
  giris = null;
  if (!g) return;
  await g.soz;
  if (g.no !== okumaNo) return; // arada susturuldu ya da başka bir okuma başladı
  return cihazSesi(t);
}

export function sustur() {
  okumaNo++;
  if (calan) { try { calan.pause(); } catch { /* yok */ } calan = null; }
  const a = android();
  if (a && a.sustur) { a.sustur(); return; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

let ctx = null;
function nota(frek, bas, sure, tip = 'sine', ses = 0.15) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tip; o.frequency.value = frek;
  g.gain.setValueAtTime(0, ctx.currentTime + bas);
  g.gain.linearRampToValueAtTime(ses, ctx.currentTime + bas + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + bas + sure);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + bas); o.stop(ctx.currentTime + bas + sure + 0.05);
}
export function efekt(tur) {
  if (!yukle().ayarlar.ses) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (tur === 'dogru') { nota(660, 0, 0.15); nota(880, 0.12, 0.25); }
    else if (tur === 'yanlis') { nota(300, 0, 0.18, 'triangle', 0.12); nota(240, 0.15, 0.25, 'triangle', 0.12); }
    else if (tur === 'bitti') { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.12, 0.3)); }
    else if (tur === 'tik') { nota(1000, 0, 0.05, 'square', 0.04); }
  } catch { /* ses yoksa sessiz devam */ }
}

// Yönetici: video anlatımlarının ve klasik cümlelerin seslerini önceden üretir (her cümle bir kez ücretlendirilir)
export async function sesleriOnceUret(metinler, ilerleme = () => {}) {
  await sesDurumunuYenile();
  if (!sunucuSesi) throw new Error('ElevenLabs anahtarı yok ya da kredi bitmiş.');
  const liste = [...new Set(metinler.flatMap((m) => cumleler(m)))];
  let tamam = 0, hata = '';
  for (const c of liste) {
    try { await sesIndir(c); tamam++; } catch (e) { hata = e.message; if (!sunucuSesi) break; }
    ilerleme(tamam, liste.length);
  }
  return { tamam, toplam: liste.length, hata };
}
