// Bilskoç — isteğe bağlı yapay zekâ koçu (Cloudflare üzerindeki /api/koc).
// Gemini ve Groq ayrı ayrı yanıt yazar, Gemini ikisini harmanlar. Veli hesabıyla giriş gerekir;
// sunucuda anahtar yoksa ya da giriş yapılmamışsa uygulama çevrimdışı koçla tam çalışır.
import { yukle } from './depo.js';
import { apiAdresi, oturumJetonu } from './hesap.js';

let durumOnbellek = null;
export async function yzHazirMi() {
  if (!oturumJetonu() && !yukle().ayarlar.yzKod) return false;
  if (durumOnbellek !== null) return durumOnbellek;
  try {
    const c = await fetch(apiAdresi('koc'), { method: 'GET', signal: AbortSignal.timeout(6000) });
    const j = await c.json();
    durumOnbellek = !!j.hazir;
  } catch {
    return false;
  }
  return durumOnbellek;
}
export function yzDurumunuSifirla() { durumOnbellek = null; }

async function isteTam(govde) {
  const jeton = oturumJetonu();
  const c = await fetch(apiAdresi('koc'), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-bilskoc-kod': yukle().ayarlar.yzKod || '', ...(jeton ? { authorization: 'Bearer ' + jeton } : {}) },
    body: JSON.stringify(govde),
    signal: AbortSignal.timeout(120000),
  });
  const j = await c.json().catch(() => ({}));
  if (!c.ok) throw new Error(j.hata || `Sunucu hatası (${c.status})`);
  return j;
}
const iste = async (govde) => (await isteTam(govde)).metin;

// Yanlış yapılan soruyu yapay zekâya bir de başka türlü anlattırır → { metin, anlatimlar }
export function soruyuAnlat(q, turAdi, ipucu) {
  return isteTam({ tur: 'anlat', soru: q.soru, aciklama: q.aciklama, turAdi, ipucu });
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

// Sözlü soru provası: ses (base64) ya da yazılı cevap → { metin, dokum, anlatimlar }
export function sozluGeriBildirim(soru, ses, yazi) {
  return isteTam({ tur: 'sozlu', soru, ...(ses ? { ses } : {}), ...(yazi ? { yazi } : {}) });
}
