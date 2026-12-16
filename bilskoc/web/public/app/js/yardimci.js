// Bilskoç — ortak yardımcılar: rastgelelik, SVG şekilleri, ızgara figürleri

export const rastgele = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const sec = (dizi) => dizi[Math.floor(Math.random() * dizi.length)];
export function karistir(dizi) {
  const d = dizi.slice();
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
export function farkliSec(dizi, n) { return karistir(dizi).slice(0, n); }

export const RENKLER = {
  kirmizi: '#e53935', mavi: '#1e88e5', yesil: '#43a047', sari: '#fbc02d',
  mor: '#8e24aa', turuncu: '#fb8c00', siyah: '#37474f', pembe: '#ec407a',
};
export const RENK_ADI = {
  kirmizi: 'kırmızı', mavi: 'mavi', yesil: 'yeşil', sari: 'sarı',
  mor: 'mor', turuncu: 'turuncu', siyah: 'siyah', pembe: 'pembe',
};
export const ANA_RENKLER = ['kirmizi', 'mavi', 'yesil', 'sari', 'mor', 'turuncu'];

// Döndürmede farkı görünen (simetrisi az) şekiller ve tüm şekiller
export const YONLU_SEKILLER = ['ok', 'ay', 'bayrak', 'L', 'damla'];
export const DUZ_SEKILLER = ['daire', 'kare', 'ucgen', 'yildiz', 'kalp', 'altigen', 'elmas', 'arti', 'besgen'];
export const SEKIL_ADI = {
  daire: 'daire', kare: 'kare', ucgen: 'üçgen', yildiz: 'yıldız', kalp: 'kalp', altigen: 'altıgen',
  elmas: 'baklava', arti: 'artı', besgen: 'beşgen', ok: 'ok', ay: 'hilal', bayrak: 'bayrak', L: 'L', damla: 'damla', z: 'Z',
};

function yildizNoktalari(r1, r2, k = 5) {
  const p = [];
  for (let i = 0; i < k * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = -Math.PI / 2 + (i * Math.PI) / k;
    p.push(`${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`);
  }
  return p.join(' ');
}
function cokgen(k, r, bas = -Math.PI / 2) {
  const p = [];
  for (let i = 0; i < k; i++) {
    const a = bas + (i * 2 * Math.PI) / k;
    p.push(`${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`);
  }
  return p.join(' ');
}

// Şekil geometrileri: merkez (0,0), yaklaşık yarıçap 38
const GEO = {
  daire: () => ['circle', { r: 36 }],
  kare: () => ['rect', { x: -32, y: -32, width: 64, height: 64, rx: 4 }],
  ucgen: () => ['polygon', { points: '0,-38 37,30 -37,30' }],
  yildiz: () => ['polygon', { points: yildizNoktalari(40, 17) }],
  kalp: () => ['path', { d: 'M0,32 C-46,2 -30,-38 0,-16 C30,-38 46,2 0,32 Z' }],
  altigen: () => ['polygon', { points: cokgen(6, 37, 0) }],
  besgen: () => ['polygon', { points: cokgen(5, 38) }],
  elmas: () => ['polygon', { points: '0,-40 28,0 0,40 -28,0' }],
  arti: () => ['polygon', { points: '-12,-36 12,-36 12,-12 36,-12 36,12 12,12 12,36 -12,36 -12,12 -36,12 -36,-12 -12,-12' }],
  ok: () => ['polygon', { points: '-36,-11 6,-11 6,-28 38,0 6,28 6,11 -36,11' }],
  ay: () => ['path', { d: 'M6,-36 A36,36 0 1,0 6,36 A12,36 0 1,1 6,-36 Z' }],
  bayrak: () => ['path', { d: 'M-26,38 L-26,-38 L30,-24 L-18,-8 L-18,38 Z' }],
  L: () => ['polygon', { points: '-30,-38 -8,-38 -8,16 32,16 32,38 -30,38' }],
  damla: () => ['path', { d: 'M0,-40 C14,-18 32,0 32,14 A32,26 0 0,1 -32,14 C-32,0 -14,-18 0,-40 Z' }],
  z: () => ['polygon', { points: '-36,-30 12,-30 12,-6 36,-6 36,30 -12,30 -12,6 -36,6' }],
};
// Aynadaki görüntüsü kendisinin döndürülmüşü olmayan şekiller
export const KIRAL_SEKILLER = ['bayrak', 'L', 'z'];

let kimlikSayac = 0;
export function yeniKimlik(on = 'k') { kimlikSayac += 1; return `${on}${kimlikSayac}`; }

function ozellik(o) {
  return Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
}

// Tek bir şekil çiz. f = {s: şekil, r: renk, d: 'dolu'|'bos'|'cizgili', a: açı, b: ölçek}
export function sekilSVG(f, cx, cy, boyut = 1, desenKimligi = null) {
  const [etiket, ozl] = GEO[f.s]();
  const renk = RENKLER[f.r] || f.r || '#333';
  let dolgu = renk;
  let cizgi = 'none';
  let kalinlik = 0;
  if (f.d === 'bos') { dolgu = '#fff'; cizgi = renk; kalinlik = 6; }
  if (f.d === 'cizgili') { dolgu = desenKimligi ? `url(#${desenKimligi}-${f.r})` : renk; cizgi = renk; kalinlik = 5; }
  const olcek = (f.b || 1) * boyut;
  const donus = f.a || 0;
  const ayna = f.m ? ' scale(-1,1)' : '';
  return `<g transform="translate(${cx},${cy}) rotate(${donus}) scale(${olcek.toFixed(3)})${ayna}"><${etiket} ${ozellik(ozl)} fill="${dolgu}" stroke="${cizgi}" stroke-width="${kalinlik}" stroke-linejoin="round"/></g>`;
}

// Çizgili dolgu için desen tanımları
export function desenTanimlari(kimlik) {
  return '<defs>' + Object.entries(RENKLER).map(([ad, renk]) =>
    `<pattern id="${kimlik}-${ad}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fff"/><rect width="4" height="10" fill="${renk}"/></pattern>`
  ).join('') + '</defs>';
}

// Bir figürü (adet > 1 ise birden çok küçük kopya) bir hücreye çiz
export function figurSVG(f, cx, cy, hucre = 100, desenKimligi = null) {
  const n = f.n || 1;
  if (n === 1) return sekilSVG(f, cx, cy, hucre / 100, desenKimligi);
  const yer = {
    2: [[-1, 0], [1, 0]],
    3: [[-1, 0.9], [1, 0.9], [0, -0.9]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    6: [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]],
  }[n];
  const ad = hucre * (n <= 4 ? 0.24 : 0.28);
  const kucuk = (hucre / 100) * (n <= 2 ? 0.42 : n <= 4 ? 0.38 : 0.27);
  return yer.map(([x, y]) => sekilSVG(f, cx + x * ad, cy + y * ad, kucuk, desenKimligi)).join('');
}

export function svgKap(gen, yuk, icerik, sinif = '') {
  const k = yeniKimlik('d');
  return `<svg class="${sinif}" viewBox="0 0 ${gen} ${yuk}" xmlns="http://www.w3.org/2000/svg" data-desen="${k}">${desenTanimlari(k)}${icerik.replaceAll('@@DESEN@@', k)}</svg>`;
}

// Tek figürlük kutu (seçenekler için)
export function tekFigur(f) {
  return svgKap(100, 100, figurSVG(f, 50, 50, 100, '@@DESEN@@'), 'sec-svg');
}

export const figurAnahtari = (f) => JSON.stringify([f.s, f.r, f.d || 'dolu', ((f.a || 0) % 360 + 360) % 360, f.b || 1, f.n || 1, f.m ? 1 : 0]);

// ---------- Izgara figürleri (ayna, döndürme, parça, katlama) ----------
// Izgara: satır dizisi; her hücre null ya da renk adı
export function izgaraSVG(iz, { hucre = 26, kenar = 4, cizgi = true, bosRenk = '#fff' } = {}) {
  const sat = iz.length, sut = iz[0].length;
  let s = '';
  for (let r = 0; r < sat; r++) {
    for (let c = 0; c < sut; c++) {
      const v = iz[r][c];
      const renk = v ? (RENKLER[v] || v) : bosRenk;
      s += `<rect x="${kenar + c * hucre}" y="${kenar + r * hucre}" width="${hucre}" height="${hucre}" fill="${renk}" ${cizgi ? 'stroke="#90a4ae" stroke-width="1.5"' : ''}/>`;
    }
  }
  s += `<rect x="${kenar}" y="${kenar}" width="${sut * hucre}" height="${sat * hucre}" fill="none" stroke="#37474f" stroke-width="3"/>`;
  return { icerik: s, gen: sut * hucre + kenar * 2, yuk: sat * hucre + kenar * 2 };
}
export function izgaraKutu(iz, ayar) {
  const { icerik, gen, yuk } = izgaraSVG(iz, ayar);
  return svgKap(gen, yuk, icerik, 'sec-svg');
}
export const izgaraAnahtari = (iz) => iz.map((s) => s.map((h) => h || '.').join(',')).join('|');
export const yatayAyna = (iz) => iz.map((s) => s.slice().reverse());
export const dikeyAyna = (iz) => iz.slice().reverse().map((s) => s.slice());
export function saatYonu90(iz) {
  const sat = iz.length, sut = iz[0].length;
  const y = [];
  for (let c = 0; c < sut; c++) { y.push([]); for (let r = sat - 1; r >= 0; r--) y[c].push(iz[r][c]); }
  return y;
}
export function dondur(iz, kez) { let y = iz; for (let i = 0; i < ((kez % 4) + 4) % 4; i++) y = saatYonu90(y); return y; }

// Seçenek listesi: doğru + çeldiriciler (benzersiz), karışık
export function secenekHazirla(dogru, celdiriciler, anahtar, adet = 4) {
  const gorulen = new Set([anahtar(dogru)]);
  const liste = [dogru];
  for (const c of celdiriciler) {
    if (liste.length >= adet) break;
    const k = anahtar(c);
    if (!gorulen.has(k)) { gorulen.add(k); liste.push(c); }
  }
  if (liste.length < adet) return null;
  const sira = karistir(liste.map((_, i) => i));
  return { secenekler: sira.map((i) => liste[i]), dogru: sira.indexOf(0) };
}

export const HARFLER = ['A', 'B', 'C', 'D', 'E', 'F'];
