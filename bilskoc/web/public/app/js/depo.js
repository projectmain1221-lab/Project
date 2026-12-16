// Bilskoç — cihazda saklanan veriler (localStorage). Hiçbir veri dışarı gönderilmez.
import { bugunAnahtari } from './tarih.js';
export { bugunAnahtari };

const ANAHTAR = 'bilskoc-v1';

const VARSAYILAN = () => ({
  profil: { ad: '', sinavTarihi: '2026-12-29', alanlar: ['genel', 'resim'], kurulum: false, sinif: 2 },
  beceri: {},
  gunler: {},
  denemeler: [],
  resimler: [],
  yildiz: 0,
  ayarlar: { ses: true, otomatikOku: true, yzAdres: '', yzKod: '' },
});

let veri = null;

export function yukle() {
  if (veri) return veri;
  try {
    const ham = localStorage.getItem(ANAHTAR);
    veri = ham ? { ...VARSAYILAN(), ...JSON.parse(ham) } : VARSAYILAN();
    veri.ayarlar = { ...VARSAYILAN().ayarlar, ...veri.ayarlar };
    veri.profil = { ...VARSAYILAN().profil, ...veri.profil };
  } catch {
    veri = VARSAYILAN();
  }
  return veri;
}

export function kaydet() {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(veri));
  } catch {
    // Depolama doluysa en eski resim küçük resimlerini sil ve yeniden dene
    if (veri.resimler.length) {
      veri.resimler.forEach((r, i) => { if (i < veri.resimler.length - 5) delete r.kucukResim; });
      try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); } catch { /* yapacak başka şey yok */ }
    }
  }
}

export function sifirla() {
  localStorage.removeItem(ANAHTAR);
  veri = null;
  return yukle();
}

export function gunKaydi(anahtar = bugunAnahtari()) {
  const v = yukle();
  if (!v.gunler[anahtar]) v.gunler[anahtar] = { soru: 0, dogru: 0, saniye: 0, gorevler: {}, turler: {} };
  return v.gunler[anahtar];
}

export function disaAktar() { return JSON.stringify(yukle(), null, 1); }
export function iceAktar(metin) {
  const yeni = JSON.parse(metin);
  if (!yeni || !yeni.profil) throw new Error('Geçersiz yedek dosyası');
  veri = { ...VARSAYILAN(), ...yeni };
  kaydet();
}
