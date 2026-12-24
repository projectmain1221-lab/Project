/*****************************************************************************************
 * AMİK OVASI KIŞ TAŞKINLARI — TAŞKIN SIKLIĞI ANALİZİ (Sentinel-1 radar) — tek çalıştırmalık sürüm
 * Ortam: Earth Engine Code Editor (code.earthengine.google.com)
 *
 * Yapılacaklar:
 *   1) Bu metnin tamamını yeni bir betiğe yapıştırın ve "Run"a basın.
 *   2) Sağdaki "Tasks" sekmesinde çıkan her işin yanındaki "RUN" düğmesine basın (8 iş).
 *   3) İşler bitince Google Drive'daki "amik_proje" klasörünün tamamını indirin.
 * Su eşiği, yörünge yönü ve doğruluk değerlendirmesi betik tarafından kendiliğinden yapılır.
 *
 * Bölümler:
 *   0. Ayarlar
 *   1. Çalışma alanı, yükseklik modeli, maskeler
 *   2. Sentinel-1 görüntülerinin seçimi (yörünge yönü kendiliğinden seçilir)
 *   3. Otsu yöntemiyle su eşiği (kendiliğinden)
 *   4. Su sınıflandırması ve taşkın sıklığı
 *   5. Eski göl sınırı (Korkmaz 2008 göl seviyeleri: 81 m ve 83,4 m)
 *   6. Sayısal sonuçlar ve zaman serisi
 *   7. Doğruluk değerlendirmesi (Sentinel-2 MNDWI ile)
 *   8. 1972–1976 Landsat MSS
 *   9. Harita katmanları ve dışa aktarmalar
 *****************************************************************************************/


print('BETİK SÜRÜMÜ: v4 — 23.12.2026');

// ======================================================================================
// 0. AYARLAR
// ======================================================================================
var BASLANGIC_YILI    = 2015;          // İlk kış: 2015-16
var BITIS_YILI        = 2025;          // Son kış: 2025-26
var KIS_AY_BAS        = 11;            // Kasım
var KIS_AY_BIT        = 4;             // Nisan

var YORUNGE_YONU      = 'OTOMATIK';    // 'OTOMATIK' = görüntüsü çok olan yön; ya da 'ASCENDING' / 'DESCENDING'
var ESIK_DB_ELLE      = null;          // null = Otsu eşiği kullanılır; sayı yazılırsa (örn. -16) o kullanılır
var OTSU_TARIH_BAS    = '2019-01-01';  // Otsu için bilinen taşkın dönemi (2019 Ocak–Şubat)
var OTSU_TARIH_BIT    = '2019-03-01';

var OVA_UST_KOT       = 110;           // Ova tabanı: bu yükseltinin altı (m)
var EGIM_UST          = 3;             // Ova tabanı: bu eğimin altı (derece)
var GOL_KOT_OLAGAN    = 81;            // Korkmaz (2008): olağan göl seviyesi 80–81 m
var GOL_KOT_EN_YUKSEK = 83.4;          // Korkmaz (2008): 1953 en yüksek seviye
var SIK_ESIK          = 30;            // Sık taşkın: gözlemlerin en az %30'unda su

var DOGRULAMA_SAYISI  = 4;             // Doğrulamada kullanılacak radar–optik görüntü çifti sayısı
var NOKTA             = 150;           // Her çift ve her sınıf için rastgele nokta sayısı

var CIKTI_KLASORU     = 'amik_proje';
var UTM               = 'EPSG:32637';

var kutu       = ee.Geometry.Rectangle([36.15, 36.18, 36.62, 36.58], null, false);
var otsuKutu   = ee.Geometry.Rectangle([36.20, 36.28, 36.45, 36.45], null, false);
var havalimani = ee.Geometry.Point([36.2819, 36.3622]); // yaklaşık konum


// ======================================================================================
// 1. ÇALIŞMA ALANI, YÜKSEKLİK MODELİ, MASKELER
// ======================================================================================
var turkiye = ee.FeatureCollection('USDOS/LSIB_SIMPLE/2017')
  .filter(ee.Filter.eq('country_na', 'Turkey'));
var alan = kutu.intersection(turkiye.geometry(), ee.ErrorMargin(50));

var demKoleksiyon = ee.ImageCollection('COPERNICUS/DEM/GLO30');
var dem = demKoleksiyon.filterBounds(kutu).select('DEM').mosaic()
  .setDefaultProjection(demKoleksiyon.first().select('DEM').projection());
var egim = ee.Terrain.slope(dem);
var ovaMaskesi = dem.lt(OVA_UST_KOT).and(egim.lt(EGIM_UST)).clip(alan).rename('ova');
var kaliciSu = ee.Image('JRC/GSW1_4/GlobalSurfaceWater').select('occurrence').gt(80).unmask(0);

var demYuzdelik = dem.updateMask(ovaMaskesi).reduceRegion({
  reducer: ee.Reducer.percentile([1, 5, 25, 50]), geometry: alan, scale: 30, maxPixels: 1e10, bestEffort: true
});
print('--- 1. ÇALIŞMA ALANI ---');
print('Ova tabanı yükseklik yüzdelikleri (m):', demYuzdelik);


// ======================================================================================
// 2. SENTINEL-1 GÖRÜNTÜLERİ
// ======================================================================================
var s1Hepsi = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filterBounds(alan)
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filterDate(BASLANGIC_YILI + '-11-01', (BITIS_YILI + 1) + '-05-01')
  .filter(ee.Filter.calendarRange(KIS_AY_BAS, KIS_AY_BIT, 'month'));

var sayiAsc  = s1Hepsi.filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING')).size();
var sayiDesc = s1Hepsi.filter(ee.Filter.eq('orbitProperties_pass', 'DESCENDING')).size();
var yon = (YORUNGE_YONU === 'OTOMATIK')
  ? ee.String(ee.Algorithms.If(sayiDesc.gte(sayiAsc), 'DESCENDING', 'ASCENDING'))
  : ee.String(YORUNGE_YONU);
var s1 = s1Hepsi.filter(ee.Filter.eq('orbitProperties_pass', yon)).select('VV');

print('--- 2. GÖRÜNTÜ SEÇİMİ ---');
print('Tüm kış görüntüleri / yükselen / alçalan:', s1Hepsi.size(), sayiAsc, sayiDesc);
print('Seçilen yörünge yönü:', yon);
print('Analize giren görüntü sayısı:', s1.size());
print('Uyduya göre (A, B, C, D):', s1.aggregate_histogram('platform_number'));

function onIsle(img) {
  var vv = img.select('VV');
  vv = vv.updateMask(vv.gt(-32))
         .focalMedian(50, 'circle', 'meters')
         .rename('VV')
         .updateMask(ovaMaskesi);
  return ee.Image(vv.copyProperties(img, [
    'system:time_start', 'relativeOrbitNumber_start', 'platform_number', 'orbitProperties_pass'
  ]));
}


// ======================================================================================
// 3. OTSU YÖNTEMİYLE SU EŞİĞİ (kendiliğinden)
// ======================================================================================
function otsu(histogram) {
  histogram = ee.Dictionary(histogram);
  var counts = ee.Array(histogram.get('histogram'));
  var means  = ee.Array(histogram.get('bucketMeans'));
  var size   = means.length().get([0]);
  var total  = counts.reduce(ee.Reducer.sum(), [0]).get([0]);
  var sum    = means.multiply(counts).reduce(ee.Reducer.sum(), [0]).get([0]);
  var mean   = sum.divide(total);
  var indices = ee.List.sequence(1, size);
  var bss = indices.map(function(i) {
    var aCounts = counts.slice(0, 0, i);
    var aCount  = aCounts.reduce(ee.Reducer.sum(), [0]).get([0]);
    var aMeans  = means.slice(0, 0, i);
    var aMean   = aMeans.multiply(aCounts).reduce(ee.Reducer.sum(), [0]).get([0]).divide(aCount);
    var bCount  = total.subtract(aCount);
    var bMean   = sum.subtract(aCount.multiply(aMean)).divide(bCount);
    return aCount.multiply(aMean.subtract(mean).pow(2))
                 .add(bCount.multiply(bMean.subtract(mean).pow(2)));
  });
  return means.sort(bss).get([-1]);
}

// Her aday görüntü için: Otsu kutusundaki ortalama VV ve geçerli piksel sayısı.
// Kutuyu kapsamayan görüntülerde ortalama boş (null) çıkar; bunlara sayı atanır ki sıralama bozulmasın.
var otsuAday = s1.filterDate(OTSU_TARIH_BAS, OTSU_TARIH_BIT).map(function(img) {
  var o = onIsle(img);
  var st = o.reduceRegion({
    reducer: ee.Reducer.mean().combine(ee.Reducer.count(), '', true),
    geometry: otsuKutu, scale: 100, maxPixels: 1e9, bestEffort: true
  });
  var sayi = ee.Number(ee.Algorithms.If(st.get('VV_count'), st.get('VV_count'), 0));
  var ort  = ee.Number(ee.Algorithms.If(st.get('VV_mean'),  st.get('VV_mean'),  999));
  return o.set({'ortVV': ort, 'kapsama': sayi});
});
// Kutunun en az %90'ını kapsayan görüntüler arasından en düşük ortalama VV'li (en çok sulu) olanı seç
var enCokKapsama = ee.Number(otsuAday.aggregate_max('kapsama'));
var secilenAday = otsuAday
  .filter(ee.Filter.gte('kapsama', enCokKapsama.multiply(0.9)))
  .sort('ortVV').first();
// Seçilen görüntü, zaman damgasıyla özgün koleksiyondan yeniden alınır (tür karışmasını önler)
var otsuZaman = ee.Number(secilenAday.get('system:time_start'));
var otsuGoruntu = onIsle(ee.Image(s1.filter(ee.Filter.eq('system:time_start', otsuZaman)).first()));
var hist = otsuGoruntu.reduceRegion({
  reducer: ee.Reducer.histogram(255, 0.1), geometry: otsuKutu, scale: 30, maxPixels: 1e10, bestEffort: true
}).get('VV');
// Histogram çıkmazsa (beklenmez) literatürdeki tipik değer -18 dB kullanılır ve konsolda belirtilir
var otsuEsik = ee.Number(ee.Algorithms.If(hist, otsu(hist), -18));
print('Otsu histogramı bulundu mu:', ee.Algorithms.If(hist, 'evet', 'HAYIR (yedek eşik -18 dB)'));
// Aşırı değerlere karşı güvenlik sınırı: -24 ile -12 dB arası
var ESIK = (ESIK_DB_ELLE !== null) ? ee.Number(ESIK_DB_ELLE) : otsuEsik.max(-24).min(-12);

print('--- 3. SU EŞİĞİ ---');
print('Otsu görüntüsünün tarihi:', ee.Date(otsuZaman).format('YYYY-MM-dd'));
print('Otsu eşiği (dB):', otsuEsik, '→ kullanılan eşik:', ESIK);


// ======================================================================================
// 4. SU SINIFLANDIRMASI VE TAŞKIN SIKLIĞI
// ======================================================================================
function suyaCevir(img) {
  var o = onIsle(img);
  var su = o.lt(ESIK).rename('su').updateMask(kaliciSu.not());
  return ee.Image(su.copyProperties(o, ['system:time_start', 'relativeOrbitNumber_start', 'platform_number']));
}
var suKoleksiyon = s1.map(suyaCevir);

function siklik(koleksiyon) {
  return koleksiyon.mean().multiply(100).rename('siklik_yuzde');
}
var ONCE_BAS = '2015-11-01', ONCE_BIT = '2022-05-01';
var SONRA_BAS = '2023-11-01', SONRA_BIT = (BITIS_YILI + 1) + '-05-01';
var siklikTum   = siklik(suKoleksiyon);
var siklikOnce  = siklik(suKoleksiyon.filterDate(ONCE_BAS, ONCE_BIT));
var siklikSonra = siklik(suKoleksiyon.filterDate(SONRA_BAS, SONRA_BIT));
var gozlemSayisi = suKoleksiyon.count().rename('gozlem');

function sezon(yil) {
  yil = ee.Number(yil).int();
  var bas = ee.Date.fromYMD(yil, 11, 1);
  var bit = ee.Date.fromYMD(yil.add(1), 5, 1);
  var k = suKoleksiyon.filterDate(bas, bit);
  return siklik(k)
    .set('sezon', yil.format('%d').cat('-').cat(yil.add(1).format('%d')))
    .set('goruntu_sayisi', k.size())
    .set('system:time_start', bas.millis());
}
var sezonlar = ee.ImageCollection(ee.List.sequence(BASLANGIC_YILI, BITIS_YILI).map(sezon));


// ======================================================================================
// 5. ESKİ GÖL SINIRI
// ======================================================================================
var golIc81  = dem.lt(GOL_KOT_OLAGAN).and(ovaMaskesi).rename('gol');
var golIc834 = dem.lt(GOL_KOT_EN_YUKSEK).and(ovaMaskesi).rename('gol');

function poligona(ikiliGoruntu, ad) {
  return ikiliGoruntu.selfMask().toInt().reduceToVectors({
    geometry: alan, scale: 30, geometryType: 'polygon', eightConnected: true,
    maxPixels: 1e10, labelProperty: 'deger', bestEffort: true
  }).map(function(f) {
    return f.set({'alan_km2': f.geometry().area(10).divide(1e6), 'ad': ad});
  }).filter(ee.Filter.gt('alan_km2', 1));
}
var golPoligon81  = poligona(golIc81,  'eski_gol_81m');
var golPoligon834 = poligona(golIc834, 'eski_gol_83_4m');


// ======================================================================================
// 6. SAYISAL SONUÇLAR VE ZAMAN SERİSİ
// ======================================================================================
var pikselAlani = ee.Image.pixelArea();
function alanKm2(ikiliGoruntu) {
  var d = ikiliGoruntu.rename('v').multiply(pikselAlani).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: alan, scale: 30, crs: UTM, maxPixels: 1e10, tileScale: 4
  });
  return ee.Number(d.get('v')).divide(1e6);
}
function sikAlan(siklikGoruntu) { return siklikGoruntu.gte(SIK_ESIK).unmask(0).and(ovaMaskesi); }

var ovaKm2      = alanKm2(ovaMaskesi);
var golKm2      = alanKm2(golIc81);
var gol834Km2   = alanKm2(golIc834);
var sikKm2      = alanKm2(sikAlan(siklikTum));
var sikIcKm2    = alanKm2(sikAlan(siklikTum).and(golIc81));
var sikOnceKm2  = alanKm2(sikAlan(siklikOnce));
var sikSonraKm2 = alanKm2(sikAlan(siklikSonra));
var golPayi     = golKm2.divide(ovaKm2);
var sikIcPay    = sikIcKm2.divide(sikKm2);

function noktaSikligi(goruntu) {
  return goruntu.reduceRegion({reducer: ee.Reducer.mean(), geometry: havalimani.buffer(1000), scale: 20}).get('siklik_yuzde');
}

var sonucOzeti = ee.Feature(null, {
  'goruntu_sayisi': s1.size(),
  'goruntu_yukselen': sayiAsc,
  'goruntu_alcalan': sayiDesc,
  'yorunge_yonu': yon,
  'goruntu_once': suKoleksiyon.filterDate(ONCE_BAS, ONCE_BIT).size(),
  'goruntu_sonra': suKoleksiyon.filterDate(SONRA_BAS, SONRA_BIT).size(),
  'otsu_tarihi': ee.Date(otsuZaman).format('YYYY-MM-dd'),
  'otsu_esigi_db': otsuEsik,
  'kullanilan_esik_db': ESIK,
  'dem_yuzdelik_1': demYuzdelik.get('DEM_p1'),
  'dem_yuzdelik_5': demYuzdelik.get('DEM_p5'),
  'ova_tabani_km2': ovaKm2,
  'eski_gol_81m_km2': golKm2,
  'eski_gol_83_4m_km2': gol834Km2,
  'eski_golun_ovadaki_payi': golPayi,
  'sik_taskin_km2': sikKm2,
  'sik_taskinin_eski_goldeki_km2': sikIcKm2,
  'sik_taskinin_eski_goldeki_payi': sikIcPay,
  'yogunlasma_orani': sikIcPay.divide(golPayi),
  'sik_taskin_once_km2': sikOnceKm2,
  'sik_taskin_sonra_km2': sikSonraKm2,
  'havalimani_1km_siklik_tum': noktaSikligi(siklikTum),
  'havalimani_1km_siklik_once': noktaSikligi(siklikOnce),
  'havalimani_1km_siklik_sonra': noktaSikligi(siklikSonra)
});
print('--- 6. SONUÇLAR ---', sonucOzeti);

var chirps = ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY').select('precipitation');
var era5   = ee.ImageCollection('ECMWF/ERA5_LAND/DAILY_AGGR').select('total_precipitation_sum');
var seri = suKoleksiyon.map(function(su) {
  var tarih = su.date();
  var suM2 = su.multiply(pikselAlani).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: alan, scale: 20, crs: UTM, maxPixels: 1e10, tileScale: 4
  }).get('su');
  var gecerliM2 = su.mask().multiply(pikselAlani).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: alan, scale: 20, crs: UTM, maxPixels: 1e10, tileScale: 4
  }).get('su');
  var y30chirps = ee.Dictionary(chirps.filterDate(tarih.advance(-30, 'day'), tarih).sum()
    .reduceRegion({reducer: ee.Reducer.mean(), geometry: alan, scale: 5566})).get('precipitation', -999);
  var y30era5 = ee.Dictionary(era5.filterDate(tarih.advance(-30, 'day'), tarih).sum()
    .reduceRegion({reducer: ee.Reducer.mean(), geometry: alan, scale: 11132})).get('total_precipitation_sum', -999);
  return ee.Feature(null, {
    'tarih': tarih.format('YYYY-MM-dd'),
    'su_km2': ee.Number(suM2).divide(1e6),
    'gecerli_km2': ee.Number(gecerliM2).divide(1e6),
    'iz': su.get('relativeOrbitNumber_start'),
    'uydu': su.get('platform_number'),
    'yagis30_chirps_mm': y30chirps,
    'yagis30_era5_m': y30era5,
    'system:time_start': su.get('system:time_start')
  });
});


// ======================================================================================
// 7. DOĞRULUK DEĞERLENDİRMESİ (radar sonucu ↔ aynı günlere yakın bulutsuz Sentinel-2)
// ======================================================================================
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(otsuKutu)
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 10));

function s2Su(img) {
  var scl = img.select('SCL');
  var temiz = scl.neq(3).and(scl.neq(8)).and(scl.neq(9)).and(scl.neq(10)).and(scl.neq(11));
  return img.normalizedDifference(['B3', 'B11']).gt(0).rename('referans').updateMask(temiz);
}
function s2Pencere(tarih) { return s2.filterDate(tarih.advance(-2, 'day'), tarih.advance(3, 'day')); }

var adaylar = s1.map(function(img) {
  return img.set('s2_sayisi', s2Pencere(img.date()).size());
}).filter(ee.Filter.gt('s2_sayisi', 0));

var ciftler = adaylar.map(function(img) {
  var oran = suyaCevir(img).reduceRegion({
    reducer: ee.Reducer.mean(), geometry: otsuKutu, scale: 100, maxPixels: 1e9, bestEffort: true
  }).get('su');
  return img.set('su_orani', oran);
}).filter(ee.Filter.notNull(['su_orani'])).sort('su_orani', false).limit(DOGRULAMA_SAYISI);

var orneklem = ciftler.map(function(img) {
  var tarih = img.date();
  var radar = suyaCevir(img).rename('radar');
  var ref = s2Pencere(tarih).map(s2Su).mosaic().updateMask(ovaMaskesi).updateMask(kaliciSu.not());
  return ee.Image.cat([radar, ref]).toInt().stratifiedSample({
    numPoints: NOKTA, classBand: 'referans', region: alan, scale: 20, seed: 42, geometries: false
  }).map(function(f) { return f.set('tarih', tarih.format('YYYY-MM-dd')); });
}).flatten();

var hm = orneklem.errorMatrix('referans', 'radar', [0, 1]);
var hmDizi = hm.array();
var dogrulama = ee.Feature(null, {
  'cift_sayisi': ciftler.size(),
  'tarihler': ee.List(ciftler.aggregate_array('system:time_start'))
                .map(function(t) { return ee.Date(t).format('YYYY-MM-dd'); }).join(' '),
  'nokta_sayisi': orneklem.size(),
  'genel_dogruluk': hm.accuracy(),
  'kappa': hm.kappa(),
  'ref_sudegil_radar_sudegil': hmDizi.get([0, 0]),
  'ref_sudegil_radar_su': hmDizi.get([0, 1]),
  'ref_su_radar_sudegil': hmDizi.get([1, 0]),
  'ref_su_radar_su': hmDizi.get([1, 1])
});
print('--- 7. DOĞRULUK ---', dogrulama);


// ======================================================================================
// 8. 1972–1976 LANDSAT MSS
// ======================================================================================
var mss = ee.ImageCollection('LANDSAT/LM01/C02/T1')
  .merge(ee.ImageCollection('LANDSAT/LM01/C02/T2'))
  .merge(ee.ImageCollection('LANDSAT/LM02/C02/T1'))
  .merge(ee.ImageCollection('LANDSAT/LM02/C02/T2'))
  .filterBounds(ee.Geometry.Point([36.30, 36.35]))
  .filterDate('1972-07-01', '1976-12-31')
  .sort('CLOUD_COVER');
var mssEnIyi = ee.Image(mss.first());
print('--- 8. LANDSAT MSS ---');
print('Sahne sayısı:', mss.size());
print('En az bulutlu sahnenin tarihi:', mssEnIyi.date().format('YYYY-MM-dd'));


// ======================================================================================
// 9. HARİTA VE DIŞA AKTARMALAR
// ======================================================================================
var siklikVis = {min: 0, max: 60, palette: ['ffffcc', 'a1dab4', '41b6c4', '2c7fb8', '253494']};
Map.centerObject(alan, 11);
Map.setOptions('HYBRID');
Map.addLayer(mssEnIyi, {bands: ['B6', 'B5', 'B4'], min: 0, max: 150}, '1972–76 Landsat MSS', false);
Map.addLayer(siklikOnce.updateMask(siklikOnce.gt(1)), siklikVis, 'Sıklık — deprem öncesi', false);
Map.addLayer(siklikSonra.updateMask(siklikSonra.gt(1)), siklikVis, 'Sıklık — deprem sonrası', false);
Map.addLayer(siklikTum.updateMask(siklikTum.gt(1)), siklikVis, 'Taşkın sıklığı % (tüm kışlar)');
Map.addLayer(golPoligon81.style({color: 'e91e63', fillColor: '00000000', width: 2}), {}, 'Eski göl ≤81 m');
Map.addLayer(havalimani, {color: 'red'}, 'Havalimanı (yaklaşık)');

// 1) Sayısal sonuçlar
Export.table.toDrive({collection: ee.FeatureCollection([sonucOzeti]), description: 'amik_sonuclar',
  folder: CIKTI_KLASORU, fileFormat: 'CSV'});
// 2) Doğruluk değerlendirmesi
Export.table.toDrive({collection: ee.FeatureCollection([dogrulama]), description: 'amik_dogrulama',
  folder: CIKTI_KLASORU, fileFormat: 'CSV'});
// 3) Zaman serisi
Export.table.toDrive({collection: seri, description: 'amik_su_alani_zaman_serisi', folder: CIKTI_KLASORU,
  fileFormat: 'CSV', selectors: ['tarih', 'su_km2', 'gecerli_km2', 'iz', 'uydu', 'yagis30_chirps_mm', 'yagis30_era5_m']});
// 4) Kış kış görüntü sayıları
Export.table.toDrive({collection: sezonlar.map(function(i) {
    return ee.Feature(null, {'sezon': i.get('sezon'), 'goruntu_sayisi': i.get('goruntu_sayisi')}); }),
  description: 'amik_kis_goruntu_sayilari', folder: CIKTI_KLASORU, fileFormat: 'CSV',
  selectors: ['sezon', 'goruntu_sayisi']});
// 5) Eski göl poligonları
Export.table.toDrive({collection: golPoligon81.merge(golPoligon834), description: 'amik_eski_gol_poligonlari',
  folder: CIKTI_KLASORU, fileFormat: 'GeoJSON'});
// 6) Şekil katmanları (Web Mercator, 30 m, 8 bit): arka plan + sıklık haritaları + eski göl + ova maskesi
var arka = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED').filterBounds(kutu)
  .filterDate('2024-06-01', '2024-09-30').filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20)).median()
  .select(['B4', 'B3', 'B2']).divide(3000).multiply(255).clamp(0, 255).toByte().rename(['s2_r', 's2_g', 's2_b']);
var sekilKatmanlari = ee.Image.cat([
  arka,
  siklikTum.unmask(0).round().clamp(0, 100).toByte().rename('siklik_tum'),
  siklikOnce.unmask(0).round().clamp(0, 100).toByte().rename('siklik_once'),
  siklikSonra.unmask(0).round().clamp(0, 100).toByte().rename('siklik_sonra'),
  golIc81.unmask(0).toByte().rename('gol81'),
  golIc834.unmask(0).toByte().rename('gol834'),
  ovaMaskesi.unmask(0).toByte().rename('ova')
]);
Export.image.toDrive({image: sekilKatmanlari, description: 'amik_sekil_katmanlari', folder: CIKTI_KLASORU,
  region: kutu, scale: 30, crs: 'EPSG:3857', maxPixels: 1e10});
// 7) 1972–76 Landsat MSS (yalancı renk)
Export.image.toDrive({image: mssEnIyi.select(['B6', 'B5', 'B4']).toByte(), description: 'amik_mss_1972',
  folder: CIKTI_KLASORU, region: kutu, scale: 60, crs: 'EPSG:3857', maxPixels: 1e10});
// 8) Kış kış sıklık haritaları (analiz için, float)
var kisBantlari = sezonlar.toBands().rename(
  sezonlar.aggregate_array('sezon').map(function(s) { return ee.String('kis_').cat(s); }));
Export.image.toDrive({image: kisBantlari.toFloat(), description: 'amik_siklik_kis_kis', folder: CIKTI_KLASORU,
  region: alan, scale: 30, crs: UTM, maxPixels: 1e10});
