// Bilskoç — hata defteri ve aralıklı tekrar.
// Yanlış yapılan her soru deftere girer ve 1, 3 ve 7 gün sonra yeniden sorulur. Üç tekrarda da doğru
// yapılırsa "öğrenildi" sayılıp defterden çıkar; yine yanlış yapılırsa baştan (1 gün) başlar.
// Sorular "tohum" ile yeniden üretildiği için defterde yalnızca { tür, seviye, tohum } durur (kayıt küçük kalır).
import { yukle } from './depo.js';
import { bugunAnahtari, tarihEkle } from './tarih.js';
import { soruUret } from './sorular.js';

export const ARALIKLAR = [1, 3, 7];
const EN_FAZLA = 60;

// Tekrarlanabilir rastgelelik: aynı tohum → aynı soru
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const yeniTohum = () => Math.floor(Math.random() * 2 ** 31);
export function tohumluUret(tur, seviye, tohum = yeniTohum()) {
  const asil = Math.random;
  Math.random = mulberry32(tohum);
  try { return { ...soruUret(tur, seviye), tohum }; } finally { Math.random = asil; }
}

export function defter() {
  const v = yukle();
  if (!Array.isArray(v.hataDefteri)) v.hataDefteri = [];
  return v.hataDefteri;
}
export const bekleyenler = (gun = bugunAnahtari()) => defter().filter((k) => k.sonraki <= gun);

// Her cevaptan sonra çağrılır (kaydetmeyi çağıran yapar). Dönüş: 'eklendi' | 'ilerledi' | 'ogrenildi' | 'basa' | null
export function cevapIsle(q, dogru) {
  const d = defter(), bugun = bugunAnahtari();
  if (q.tekrarId) {
    const i = d.findIndex((k) => k.id === q.tekrarId);
    if (i < 0) return null;
    const k = d[i];
    k.son = bugun;
    if (dogru) {
      k.asama += 1;
      if (k.asama >= ARALIKLAR.length) { d.splice(i, 1); const v = yukle(); v.ogrenilen = (v.ogrenilen || 0) + 1; return 'ogrenildi'; }
      k.sonraki = tarihEkle(bugun, ARALIKLAR[k.asama]);
      return 'ilerledi';
    }
    k.asama = 0; k.yanlis += 1; k.sonraki = tarihEkle(bugun, ARALIKLAR[0]);
    return 'basa';
  }
  if (dogru || q.tohum === undefined) return null;
  if (d.some((k) => k.tur === q.tur && k.seviye === q.seviye && k.tohum === q.tohum)) return null;
  d.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), tur: q.tur, seviye: q.seviye, tohum: q.tohum, tarih: bugun, sonraki: tarihEkle(bugun, ARALIKLAR[0]), asama: 0, yanlis: 1 });
  if (d.length > EN_FAZLA) d.splice(0, d.length - EN_FAZLA);
  return 'eklendi';
}

// Defterdeki kaydın sorusunu yeniden üretir
export function tekrarSorusu(k) {
  return { ...tohumluUret(k.tur, k.seviye, k.tohum), tekrarId: k.id, tekrarAsama: k.asama };
}
