// Bilskoç — soru üreteçleri. Her üreteç (seviye 1–3) özgün bir soru üretir.
// Soru: { tur, seviye, soru, gorsel, secenekler[], duzen: 'svg'|'metin'|'izgara', dogru, aciklama, ezber? }
import {
  rastgele, sec, karistir, farkliSec, RENK_ADI, ANA_RENKLER, YONLU_SEKILLER, DUZ_SEKILLER, KIRAL_SEKILLER,
  SEKIL_ADI, figurSVG, svgKap, tekFigur, figurAnahtari, izgaraSVG, izgaraKutu, izgaraAnahtari,
  yatayAyna, dikeyAyna, dondur, secenekHazirla, sekilSVG,
} from './yardimci.js';
import { sozelSoru } from './sozel.js';

const OK = '<path d="M0,0 L34,0 M24,-9 L34,0 L24,9" stroke="#546e7a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
const soruKutusu = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fff8e1" stroke="#ffb300" stroke-width="3" stroke-dasharray="8 6"/><text x="${x + w / 2}" y="${y + h / 2 + 16}" font-size="46" font-weight="800" text-anchor="middle" fill="#ff8f00" font-family="sans-serif">?</text>`;
const hucreCerceve = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fff" stroke="#cfd8dc" stroke-width="2"/>`;

function yeniFigur(sekiller = DUZ_SEKILLER) {
  return { s: sec(sekiller), r: sec(ANA_RENKLER), d: 'dolu', a: 0, b: 1, n: 1 };
}

// ---------------- 1. Şekil analojisi ----------------
const DONUSUMLER = {
  renk: {
    uygula: (f, p) => ({ ...f, r: p.hedef }),
    hazirla: (a) => ({ hedef: sec(ANA_RENKLER.filter((r) => r !== a.r)) }),
    yanlis: (f, p) => ({ ...f, r: sec(ANA_RENKLER.filter((r) => r !== p.hedef && r !== f.r)) }),
    anlat: (a, p) => `şeklin rengi ${RENK_ADI[a.r]} iken ${RENK_ADI[p.hedef]} oluyor`,
  },
  dolgu: {
    uygula: (f, p) => ({ ...f, d: p.hedef }),
    hazirla: (a) => ({ hedef: a.d === 'dolu' ? 'bos' : 'dolu' }),
    yanlis: (f) => ({ ...f, d: 'cizgili' }),
    anlat: (a, p) => (p.hedef === 'bos' ? 'şeklin içi boşalıyor' : 'şeklin içi boyanıyor'),
  },
  boyut: {
    uygula: (f, p) => ({ ...f, b: p.hedef }),
    hazirla: (a) => ({ hedef: a.b === 1 ? 0.55 : 1 }),
    yanlis: (f) => ({ ...f, b: f.b === 1 ? 0.8 : 1 }),
    anlat: (a, p) => (p.hedef < a.b ? 'şekil küçülüyor' : 'şekil büyüyor'),
  },
  donus: {
    yonlu: true,
    uygula: (f, p) => ({ ...f, a: (f.a + p.aci) % 360 }),
    hazirla: () => ({ aci: sec([90, 180, 270]) }),
    yanlis: (f, p) => ({ ...f, a: (f.a + sec([90, 180, 270].filter((x) => x !== p.aci))) % 360 }),
    anlat: (a, p) => ({ 90: 'şekil saat yönünde çeyrek tur dönüyor', 180: 'şekil yarım tur dönüp ters çevriliyor', 270: 'şekil saatin tersi yönünde çeyrek tur dönüyor' }[p.aci]),
  },
  adet: {
    uygula: (f, p) => ({ ...f, n: f.n + p.artis }),
    hazirla: () => ({ artis: sec([1, 2]) }),
    yanlis: (f, p) => ({ ...f, n: f.n + (p.artis === 1 ? 2 : 1) }),
    anlat: (a, p) => `şekil sayısı ${p.artis} artıyor`,
  },
};

function analoji(seviye) {
  const havuz = seviye === 1 ? ['renk', 'dolgu', 'boyut'] : seviye === 2 ? ['donus', 'adet', 'renk', 'dolgu'] : ['donus', 'adet', 'renk', 'dolgu', 'boyut'];
  const secilen = seviye === 3 ? farkliSec(havuz, Math.random() < 0.35 ? 3 : 2) : seviye === 2 && Math.random() < 0.4 ? farkliSec(havuz, 2) : [sec(havuz)];
  const yonlu = secilen.some((d) => DONUSUMLER[d].yonlu);
  const sekiller = yonlu ? YONLU_SEKILLER : DUZ_SEKILLER;
  const A = { ...yeniFigur(sekiller), a: yonlu ? sec([0, 90]) : 0 };
  if (secilen.includes('boyut')) A.b = sec([1, 0.55]);
  const C = { ...A, s: sec(sekiller.filter((s) => s !== A.s)) };
  const params = secilen.map((d) => DONUSUMLER[d].hazirla(A));
  const uygula = (f) => secilen.reduce((x, d, i) => DONUSUMLER[d].uygula(x, params[i]), f);
  const B = uygula(A), D = uygula(C);
  const celdiriciler = [C, B];
  secilen.forEach((d, i) => celdiriciler.push(DONUSUMLER[d].yanlis(D, params[i])));
  if (secilen.length === 2) {
    celdiriciler.push(DONUSUMLER[secilen[0]].uygula(C, params[0]));
    celdiriciler.push(DONUSUMLER[secilen[1]].uygula(C, params[1]));
  }
  celdiriciler.push({ ...D, r: sec(ANA_RENKLER.filter((r) => r !== D.r)) });
  const hazir = secenekHazirla(D, karistir(celdiriciler), figurAnahtari);
  if (!hazir) return null;
  const g = hucreCerceve(5, 10, 100, 100) + figurSVG(A, 55, 60, 92, '@@DESEN@@') +
    `<g transform="translate(115,60)">${OK}</g>` + hucreCerceve(160, 10, 100, 100) + figurSVG(B, 210, 60, 92, '@@DESEN@@') +
    '<line x1="290" y1="20" x2="290" y2="100" stroke="#b0bec5" stroke-width="3" stroke-dasharray="4 5"/>' +
    hucreCerceve(320, 10, 100, 100) + figurSVG(C, 370, 60, 92, '@@DESEN@@') +
    `<g transform="translate(430,60)">${OK}</g>` + soruKutusu(475, 10, 100, 100);
  return {
    soru: 'Birinci şekil ikinci şekle dönüşüyor. Üçüncü şekil de aynı kurala göre neye dönüşür?',
    gorsel: svgKap(580, 120, g),
    secenekler: hazir.secenekler.map(tekFigur), duzen: 'svg', dogru: hazir.dogru,
    aciklama: `Kural: ${secilen.map((d, i) => DONUSUMLER[d].anlat(A, params[i])).join(' ve ')}. Aynısını üçüncü şekle uyguluyoruz.`,
  };
}

// ---------------- 2. Örüntü (dizi) ----------------
function oruntu(seviye) {
  let dizi, aciklama;
  const tip = seviye === 1 ? sec(['renk2', 'sekil2', 'renk3']) : seviye === 2 ? sec(['donus', 'abc', 'buyu']) : sec(['adet', 'ikili', 'donus45']);
  const temel = yeniFigur();
  if (tip === 'renk2' || tip === 'renk3') {
    const r = farkliSec(ANA_RENKLER, tip === 'renk2' ? 2 : 3);
    dizi = Array.from({ length: 6 }, (_, i) => ({ ...temel, r: r[i % r.length] }));
    aciklama = `Renkler sırayla tekrar ediyor: ${r.map((x) => RENK_ADI[x]).join(', ')}.`;
  } else if (tip === 'sekil2') {
    const s = farkliSec(DUZ_SEKILLER, 2);
    dizi = Array.from({ length: 6 }, (_, i) => ({ ...temel, s: s[i % 2] }));
    aciklama = `Şekiller sırayla tekrar ediyor: ${s.map((x) => SEKIL_ADI[x]).join(', ')}.`;
  } else if (tip === 'abc') {
    const s = farkliSec(DUZ_SEKILLER, 3), r = farkliSec(ANA_RENKLER, 3);
    dizi = Array.from({ length: 6 }, (_, i) => ({ ...temel, s: s[i % 3], r: r[i % 3] }));
    aciklama = 'Üç şekil hep aynı sırayla tekrar ediyor.';
  } else if (tip === 'donus' || tip === 'donus45') {
    const adim = tip === 'donus' ? 90 : sec([45, 135]);
    const bas = { ...temel, s: sec(YONLU_SEKILLER), a: 0 };
    dizi = Array.from({ length: 6 }, (_, i) => ({ ...bas, a: (i * adim) % 360 }));
    aciklama = `Şekil her adımda ${adim === 90 ? 'çeyrek tur' : adim + ' derece'} saat yönünde dönüyor.`;
  } else if (tip === 'buyu') {
    const b = [0.45, 0.7, 1];
    dizi = Array.from({ length: 6 }, (_, i) => ({ ...temel, b: b[i % 3] }));
    aciklama = 'Şekil küçük, orta, büyük diye büyüyüp yeniden küçükten başlıyor.';
  } else if (tip === 'adet') {
    const r = farkliSec(ANA_RENKLER, 2);
    dizi = Array.from({ length: 6 }, (_, i) => ({ ...temel, n: i + 1, r: r[i % 2] }));
    aciklama = 'Şekil sayısı her adımda bir artıyor, renkler de sırayla değişiyor.';
  } else {
    const s = farkliSec(DUZ_SEKILLER, 3), r = farkliSec(ANA_RENKLER, 2);
    dizi = Array.from({ length: 6 }, (_, i) => ({ ...temel, s: s[i % 3], r: r[i % 2] }));
    aciklama = 'Şekiller üçlü, renkler ikili tekrar ediyor. İkisini ayrı ayrı takip et.';
  }
  const D = dizi[5];
  const cel = karistir([
    ...dizi.slice(0, 5),
    { ...D, r: sec(ANA_RENKLER.filter((x) => x !== D.r)) },
    { ...D, s: sec((YONLU_SEKILLER.includes(D.s) ? YONLU_SEKILLER : DUZ_SEKILLER).filter((x) => x !== D.s)) },
    { ...D, a: (D.a + 90) % 360 },
    { ...D, n: Math.max(1, (D.n || 1) - 1) },
  ].filter((f) => !(DUZ_SEKILLER.includes(f.s) && f.a !== D.a && f.s === D.s && f.r === D.r && (f.n || 1) === (D.n || 1) && f.b === D.b)));
  const hazir = secenekHazirla(D, cel, figurAnahtari);
  if (!hazir) return null;
  let g = '';
  for (let i = 0; i < 5; i++) g += hucreCerceve(4 + i * 92, 6, 86, 86) + figurSVG(dizi[i], 47 + i * 92, 49, 80, '@@DESEN@@');
  g += soruKutusu(4 + 5 * 92, 6, 86, 86);
  return {
    soru: 'Şekiller bir kurala göre sıralanmış. Soru işaretinin yerine hangisi gelmeli?',
    gorsel: svgKap(560, 98, g), secenekler: hazir.secenekler.map(tekFigur), duzen: 'svg', dogru: hazir.dogru, aciklama,
  };
}

// ---------------- 3. Matris (3x3) ----------------
function matris(seviye) {
  const S = farkliSec(DUZ_SEKILLER, 3), R = farkliSec(ANA_RENKLER, 3);
  const hucre = (r, c) => {
    if (seviye === 1) return { s: S[r], r: R[c], d: 'dolu', a: 0, b: 1, n: 1 };
    if (seviye === 2) return { s: S[(r + c) % 3], r: R[(c - r + 3) % 3], d: 'dolu', a: 0, b: 1, n: 1 };
    return { s: S[(r + c) % 3], r: R[(r + 2 * c) % 3], d: 'dolu', a: 0, b: 1, n: c + 1 };
  };
  const D = hucre(2, 2);
  const cel = karistir([
    hucre(2, 1), hucre(1, 2), hucre(0, 0),
    { ...D, s: sec(S.filter((x) => x !== D.s)) },
    { ...D, r: sec(R.filter((x) => x !== D.r)) },
    { ...D, n: D.n === 1 ? 2 : D.n - 1 },
  ]);
  const hazir = secenekHazirla(D, cel, figurAnahtari);
  if (!hazir) return null;
  let g = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = 6 + c * 96, y = 6 + r * 96;
    if (r === 2 && c === 2) g += soruKutusu(x, y, 90, 90);
    else g += hucreCerceve(x, y, 90, 90) + figurSVG(hucre(r, c), x + 45, y + 45, 84, '@@DESEN@@');
  }
  const aciklama = seviye === 1
    ? 'Her satırda şekil aynı, her sütunda renk aynı. Son satırın şekliyle son sütunun rengini birleştir.'
    : seviye === 2
      ? 'Her satırda ve her sütunda üç şeklin ve üç rengin her biri yalnızca bir kez var. Eksik olan şekli ve rengi bul.'
      : 'Her satır ve sütunda şekiller ve renkler birer kez kullanılmış; sütunlarda şekil sayısı 1, 2, 3 diye artıyor.';
  return {
    soru: 'Tablodaki şekiller bir kurala göre yerleştirilmiş. Boş kutuya hangisi gelmeli?',
    gorsel: svgKap(296, 296, g, 'kare-gorsel'), secenekler: hazir.secenekler.map(tekFigur), duzen: 'svg', dogru: hazir.dogru, aciklama,
  };
}

// ---------------- 4. Farklı olanı bul ----------------
function farkli(seviye) {
  let ortak, tek, aciklama;
  if (seviye === 1) {
    if (Math.random() < 0.5) {
      const s = sec(DUZ_SEKILLER);
      const renkler = farkliSec(ANA_RENKLER, 5);
      ortak = renkler.slice(0, 4).map((r) => ({ s, r, d: 'dolu', a: 0, b: 1, n: 1 }));
      tek = { s: sec(DUZ_SEKILLER.filter((x) => x !== s)), r: renkler[4], d: 'dolu', a: 0, b: 1, n: 1 };
      aciklama = `Dördü de ${SEKIL_ADI[s]}; farklı olan başka bir şekil.`;
    } else {
      const r = sec(ANA_RENKLER);
      const sekiller = farkliSec(DUZ_SEKILLER, 5);
      ortak = sekiller.slice(0, 4).map((s) => ({ s, r, d: 'dolu', a: 0, b: 1, n: 1 }));
      tek = { s: sekiller[4], r: sec(ANA_RENKLER.filter((x) => x !== r)), d: 'dolu', a: 0, b: 1, n: 1 };
      aciklama = `Dördünün rengi ${RENK_ADI[r]}; farklı olanın rengi başka.`;
    }
  } else if (seviye === 2 && Math.random() < 0.5) {
    const n = sec([2, 3, 4]);
    const sekiller = farkliSec(DUZ_SEKILLER, 5);
    const renkler = farkliSec(ANA_RENKLER, 5);
    ortak = sekiller.slice(0, 4).map((s, i) => ({ s, r: renkler[i], d: 'dolu', a: 0, b: 1, n }));
    tek = { s: sekiller[4], r: renkler[4], d: 'dolu', a: 0, b: 1, n: n === 4 ? 3 : n + 1 };
    aciklama = `Dördünde de ${n} tane şekil var; farklı olanda sayı değişik.`;
  } else {
    const s = sec(KIRAL_SEKILLER), r = sec(ANA_RENKLER);
    const adimlar = seviye === 2 ? [0, 90, 180, 270] : [0, 45, 90, 135, 180, 225, 270, 315];
    const acilar = farkliSec(adimlar, 5);
    ortak = acilar.slice(0, 4).map((a) => ({ s, r, d: 'dolu', a, b: 1, n: 1 }));
    tek = { s, r, d: 'dolu', a: acilar[4], b: 1, n: 1, m: 1 };
    aciklama = 'Dördü aynı şeklin döndürülmüş hâli. Farklı olan ise aynadaki görüntüsü; onu ne kadar döndürsen de diğerlerine benzemez.';
  }
  const liste = karistir([...ortak, tek]);
  return {
    soru: 'Hangisi diğerlerinden farklı?',
    gorsel: '', secenekler: liste.map(tekFigur), duzen: 'svg', dogru: liste.indexOf(tek), aciklama,
  };
}

// ---------------- Izgara figürü üretimi ----------------
function rastgeleIzgara(boyut, doluSayi, renkSayi) {
  const renkler = farkliSec(ANA_RENKLER, renkSayi);
  const iz = Array.from({ length: boyut }, () => Array(boyut).fill(null));
  const hucreler = farkliSec(Array.from({ length: boyut * boyut }, (_, i) => i), doluSayi);
  hucreler.forEach((h, i) => { iz[Math.floor(h / boyut)][h % boyut] = renkler[i % renkSayi]; });
  return iz;
}
function kiralMi(iz) {
  const donmeler = new Set([0, 1, 2, 3].map((k) => izgaraAnahtari(dondur(iz, k))));
  if (donmeler.size < 4) return false;
  return [0, 1, 2, 3].every((k) => !donmeler.has(izgaraAnahtari(dondur(yatayAyna(iz), k))));
}

// ---------------- 5. Ayna görüntüsü ----------------
function ayna(seviye) {
  const boyut = seviye === 1 ? 3 : 4;
  const iz = rastgeleIzgara(boyut, seviye === 1 ? 4 : seviye === 2 ? 6 : 8, seviye === 1 ? 1 : 2);
  const altAyna = seviye === 3 && Math.random() < 0.5;
  const dogru = altAyna ? dikeyAyna(iz) : yatayAyna(iz);
  const cel = karistir([iz, altAyna ? yatayAyna(iz) : dikeyAyna(iz), dondur(iz, 2), dondur(iz, 1), dondur(iz, 3)]);
  const hazir = secenekHazirla(dogru, cel, izgaraAnahtari);
  if (!hazir) return null;
  const { icerik, gen, yuk } = izgaraSVG(iz, { hucre: 30 });
  const g = altAyna
    ? `${icerik}<line x1="0" y1="${yuk + 8}" x2="${gen}" y2="${yuk + 8}" stroke="#0277bd" stroke-width="4" stroke-dasharray="10 6"/><text x="${gen / 2}" y="${yuk + 30}" font-size="15" text-anchor="middle" fill="#0277bd" font-family="sans-serif">ayna</text>`
    : `${icerik}<line x1="${gen + 10}" y1="0" x2="${gen + 10}" y2="${yuk}" stroke="#0277bd" stroke-width="4" stroke-dasharray="10 6"/><text x="${gen + 22}" y="${yuk / 2}" font-size="15" fill="#0277bd" font-family="sans-serif" transform="rotate(90 ${gen + 22} ${yuk / 2})" text-anchor="middle">ayna</text>`;
  return {
    soru: altAyna ? 'Şeklin altına bir ayna koyuyoruz. Aynada nasıl görünür?' : 'Şeklin yanına bir ayna koyuyoruz. Aynada nasıl görünür?',
    gorsel: svgKap(altAyna ? gen : gen + 40, altAyna ? yuk + 40 : yuk, g, 'orta-gorsel'),
    secenekler: hazir.secenekler.map((x) => izgaraKutu(x)), duzen: 'svg', dogru: hazir.dogru,
    aciklama: altAyna ? 'Alttaki aynada üstteki kareler alta, alttakiler üste geçer; sağ ve sol değişmez.' : 'Yandaki aynada sağdaki kareler sola, soldakiler sağa geçer; üst ve alt değişmez.',
  };
}

// ---------------- 6. Döndürme ----------------
function dondurme(seviye) {
  const boyut = seviye === 1 ? 3 : 4;
  const iz = rastgeleIzgara(boyut, seviye === 1 ? 4 : seviye === 2 ? 5 : 7, seviye === 3 ? 3 : 2);
  if (!kiralMi(iz)) return null;
  const k = seviye === 1 ? 2 : sec([1, 2, 3]);
  const dogru = dondur(iz, k);
  const ay = yatayAyna(iz);
  const cel = karistir([0, 1, 2, 3].map((j) => dondur(ay, j)));
  const hazir = secenekHazirla(dogru, cel, izgaraAnahtari);
  if (!hazir) return null;
  return {
    soru: 'Hangisi yukarıdaki şeklin döndürülmüş hâlidir?',
    gorsel: izgaraKutu(iz, { hucre: 30 }).replace('sec-svg', 'orta-gorsel'),
    secenekler: hazir.secenekler.map((x) => izgaraKutu(x)), duzen: 'svg', dogru: hazir.dogru,
    aciklama: `Doğru cevap şeklin ${{ 1: 'saat yönünde çeyrek tur', 2: 'yarım tur', 3: 'saatin tersine çeyrek tur' }[k]} döndürülmüş hâli. Diğerleri şeklin aynadaki görüntüsü; onlar döndürülerek elde edilemez.`,
  };
}

// ---------------- 7. Küp sayma ----------------
function kupCiz(yukseklik) {
  const s = 36, w = s * 0.866, h = s * 0.5;
  const sat = yukseklik.length, sut = yukseklik[0].length;
  const ox = 30 + sat * w, oy = 30 + 3 * s;
  let g = '';
  const ust = '#ffd54f', sol = '#ffb300', sag = '#ff8f00';
  const hucreler = [];
  for (let j = 0; j < sat; j++) for (let i = 0; i < sut; i++) hucreler.push([i, j]);
  hucreler.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  for (const [i, j] of hucreler) {
    for (let z = 0; z < yukseklik[j][i]; z++) {
      const x = ox + (i - j) * w, y = oy + (i + j) * h - z * s;
      g += `<polygon points="${x},${y - h} ${x + w},${y} ${x},${y + h} ${x - w},${y}" fill="${ust}" stroke="#5d4037" stroke-width="1.5"/>`;
      g += `<polygon points="${x - w},${y} ${x},${y + h} ${x},${y + h + s} ${x - w},${y + s}" fill="${sol}" stroke="#5d4037" stroke-width="1.5"/>`;
      g += `<polygon points="${x},${y + h} ${x + w},${y} ${x + w},${y + s} ${x},${y + h + s}" fill="${sag}" stroke="#5d4037" stroke-width="1.5"/>`;
    }
  }
  const gen = 60 + (sat + sut) * w, yuk = 60 + 3 * s + (sat + sut) * h + s;
  return svgKap(gen, yuk, g, 'orta-gorsel');
}
function kup(seviye) {
  const [sat, sut, enYuksek] = seviye === 1 ? [2, 2, 2] : seviye === 2 ? [2, 3, 3] : [3, 3, 3];
  // Arka (j=0) ve sol (i=0) sütunlar daha yüksek ya da eşit: her kulenin tepesi görünür
  const y = Array.from({ length: sat }, () => Array(sut).fill(0));
  for (let j = 0; j < sat; j++) for (let i = 0; i < sut; i++) {
    const ust = Math.min(j > 0 ? y[j - 1][i] : enYuksek, i > 0 ? y[j][i - 1] : enYuksek);
    y[j][i] = rastgele(i + j === 0 ? 1 : 0, ust);
  }
  const toplam = y.flat().reduce((a, b) => a + b, 0);
  if (toplam < 3) return null;
  const cel = karistir([toplam + 1, toplam - 1, toplam + 2, toplam - 2, y.flat().filter((v) => v > 0).length]).filter((v) => v > 0);
  const hazir = secenekHazirla(toplam, cel, String);
  if (!hazir) return null;
  return {
    soru: 'Bu yapıda kaç tane küp var? Küpler üst üste konmuş, havada duran küp yok.',
    gorsel: kupCiz(y), secenekler: hazir.secenekler.map(String), duzen: 'metin', dogru: hazir.dogru,
    aciklama: `Her kuleyi ayrı say: ${y.flat().filter((v) => v > 0).join(' + ')} = ${toplam}. Arkadaki kulelerin alt küpleri görünmese de oradadır.`,
  };
}

// ---------------- 8. Şekil sayma ----------------
function sekilSay(seviye) {
  const secenek = seviye === 1 ? sec(['u2', 'k2', 'u3']) : seviye === 2 ? sec(['u3', 'u2c', 'k2', 'u4']) : sec(['u4', 'u3c', 'k3']);
  let g, cevap, soru, aciklama;
  if (secenek.startsWith('u')) {
    const m = Number(secenek[1]);
    const cizgili = secenek.endsWith('c');
    const A = [150, 15], B1 = [20, 205], B2 = [280, 205];
    g = `<polygon points="${A} ${B1} ${B2}" fill="#e3f2fd" stroke="#1565c0" stroke-width="4" stroke-linejoin="round"/>`;
    for (let k = 1; k < m; k++) {
      const x = B1[0] + ((B2[0] - B1[0]) * k) / m;
      g += `<line x1="${A[0]}" y1="${A[1]}" x2="${x}" y2="${B1[1]}" stroke="#1565c0" stroke-width="4"/>`;
    }
    if (cizgili) {
      const t = 0.55, y = A[1] + (B1[1] - A[1]) * t;
      g += `<line x1="${A[0] + (B1[0] - A[0]) * t}" y1="${y}" x2="${A[0] + (B2[0] - A[0]) * t}" y2="${y}" stroke="#1565c0" stroke-width="4"/>`;
    }
    const tek = (m * (m + 1)) / 2;
    cevap = cizgili ? tek * 2 : tek;
    soru = 'Bu şekilde toplam kaç tane üçgen var?';
    aciklama = `Önce tek parça üçgenleri say (${m}), sonra yan yana iki, üç parçanın birleşmesiyle oluşan büyük üçgenleri ekle: ${Array.from({ length: m }, (_, i) => m - i).join(' + ')} = ${tek}.` + (cizgili ? ` Yatay çizginin üstünde de aynı sayıda üçgen var: ${tek} + ${tek} = ${cevap}.` : '');
    g = svgKap(300, 220, g, 'orta-gorsel');
  } else {
    const n = Number(secenek[1]);
    const h = 180 / n;
    let ic = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) ic += `<rect x="${20 + c * h}" y="${20 + r * h}" width="${h}" height="${h}" fill="#e8f5e9" stroke="#2e7d32" stroke-width="4"/>`;
    cevap = (n * (n + 1) * (2 * n + 1)) / 6;
    soru = 'Bu şekilde toplam kaç tane kare var?';
    aciklama = n === 2 ? 'Dört küçük kare ve hepsini içine alan bir büyük kare var: 4 + 1 = 5.' : 'Dokuz küçük kare, dört tane 2×2 kare ve bir büyük kare: 9 + 4 + 1 = 14.';
    g = svgKap(220, 220, ic, 'orta-gorsel');
  }
  const cel = karistir([cevap - 1, cevap + 1, cevap - 2, cevap + 2, cevap + 3]).filter((v) => v > 0);
  const hazir = secenekHazirla(cevap, cel, String);
  return { soru, gorsel: g, secenekler: hazir.secenekler.map(String), duzen: 'metin', dogru: hazir.dogru, aciklama };
}

// ---------------- 9. Kâğıt katlama ----------------
function kagitSVG(delikler, { katlanmis = null, boyut = 4, hucre = 26 } = {}) {
  const gen = katlanmis === 'dikey' || katlanmis === 'ceyrek' ? boyut / 2 : boyut;
  const yuk = katlanmis === 'yatay' || katlanmis === 'ceyrek' ? boyut / 2 : boyut;
  let g = `<rect x="4" y="4" width="${gen * hucre}" height="${yuk * hucre}" fill="#fff9c4" stroke="#8d6e63" stroke-width="3"/>`;
  for (const d of delikler) {
    const [r, c] = d.split(',').map(Number);
    g += `<circle cx="${4 + (c + 0.5) * hucre}" cy="${4 + (r + 0.5) * hucre}" r="${hucre * 0.28}" fill="#37474f"/>`;
  }
  return svgKap(gen * hucre + 8, yuk * hucre + 8, g, 'sec-svg');
}
function katlama(seviye) {
  const tur = seviye === 3 ? 'ceyrek' : seviye === 2 ? sec(['dikey', 'yatay']) : 'dikey';
  // Katlanmış kâğıt sol üst kısım olarak düşünülür (katlanan taraf üstüne kapanır)
  const genK = tur === 'yatay' ? 4 : 2, yukK = tur === 'dikey' ? 4 : 2;
  const deliks = farkliSec(Array.from({ length: genK * yukK }, (_, i) => `${Math.floor(i / genK)},${i % genK}`), seviye === 1 ? 1 : seviye === 2 ? 2 : 3);
  const ac = (liste, eksen) => {
    const s = new Set(liste);
    for (const d of liste) {
      const [r, c] = d.split(',').map(Number);
      if (eksen === 'dikey') s.add(`${r},${3 - c}`);
      if (eksen === 'yatay') s.add(`${3 - r},${c}`);
    }
    return [...s];
  };
  let dogru;
  if (tur === 'ceyrek') dogru = ac(ac(deliks, 'yatay'), 'dikey');
  else dogru = ac(deliks, tur);
  const kaydir = (liste, eksen) => [...new Set(liste.flatMap((d) => {
    const [r, c] = d.split(',').map(Number);
    return [d, eksen === 'dikey' ? `${r},${c + 2}` : `${r + 2},${c}`];
  }))];
  const cel = karistir([
    deliks,
    tur === 'ceyrek' ? ac(deliks, 'dikey') : ac(deliks, tur === 'dikey' ? 'yatay' : 'dikey'),
    tur === 'ceyrek' ? kaydir(kaydir(deliks, 'dikey'), 'yatay') : kaydir(deliks, tur),
    tur === 'ceyrek' ? ac(deliks, 'yatay') : ac(ac(deliks, 'dikey'), 'yatay'),
  ]);
  const anahtar = (l) => l.slice().sort().join(';');
  const hazir = secenekHazirla(dogru, cel, anahtar);
  if (!hazir) return null;
  const katAdi = { dikey: 'ortadan sağdan sola', yatay: 'ortadan aşağıdan yukarı', ceyrek: 'önce aşağıdan yukarı, sonra sağdan sola' }[tur];
  // Görsel: açık kâğıt + katlama çizgisi -> katlanmış ve delinmiş kâğıt
  const H = 26;
  let acik = '<rect x="4" y="4" width="104" height="104" fill="#fff9c4" stroke="#8d6e63" stroke-width="3"/>';
  const kivrik = (d) => `<path d="${d}" fill="none" stroke="#e65100" stroke-width="4" stroke-linecap="round" marker-end="url(#@@DESEN@@-uc)"/>`;
  if (tur !== 'yatay') acik += '<line x1="56" y1="4" x2="56" y2="108" stroke="#6d4c41" stroke-width="3" stroke-dasharray="7 5"/>' + (tur === 'dikey' ? kivrik('M90,40 Q56,0 24,40') : kivrik('M88,40 Q56,10 26,40'));
  if (tur !== 'dikey') acik += '<line x1="4" y1="56" x2="108" y2="56" stroke="#6d4c41" stroke-width="3" stroke-dasharray="7 5"/>' + kivrik('M30,92 Q8,56 30,22');
  const katli = kagitSVG(deliks, { katlanmis: tur, hucre: H }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const uc = '<defs><marker id="@@DESEN@@-uc" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#e65100"/></marker></defs>';
  const g = uc + acik + `<g transform="translate(128,56)">${OK}</g><g transform="translate(180,0)">${katli}</g>`;
  return {
    soru: `Kare kâğıt ${katAdi} katlanıyor ve gösterilen yerlerden delik açılıyor. Kâğıt açılınca nasıl görünür?`,
    gorsel: svgKap(300, 112, g, 'genis-gorsel'),
    secenekler: hazir.secenekler.map((l) => kagitSVG(l)), duzen: 'svg', dogru: hazir.dogru,
    aciklama: 'Katlanan kâğıtta her delik iki kattan birden geçer. Açınca her deliğin katlama çizgisine göre aynadaki eşi de görünür.' + (tur === 'ceyrek' ? ' İki kez katlandığı için her delik dört tane olur.' : ''),
  };
}

// ---------------- 10. Eksik parça ----------------
function parca(seviye) {
  const n = 4;
  const R = farkliSec(ANA_RENKLER, 4);
  const kurallar = seviye === 1
    ? [(r) => R[r % 2], (r, c) => R[(r + c) % 2], (r, c) => R[c % 2]]
    : seviye === 2
      ? [(r, c) => R[(r + c) % 3], (r, c) => R[(r - c + 6) % 3], (r, c) => (r === c || r + c === 3 ? R[0] : R[1])]
      : [(r, c) => R[(r + 2 * c) % 4], (r, c) => R[Math.max(Math.abs(r - 1.5), Math.abs(c - 1.5)) > 1 ? 0 : 1 + ((r + c) % 2)], (r, c) => R[(r * c) % 3]];
  const kural = sec(kurallar);
  const iz = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => kural(r, c)));
  const r0 = rastgele(0, 2), c0 = rastgele(0, 2);
  const dogru = [[iz[r0][c0], iz[r0][c0 + 1]], [iz[r0 + 1][c0], iz[r0 + 1][c0 + 1]]];
  const goster = iz.map((s, r) => s.map((h, c) => (r >= r0 && r < r0 + 2 && c >= c0 && c < c0 + 2 ? '#ffffff' : h)));
  const baska = [];
  for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) if (a !== r0 || b !== c0) baska.push([[iz[a][b], iz[a][b + 1]], [iz[a + 1][b], iz[a + 1][b + 1]]]);
  const cel = karistir([yatayAyna(dogru), dikeyAyna(dogru), dondur(dogru, 1), ...farkliSec(baska, 3),
    dogru.map((s) => s.map((h) => (h === R[0] ? R[3] : h)))]);
  const hazir = secenekHazirla(dogru, cel, izgaraAnahtari);
  if (!hazir) return null;
  const { icerik, gen, yuk } = izgaraSVG(goster, { hucre: 40 });
  const soruIsareti = `<rect x="${4 + c0 * 40}" y="${4 + r0 * 40}" width="80" height="80" fill="#fff8e1" stroke="#ffb300" stroke-width="3" stroke-dasharray="7 5"/><text x="${4 + c0 * 40 + 40}" y="${4 + r0 * 40 + 56}" font-size="44" font-weight="800" text-anchor="middle" fill="#ff8f00" font-family="sans-serif">?</text>`;
  return {
    soru: 'Desende bir parça eksik. Boşluğa hangi parça gelirse desen tamamlanır?',
    gorsel: svgKap(gen, yuk, icerik + soruIsareti, 'orta-gorsel'),
    secenekler: hazir.secenekler.map((x) => izgaraKutu(x, { hucre: 40 })), duzen: 'svg', dogru: hazir.dogru,
    aciklama: 'Desenin kuralını satır satır ve sütun sütun takip et; boşluğun komşusu olan renklere bakarak eksik kareleri tek tek bul.',
  };
}

// ---------------- 11. Aynısını bul ----------------
function aynisi(seviye) {
  const k = seviye === 3 ? 5 : seviye + 1;
  const sekiller = farkliSec([...DUZ_SEKILLER, ...YONLU_SEKILLER], k);
  const hedef = sekiller.map((s) => ({ s, r: sec(ANA_RENKLER), d: 'dolu', a: YONLU_SEKILLER.includes(s) ? sec([0, 90, 180, 270]) : 0, b: 1, n: 1 }));
  const degistir = () => {
    const y = hedef.map((f) => ({ ...f }));
    const i = rastgele(0, k - 1);
    const islem = sec(YONLU_SEKILLER.includes(y[i].s) ? ['renk', 'sekil', 'yer', 'donus'] : ['renk', 'sekil', 'yer']);
    if (islem === 'renk') y[i].r = sec(ANA_RENKLER.filter((r) => r !== y[i].r));
    if (islem === 'sekil') y[i].s = sec(DUZ_SEKILLER.filter((s) => !sekiller.includes(s)));
    if (islem === 'donus') y[i].a = (y[i].a + 180) % 360;
    if (islem === 'yer') { const j = (i + 1) % k; [y[i], y[j]] = [y[j], y[i]]; }
    return y;
  };
  const anahtar = (l) => l.map(figurAnahtari).join('/');
  const hazir = secenekHazirla(hedef, Array.from({ length: 8 }, degistir), anahtar);
  if (!hazir) return null;
  const ciz = (l, sinif) => svgKap(k * 70 + 10, 80, l.map((f, i) => sekilSVG(f, 40 + i * 70, 40, 0.62, '@@DESEN@@')).join(''), sinif);
  return {
    soru: 'Yukarıdaki dizinin tıpatıp aynısı hangisi? Renklere, şekillere ve sıralarına dikkat et.',
    gorsel: ciz(hedef, 'orta-gorsel'), secenekler: hazir.secenekler.map((l) => ciz(l, 'sec-svg')), duzen: 'svg', dogru: hazir.dogru,
    aciklama: 'Şekilleri soldan sağa tek tek karşılaştır: önce şekil, sonra renk, sonra yön. Küçük bir fark bile cevabı değiştirir.',
  };
}

// ---------------- 12. Sayısal akıl yürütme ----------------
const MEYVE = ['🍎', '🍌', '🍇', '🍓', '🍐', '🍊', '🍉', '🥕'];
function sayisal(seviye) {
  const tip = seviye === 1 ? sec(['dizi', 'dizi', 'karsilastir']) : seviye === 2 ? sec(['dizi', 'denklem', 'eksikOrta']) : sec(['dizi3', 'denklem3', 'terazi']);
  let soru, cevap, aciklama, gorsel = '';
  if (tip === 'dizi' || tip === 'eksikOrta') {
    const adim = seviye === 1 ? sec([2, 3, 5, 10]) : sec([3, 4, 6, 7, -3, -4]);
    const bas = adim > 0 ? rastgele(1, 12) : rastgele(25, 40);
    const d = Array.from({ length: 5 }, (_, i) => bas + i * adim);
    const eksik = tip === 'eksikOrta' ? rastgele(1, 3) : 4;
    cevap = d[eksik];
    gorsel = `<div class="sayi-dizi">${d.map((x, i) => `<span${i === eksik ? ' class="bos"' : ''}>${i === eksik ? '?' : x}</span>`).join('')}</div>`;
    soru = 'Sayılar bir kurala göre sıralanmış. Soru işaretinin yerine hangi sayı gelir?';
    aciklama = `Her sayı bir öncekinden ${Math.abs(adim)} ${adim > 0 ? 'fazla' : 'eksik'}.`;
  } else if (tip === 'dizi3') {
    const tur = sec(['artan', 'ikikat', 'zigzag']);
    let d;
    if (tur === 'artan') { const b = rastgele(1, 5); d = [b]; for (let i = 1; i < 5; i++) d.push(d[i - 1] + i); aciklama = 'Aradaki fark her seferinde bir artıyor: +1, +2, +3, +4.'; }
    else if (tur === 'ikikat') { const b = sec([1, 2, 3]); d = [b, b * 2, b * 4, b * 8, b * 16]; aciklama = 'Her sayı bir öncekinin iki katı.'; }
    else { const b = rastgele(2, 6); d = [b, b + 3, b + 2, b + 5, b + 4]; aciklama = 'Sırayla 3 ekleniyor, 1 çıkarılıyor.'; }
    cevap = d[4];
    gorsel = `<div class="sayi-dizi">${d.map((x, i) => `<span${i === 4 ? ' class="bos"' : ''}>${i === 4 ? '?' : x}</span>`).join('')}</div>`;
    soru = 'Sayılar bir kurala göre sıralanmış. Soru işaretinin yerine hangi sayı gelir?';
  } else if (tip === 'karsilastir') {
    const [m1, m2] = farkliSec(MEYVE, 2);
    const a = rastgele(3, 8), b = rastgele(3, 8);
    if (a === b) return null;
    const yer = (m, n) => `<div class="meyve-kutu">${Array(n).fill(m).join(' ')}</div>`;
    gorsel = `<div class="iki-kutu">${yer(m1, a)}${yer(m2, b)}</div>`;
    soru = `Birinci kutuda ${m1}, ikinci kutuda ${m2} var. Hangisinden kaç tane daha fazla var?`;
    cevap = Math.abs(a - b);
    aciklama = `${Math.max(a, b)} − ${Math.min(a, b)} = ${cevap}.`;
  } else if (tip === 'denklem') {
    const [m1, m2] = farkliSec(MEYVE, 2);
    const x = rastgele(2, 6), y = rastgele(1, 7);
    gorsel = `<div class="denklem"><div>${m1} + ${m1} = ${2 * x}</div><div>${m1} + ${m2} = ${x + y}</div><div>${m2} = ?</div></div>`;
    soru = 'Aynı meyveler aynı sayıyı gösteriyor. Soru işaretinin yerine hangi sayı gelir?';
    cevap = y;
    aciklama = `İki ${m1} ${2 * x} ediyorsa bir ${m1} ${x} eder. ${x} + ? = ${x + y} olduğundan ${m2} = ${y}.`;
  } else if (tip === 'denklem3') {
    const [m1, m2, m3] = farkliSec(MEYVE, 3);
    const x = rastgele(2, 5), y = rastgele(1, 6), z = rastgele(1, 6);
    gorsel = `<div class="denklem"><div>${m1} + ${m1} + ${m1} = ${3 * x}</div><div>${m1} + ${m2} = ${x + y}</div><div>${m2} + ${m3} = ${y + z}</div><div>${m3} = ?</div></div>`;
    soru = 'Aynı meyveler aynı sayıyı gösteriyor. Soru işaretinin yerine hangi sayı gelir?';
    cevap = z;
    aciklama = `Üç ${m1} ${3 * x} ise bir ${m1} ${x}. Buradan ${m2} = ${y}, ${m3} = ${z}.`;
  } else {
    const [m1, m2, m3] = farkliSec(MEYVE, 3);
    const a = rastgele(2, 3), b = rastgele(2, 3);
    gorsel = `<div class="denklem"><div>⚖️ 1 ${m1} = ${a} ${m2}</div><div>⚖️ 1 ${m2} = ${b} ${m3}</div><div>1 ${m1} = ? ${m3}</div></div>`;
    soru = `Terazi dengede. Bir ${m1} kaç ${m3} eder?`;
    cevap = a * b;
    aciklama = `Bir ${m1} ${a} tane ${m2} eder; her ${m2} ${b} ${m3} ettiği için ${a} × ${b} = ${cevap}.`;
  }
  const cel = karistir([cevap + 1, cevap - 1, cevap + 2, cevap - 2, cevap + 10, cevap * 2]).filter((v) => v >= 0);
  const hazir = secenekHazirla(cevap, cel, String);
  if (!hazir) return null;
  return { soru, gorsel, secenekler: hazir.secenekler.map(String), duzen: 'metin', dogru: hazir.dogru, aciklama };
}

// ---------------- 13. Hafıza ----------------
const RESIMLER = ['🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🐸', '🐵', '🦁', '🐮', '🐷', '🐔', '🐧', '🐢', '🐟', '🦋', '🌻', '🍎', '⚽', '🚗', '✈️', '🎈', '⭐', '🌙', '☂️', '🎸', '📚', '🔑', '⏰', '🏠'];
function hafiza(seviye) {
  const k = seviye === 1 ? 4 : seviye === 2 ? 5 : 7;
  const sure = seviye === 1 ? 6 : seviye === 2 ? 7 : 8;
  const gosterilen = farkliSec(RESIMLER, k);
  const diger = RESIMLER.filter((r) => !gosterilen.includes(r));
  const tip = seviye === 3 ? sec(['yer', 'yok', 'var']) : sec(['yok', 'var']);
  if (tip === 'yer') {
    const yerler = farkliSec([0, 1, 2, 3, 4, 5, 6, 7, 8], k);
    const izgara = Array(9).fill('');
    gosterilen.forEach((r, i) => { izgara[yerler[i]] = r; });
    const hedefI = rastgele(0, k - 1);
    const dogruYer = yerler[hedefI];
    const cel = farkliSec([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => x !== dogruYer), 3);
    const liste = karistir([dogruYer, ...cel]);
    const mini = (y) => `<div class="mini-izgara">${Array.from({ length: 9 }, (_, i) => `<span${i === y ? ' class="isaret"' : ''}></span>`).join('')}</div>`;
    return {
      soru: `${gosterilen[hedefI]} hangi kutudaydı?`,
      ezber: { html: `<div class="ezber-izgara">${izgara.map((r) => `<span>${r}</span>`).join('')}</div>`, sure, metin: 'Resimlere ve yerlerine iyi bak, birazdan saklanacaklar!' },
      gorsel: `<div class="buyuk-emoji">${gosterilen[hedefI]}</div>`,
      secenekler: liste.map(mini), duzen: 'svg', dogru: liste.indexOf(dogruYer),
      aciklama: 'Resimleri ezberlerken yerlerini bir hikâyeye bağla: “köpek sol üstte uyuyor” gibi.',
    };
  }
  let dogruR, cel;
  if (tip === 'yok') { dogruR = sec(diger); cel = farkliSec(gosterilen, 3); }
  else { dogruR = sec(gosterilen); cel = farkliSec(diger, 3); }
  const liste = karistir([dogruR, ...cel]);
  return {
    soru: tip === 'yok' ? 'Hangisini görmedin?' : 'Hangisini gördün?',
    ezber: { html: `<div class="ezber-sira">${gosterilen.map((r) => `<span>${r}</span>`).join('')}</div>`, sure, metin: 'Bu resimleri aklında tut!' },
    gorsel: '', secenekler: liste.map((r) => `<span class="emoji-secenek">${r}</span>`), duzen: 'svg', dogru: liste.indexOf(dogruR),
    aciklama: `Gösterilen resimler: ${gosterilen.join(' ')}. Ezberlerken isimlerini içinden söylemek aklında tutmanı kolaylaştırır.`,
  };
}

// ---------------- 14. Dikkat ----------------
function dikkat(seviye) {
  if (Math.random() < 0.5) {
    // Farklı olana dokun (ızgara)
    const n = seviye === 1 ? 4 : seviye === 2 ? 5 : 6;
    const s = sec(seviye === 1 ? [...YONLU_SEKILLER, 'bayrak', 'L'] : [...YONLU_SEKILLER, ...KIRAL_SEKILLER]);
    const r = sec(ANA_RENKLER);
    const a = sec([0, 90]);
    const fark = seviye === 1 ? { a: (a + 180) % 360 } : seviye === 2 ? { a: (a + 90) % 360 } : { a: (a + 45) % 360 };
    const tekIndeks = rastgele(0, n * n - 1);
    const hucreler = Array.from({ length: n * n }, (_, i) => tekFigur(i === tekIndeks ? { s, r, d: 'dolu', b: 0.8, n: 1, ...fark } : { s, r, d: 'dolu', a, b: 0.8, n: 1 }));
    return {
      soru: 'Diğerlerinden farklı olan şekli bul ve ona dokun.',
      gorsel: '', secenekler: hucreler, duzen: 'izgara', sutun: n, dogru: tekIndeks,
      aciklama: 'Satır satır, soldan sağa tarayarak bak. Gözünü bir satırda bitirmeden diğerine geçme.',
    };
  }
  // Belirli şekli say
  const hedef = { s: sec(DUZ_SEKILLER), r: sec(ANA_RENKLER) };
  const adet = rastgele(seviye + 3, seviye + 6);
  const toplam = seviye === 1 ? 12 : seviye === 2 ? 16 : 22;
  const parcalar = [];
  for (let i = 0; i < adet; i++) parcalar.push({ ...hedef, d: 'dolu', b: 1, n: 1, a: 0 });
  while (parcalar.length < toplam) {
    const p = { s: sec(DUZ_SEKILLER), r: sec(ANA_RENKLER), d: 'dolu', b: 1, n: 1, a: 0 };
    if (seviye === 1 && p.s === hedef.s) continue;
    if (p.s === hedef.s && p.r === hedef.r) continue;
    parcalar.push(p);
  }
  const sutun = 6, satir = Math.ceil(toplam / sutun);
  const g = karistir(parcalar).map((p, i) => sekilSVG(p, 30 + (i % sutun) * 58 + rastgele(-6, 6), 30 + Math.floor(i / sutun) * 58 + rastgele(-6, 6), 0.55, '@@DESEN@@')).join('');
  const cel = karistir([adet + 1, adet - 1, adet + 2, adet - 2, toplam - adet]).filter((v) => v > 0);
  const hazir = secenekHazirla(adet, cel, String);
  if (!hazir) return null;
  return {
    soru: seviye === 1 ? `Resimde kaç tane ${SEKIL_ADI[hedef.s]} var?` : `Resimde kaç tane ${RENK_ADI[hedef.r]} ${SEKIL_ADI[hedef.s]} var?`,
    gorsel: svgKap(sutun * 58 + 4, satir * 58 + 4, g, 'genis-gorsel'),
    secenekler: hazir.secenekler.map(String), duzen: 'metin', dogru: hazir.dogru,
    aciklama: 'Sayarken parmağınla satır satır ilerle; saydıklarını iki kez sayma, atladığın kalmasın.',
  };
}

// ---------------- Kayıt ----------------
import { renkKelime, golge, iliski } from './kitap-turleri.js';

export const TURLER = {
  analoji: { ad: 'Şekil Analojisi', simge: '🔁', kategori: 'gorsel', uret: analoji, ipucu: 'Önce ilk iki şekil arasında neyin değiştiğini bul: renk mi, yön mü, sayı mı, boyut mu?' },
  oruntu: { ad: 'Örüntü', simge: '🔢', kategori: 'gorsel', uret: oruntu, ipucu: 'Diziyi yüksek sesle oku: “kırmızı, mavi, kırmızı, mavi…” Tekrar eden parçayı bul.' },
  matris: { ad: 'Matris (Tablo)', simge: '🧩', kategori: 'gorsel', uret: matris, ipucu: 'Önce satırlara, sonra sütunlara bak. Her satırda hangi şekiller, hangi renkler var?' },
  farkli: { ad: 'Farklı Olanı Bul', simge: '🔍', kategori: 'gorsel', uret: farkli, ipucu: 'Dördünün ortak özelliğini bul; o özelliğe uymayan farklıdır.' },
  ayna: { ad: 'Ayna Görüntüsü', simge: '🪞', kategori: 'gorsel', uret: ayna, ipucu: 'Yandaki aynada sağ ve sol yer değiştirir, alt ve üst aynı kalır.' },
  dondurme: { ad: 'Döndürme', simge: '🔄', kategori: 'gorsel', uret: dondurme, ipucu: 'Kâğıdı elinde çeviriyormuş gibi düşün. Ters çevirmek (ayna) döndürmek değildir.' },
  kup: { ad: 'Küp Sayma', simge: '🧊', kategori: 'gorsel', uret: kup, ipucu: 'Her kuleyi ayrı ayrı say, sonra topla. Arkadaki kulelerin altındaki küpleri unutma.' },
  sekilsay: { ad: 'Şekil Sayma', simge: '🔺', kategori: 'gorsel', uret: sekilSay, ipucu: 'Önce küçük parçaları, sonra birleşince oluşan büyükleri say.' },
  katlama: { ad: 'Kâğıt Katlama', simge: '📄', kategori: 'gorsel', uret: katlama, ipucu: 'Katlanan kâğıtta delik iki kattan geçer; açınca katlama çizgisinin iki yanında birer delik olur.' },
  parca: { ad: 'Eksik Parça', simge: '🧱', kategori: 'gorsel', uret: parca, ipucu: 'Boşluğun çevresindeki renklere bak; desen nasıl devam ediyor?' },
  aynisi: { ad: 'Aynısını Bul', simge: '👀', kategori: 'dikkat', uret: aynisi, ipucu: 'Her şekli tek tek karşılaştır: şekli, rengi, yönü ve sırası.' },
  sayisal: { ad: 'Sayısal Akıl', simge: '➕', kategori: 'sayisal', uret: sayisal, ipucu: 'Sayılar arasındaki farkı bul. Meyve sorularında önce tek bilinmeyenli satırdan başla.' },
  sozel: { ad: 'Sözel Akıl', simge: '💬', kategori: 'sozel', uret: sozelSoru, ipucu: 'Kelimeler arasındaki ilişkiyi bir cümleyle söyle: “Kuş uçar, balık…”' },
  hafiza: { ad: 'Hafıza', simge: '🧠', kategori: 'dikkat', uret: hafiza, ipucu: 'Resimlerin adlarını içinden söyle ve küçük bir hikâye kur.' },
  dikkat: { ad: 'Dikkat', simge: '🎯', kategori: 'dikkat', uret: dikkat, ipucu: 'Satır satır, soldan sağa tara. Acele etme ama durma.' },
  golge: { ad: 'Gölge Bulma', simge: '🌑', kategori: 'gorsel', uret: golge, ipucu: 'Gölgede renk yoktur. Kafa, kuyruk, bacak ve kanat gibi dış çizgilere bak.' },
  iliski: { ad: 'Resimli İlişki', simge: '🔗', kategori: 'sozel', uret: iliski, ipucu: 'İlk iki resmi bir cümleyle bağla: “Tavşan havuç yer.” Aynı cümleyi ikinci resme uygula.' },
  renkKelime: { ad: 'Renk–Kelime', simge: '🌈', kategori: 'dikkat', uret: renkKelime, ipucu: 'Kelimeyi okumaya değil rengine bakmaya çalış. Her kartta yazıyı ve rengi karşılaştır.' },
};
export const KATEGORILER = {
  gorsel: { ad: 'Görsel Akıl Yürütme', renk: '#5e35b1' },
  sayisal: { ad: 'Sayısal Akıl Yürütme', renk: '#00897b' },
  sozel: { ad: 'Sözel Akıl Yürütme', renk: '#e65100' },
  dikkat: { ad: 'Dikkat ve Hafıza', renk: '#c2185b' },
};

export function soruUret(tur, seviye) {
  const t = TURLER[tur];
  for (let deneme = 0; deneme < 60; deneme++) {
    try {
      const s = t.uret(seviye);
      if (s) return { tur, seviye, ...s };
    } catch (e) {
      if (deneme === 59) throw e;
    }
  }
  throw new Error(`Soru üretilemedi: ${tur}`);
}
