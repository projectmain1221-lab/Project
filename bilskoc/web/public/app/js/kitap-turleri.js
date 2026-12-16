// Bilskoç — BİLSEM tarama sınavında görülen üç soru biçimi (özgün sorularla):
// renk–kelime (Stroop), gölge bulma ve resimli ilişkilendirme.
import { sec, karistir, farkliSec, rastgele, secenekHazirla } from './yardimci.js';

// ---------------- Renk – Kelime ----------------
const STROOP = {
  kirmizi: ['Kırmızı', '#e53935', '#fff'], mavi: ['Mavi', '#1e66d0', '#fff'], yesil: ['Yeşil', '#2e9e44', '#fff'],
  sari: ['Sarı', '#ffd600', '#222'], mor: ['Mor', '#7b3fb0', '#fff'], turuncu: ['Turuncu', '#fb8c00', '#fff'],
  pembe: ['Pembe', '#f06292', '#fff'], kahverengi: ['Kahverengi', '#795548', '#fff'], gri: ['Gri', '#8d9399', '#fff'],
  siyah: ['Siyah', '#263238', '#fff'], beyaz: ['Beyaz', '#ffffff', '#222'],
};
// Birbirine çok yakın görünen renkler aynı soruda karşı karşıya gelmesin
const YAKIN = [['kirmizi', 'pembe'], ['turuncu', 'sari'], ['turuncu', 'kahverengi'], ['siyah', 'gri'], ['mor', 'mavi'], ['beyaz', 'gri']];
const yakinMi = (a, b) => YAKIN.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
const kart = (yazi, zemin, boyut = yazi.length > 7 ? 17 : 22) => {
  const [, arka, on] = STROOP[zemin];
  return `<span class="renk-kart" style="background:${arka};color:${on};font-size:${boyut}px">${yazi}</span>`;
};

function renkKelime(seviye) {
  const adlar = Object.keys(STROOP);
  if (seviye === 1 || (seviye === 2 && Math.random() < 0.3)) {
    // Kelimenin anlamına değil, yazının rengine bak
    const yazi = sec(adlar.filter((a) => a !== 'beyaz'));
    const boya = sec(adlar.filter((a) => a !== yazi && a !== 'beyaz' && !yakinMi(a, yazi)));
    const [, renk] = STROOP[boya];
    const cel = farkliSec(adlar.filter((a) => a !== boya && a !== yazi && a !== 'beyaz'), 2);
    const liste = karistir([boya, yazi, ...cel]);
    return {
      soru: 'Bu kelime hangi renkle yazılmış? Kelimeyi okuma, rengine bak!',
      gorsel: `<div class="stroop-kelime" style="color:${renk}">${STROOP[yazi][0].toLocaleUpperCase('tr')}</div>`,
      secenekler: liste.map((a) => STROOP[a][0]), duzen: 'metin', dogru: liste.indexOf(boya),
      aciklama: `Kelime “${STROOP[yazi][0]}” diyor ama ${STROOP[boya][0].toLocaleLowerCase('tr')} renkle yazılmış. Gözümüz önce okumak ister; dikkatle rengi seçmeliyiz.`,
    };
  }
  // Hangi kartta yazı ile zemin rengi uyuşmuyor?
  const dortRenk = farkliSec(adlar, 4);
  const hataliI = rastgele(0, 3);
  const yanlisAd = sec(adlar.filter((a) => !dortRenk.includes(a) && !yakinMi(a, dortRenk[hataliI])));
  const ters = seviye === 3; // 3. seviyede soru tersine döner: doğru yazılmış tek kartı bul
  const kartlar = dortRenk.map((zemin, i) => {
    if (ters) return i === hataliI ? kart(STROOP[zemin][0], zemin) : kart(STROOP[sec(adlar.filter((a) => a !== zemin && !yakinMi(a, zemin)))][0], zemin);
    return kart(i === hataliI ? STROOP[yanlisAd][0] : STROOP[zemin][0], zemin);
  });
  return {
    soru: ters ? 'Hangi kartta yazı, kartın rengiyle aynı?' : 'Hangi kartın rengi yanlış yazılmış?',
    gorsel: '', secenekler: kartlar, duzen: 'svg', dogru: hataliI,
    aciklama: ters
      ? `Yalnızca ${STROOP[dortRenk[hataliI]][0].toLocaleLowerCase('tr')} kartın üzerinde kendi rengi yazıyor.`
      : `${STROOP[dortRenk[hataliI]][0]} kartın üzerinde “${STROOP[yanlisAd][0]}” yazıyor. Her kartta yazıyı ve rengi tek tek karşılaştır.`,
  };
}

// ---------------- Gölge bulma ----------------
// Benzer biçimli canlı/nesneler aynı grupta: çeldiriciler bu yüzden zorlayıcıdır.
const GOLGE_GRUPLARI = [
  [['🐓', 'horoz'], ['🦆', 'ördek'], ['🐦', 'kuş'], ['🦢', 'kuğu'], ['🦉', 'baykuş'], ['🐧', 'penguen'], ['🦩', 'flamingo'], ['🦃', 'hindi']],
  [['🐕', 'köpek'], ['🐈', 'kedi'], ['🐎', 'at'], ['🐄', 'inek'], ['🐖', 'domuz'], ['🐑', 'koyun'], ['🐐', 'keçi'], ['🦌', 'geyik'], ['🐪', 'deve']],
  [['🐟', 'balık'], ['🐬', 'yunus'], ['🐳', 'balina'], ['🦈', 'köpek balığı'], ['🐙', 'ahtapot'], ['🦀', 'yengeç'], ['🐢', 'kaplumbağa']],
  [['🍎', 'elma'], ['🍐', 'armut'], ['🍊', 'portakal'], ['🍋', 'limon'], ['🍌', 'muz'], ['🍓', 'çilek'], ['🍇', 'üzüm'], ['🍒', 'kiraz']],
  [['🚗', 'araba'], ['🚌', 'otobüs'], ['🚚', 'kamyon'], ['🚜', 'traktör'], ['🚲', 'bisiklet'], ['🛵', 'motosiklet'], ['🚂', 'tren']],
  [['🦋', 'kelebek'], ['🐝', 'arı'], ['🐞', 'uğur böceği'], ['🐜', 'karınca'], ['🕷️', 'örümcek'], ['🐌', 'salyangoz']],
];

function golge(seviye) {
  const grup = sec(GOLGE_GRUPLARI);
  const [hedef, hedefAd] = sec(grup);
  // 1. seviye: çeldiriciler başka gruplardan (kolay); üst seviyede aynı gruptan (benzer biçimli)
  const havuz = seviye === 1
    ? GOLGE_GRUPLARI.filter((g) => g !== grup).flat()
    : grup.filter(([e]) => e !== hedef);
  const cel = farkliSec(havuz, 3).map(([e]) => e);
  const hazir = secenekHazirla(hedef, cel, String);
  if (!hazir) return null;
  // 3. seviyede gölgeler yana yatık: tanımak zorlaşır
  const egik = seviye === 3;
  return {
    soru: 'Resimdekinin gölgesi hangisi?',
    gorsel: `<div class="buyuk-emoji">${hedef}</div>`,
    secenekler: hazir.secenekler.map((e) => `<span class="emoji-secenek golge"${egik ? ` style="transform:rotate(${sec([-18, 18])}deg)"` : ''}>${e}</span>`),
    duzen: 'svg', dogru: hazir.dogru,
    aciklama: `Doğru gölge ${hedefAd} şeklindedir. Gölgede renk görünmez; kafa, kuyruk, bacak gibi dış çizgilere bakmalıyız.`,
  };
}

// ---------------- Resimli ilişkilendirme ----------------
// Her grupta aynı ilişkiyle bağlı çiftler var: [önce, sonra]
const ILISKILER = [
  { ad: 'Hayvanı en sevdiği yiyecekle eşleştiriyoruz.', ciftler: [[['🐰', 'tavşan'], ['🥕', 'havuç']], [['🐒', 'maymun'], ['🍌', 'muz']], [['🐝', 'arı'], ['🌸', 'çiçek']], [['🐱', 'kedi'], ['🐟', 'balık']], [['🐼', 'panda'], ['🎋', 'bambu']], [['🐿️', 'sincap'], ['🌰', 'fındık']]] },
  { ad: 'Hayvanı bize verdiği şeyle eşleştiriyoruz.', ciftler: [[['🐄', 'inek'], ['🥛', 'süt']], [['🐔', 'tavuk'], ['🥚', 'yumurta']], [['🐝', 'arı'], ['🍯', 'bal']], [['🐑', 'koyun'], ['🧶', 'yün']]] },
  { ad: 'Taşıtı gittiği yerle eşleştiriyoruz.', ciftler: [[['✈️', 'uçak'], ['☁️', 'gökyüzü']], [['🚢', 'gemi'], ['🌊', 'deniz']], [['🚂', 'tren'], ['🛤️', 'ray']], [['🚀', 'roket'], ['🌙', 'Ay']]] },
  { ad: 'Meslek sahibini kullandığı araçla eşleştiriyoruz.', ciftler: [[['👨‍🍳', 'aşçı'], ['🍳', 'tava']], [['👨‍🚒', 'itfaiyeci'], ['🧯', 'yangın söndürücü']], [['👨‍⚕️', 'doktor'], ['💉', 'şırınga']], [['👨‍🎨', 'ressam'], ['🎨', 'boya paleti']], [['👨‍🌾', 'çiftçi'], ['🚜', 'traktör']], [['👮', 'polis'], ['🚓', 'polis arabası']]] },
  { ad: 'Hava durumunu onunla ilgili şeyle eşleştiriyoruz.', ciftler: [[['🌧️', 'yağmur'], ['☂️', 'şemsiye']], [['☀️', 'güneş'], ['🕶️', 'güneş gözlüğü']], [['❄️', 'kar'], ['⛄', 'kardan adam']]] },
  { ad: 'Birlikte kullanılan eşyaları eşleştiriyoruz.', ciftler: [[['🔑', 'anahtar'], ['🔒', 'kilit']], [['✏️', 'kalem'], ['📒', 'defter']], [['🧦', 'çorap'], ['👟', 'ayakkabı']], [['🍽️', 'tabak'], ['🍴', 'çatal bıçak']]] },
];
// x ile herhangi bir grupta eşleşen her şey (çeldirici olamaz)
const ilgililer = (x) => ILISKILER.flatMap((g) => g.ciftler.filter(([p]) => p[0] === x).map(([, y]) => y[0]));

function iliski(seviye) {
  const grup = sec(ILISKILER.filter((g) => g.ciftler.length >= 3));
  const [[a, aAd], [b, bAd]] = sec(grup.ciftler);
  const digerSonlar = grup.ciftler.filter(([x]) => x[0] !== a).map(([, y]) => y[0]);
  const yabanciTum = ILISKILER.filter((g) => g !== grup).flatMap((g) => g.ciftler.map(([, y]) => y[0]));
  if (seviye === 1) {
    const yabanci = yabanciTum.filter((y) => !ilgililer(a).includes(y));
    // Basit eşleştirme: hangisi bununla ilgili?
    const hazir = secenekHazirla(b, karistir(yabanci), String);
    if (!hazir) return null;
    return {
      soru: 'Hangisi bu resimle ilgilidir?',
      gorsel: `<div class="buyuk-emoji">${a}</div>`,
      secenekler: hazir.secenekler.map((e) => `<span class="emoji-secenek">${e}</span>`), duzen: 'svg', dogru: hazir.dogru,
      aciklama: `${buyukHarf(aAd)} ile ${bAd} birlikte düşünülür. ${grup.ad}`,
    };
  }
  // Analoji: A → B ise C → ?
  const ornekler = grup.ciftler.filter(([x]) => x[0] !== a);
  const [[c, cAd], [d, dAd]] = sec(ornekler);
  const yabanci = yabanciTum.filter((y) => !ilgililer(c).includes(y));
  const cel = karistir([...digerSonlar.filter((y) => y !== d && !ilgililer(c).includes(y)), b, ...(seviye === 3 ? [] : farkliSec(yabanci, 2))]);
  const hazir = secenekHazirla(d, cel, String);
  if (!hazir) return null;
  return {
    soru: 'Birinci satırdaki ilişkiye göre soru işaretinin yerine hangisi gelmeli?',
    gorsel: `<div class="iliski-tablo"><span>${a}</span><b>→</b><span>${b}</span><span>${c}</span><b>→</b><span class="soru-isareti">?</span></div>`,
    secenekler: hazir.secenekler.map((e) => `<span class="emoji-secenek">${e}</span>`), duzen: 'svg', dogru: hazir.dogru,
    aciklama: `${buyukHarf(aAd)} → ${bAd} ise ${cAd} → ${dAd}. ${grup.ad}`,
  };
}

const buyukHarf = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

export { renkKelime, golge, iliski };
