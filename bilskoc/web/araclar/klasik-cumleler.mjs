// Bilskoç'un hiç değişmeyen ("klasik") cümlelerini toplar ve public/app/js/klasik-cumleler.js dosyasını yazar.
// Bu liste önceden seslendirilecek (ve sunucuda yalnızca aylık sınıra tabi) cümlelerdir. İçinde sayı/renk değişen
// açıklamalar da Sarah sesiyle okunur ama duyuldukları an üretilir. Yapay zekâ yanıtları hiç seslendirilmez.
// Kullanım: node araclar/klasik-cumleler.mjs   (soru metinleri değişince yeniden çalıştırın)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const js = (ad) => import(join(WEB, 'public/app/js', ad));
const { TURLER, soruUret } = await js('sorular.js');
const { sozelSoru } = await js('sozel.js');
const { cumleler, VIDEO_CUMLELERI } = await js('video-metinleri.js');
const koc = await js('koc.js');
const { SINAV_GUNU_IPUCLARI } = await js('plan.js');
const sabah = await js('sabah-metinleri.js');

const ORNEK = 400;      // her tür ve seviye için üretilecek soru
const ESIK = 0.15;      // bir cümle o türün sorularının en az %15'inde birebir aynıysa "klasik" sayılır
const puan = new Map(); // cümle → sıklık (sıralama için)
const ekle = (c, p) => { if (c && !VIDEO_CUMLELERI.has(c)) puan.set(c, Math.max(puan.get(c) || 0, p)); };

// 1) Koçun ve uygulamanın sabit konuşmaları (en sık duyulanlar, en önce)
const sabitler = [
  'Yapay zekâdan destek alıyorum.',
  ...koc.OVGU, ...koc.TESELLI, ...[3, 5, 8].map(koc.seriMesaji),
  'Bu soruyu artık öğrendin, hata defterinden çıktı!', 'Bu soruyu birkaç gün sonra bir kez daha soracağım.',
  'Bu türde biraz daha kolay sorularla pekiştirelim.', 'Bu soruyu hata defterine yazdım, yarın yeniden soracağım.',
  'Bu soruya yarın yeniden bakacağız.', 'Merhaba! Ben Bilskoç, senin BİLSEM koçunum. Önce seni tanıyayım!',
  'Muhteşem bir çalışma oldu! Bugün gerçekten çok iyiydin.',
  'Çok güzel gidiyorsun! Birkaç soruda takıldık ama hepsi öğrenmenin parçası.',
  'Güzel çalıştın! Zorlandığın soruları tekrar ederek daha da güçleneceksin.',
  'Bugün zorlu sorular vardı ama pes etmedin, bu çok önemli! Yarın daha kolay gelecek.',
  'Bugün büyük gün! Derin bir nefes al. Sen buna hazırsın!',
  'Bugünün bütün görevlerini bitirdin! Seninle gurur duyuyorum. İstersen serbest çalışabilirsin.',
  ...SINAV_GUNU_IPUCLARI,
  ...sabah.SABAH_KONUSMASI, sabah.NEFES_AL, sabah.NEFES_VER, ...sabah.SABAH_SON, sabah.SABAH_LISTE_MESAJI,
  'Harika, beynin ısındı! Şimdi devam edelim.', 'Güzel, beynin ısındı! Şimdi devam edelim.',
  'Bugün büyük gün. Önce beynimizi ısıtalım: beş kolay soru çözeceğiz. Sonra birlikte nefes alıp çantanı kontrol edeceğiz.',
  'Bütün türlerde çok iyiydin!', 'Şimdi bunlara birlikte çalışalım.',
];
for (const s of sabitler) for (const c of cumleler(s)) ekle(c, 2);

// 2) Soru metinleri ve açıklamalar: her türden çok sayıda soru üretip birebir tekrar eden cümleleri al
function topla(uret) {
  const say = new Map();
  for (let i = 0; i < ORNEK; i++) {
    const q = uret();
    const bu = new Set();
    for (const t of [q.soru, q.aciklama, q.ezber && q.ezber.metin]) if (t) for (const c of cumleler(t)) bu.add(c);
    for (const c of bu) say.set(c, (say.get(c) || 0) + 1);
  }
  for (const [c, n] of say) if (n / ORNEK >= ESIK) ekle(c, n / ORNEK);
}
for (const tur of Object.keys(TURLER)) for (const sev of [1, 2, 3]) topla(() => soruUret(tur, sev));
for (const sev of [1, 2, 3]) topla(() => sozelSoru(sev));

const liste = [...puan.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).map(([c]) => c);
const karakter = liste.reduce((a, c) => a + c.length, 0);
const sabitSayisi = liste.filter((c) => puan.get(c) === 2).length; // koçun sabit sözleri listenin başında
writeFileSync(join(WEB, 'public/app/js/klasik-cumleler.js'),
  `// Otomatik üretildi: node araclar/klasik-cumleler.mjs — elle düzenlemeyin.\n` +
  `// Bilskoç'un hiç değişmeyen cümleleri (${liste.length} cümle, ${karakter} karakter), en sık duyulandan başlayarak.\n` +
  `// Sunucu bu cümleleri yalnızca aylık sınırla seslendirir; her biri bir kez üretilip saklanır.\n` +
  `export const KLASIK_LISTE = ${JSON.stringify(liste, null, 1)};\n` +
  `export const KLASIK_CUMLELER = new Set(KLASIK_LISTE);\n` +
  `// Koçun sabit sözleri (listenin ilk ${sabitSayisi} cümlesi) önceden seslendirilir; soru metinleri duyulunca üretilir.\n` +
  `export const ONCE_HAZIRLANACAK = KLASIK_LISTE.slice(0, ${sabitSayisi});\n`);
console.log(`${liste.length} klasik cümle, ${karakter} karakter (önceden: ${sabitSayisi} cümle, ${liste.slice(0, sabitSayisi).reduce((a, c) => a + c.length, 0)} karakter) → public/app/js/klasik-cumleler.js`);
