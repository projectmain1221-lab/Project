// Bilskoç — sesli okuma. Baykuşun sesi ElevenLabs'in sakin, sıcak kadın sesidir ("Sarah", yalnızca video anlatımında):
//   1) Sık kullanılan cümleler önceden üretilmiş hazır seslerdir (/medya/ses/*.mp3, liste: ses-hazir.js).
//   2) Sunucuda ElevenLabs anahtarı varsa diğer cümleler /api/ses ile bir kez üretilir ve saklanır.
//   3) İkisi de yoksa (ya da internet yoksa) cihazın Türkçe sesi kullanılır (Android TTS / Web Speech).
// Seslerin indirilmiş hâli cihazda önbelleğe alınır; aynı cümle ikinci kez indirilmez.
import { yukle } from './depo.js';
import { HAZIR_SESLER } from './ses-hazir.js';
import { apiAdresi, oturumJetonu } from './hesap.js';
import { temizle, cumleler, VIDEO_CUMLELERI } from './video-metinleri.js';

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
// ElevenLabs yalnızca video anlatımında kullanılır (video = true ve cümle video metinlerinde)
function kaynak(c, video) {
  if (HAZIR_SESLER[c]) return { url: medyaAdresi(`ses/${HAZIR_SESLER[c]}.mp3`), yetki: false };
  if (video && sunucuSesi && VIDEO_CUMLELERI.has(c)) return { url: apiAdresi('ses') + '?m=' + encodeURIComponent(c), yetki: true };
  return null;
}
const elevenOkuyabilirMi = (parcalar, video) => parcalar.length > 0 && parcalar.every((c) => kaynak(c, video));

function sesIndir(c, video = true) {
  if (bellek.has(c)) return bellek.get(c);
  const k = kaynak(c, video);
  const s = (async () => {
    let yanit = null;
    if ('caches' in window && !eskiSilindi) { eskiSilindi = true; caches.delete('bilskoc-ses-v1').catch(() => {}); }
    const kutu = 'caches' in window ? await caches.open(ONBELLEK).catch(() => null) : null;
    const anahtar = k.yetki ? apiAdresi('ses') + '?m=' + encodeURIComponent(c) : k.url;
    if (kutu) yanit = await kutu.match(anahtar).catch(() => null);
    if (!yanit) {
      const jeton = k.yetki && oturumJetonu();
      const c2 = await fetch(k.url, { headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, signal: AbortSignal.timeout(20000) });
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

// Bir metnin seslerini önceden indirir (ör. soru gösterilirken açıklamanın sesi)
export function sesiHazirla(metin, zorla = false, video = false) {
  if ((!zorla && !yukle().ayarlar.ses) || !metin) return;
  const p = cumleler(metin);
  if (elevenOkuyabilirMi(p, video)) p.forEach((c) => sesIndir(c, video).catch(() => {}));
}

let calan = null;  // şu an çalan Audio
let okumaNo = 0;   // her yeni okumada artar; eski okuma kendini durdurur

async function elevenOku(parcalar, no) {
  const sesler = parcalar.map((c) => sesIndir(c)); // hepsi paralel iner, sırayla çalınır
  for (let i = 0; i < parcalar.length; i++) {
    let url;
    try { url = await sesler[i]; } catch {
      if (no === okumaNo) return cihazSesi(parcalar.slice(i).join(' '));
      return;
    }
    if (no !== okumaNo) return;
    const calindi = await new Promise((bitti) => {
      const a = new Audio(url);
      calan = a;
      a.onended = a.onerror = () => bitti(true);
      a.play().catch(() => bitti(false));
    });
    if (no !== okumaNo) return;
    if (!calindi) return cihazSesi(parcalar.slice(i).join(' '));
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

// Metni baykuşun sesiyle okur; okuma bitince (ya da susturulunca) çözülen bir söz döner
// video = true: video anlatımı (ElevenLabs sesi); aksi hâlde her zaman cihazın Türkçe sesi
export function konus(metin, zorla = false, video = false) {
  if (!zorla && !yukle().ayarlar.ses) return Promise.resolve();
  const t = temizle(metin);
  if (!t) return Promise.resolve();
  sustur();
  const no = ++okumaNo;
  const parcalar = cumleler(t);
  if (elevenOkuyabilirMi(parcalar, video)) return elevenOku(parcalar, no).catch(() => {});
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

// Yönetici: video anlatımlarının seslerini önceden üretir (her cümle bir kez ücretlendirilir)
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
