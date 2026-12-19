// Bilskoç — uyarlanabilir koç: her soru türü için başarıyı izler, zorluğu ayarlar,
// zayıf türlere daha çok soru verir ve çocuğa uygun geri bildirim cümleleri üretir.
import { yukle, kaydet, gunKaydi } from './depo.js';
import { TURLER, KATEGORILER } from './sorular.js';
import { sec } from './yardimci.js';

// Genel yetenek sınavında görsel sorular ağırlıklı olduğu için öncelikleri yüksek
const ONCELIK = {
  analoji: 1.3, oruntu: 1.3, matris: 1.3, farkli: 1.1, ayna: 1.1, dondurme: 1.2, kup: 1.1,
  sekilsay: 1.0, katlama: 1.2, parca: 1.1, aynisi: 0.9, sayisal: 1.0, sozel: 0.9, hafiza: 0.9, dikkat: 0.8,
  golge: 1.1, iliski: 1.0, renkKelime: 0.8,
};

export function beceri(tur) {
  const v = yukle();
  if (!v.beceri[tur]) v.beceri[tur] = { n: 0, d: 0, ema: 0.6, seviye: BASLANGIC_SEVIYESI, sonDegisim: 0, sure: 0 };
  return v.beceri[tur];
}

// Zorluk: her tür 2. seviyeden başlar; iyi giden tür 3 sorudan sonra bir üst seviyeye çıkar.
const BASLANGIC_SEVIYESI = 2;
const ZORLUK_SURUMU = 2;
// Eski kayıtlardaki 1. seviyedeki türleri 2. seviyeye taşır (bir kez)
export function zorlukGecisi() {
  const v = yukle();
  if ((v.zorlukSurumu || 1) >= ZORLUK_SURUMU) return;
  for (const b of Object.values(v.beceri)) if (b.seviye < BASLANGIC_SEVIYESI) { b.seviye = BASLANGIC_SEVIYESI; b.sonDegisim = 0; b.ema = 0.6; }
  v.zorlukSurumu = ZORLUK_SURUMU;
  kaydet();
}

export function seviyeAl(tur) { return beceri(tur).seviye; }

// Yanıtı kaydet, seviyeyi ayarla. Döndürür: { seviyeDegisti: 'yukari'|'asagi'|null }
export function yanitKaydet(tur, dogruMu, saniye, uyarlansin = true) {
  const b = beceri(tur);
  b.n += 1;
  if (dogruMu) b.d += 1;
  b.ema = b.ema * 0.75 + (dogruMu ? 1 : 0) * 0.25;
  b.sure = b.sure ? b.sure * 0.8 + saniye * 0.2 : saniye;
  b.sonDegisim += 1;
  let seviyeDegisti = null;
  if (uyarlansin && b.sonDegisim >= 3) {
    if (b.ema >= 0.72 && b.seviye < 3) { b.seviye += 1; b.sonDegisim = 0; b.ema = 0.6; seviyeDegisti = 'yukari'; }
    else if (b.ema <= 0.3 && b.sonDegisim >= 5 && b.seviye > 1) { b.seviye -= 1; b.sonDegisim = 0; b.ema = 0.6; seviyeDegisti = 'asagi'; }
  }
  const g = gunKaydi();
  g.soru += 1;
  if (dogruMu) g.dogru += 1;
  g.saniye += Math.min(saniye, 180);
  g.turler[tur] = g.turler[tur] || [0, 0];
  g.turler[tur][0] += 1;
  if (dogruMu) g.turler[tur][1] += 1;
  const v = yukle();
  if (dogruMu) v.yildiz += 1;
  kaydet();
  return { seviyeDegisti };
}

// Ustalık puanı 0–100: seviye ve son başarıların birleşimi
export function ustalik(tur) {
  const b = beceri(tur);
  if (!b.n) return 0;
  return Math.round(Math.min(100, ((b.seviye - 1) / 3) * 100 + b.ema * 34));
}

export function zayifTurler(adet = 3, havuz = Object.keys(TURLER)) {
  return havuz
    .map((t) => ({ t, p: beceri(t).n < 3 ? 40 : ustalik(t) }))
    .sort((a, b) => a.p - b.p)
    .slice(0, adet)
    .map((x) => x.t);
}

// Ağırlıklı tür seçimi: zayıf ve öncelikli türler daha sık gelir
export function turSec(havuz) {
  const agirlik = havuz.map((t) => {
    const b = beceri(t);
    const yenilik = b.n < 3 ? 1.4 : 1;
    return (ONCELIK[t] || 1) * yenilik * (1.6 - b.ema) * (b.seviye === 3 && b.ema > 0.8 ? 0.6 : 1);
  });
  const toplam = agirlik.reduce((a, b) => a + b, 0);
  let r = Math.random() * toplam;
  for (let i = 0; i < havuz.length; i++) { r -= agirlik[i]; if (r <= 0) return havuz[i]; }
  return havuz[havuz.length - 1];
}

export const OVGU = [
  'Harika! Doğru cevap!', 'Süpersin, aynen böyle devam!', 'Bravo! Gözlerin çok keskin!', 'Mükemmel düşündün!',
  'Evet, doğru! Beynin çalışıyor!', 'Aferin sana! Bir yıldız daha!', 'Tam isabet!',
];
export const TESELLI = [
  'Olsun, birlikte bakalım.', 'Yanlış yapmak öğrenmenin parçası. Şuna birlikte bakalım.', 'Neredeyse! Bak, ipucu şu.',
  'Hiç sorun değil, bu türü birlikte çözeceğiz.',
];
export const ovgu = () => sec(OVGU);
export const teselli = () => sec(TESELLI);

export function seriMesaji(seri) {
  if (seri === 3) return 'Üst üste 3 doğru! Ateş gibisin! 🔥';
  if (seri === 5) return 'Üst üste 5 doğru! Muhteşem! 🏆';
  if (seri === 8) return '8 doğru arka arkaya! Sen bir şampiyonsun! 🚀';
  return null;
}

export function oturumYorumu(sonuclar) {
  const toplam = sonuclar.length, dogru = sonuclar.filter((s) => s.dogru).length;
  const oran = toplam ? dogru / toplam : 0;
  const turBazli = {};
  for (const s of sonuclar) {
    turBazli[s.tur] = turBazli[s.tur] || [0, 0];
    turBazli[s.tur][0] += 1;
    if (s.dogru) turBazli[s.tur][1] += 1;
  }
  const zor = Object.entries(turBazli).filter(([, [n, d]]) => d / n < 0.5).map(([t]) => TURLER[t].ad);
  let m;
  if (oran >= 0.85) m = 'Muhteşem bir çalışma oldu! Bugün gerçekten çok iyiydin.';
  else if (oran >= 0.65) m = 'Çok güzel gidiyorsun! Birkaç soruda takıldık ama hepsi öğrenmenin parçası.';
  else if (oran >= 0.4) m = 'Güzel çalıştın! Zorlandığın soruları tekrar ederek daha da güçleneceksin.';
  else m = 'Bugün zorlu sorular vardı ama pes etmedin, bu çok önemli! Yarın daha kolay gelecek.';
  if (zor.length) m += ` Bir dahaki sefere ${zor.slice(0, 2).join(' ve ')} sorularına birlikte daha çok bakalım.`;
  return m;
}

export function kategoriOzeti() {
  const ozet = {};
  for (const [k, kat] of Object.entries(KATEGORILER)) {
    const turler = Object.keys(TURLER).filter((t) => TURLER[t].kategori === k);
    const cozulen = turler.filter((t) => beceri(t).n > 0);
    const ort = cozulen.length ? Math.round(cozulen.reduce((a, t) => a + ustalik(t), 0) / turler.length) : 0;
    ozet[k] = { ad: kat.ad, renk: kat.renk, puan: ort, turler };
  }
  return ozet;
}

export function selam(ad) {
  const s = new Date().getHours();
  const zaman = s < 12 ? 'Günaydın' : s < 18 ? 'Merhaba' : 'İyi akşamlar';
  return `${zaman}${ad ? ' ' + ad : ''}!`;
}
