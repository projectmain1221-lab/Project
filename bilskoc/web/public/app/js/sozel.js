// Bilskoç — sözel akıl yürütme soruları (özgün soru bankası + üreteçler)
import { sec, karistir, farkliSec, rastgele, secenekHazirla } from './yardimci.js';

// [seviye, soru, doğru, çeldiriciler, açıklama]
const BANKA = [
  // İlişki (analoji)
  [1, 'Kuş gökyüzünde uçar. Balık nerede yüzer?', 'Denizde', ['Ağaçta', 'Bulutta', 'Kumda'], 'Kuşun yaşadığı yer gökyüzü ise balığınki sudur.'],
  [1, 'Kalem yazmak için, makas ne için kullanılır?', 'Kesmek', ['Silmek', 'Boyamak', 'Ölçmek'], 'Her araç bir iş için kullanılır: makasla keseriz.'],
  [1, 'Göz görmek içindir. Kulak ne içindir?', 'Duymak', ['Koklamak', 'Tatmak', 'Yürümek'], 'Duyu organlarını ve görevlerini eşleştiriyoruz.'],
  [1, 'Kedi miyavlar, köpek ne yapar?', 'Havlar', ['Öter', 'Kükrer', 'Meler'], 'Hayvanları çıkardıkları seslerle eşleştiriyoruz.'],
  [1, 'Yaz sıcaktır. Kış nasıldır?', 'Soğuk', ['Yağmurlu', 'Uzun', 'Güneşli'], 'Zıt anlamlı kelimeler: sıcak – soğuk.'],
  [2, 'Ayakkabı ayağa giyilir. Eldiven nereye giyilir?', 'Ele', ['Başa', 'Boyna', 'Dizlere'], 'Giysileri vücudun hangi yerine giyildiğine göre eşleştiriyoruz.'],
  [2, 'Arı bal yapar. İnek ne verir?', 'Süt', ['Yumurta', 'Yün', 'Bal'], 'Hayvanları bize verdikleri ürünle eşleştiriyoruz.'],
  [2, 'Doktor hastanede çalışır. Öğretmen nerede çalışır?', 'Okulda', ['Fırında', 'Tarlada', 'Eczanede'], 'Meslekleri çalıştıkları yerle eşleştiriyoruz.'],
  [2, 'Koyunun yavrusuna kuzu denir. İneğin yavrusuna ne denir?', 'Buzağı', ['Kuzu', 'Civciv', 'Oğlak'], 'Kuzu koyunun, civciv tavuğun, oğlak keçinin, buzağı ineğin yavrusudur.'],
  [2, 'Sayfa kitabın parçasıdır. Yaprak neyin parçasıdır?', 'Ağacın', ['Taşın', 'Suyun', 'Bulutun'], 'Parça–bütün ilişkisi: yaprak ağaca aittir.'],
  [3, 'Saat zamanı ölçer. Termometre neyi ölçer?', 'Sıcaklığı', ['Uzunluğu', 'Ağırlığı', 'Hızı'], 'Ölçme araçlarını ölçtükleri şeyle eşleştiriyoruz.'],
  [3, 'Tohum ağaca dönüşür. Tırtıl neye dönüşür?', 'Kelebeğe', ['Arıya', 'Kuşa', 'Solucana'], 'Canlıların büyüyüp neye dönüştüğünü düşünüyoruz.'],
  [3, 'Pilot uçağı kullanır. Kaptan neyi kullanır?', 'Gemiyi', ['Treni', 'Bisikleti', 'Otobüsü'], 'Meslekleri kullandıkları taşıtla eşleştiriyoruz.'],
  [3, 'Un ekmeğe dönüşür. Süt neye dönüşür?', 'Peynire', ['Ekmeğe', 'Meyve suyuna', 'Bala'], 'Bir şeyin neyin hammaddesi olduğunu düşünüyoruz.'],
  // Farklı olan kelime
  [1, 'Hangisi diğerlerinden farklıdır? Elma, armut, havuç, kiraz', 'Havuç', ['Elma', 'Armut', 'Kiraz'], 'Havuç bir sebze, diğerleri meyve.'],
  [1, 'Hangisi diğerlerinden farklıdır? Kartal, serçe, penguen, balina', 'Balina', ['Kartal', 'Serçe', 'Penguen'], 'Balina bir memeli; diğerleri kuş.'],
  [1, 'Hangisi diğerlerinden farklıdır? Masa, sandalye, dolap, elma', 'Elma', ['Masa', 'Sandalye', 'Dolap'], 'Elma yiyecek, diğerleri eşya.'],
  [2, 'Hangisi diğerlerinden farklıdır? Otobüs, tren, bisiklet, uçak', 'Bisiklet', ['Otobüs', 'Tren', 'Uçak'], 'Bisiklet motorsuz, diğerleri motorlu taşıtlar.'],
  [2, 'Hangisi diğerlerinden farklıdır? Pazartesi, Cuma, Mart, Pazar', 'Mart', ['Pazartesi', 'Cuma', 'Pazar'], 'Mart bir ay adı, diğerleri gün adları.'],
  [2, 'Hangisi diğerlerinden farklıdır? Kare, üçgen, daire, küp', 'Küp', ['Kare', 'Üçgen', 'Daire'], 'Küp üç boyutlu bir cisim; diğerleri düz şekiller.'],
  [3, 'Hangisi diğerlerinden farklıdır? Gitar, keman, davul, bağlama', 'Davul', ['Gitar', 'Keman', 'Bağlama'], 'Davul vurmalı bir çalgı; diğerleri telli çalgılar.'],
  [3, 'Hangisi diğerlerinden farklıdır? Tavuk, ördek, kaz, yarasa', 'Yarasa', ['Tavuk', 'Ördek', 'Kaz'], 'Yarasa uçar ama kuş değildir; memelidir.'],
  [3, 'Hangisi diğerlerinden farklıdır? Kar, yağmur, dolu, rüzgâr', 'Rüzgâr', ['Kar', 'Yağmur', 'Dolu'], 'Kar, yağmur ve dolu gökten düşen sudur; rüzgâr ise hava akımıdır.'],
  // Zıt ve eş anlam
  [1, '“Büyük” kelimesinin zıt anlamlısı hangisidir?', 'Küçük', ['Uzun', 'Geniş', 'Ağır'], 'Zıt anlam: büyük – küçük.'],
  [1, '“Hızlı” kelimesinin zıt anlamlısı hangisidir?', 'Yavaş', ['Kısa', 'Hafif', 'Erken'], 'Zıt anlam: hızlı – yavaş.'],
  [2, '“Mutlu” kelimesine anlamca en yakın kelime hangisidir?', 'Sevinçli', ['Yorgun', 'Kızgın', 'Üzgün'], 'Eş anlam: mutlu – sevinçli.'],
  [2, '“Cesur” kelimesinin zıt anlamlısı hangisidir?', 'Korkak', ['Güçlü', 'Akıllı', 'Neşeli'], 'Zıt anlam: cesur – korkak.'],
  [3, '“Kalabalık” kelimesinin zıt anlamlısı hangisidir?', 'Tenha', ['Gürültülü', 'Büyük', 'Kapalı'], 'Az insanın olduğu yere tenha denir.'],
  [3, '“Cevap” kelimesine anlamca en yakın kelime hangisidir?', 'Yanıt', ['Soru', 'Sınav', 'Ödev'], 'Eş anlam: cevap – yanıt.'],
  // Sıralama ve olay
  [1, 'Hangisi önce olur?', 'Tohum ekmek', ['Meyve toplamak', 'Ağacın büyümesi', 'Çiçek açması'], 'Önce tohum ekilir, sonra ağaç büyür, çiçek açar, meyve verir.'],
  [2, 'Yumurta → Civciv → ? Boşluğa ne gelir?', 'Tavuk', ['Yumurta', 'Ördek', 'Yuva'], 'Civciv büyüyünce tavuk olur.'],
  [2, 'Sabah kalkınca önce ne yaparız?', 'Yüzümüzü yıkarız', ['Yatağa gireriz', 'Akşam yemeği yeriz', 'Pijama giyeriz'], 'Günlük işleri sıraya koyuyoruz.'],
  [3, 'Bir pasta yaparken en son ne yapılır?', 'Pastayı süslemek', ['Un ve yumurtayı karıştırmak', 'Fırını açmak', 'Hamuru kalıba dökmek'], 'Önce karıştırılır, pişirilir, en son süslenir.'],
  // Mantık
  [2, 'Bütün kediler hayvandır. Pamuk bir kedidir. Buna göre hangisi kesinlikle doğrudur?', 'Pamuk bir hayvandır', ['Pamuk beyazdır', 'Pamuk süt sever', 'Pamuk küçüktür'], 'Kediler hayvansa, kedi olan Pamuk da hayvandır. Diğerlerini bilmiyoruz.'],
  [3, 'Sınıftaki herkes ya kırmızı ya mavi kalem kullanıyor. Ece kırmızı kalem kullanmıyor. Ece hangi kalemi kullanıyor?', 'Mavi', ['Kırmızı', 'Yeşil', 'Bilinemez'], 'İki seçenek varsa ve biri değilse, diğeridir.'],
  [3, 'Bir sepette 3 elma var. Sepetten 3 kişi birer elma alıyor ama sepette yine 1 elma kalıyor. Bu nasıl olabilir?', 'Son kişi elmayı sepetle birlikte aldı', ['Elmalar çoğaldı', 'Bir kişi elma almadı', 'Sepette 4 elma vardı'], 'Bilmecede son kişi elmayı sepetin içinde bırakarak sepetle birlikte almış.'],
];

const ISIMLER = ['Ali', 'Ece', 'Can', 'Elif', 'Mert', 'Zeynep', 'Deniz', 'Ayşe', 'Emre', 'Defne', 'Kerem', 'Nil'];
const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

// Ayrılma eki: Can'dan, Elif'ten, Ece'den
function dan(ad) {
  const unluler = [...ad.toLocaleLowerCase('tr')].filter((h) => 'aeıioöuü'.includes(h));
  const son = unluler[unluler.length - 1];
  const kalin = 'aıou'.includes(son);
  const sert = 'fstkçşhp'.includes(ad[ad.length - 1]);
  return `${ad}'${sert ? 't' : 'd'}${kalin ? 'a' : 'e'}n`;
}

function siralama(seviye) {
  const [a, b, c] = farkliSec(ISIMLER, 3);
  const ozellik = sec([['uzun', 'En kısa', 'en uzun'], ['hızlı', 'En yavaş', 'en hızlı'], ['büyük', 'En küçük', 'en büyük']]);
  const [sifat, enAzSoru] = ozellik;
  if (seviye <= 2) {
    const soru = `${a}, ${dan(b)} daha ${sifat}. ${b}, ${dan(c)} daha ${sifat}. ${enAzSoru} kimdir?`;
    return { soru, dogru: c, cel: [a, b, 'Bilinemez'], aciklama: `Sıralama: ${a} > ${b} > ${c}. En sonda ${c} var.` };
  }
  const soru = `${a}, ${dan(b)} daha ${sifat}. ${c}, ${dan(a)} daha ${sifat}. Buna göre ${b} ile ${c} arasında daha ${sifat} olan kimdir?`;
  return { soru, dogru: c, cel: [a, b, 'Bilinemez'], aciklama: `${c} > ${a} > ${b}. ${b} ve ${c} arasında ${c} öndedir.` };
}
function gunler(seviye) {
  const i = rastgele(0, 6);
  const ileri = seviye === 1 ? 1 : seviye === 2 ? 2 : 3;
  const yon = seviye === 3 && Math.random() < 0.5 ? -1 : 1;
  const hedef = GUNLER[(i + yon * ileri + 7) % 7];
  const soru = yon > 0
    ? `Bugün ${GUNLER[i]}. ${ileri === 1 ? 'Yarın' : ileri + ' gün sonra'} hangi gün olur?`
    : `Bugün ${GUNLER[i]}. ${ileri} gün önce hangi gündü?`;
  return { soru, dogru: hedef, cel: farkliSec(GUNLER.filter((g) => g !== hedef), 5), aciklama: `Günleri sırayla say: ${GUNLER.join(', ')}.` };
}

export function sozelSoru(seviye) {
  const r = Math.random();
  let s;
  if (r < 0.2) s = siralama(seviye);
  else if (r < 0.32) s = gunler(seviye);
  else {
    const uygun = BANKA.filter((b) => b[0] === seviye);
    const [, soru, dogru, cel, aciklama] = sec(uygun.length ? uygun : BANKA);
    s = { soru, dogru, cel, aciklama };
  }
  const hazir = secenekHazirla(s.dogru, karistir(s.cel), String);
  if (!hazir) return null;
  return { soru: s.soru, gorsel: '', secenekler: hazir.secenekler, duzen: 'metin', dogru: hazir.dogru, aciklama: s.aciklama };
}
