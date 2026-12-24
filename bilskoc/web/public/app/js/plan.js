// Bilskoç — sınava kadar günlük çalışma planı
import { yukle } from './depo.js';
import { bugunAnahtari, tarihEkle, gunFarki, gunNo } from './tarih.js';
import { zayifTurler } from './koc.js';
import { gununResimGorevi } from './resim-veri.js';

const GORSEL = ['analoji', 'oruntu', 'matris', 'farkli', 'ayna', 'dondurme', 'kup', 'sekilsay', 'katlama', 'parca'];
// Her gün iki görsel tür odakta; 5 günde bütün görsel türler dönmüş olur
const ODAK_CIFTLERI = [
  ['analoji', 'oruntu'], ['matris', 'ayna'], ['dondurme', 'kup'], ['katlama', 'parca'], ['sekilsay', 'farkli'],
  ['matris', 'analoji'], ['oruntu', 'dondurme'], ['katlama', 'ayna'], ['parca', 'kup'], ['golge', 'matris'], ['iliski', 'analoji'],
];

import { ETKINLIKLER } from './etkinlik-liste.js';
import { bekleyenler } from './tekrar.js';

export { bugunAnahtari, tarihEkle, gunFarki, guzelTarih, GUN_ADLARI, AY_ADLARI, tarihNesnesi } from './tarih.js';

function odakCifti(tarih) {
  const n = gunNo(tarih);
  return ODAK_CIFTLERI[((n % ODAK_CIFTLERI.length) + ODAK_CIFTLERI.length) % ODAK_CIFTLERI.length];
}

// Bir günün planı. tarih: 'YYYY-AA-GG'
export function gunPlani(tarih = bugunAnahtari()) {
  const v = yukle();
  const sinav = v.profil.sinavTarihi;
  const kalan = gunFarki(tarih, sinav);
  const resimVar = v.profil.alanlar.includes('resim');
  const odak = odakCifti(tarih);
  const resim = gununResimGorevi(tarih);
  const g = [];
  let evre, baslik, not;

  const isinma = { id: 'isinma', ad: 'Isınma', simge: '🌤️', acik: '5 karışık soru · 5 dk', tip: 'test', ayar: { adet: 5, havuz: 'hepsi' } };
  const odakGorev = (adet) => ({
    id: 'odak', ad: 'Genel Yetenek', simge: '🧩', acik: `${adet} görsel soru · odak: ${odak.map(adlandir).join(', ')}`, tip: 'test',
    ayar: { adet, havuz: [...odak, ...odak, ...zayifTurler(2, GORSEL)] },
  });
  const hafiza = { id: 'hafiza', ad: 'Dikkat ve Hafıza', simge: '🧠', acik: '6 soru · 5 dk', tip: 'test', ayar: { adet: 6, havuz: ['hafiza', 'dikkat', 'aynisi'] } };
  const sozsay = { id: 'sozsay', ad: 'Sayılar ve Kelimeler', simge: '🔤', acik: '6 soru · 5 dk', tip: 'test', ayar: { adet: 6, havuz: ['sayisal', 'sozel', 'sayisal'] } };
  const resimGorev = (dk) => ({ id: 'resim', ad: 'Resim Atölyesi', simge: '🎨', acik: `${resim.baslik} · ${dk} dk`, tip: 'resim', ayar: { ...resim, dakika: dk } });
  const deneme = (adet) => ({ id: 'deneme', ad: 'Deneme Sınavı', simge: '📝', acik: `${adet} soru · süreli · sınav gibi`, tip: 'deneme', ayar: { adet } });
  const oyunE = ETKINLIKLER[((gunNo(tarih) % ETKINLIKLER.length) + ETKINLIKLER.length) % ETKINLIKLER.length];
  const oyun = { id: 'oyun', ad: 'Günün Zekâ Oyunu', simge: '🎲', acik: `${oyunE.ad} · ${oyunE.beceri}`, tip: 'oyun', ayar: { id: oyunE.id } };
  const bekleyen = bekleyenler(tarih).length;
  const tekrar = { id: 'tekrar', ad: 'Hata Defteri Tekrarı', simge: '🔁', acik: `${Math.min(bekleyen, 12)} soru · daha önce yanlış yaptığın sorular`, tip: 'tekrar', ayar: { adet: Math.min(bekleyen, 12) } };
  const tekrarEkle = () => { if (bekleyen > 0 && tarih === bugunAnahtari()) g.push(tekrar); };
  const sozlu = { id: 'sozlu', ad: 'Sözlü Soru Provası', simge: '🗣️', acik: 'Bir soruya sesli cevap ver', tip: 'sozlu' };
  const resimProva = { id: 'resimProva', ad: 'Resim Provası', simge: '🎓', acik: '35 dk · sınav gibi, sonunda fotoğraf', tip: 'resimProva' };
  const zayif = { id: 'zayif', ad: 'Zayıf Noktalar', simge: '💪', acik: '10 soru · en çok zorlandığın türler', tip: 'test', ayar: { adet: 10, havuz: zayifTurler(3) } };

  if (kalan > 7) {
    evre = 'yogun';
    baslik = 'Yoğun çalışma dönemi';
    g.push(isinma);
    tekrarEkle();
    g.push(odakGorev(10), hafiza);
    if (resimVar) g.push(resimGorev(20));
    g.push(sozsay, oyun);
    not = 'Görevleri arka arkaya yapmak zorunda değilsin. İki görev arasında 5 dakika mola ver, su iç, hareket et.';
  } else if (kalan >= 2) {
    evre = 'son-hafta';
    baslik = 'Son hafta: deneme ve tekrar';
    if (kalan % 2 === 1) {
      g.push(deneme(30));
      if (resimVar) g.push(resimGorev(15));
      g.push(zayif);
      tekrarEkle();
      not = 'Deneme sınavında gerçek sınav gibi sessiz bir yerde, kulaklıkla otur. Bitince sonuçlarına birlikte bakalım.';
    } else {
      g.push(isinma);
      tekrarEkle();
      g.push(zayif, hafiza);
      if (resimVar) g.push(resimGorev(20));
      g.push(oyun);
      not = 'Bugün en çok zorlandığın türleri güçlendiriyoruz. Yorulursan mola ver.';
    }
  } else if (kalan === 1) {
    evre = 'son-gun';
    baslik = 'Yarın sınav! Bugün hafif';
    g.push({ ...isinma, acik: '8 kolay soru · kendine güvenini tazele', ayar: { adet: 8, havuz: 'hepsi', kolay: true } });
    if (resimVar) g.push({ ...resimGorev(15), acik: 'Serbest resim · içinden ne gelirse' });
    g.push({ id: 'bilgi', ad: 'Sınav Günü Hazırlığı', simge: '🎒', acik: 'Erken uyu, çantanı hazırla, kahvaltını yap', tip: 'bilgi' });
    not = 'Bugün yeni bir şey öğrenmeye çalışmıyoruz. Erken yat, iyi uyu. Sen hazırsın!';
  } else if (kalan === 0) {
    evre = 'sinav';
    baslik = 'Bugün sınav günü! 🎉';
    g.push({ id: 'sabah', ad: 'Sınav Sabahı', simge: '🌅', acik: 'Önce 5 kolay soru, sonra nefes ve hazırlık listesi', tip: 'sabah' });
    not = 'Bugün ders çalışma yok; sadece kısa bir ısınma. Güzel bir kahvaltı yap, soruları dikkatle dinle, acele etme. Sana çok güveniyorum!';
  } else {
    evre = 'sonrasi';
    baslik = 'Bireysel değerlendirmeye hazırlık';
    g.push(odakGorev(10));
    tekrarEkle();
    if (resimVar) g.push(gunNo(tarih) % 2 ? resimProva : resimGorev(25));
    g.push(sozlu, hafiza, sozsay, oyun);
    not = 'Grup taramasından sonra sıra bireysel değerlendirmede. Resim çalışmalarına ve dikkatli düşünmeye devam! Yeni sınav tarihini Veli bölümünden girebilirsin.';
  }
  return { tarih, kalan, evre, baslik, gorevler: g, not, odak };
}

export function adlandir(t) {
  return { analoji: 'Analoji', oruntu: 'Örüntü', matris: 'Matris', farkli: 'Farklı olan', ayna: 'Ayna', dondurme: 'Döndürme', kup: 'Küp', sekilsay: 'Şekil sayma', katlama: 'Kâğıt katlama', parca: 'Eksik parça' }[t] || t;
}

// Takvim: bugünden sınav gününe (ve 3 gün sonrasına) kadar
export function takvim(baslangic = bugunAnahtari()) {
  const v = yukle();
  const ilk = Object.keys(v.gunler).sort()[0] || baslangic;
  const bas = ilk < baslangic ? ilk : baslangic;
  const son = tarihEkle(v.profil.sinavTarihi, 0);
  const gunler = [];
  for (let t = bas; t <= son && gunler.length < 60; t = tarihEkle(t, 1)) gunler.push(gunPlani(t));
  return gunler;
}

export const SINAV_GUNU_IPUCLARI = [
  'Akşam erken yat; iyi uyku, en iyi hazırlıktır.',
  'Sabah güzel bir kahvaltı yap ve su iç.',
  'Kimliğini ve sınav giriş belgesini velin hazırlasın.',
  'Soruları kulaklıktan dikkatle dinle. Anlamadan cevap verme.',
  'Bilmediğin soruya takılıp kalma; en mantıklı görünen cevabı seç ve devam et.',
  'Şeklin hangi özelliği değişiyor? Renk mi, yön mü, sayı mı? Bunu kendine sor.',
  'Yorulursan derin bir nefes al: burnundan al, ağzından yavaşça ver.',
  'Sonuç ne olursa olsun, çalıştığın her gün sana bir şey kattı. Seninle gurur duyuyoruz!',
];
