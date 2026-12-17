// Bilskoç — ekran yönetimi ve ortak arayüz parçaları
import { maskotSVG } from './maskot.js';
import { konus, sustur } from './ses.js';
import { yukle } from './depo.js';

export const $ekran = document.getElementById('ekran');
const ekranlar = {};
let zamanlayicilar = [];
let simdiki = null;

export function ekranKaydet(ad, fn) { ekranlar[ad] = fn; }

export function zamanlayici(fn, ms, tekrar = false) {
  const id = tekrar ? setInterval(fn, ms) : setTimeout(fn, ms);
  zamanlayicilar.push([id, tekrar]);
  return id;
}
function zamanlayicilariTemizle() {
  for (const [id, tekrar] of zamanlayicilar) (tekrar ? clearInterval : clearTimeout)(id);
  zamanlayicilar = [];
}

const ekranDinleyicileri = [];
// Her ekran değişiminde çağrılır (ör. ekran süresi denetimi)
export function ekranDinle(fn) { ekranDinleyicileri.push(fn); }

export function git(ad, param) {
  sustur();
  zamanlayicilariTemizle();
  simdiki = ad;
  ekranDinleyicileri.forEach((fn) => { try { fn(ad); } catch { /* dinleyici hatası ekranı engellemesin */ } });
  document.getElementById('geriBtn').hidden = ad === 'ana' || ad === 'kurulum';
  ekranlar[ad](param);
  window.scrollTo(0, 0);
  yildizGuncelle();
}
export const simdikiEkran = () => simdiki;

export function kacis(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function kocBalonu(metin, duygu = 'normal', kimlik = '') {
  return `<div class="koc"${kimlik ? ` id="${kimlik}"` : ''}><div class="maskot ${duygu === 'mutlu' ? 'mutlu' : ''}">${maskotSVG(duygu)}</div>
    <div class="balon"><button class="dinle" data-oku="${kacis(metin)}" aria-label="Dinle">🔊</button><span class="balon-metin">${metin}</span></div></div>`;
}
export function kocGuncelle(kimlik, metin, duygu = 'normal', oku = true) {
  const el = document.getElementById(kimlik);
  if (!el) return;
  el.outerHTML = kocBalonu(metin, duygu, kimlik);
  if (oku && yukle().ayarlar.otomatikOku) konus(metin);
}

export function yildizGuncelle() {
  document.getElementById('yildizSay').textContent = `⭐ ${yukle().yildiz}`;
}

export function konfeti() {
  const k = document.createElement('div');
  k.className = 'konfeti';
  const renkler = ['#ffca28', '#7e57c2', '#43a047', '#e53935', '#1e88e5', '#ff8f00'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = renkler[i % renkler.length];
    p.style.animationDelay = Math.random() * 0.6 + 's';
    p.style.animationDuration = 1.2 + Math.random() * 1.2 + 's';
    k.appendChild(p);
  }
  document.body.appendChild(k);
  setTimeout(() => k.remove(), 3200);
}

// Dinle düğmeleri (tüm ekranlarda)
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-oku]');
  if (b) konus(b.dataset.oku);
});
