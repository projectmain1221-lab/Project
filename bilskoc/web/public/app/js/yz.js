// Bilskoç — isteğe bağlı yapay zekâ koçu (Cloudflare üzerindeki /api/koc).
// Sunucuda anahtar tanımlı değilse uygulama çevrimdışı koçla tam çalışır.
import { yukle } from './depo.js';

function adres() {
  const a = yukle().ayarlar;
  if (a.yzAdres) return a.yzAdres.replace(/\/$/, '') + '/api/koc';
  const android = window.BilskocAndroid;
  if (android && android.siteAdresi) return android.siteAdresi().replace(/\/$/, '') + '/api/koc';
  if (location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname)) return new URL('../api/koc', location.href).href;
  return null;
}

let durumOnbellek = null;
export async function yzHazirMi() {
  if (durumOnbellek !== null) return durumOnbellek;
  const u = adres();
  if (!u) return (durumOnbellek = false);
  try {
    const c = await fetch(u, { method: 'GET', signal: AbortSignal.timeout(6000) });
    const j = await c.json();
    durumOnbellek = !!j.hazir;
  } catch {
    durumOnbellek = false;
  }
  return durumOnbellek;
}
export function yzDurumunuSifirla() { durumOnbellek = null; }

async function iste(govde) {
  const u = adres();
  if (!u) throw new Error('Yapay zekâ koçu adresi yok');
  const c = await fetch(u, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-bilskoc-kod': yukle().ayarlar.yzKod || '' },
    body: JSON.stringify(govde),
    signal: AbortSignal.timeout(90000),
  });
  const j = await c.json().catch(() => ({}));
  if (!c.ok) throw new Error(j.hata || `Sunucu hatası (${c.status})`);
  return j.metin;
}

// Resim fotoğrafını küçült (en uzun kenar 1024 px, JPEG)
export function gorseliKucult(kaynak, enUzun = 1024, kalite = 0.82) {
  return new Promise((coz, reddet) => {
    const img = new Image();
    img.onload = () => {
      const oran = Math.min(1, enUzun / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * oran); c.height = Math.round(img.height * oran);
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      coz(c.toDataURL('image/jpeg', kalite));
    };
    img.onerror = reddet;
    img.src = kaynak;
  });
}

export async function resimYorumu(dataUrl, gorev, ozDegerlendirme) {
  const p = yukle().profil;
  return iste({
    tur: 'resim',
    gorsel: dataUrl.split(',')[1],
    tema: gorev.tema,
    gorevTuru: gorev.tur,
    sinif: p.sinif,
    ozDegerlendirme,
  });
}

export async function veliAnalizi(ozet) {
  return iste({ tur: 'analiz', ozet });
}
