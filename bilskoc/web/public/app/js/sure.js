// Bilskoç — ekran süresi, mola hatırlatması ve günlük çalışma hatırlatması.
// Veli, veli panelinden günlük en fazla süreyi (dakika) ve mola aralığını ayarlar. Süre yalnızca uygulama
// açık ve ekrandayken, çocuk ekranlarında sayılır. Mola ve süre dolunca bütün ekranı kaplayan bir perde çıkar.
import { yukle, kaydet, gunKaydi } from './depo.js';
import { simdikiEkran, git, kacis } from './arayuz.js';
import { maskotSVG } from './maskot.js';
import { konus, sustur } from './ses.js';
import { veliCihaziMi, veliYetkisiVar } from './hesap.js';

const android = () => window.BilskocAndroid;
const VELI_EKRANLARI = new Set(['veli', 'veliKapi', 'veliSifre', 'hesap', 'hesapIslem', 'cihazSec', 'yonetici', 'yoneticiIlerleme', 'kurulum', 'video']);
const MOLA_SANIYE = 120;
let mesgul = false;        // deneme sınavı / süreli resim: mola ertelenir
let molaSayaci = 0;
let perde = null;

// Deneme sınavı ya da süreli resim sırasında mola bölmez; bitince gösterilir
export function mesgulAyarla(d) { mesgul = d; }

export const gunlukSinir = () => {
  const a = yukle().ayarlar;
  return a.gunlukSure ? a.gunlukSure * 60 + (gunKaydi().ekSure || 0) * 60 : 0;
};
export const bugunkuKullanim = () => gunKaydi().kullanim || 0;
export const sureDolduMu = () => { const s = gunlukSinir(); return s > 0 && bugunkuKullanim() >= s; };

function perdeGoster(html, okunacak) {
  perdeKapat();
  perde = document.createElement('div');
  perde.className = 'perde';
  perde.innerHTML = `<div class="perde-kutu"><div class="maskot">${maskotSVG('mutlu')}</div>${html}</div>`;
  document.body.appendChild(perde);
  sustur();
  if (okunacak) konus(okunacak);
  return perde;
}
function perdeKapat() { if (perde) { perde.remove(); perde = null; } }

function molaGoster() {
  let kalan = MOLA_SANIYE;
  const m = 'Mola zamanı! Gözlerini ekrandan ayır ve uzaklara bak. Kalk, biraz gerin, bir bardak su iç. İki dakika sonra devam edebilirsin.';
  const p = perdeGoster(`<h2>☕ Mola zamanı!</h2><p>${kacis(m)}</p>
    <ul class="ipucu-liste" style="text-align:left"><li>👀 Pencereden en uzaktaki şeye bak.</li><li>🙆 Kollarını yukarı uzat, gerin.</li><li>💧 Su iç.</li><li>🌬️ Derin nefes al: burnundan al, ağzından ver.</li></ul>
    <div class="zamanlayici" id="molaSayac">2:00</div><button class="btn yesil tam" id="molaBitti" disabled>⏳ Biraz bekle…</button>`, m);
  const id = setInterval(() => {
    kalan -= 1;
    const el = p.querySelector('#molaSayac');
    if (el) el.textContent = `${Math.floor(kalan / 60)}:${String(kalan % 60).padStart(2, '0')}`;
    if (kalan <= 0) {
      clearInterval(id);
      const b = p.querySelector('#molaBitti');
      if (b) { b.disabled = false; b.textContent = '✅ Dinlendim, devam!'; b.onclick = perdeKapat; }
    }
  }, 1000);
}

function sinirGoster() {
  const m = 'Bugünlük çalışma süren doldu. Çok güzel çalıştın! Şimdi dinlenme ve oyun zamanı. Yarın yine buluşalım.';
  const p = perdeGoster(`<h2>🌙 Bugünlük bu kadar!</h2><p>${kacis(m)}</p>
    <p class="kucuk soluk">Veli, veli panelinden bugün için ek süre verebilir.</p>
    <button class="btn acik tam" id="perdeVeli">👪 Veli</button>`, m);
  p.querySelector('#perdeVeli').onclick = () => { perdeKapat(); git('veliKapi'); };
}

// Her saniye: süreyi say, mola/sınır kontrol et
let sonKayit = Date.now();
setInterval(() => {
  if (document.hidden || veliCihaziMi()) return;
  const ekran = simdikiEkran();
  if (!ekran || VELI_EKRANLARI.has(ekran) || veliYetkisiVar()) return;
  const v = yukle();
  const g = gunKaydi();
  if (perde) return; // perde açıkken süre sayılmaz
  g.kullanim = (g.kullanim || 0) + 1;
  if (Date.now() - sonKayit > 30000) { sonKayit = Date.now(); kaydet(true); }
  if (sureDolduMu()) { if (!mesgul) { kaydet(true); sinirGoster(); } return; }
  molaSayaci += 1;
  const aralik = (v.ayarlar.molaAraligi ?? 20) * 60;
  if (aralik > 0 && molaSayaci >= aralik && !mesgul) { molaSayaci = 0; molaGoster(); }
}, 1000);

// Ekran değişince: süre dolmuşsa çocuk ekranlarına geçişi engelle
export function ekranDenetle(ad) {
  mesgul = false; // süreli iş (deneme, resim) yeni ekranda yeniden işaretlenir
  if (veliCihaziMi() || VELI_EKRANLARI.has(ad) || veliYetkisiVar()) { if (perde && VELI_EKRANLARI.has(ad)) perdeKapat(); return; }
  if (sureDolduMu() && !perde) sinirGoster();
}

// ---------------- Günlük hatırlatma (Android bildirimi) ----------------
// Veli "hatirlatma" saatini (SS:DD) ayarlarsa çocuğun telefonu her gün o saatte bildirim gösterir.
export function hatirlatmaUygula() {
  const a = android();
  if (!a || !a.hatirlatmaKur || veliCihaziMi()) return;
  const saat = yukle().ayarlar.hatirlatma || '';
  if (localStorage.getItem('bilskoc-hatirlatma') === saat) return;
  try { a.hatirlatmaKur(saat); localStorage.setItem('bilskoc-hatirlatma', saat); } catch { /* eski sürüm */ }
}
