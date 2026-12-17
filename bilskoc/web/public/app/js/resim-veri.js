// Bilskoç — resim yeteneği çalışmaları: temalar, başlangıç şekilleri, gözlem görevleri, ipuçları
import { gunNo } from './tarih.js';

export const HAYAL_TEMALARI = [
  'Denizin altında bir şehir', 'Uzayda bir gün', 'Lunaparkta eğlenen çocuklar', 'Karlı bir günde parkta oyun',
  'Hayvanat bahçesinde bir gün', 'Pazar yerinde alışveriş', 'Doğum günü partisi', 'Yağmurlu bir günde okul yolu',
  'Sihirli bir ağacın evi', 'Robotların yaşadığı şehir', 'Çiftlikte sabah', 'Ailece piknik',
  'Kamp ateşinin başında', 'Balonlarla uçan bir ev', 'Dinozorlar zamanında bir yolculuk', 'Sirkte gösteri',
  'Bayram sabahı', 'Bir masal kahramanıyla tanışma', 'Gelecekte okullar', 'Dev bir böcekle karşılaşma',
  'Okul bahçesinde teneffüs', 'Deniz kenarında kumdan kale', 'Yangını söndüren itfaiyeciler', 'Ay’a giden roket',
  'Kar topu savaşı', 'Hayalimdeki oyun parkı', 'Balon festivali', 'Yağmur ormanında macera',
  'Bir kuşun gözünden şehrim', 'Pastanede bir gün', 'Bulutların üstünde bir ülke', 'Müzede canlanan heykeller',
  'Kütüphanede kitaplardan çıkan kahramanlar', 'Kayıp yavru kediyi arayan çocuklar', 'Ağaç dikme şenliği', 'Gece yarısı oyuncakların partisi',
];

// Tamamlama görevleri: verilen şekli bir resme dönüştür
export const BASLANGIC_SEKILLERI = [
  { ad: 'Daire', svg: '<circle cx="80" cy="60" r="34" fill="none" stroke="#333" stroke-width="5"/>' },
  { ad: 'Zikzak', svg: '<polyline points="20,80 50,30 80,80 110,30 140,80" fill="none" stroke="#333" stroke-width="5" stroke-linejoin="round"/>' },
  { ad: 'Dalga', svg: '<path d="M15,60 C35,20 55,20 75,60 S115,100 145,60" fill="none" stroke="#333" stroke-width="5"/>' },
  { ad: 'Yarım daire', svg: '<path d="M40,80 A40,40 0 0,1 120,80" fill="none" stroke="#333" stroke-width="5"/>' },
  { ad: 'Helezon', svg: '<path d="M80,60 m0,0 a6,6 0 1,1 12,0 a12,12 0 1,1 -24,0 a18,18 0 1,1 36,0 a24,24 0 1,1 -48,0" fill="none" stroke="#333" stroke-width="5"/>' },
  { ad: 'İki nokta ve bir çizgi', svg: '<circle cx="50" cy="45" r="7" fill="#333"/><circle cx="110" cy="45" r="7" fill="#333"/><line x1="40" y1="85" x2="120" y2="85" stroke="#333" stroke-width="5"/>' },
  { ad: 'Üçgen', svg: '<polygon points="80,20 130,95 30,95" fill="none" stroke="#333" stroke-width="5" stroke-linejoin="round"/>' },
  { ad: 'Kıvrımlı çizgi', svg: '<path d="M20,90 C40,10 70,110 90,40 S130,20 140,70" fill="none" stroke="#333" stroke-width="5"/>' },
  { ad: 'Kare ve çizgi', svg: '<rect x="55" y="30" width="50" height="50" fill="none" stroke="#333" stroke-width="5"/><line x1="80" y1="80" x2="80" y2="110" stroke="#333" stroke-width="5"/>' },
];

export const GOZLEM_GOREVLERI = [
  'Masaya bir elma, bir bardak ve bir kitap koy. Gördüğün gibi, büyüklüklerine ve yerlerine dikkat ederek çiz.',
  'Kendi ayakkabını yere koy ve ona bakarak çiz. Bağcıklarını ve tabanındaki desenleri unutma.',
  'Pencereden dışarı bak. Gördüğün evleri, ağaçları ve gökyüzünü çiz. Uzaktakiler daha küçük görünür.',
  'Bir oyuncağını masaya koy ve iki farklı yönden bakarak iki resim çiz.',
  'Bir meyve tabağı hazırla. Meyvelerin bazıları önde, bazıları arkada olsun. Öndekileri arkadakilerin önüne çiz.',
  'Elini masaya koy ve diğer elinle dikkatlice çiz. Parmak boğumlarını ve tırnakları da ekle.',
  'Odandaki bir köşeyi çiz: bir sandalye, bir dolap ya da yatağın. Neyin önde neyin arkada olduğuna dikkat et.',
];

export const IPUCLARI = [
  'Kâğıdın tamamını kullan. Resim kâğıdın ortasında küçük kalmasın; kenarlara kadar doldur.',
  'Resmin bir hikâyesi olsun: Kim var? Ne yapıyor? Nerede? Resme bakan bunu anlayabilmeli.',
  'İnsanları ve hayvanları hareket hâlinde çiz: koşan, zıplayan, eğilen, uzanan.',
  'Ön ve arka plan oluştur: yakındakiler büyük ve aşağıda, uzaktakiler küçük ve yukarıda olsun.',
  'Ayrıntı ekle: giysilerde desen, ağaçta yapraklar, evde perde, yerde çiçekler.',
  'Gökyüzünü yalnızca üstte ince bir şerit olarak bırakma; ufka kadar boya.',
  'Boşlukları renklendir. Boyarken çizgilerin dışına taşmamaya özen göster.',
  'Kimsenin aklına gelmeyecek bir fikir ekle! Kendine özgü fikirler çok değerlidir.',
  'Çizgi film karakterlerini kopyalamak yerine kendi karakterlerini yarat.',
  'Güneşi her zaman köşeye koymak zorunda değilsin. Kendi gökyüzünü kendin tasarla.',
  'Çöp adam çizme: insanların gövdesi, kolları ve bacakları kalın olsun, giysileri olsun.',
  'Renkleri düşünerek seç: gece için koyu, neşeli bir gün için canlı renkler.',
];

export const OZ_DEGERLENDIRME = [
  { id: 'alan', metin: 'Kâğıdın tamamını kullandım' },
  { id: 'hikaye', metin: 'Resmimde bir hikâye var' },
  { id: 'hareket', metin: 'İnsanlar/hayvanlar hareket ediyor' },
  { id: 'derinlik', metin: 'Önde ve arkada olan şeyler var' },
  { id: 'ayrinti', metin: 'Bolca ayrıntı ekledim' },
  { id: 'renk', metin: 'Boşlukları renklendirdim' },
  { id: 'ozgun', metin: 'Kimsenin aklına gelmeyecek bir fikir ekledim' },
];

export const OZ_ONERI = {
  alan: 'Bir dahaki resimde kâğıdın dört köşesine de bir şeyler yerleştir. Boş alan kalmasın.',
  hikaye: 'Çizmeye başlamadan önce kendine sor: Resmimde kim var, ne yapıyor? Sonra bunu çiz.',
  hareket: 'İnsanları koşarken, uzanırken ya da bir şey taşırken çizmeyi dene. Kolları ve bacakları büküver!',
  derinlik: 'Yakındaki bir ağacı büyük ve aşağıya, uzaktaki bir dağı küçük ve yukarıya çiz.',
  ayrinti: 'Her şeye bir ayrıntı ekle: tişörte çizgi, kediye bıyık, eve baca, yola taş.',
  renk: 'Boşlukları doldur: gökyüzü, çimen, duvarlar. Boyalı resim daha canlı görünür.',
  ozgun: 'Temaya kimsenin aklına gelmeyecek bir şey ekle: uçan bir balık, şapkalı bir bulut…',
};

export function gununResimGorevi(tarih) {
  const n = gunNo(tarih);
  const tur = ['hayal', 'tamamla', 'hayal', 'gozlem', 'hayal'][((n % 5) + 5) % 5];
  const ipucu = IPUCLARI[((n % IPUCLARI.length) + IPUCLARI.length) % IPUCLARI.length];
  if (tur === 'tamamla') {
    const s = BASLANGIC_SEKILLERI[((n % BASLANGIC_SEKILLERI.length) + BASLANGIC_SEKILLERI.length) % BASLANGIC_SEKILLERI.length];
    return { tur, baslik: 'Şekli resme dönüştür', tema: `Bu ${s.ad.toLocaleLowerCase('tr')} şeklini kullanarak bir resim yap`, sekil: s, ipucu };
  }
  if (tur === 'gozlem') {
    const g = GOZLEM_GOREVLERI[((n % GOZLEM_GOREVLERI.length) + GOZLEM_GOREVLERI.length) % GOZLEM_GOREVLERI.length];
    return { tur, baslik: 'Bakarak çizim', tema: g, ipucu };
  }
  const t = HAYAL_TEMALARI[((n % HAYAL_TEMALARI.length) + HAYAL_TEMALARI.length) % HAYAL_TEMALARI.length];
  return { tur, baslik: t, tema: t, ipucu };
}

export function rastgeleGorev(tur) {
  const sec = (d) => d[Math.floor(Math.random() * d.length)];
  if (tur === 'tamamla') { const s = sec(BASLANGIC_SEKILLERI); return { tur, baslik: 'Şekli resme dönüştür', tema: `Bu ${s.ad.toLocaleLowerCase('tr')} şeklini kullanarak bir resim yap`, sekil: s, ipucu: sec(IPUCLARI) }; }
  if (tur === 'gozlem') { const g = sec(GOZLEM_GOREVLERI); return { tur, baslik: 'Bakarak çizim', tema: g, ipucu: sec(IPUCLARI) }; }
  const t = sec(HAYAL_TEMALARI);
  return { tur: 'hayal', baslik: t, tema: t, ipucu: sec(IPUCLARI) };
}

// Resim provası: bireysel değerlendirmedeki gibi, hikâye anlatan ve hayal gücü isteyen konular (35 dakika)
export const PROVA_TEMALARI = [
  { tema: 'Kocaman bir kuşun sırtında şehrin üstünde uçuyorsun. Aşağıda neler görüyorsun?', ipucu: 'Kuş ve sen önde büyük; şehir aşağıda küçük. Gökyüzünü de boya.' },
  { tema: 'Bir gün okulun bahçesinde dev bir yumurta buldunuz. İçinden ne çıktı ve herkes ne yaptı?', ipucu: 'Çocukların şaşkın yüzlerini ve hareketlerini çiz.' },
  { tema: 'Denizin dibinde kayıp bir hazine arayan dalgıçlar', ipucu: 'Balıklar, yosunlar, taşlar… Ön tarafa büyük, arkaya küçük şeyler koy.' },
  { tema: 'Yağmur yerine şeker yağan bir gün', ipucu: 'İnsanlar ne yapıyor? Şemsiyeler, sepetler, kovalar…' },
  { tema: 'Oyuncakların gece canlandığı bir oda', ipucu: 'Oyuncaklar ne yapıyor? Odada ışık nereden geliyor?' },
  { tema: 'Mahallende düzenlenen büyük bir şenlik', ipucu: 'Bayraklar, tezgâhlar, müzik yapanlar, koşan çocuklar…' },
  { tema: 'Bir orman yangınını söndürmeye yardım eden hayvanlar', ipucu: 'Hayvanlar birlikte çalışıyor: hareketlerini göster.' },
  { tema: 'Gelecekte bir tatil: uzayda bir otelde ailece bir gün', ipucu: 'Pencerede gezegenler, odada garip makineler…' },
  { tema: 'Dev bir karpuzun içinde yaşayan küçük insanlar', ipucu: 'Karpuzun içini ev gibi düşün: odalar, merdivenler, kapılar.' },
  { tema: 'Bir kutup ayısı yolunu kaybedip senin şehrine geldi', ipucu: 'Şehirdeki insanlar ne yapıyor? Ayı nasıl hissediyor?' },
  { tema: 'Hayalindeki icat: herkesin hayatını kolaylaştıran bir makine', ipucu: 'Makinenin parçalarını ve onu kullanan insanları çiz.' },
  { tema: 'Rüzgârlı bir günde uçurtma yarışması', ipucu: 'Uçurtmalar farklı yükseklikte; rüzgârı ağaçların eğilmesiyle göster.' },
];
export function provaGorevi() {
  const t = PROVA_TEMALARI[Math.floor(Math.random() * PROVA_TEMALARI.length)];
  return { tur: 'hayal', tema: t.tema, ipucu: t.ipucu, prova: true };
}
