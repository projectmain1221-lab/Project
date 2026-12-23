/* Amik Ovası — hikâye haritası, keşif haritası ve kış kış grafik.
 * Tüm katmanlar veri/ klasöründedir (EPSG:3857 PNG'ler, KATMAN_SINIR içinde). */
(function () {
  'use strict';

  var VERI = 'veri/';
  var KATMAN_SINIR = [[36.17987, 36.14973], [36.58018, 36.62000]];
  var HAVALIMANI = [36.3622, 36.2819];
  var KISLAR = ['2015-16', '2016-17', '2017-18', '2018-19', '2019-20', '2020-21', '2021-22', '2022-23', '2023-24', '2024-25', '2025-26'];
  var azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sayi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });

  function kisAdi(k) { return k.replace('-', '–'); }
  function json(dosya) {
    return fetch(VERI + dosya, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) { throw new Error(dosya); }
      return r.json();
    });
  }
  // Görünüm her zaman yerel arka plan görüntüsüyle dolu kalsın: en uzak yakınlaştırma = görüntünün haritayı kapladığı düzey
  function kapla(harita) {
    harita.setMaxBounds(KATMAN_SINIR);
    harita.options.maxBoundsViscosity = 1;
    var s = harita.getSize();
    // geniş ya da kareye yakın haritada görüntü haritayı kaplasın; dar (telefon) haritada tamamı sığsın
    harita.setMinZoom(harita.getBoundsZoom(KATMAN_SINIR, s.x / Math.max(1, s.y) >= 0.8) - (s.x / Math.max(1, s.y) >= 0.8 ? 0 : 0.5));
  }
  function git(harita, sinir, sure) {
    var z = Math.max(harita.getBoundsZoom(sinir), harita.getMinZoom());
    var b = L.latLngBounds(KATMAN_SINIR);
    var c = L.latLngBounds(sinir).getCenter();
    // merkezi, görünüm görüntünün dışına taşmayacak şekilde sınırla
    var olcek = harita.getZoomScale(z, harita.getZoom());
    var yarim = harita.getSize().divideBy(2 * olcek);
    var p = harita.project(c, harita.getZoom()), sw = harita.project(b.getSouthWest(), harita.getZoom()), ne = harita.project(b.getNorthEast(), harita.getZoom());
    p.x = Math.min(Math.max(p.x, sw.x + yarim.x), ne.x - yarim.x);
    p.y = Math.min(Math.max(p.y, ne.y + yarim.y), sw.y - yarim.y);
    c = harita.unproject(p, harita.getZoom());
    if (sure) { harita.flyTo(c, z, { duration: sure }); } else { harita.setView(c, z); }
  }
  function resim(dosya, ops) { return L.imageOverlay(VERI + dosya, KATMAN_SINIR, ops || { interactive: false }); }

  var golVerisi = json('eski_gol.geojson').catch(function () { return null; });

  // ================================================================ Hikâye haritası
  var hh = L.map('hikaye-harita', {
    zoomControl: false, attributionControl: true, dragging: false, scrollWheelZoom: false,
    doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, zoomSnap: 0.25
  });
  hh.attributionControl.setPrefix(false).addAttribution('Arka plan: Copernicus Sentinel-2 (2024)');
  hh.fitBounds([[36.25, 36.17], [36.50, 36.62]]);
  kapla(hh);
  resim('arka_plan.jpg', { interactive: false, opacity: 0.78 }).addTo(hh);

  var HK = {
    tum: resim('siklik_tum.png'),
    baraj: resim('baraj_golu.png'),
    barajHam: resim('baraj_ham.png'),
    taskin: resim('kis_2018-19.png'),
    sonra: resim('siklik_sonra.png')
  };
  var hGolDolgu = null, hGol81 = null, hGol834 = null;
  var hHav = L.circleMarker(HAVALIMANI, { radius: 9, color: '#fff', weight: 2.5, fillColor: '#d6336c', fillOpacity: 1 });

  golVerisi.then(function (gj) {
    if (!gj) { return; }
    function f(ad) { return function (x) { return x.properties.ad === ad; }; }
    hGolDolgu = L.geoJSON(gj, { filter: f('eski_gol_81m'), interactive: false, style: { color: '#9fd3ff', weight: 0, fillColor: '#3f8fd0', fillOpacity: 0.72 } });
    hGol81 = L.geoJSON(gj, { filter: f('eski_gol_81m'), interactive: false, style: { color: '#ff5c8a', weight: 2.5, fill: false } });
    hGol834 = L.geoJSON(gj, { filter: f('eski_gol_83_4m'), interactive: false, style: { color: '#ff5c8a', weight: 1.5, dashArray: '6 6', fill: false } });
    adimUygula(etkinAdim || 'gol', true);
  });

  var LEJ = {
    gol: '<span><i class="lj-su"></i>Göl (81 m seviyesi)</span><span><i class="lj-cizgi lj-kesik"></i>En yüksek seviye (83,4 m, 1953)</span>',
    kurutma: '<span><i class="lj-cizgi"></i>Eski göl kıyısı (81 m)</span>',
    siklik: '<span><i class="sinif-k s2"></i>%5–10</span><span><i class="sinif-k s3"></i>%10–20</span><span><i class="sinif-k s5"></i>%30+</span><span><i class="lj-cizgi"></i>Eski kıyı</span>',
    tuzak: '<span><i class="sinif-k s5"></i>İlk hesapta "sık taşkın" sayılan baraj gölü</span>',
    taskin: '<span><i class="sinif-k s5"></i>2018–19 kışında sık su altında</span><span><i class="lj-cizgi"></i>Eski kıyı</span>',
    havalimani: '<span><i class="lj-nokta"></i>Havalimanı</span><span><i class="sinif-k s3"></i>Taşkın sıklığı</span>',
    deprem: '<span><i class="sinif-k s3"></i>Deprem sonrası 3 kışın taşkın sıklığı</span>'
  };
  var GORUNUM = {
    gol: { katman: [], gol: 'dolgu', sinir: [[36.25, 36.17], [36.50, 36.62]] },
    kurutma: { katman: [], gol: 'cizgi', sinir: [[36.25, 36.17], [36.50, 36.62]] },
    siklik: { katman: ['tum', 'baraj'], gol: 'cizgi', sinir: [[36.25, 36.17], [36.50, 36.62]] },
    tuzak: { katman: ['tum', 'barajHam'], gol: 'cizgi', sinir: [[36.22, 36.25], [36.48, 36.64]] },
    taskin: { katman: ['taskin'], gol: 'cizgi', sinir: [[36.25, 36.17], [36.50, 36.62]] },
    havalimani: { katman: ['tum', 'baraj'], gol: 'cizgi', hav: true, sinir: [[36.30, 36.21], [36.42, 36.36]] },
    deprem: { katman: ['sonra', 'baraj'], gol: 'cizgi', sinir: [[36.25, 36.17], [36.50, 36.62]] }
  };
  var etkinAdim = null;
  var hikaye;
  function adimUygula(ad, zorla) {
    if (ad === etkinAdim && !zorla) { return; }
    etkinAdim = ad;
    var g = GORUNUM[ad];
    Object.keys(HK).forEach(function (k) {
      var ac = g.katman.indexOf(k) >= 0;
      if (ac && !hh.hasLayer(HK[k])) { HK[k].addTo(hh); }
      if (!ac && hh.hasLayer(HK[k])) { hh.removeLayer(HK[k]); }
    });
    [hGolDolgu, hGol81, hGol834].forEach(function (k) { if (k && hh.hasLayer(k)) { hh.removeLayer(k); } });
    if (hGolDolgu) {
      if (g.gol === 'dolgu') { hGolDolgu.addTo(hh); hGol834.addTo(hh); }
      if (g.gol === 'cizgi') { hGol81.addTo(hh); }
    }
    if (g.hav) { hHav.addTo(hh); } else if (hh.hasLayer(hHav)) { hh.removeLayer(hHav); }
    git(hh, g.sinir, azHareket ? 0 : 1.1);
    document.getElementById('hikaye-lejant').innerHTML = LEJ[ad] || '';
  }

  var adimlar = Array.prototype.slice.call(document.querySelectorAll('.adim'));
  var akis = document.getElementById('adimlar-akis');
  var noktalar = document.getElementById('noktalar');
  var geri = document.getElementById('adim-geri'), ileri = document.getElementById('adim-ileri');
  var indeks = 0;
  adimlar.forEach(function (a, i) {
    a.setAttribute('role', 'group');
    a.setAttribute('aria-label', (i + 1) + ' / ' + adimlar.length);
    var n = document.createElement('button');
    n.type = 'button'; n.className = 'nokta'; n.setAttribute('role', 'tab');
    n.setAttribute('aria-label', (i + 1) + '. adım: ' + a.querySelector('h2').textContent);
    n.addEventListener('click', function () { adimaGit(i); });
    noktalar.appendChild(n);
  });
  function gosterge(i) {
    indeks = i;
    Array.prototype.forEach.call(noktalar.children, function (n, k) { n.setAttribute('aria-selected', String(k === i)); });
    geri.disabled = i === 0; ileri.disabled = i === adimlar.length - 1;
    adimUygula(adimlar[i].dataset.adim);
  }
  function adimaGit(i) {
    i = Math.max(0, Math.min(adimlar.length - 1, i));
    akis.scrollTo({ left: i * akis.clientWidth, behavior: azHareket ? 'auto' : 'smooth' });
    gosterge(i);
  }
  geri.addEventListener('click', function () { adimaGit(indeks - 1); });
  ileri.addEventListener('click', function () { adimaGit(indeks + 1); });
  // parmakla kaydırma (yerleşik yatay kaydırma) bitince haritayı güncelle
  var kaydirZaman = null;
  akis.addEventListener('scroll', function () {
    clearTimeout(kaydirZaman);
    kaydirZaman = setTimeout(function () {
      var i = Math.round(akis.scrollLeft / Math.max(1, akis.clientWidth));
      if (i !== indeks) { gosterge(i); }
    }, 90);
  });
  // fareyle sürükleme
  var suruk = null;
  akis.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) { return; }
    suruk = { x: e.clientX, sol: akis.scrollLeft, oynadi: false };
  });
  window.addEventListener('pointermove', function (e) {
    if (!suruk) { return; }
    var dx = e.clientX - suruk.x;
    if (!suruk.oynadi && Math.abs(dx) > 6) { suruk.oynadi = true; akis.classList.add('suruk'); }
    if (suruk.oynadi) { akis.scrollLeft = suruk.sol - dx; }
  });
  window.addEventListener('pointerup', function (e) {
    if (!suruk) { return; }
    var dx = e.clientX - suruk.x, oynadi = suruk.oynadi;
    suruk = null;
    akis.classList.remove('suruk');
    if (!oynadi) { return; }
    var hedef = indeks;
    if (dx < -akis.clientWidth * 0.15) { hedef = indeks + 1; } else if (dx > akis.clientWidth * 0.15) { hedef = indeks - 1; }
    adimaGit(hedef);
  });
  akis.addEventListener('click', function (e) { if (akis.classList.contains('suruk')) { e.preventDefault(); } }, true);
  // klavye: kartlar ya da oklar odaktayken sol/sağ ok
  hikaye = document.getElementById('hikaye');
  hikaye.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); adimaGit(indeks + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); adimaGit(indeks - 1); }
  });
  window.addEventListener('resize', function () {
    hh.invalidateSize(); kapla(hh);
    akis.scrollLeft = indeks * akis.clientWidth;
  });
  gosterge(0);

  // ---------------------------------------------------------------- Tam ekran (sergi)
  var tamDugme = document.getElementById('sunum-ac');
  tamDugme.addEventListener('click', function () {
    if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); }
    else if (hikaye.requestFullscreen) { hikaye.requestFullscreen().catch(function () {}); }
  });
  document.addEventListener('fullscreenchange', function () {
    tamDugme.textContent = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran';
    setTimeout(function () { hh.invalidateSize(); kapla(hh); akis.scrollLeft = indeks * akis.clientWidth; adimUygula(etkinAdim, true); }, 250);
  });

  // ================================================================ Keşif haritası
  var kh = L.map('kesfet-harita', { scrollWheelZoom: false, zoomSnap: 0.25 }).fitBounds([[36.25, 36.17], [36.50, 36.62]]);
  kapla(kh);
  git(kh, [[36.25, 36.17], [36.50, 36.62]]);
  window.addEventListener('resize', function () { kh.invalidateSize(); kapla(kh); });
  var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
  });
  var eox = L.tileLayer('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg', {
    maxZoom: 16, attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless 2020</a> &copy; EOX IT Services GmbH'
  });
  var yerel = resim('arka_plan.jpg', { interactive: false, attribution: 'Copernicus Sentinel-2 (2024)' });
  yerel.addTo(kh);
  var kGol81 = null, kGol834 = null;
  var kontrol = L.control.layers(
    { 'Uydu görüntüsü (2024, çevrimdışı da çalışır)': yerel, 'Uydu görüntüsü (2020)': eox, 'Sokak haritası': osm },
    {}, { collapsed: true }
  ).addTo(kh);
  L.control.scale({ imperial: false }).addTo(kh);
  L.circleMarker(HAVALIMANI, { radius: 6, color: '#fff', weight: 2, fillColor: '#d6336c', fillOpacity: 1 })
    .bindTooltip('Havalimanı').addTo(kh);

  var kTum = resim('siklik_tum.png', { interactive: false, opacity: 0.92 });
  var kBaraj = resim('baraj_golu.png', { interactive: false, opacity: 0.9 });
  var kKis = resim('kis_' + KISLAR[3] + '.png', { interactive: false, opacity: 0.92 });
  var kOnce = resim('siklik_once.png', { interactive: false, opacity: 0.92 });
  var kSonra = resim('siklik_sonra.png', { interactive: false, opacity: 0.92 });

  golVerisi.then(function (gj) {
    if (!gj) { return; }
    kGol81 = L.geoJSON(gj, { filter: function (x) { return x.properties.ad === 'eski_gol_81m'; }, interactive: false, style: { color: '#d6336c', weight: 2.5, fill: false } }).addTo(kh);
    kGol834 = L.geoJSON(gj, { filter: function (x) { return x.properties.ad === 'eski_gol_83_4m'; }, interactive: false, style: { color: '#d6336c', weight: 1.5, dashArray: '6 6', fill: false } });
    kontrol.addOverlay(kGol81, 'Eski göl kıyısı (81 m)');
    kontrol.addOverlay(kGol834, 'En yüksek göl seviyesi (83,4 m)');
  });

  // kış görüntülerini önceden yükle (kaydırırken titremesin)
  KISLAR.forEach(function (k) { var i = new Image(); i.src = VERI + 'kis_' + k + '.png'; });

  var kip = 'tum';
  var oynatZaman = null;
  var perdeCizgi = document.getElementById('perde-cizgi');
  var perde = document.getElementById('perde');
  function kipSec(yeni) {
    kip = yeni;
    document.querySelectorAll('.kip').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.kip === yeni)); });
    [kTum, kBaraj, kKis, kOnce, kSonra].forEach(function (k) { if (kh.hasLayer(k)) { kh.removeLayer(k); } });
    document.getElementById('ayar-kis').hidden = yeni !== 'kis';
    document.getElementById('ayar-karsilastir').hidden = yeni !== 'karsilastir';
    perdeCizgi.hidden = yeni !== 'karsilastir';
    if (yeni !== 'kis') { oynatDurdur(); }
    if (yeni === 'tum') { kTum.addTo(kh); kBaraj.addTo(kh); }
    if (yeni === 'kis') { kKis.addTo(kh); }
    if (yeni === 'karsilastir') { kOnce.addTo(kh); kSonra.addTo(kh); kBaraj.addTo(kh); perdeGuncelle(); }
    if (kGol81) { kGol81.bringToFront(); }
  }
  document.querySelectorAll('.kip').forEach(function (b) { b.addEventListener('click', function () { kipSec(b.dataset.kip); }); });

  // kış kış
  var kisSec = document.getElementById('kis-sec');
  var kisAdiCikti = document.getElementById('kis-adi');
  function kisGoster(i) {
    kisSec.value = i;
    kisAdiCikti.textContent = kisAdi(KISLAR[i]);
    kisSec.setAttribute('aria-valuetext', kisAdi(KISLAR[i]) + ' kışı');
    kKis.setUrl(VERI + 'kis_' + KISLAR[i] + '.png');
  }
  kisSec.addEventListener('input', function () { kisGoster(Number(kisSec.value)); });
  var oynat = document.getElementById('oynat');
  function oynatDurdur() {
    if (oynatZaman) { clearInterval(oynatZaman); oynatZaman = null; }
    oynat.setAttribute('aria-pressed', 'false'); oynat.textContent = 'Oynat';
  }
  oynat.addEventListener('click', function () {
    if (oynatZaman) { oynatDurdur(); return; }
    oynat.setAttribute('aria-pressed', 'true'); oynat.textContent = 'Durdur';
    oynatZaman = setInterval(function () { kisGoster((Number(kisSec.value) + 1) % KISLAR.length); }, 1300);
  });
  kisGoster(3);

  // önce / sonra perdesi: "sonra" katmanı perdenin sağında görünür
  function perdeGuncelle() {
    if (kip !== 'karsilastir') { return; }
    var kap = kh.getContainer().getBoundingClientRect();
    var oran = Number(perde.value) / 100;
    var x = kap.left + kap.width * oran;
    perdeCizgi.style.left = (kh.getContainer().offsetLeft + kap.width * oran) + 'px';
    [[kSonra, 'sag'], [kOnce, 'sol']].forEach(function (p) {
      var img = p[0].getElement();
      if (!img) { return; }
      var r = img.getBoundingClientRect();
      var olcek = img.offsetWidth / Math.max(1, r.width);
      var kes = Math.max(0, Math.min(r.width, x - r.left)) * olcek;
      img.style.clipPath = p[1] === 'sag' ? 'inset(0 0 0 ' + kes + 'px)' : 'inset(0 ' + (img.offsetWidth - kes) + 'px 0 0)';
    });
  }
  perde.addEventListener('input', perdeGuncelle);
  kh.on('move zoom zoomend resize viewreset', perdeGuncelle);
  window.addEventListener('resize', perdeGuncelle);

  // noktaya dokununca taşkın sıklığı
  var degerTuval = null;
  function degerYukle() {
    if (degerTuval) { return Promise.resolve(degerTuval); }
    return new Promise(function (coz, red) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        var ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        degerTuval = { ctx: ctx, w: c.width, h: c.height };
        coz(degerTuval);
      };
      img.onerror = red;
      img.src = VERI + 'degerler.png';
    });
  }
  var R = 6378137, X0 = 4024170, Y0 = 4380750, PIKSEL = 60;
  function noktaIcinde(nokta, halka) {
    var ic = false;
    for (var i = 0, j = halka.length - 1; i < halka.length; j = i++) {
      var xi = halka[i][0], yi = halka[i][1], xj = halka[j][0], yj = halka[j][1];
      if (((yi > nokta[1]) !== (yj > nokta[1])) && (nokta[0] < (xj - xi) * (nokta[1] - yi) / (yj - yi) + xi)) { ic = !ic; }
    }
    return ic;
  }
  function eskiGoldeMi(latlng, gj) {
    if (!gj) { return null; }
    var p = [latlng.lng, latlng.lat];
    return gj.features.some(function (f) {
      if (f.properties.ad !== 'eski_gol_81m') { return false; }
      var polis = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      return polis.some(function (pol) { return noktaIcinde(p, pol[0]) && !pol.slice(1).some(function (d) { return noktaIcinde(p, d); }); });
    });
  }
  kh.on('click', function (e) {
    Promise.all([degerYukle(), golVerisi]).then(function (s) {
      var t = s[0];
      var x = R * e.latlng.lng * Math.PI / 180;
      var y = R * Math.log(Math.tan(Math.PI / 4 + e.latlng.lat * Math.PI / 360));
      var sut = Math.floor((x - X0) / PIKSEL), sat = Math.floor((Y0 - y) / PIKSEL);
      var metin;
      if (sut < 0 || sat < 0 || sut >= t.w || sat >= t.h) {
        metin = 'Bu nokta çalışma alanının dışında.';
      } else {
        var d = t.ctx.getImageData(sut, sat, 1, 1).data;
        if (d[0] === 255) {
          metin = 'Bu nokta ova tabanının dışında (yüksek ya da eğimli arazi), analize girmedi.';
        } else if (d[0] === 254) {
          metin = '<strong>Reyhanlı Baraj Gölü</strong><br>2020\'den beri su tutan baraj gölü; taşkın hesaplarından çıkarıldı.';
        } else {
          var gol = eskiGoldeMi(e.latlng, s[1]);
          metin = '<strong>%' + d[0] + '</strong> — 2015–2026 kışlarında gözlemlerin bu kadarında su altında<br>' +
            'Deprem öncesi %' + d[1] + ', deprem sonrası %' + d[2] +
            (gol === null ? '' : '<br>' + (gol ? 'Eski göl kıyısının (81 m) içinde' : 'Eski göl kıyısının dışında'));
        }
      }
      L.popup({ maxWidth: 300 }).setLatLng(e.latlng).setContent(metin).openOn(kh);
    }).catch(function () {
      L.popup().setLatLng(e.latlng).setContent('Değerler yüklenemedi; sayfayı yenileyip yeniden dene.').openOn(kh);
    });
  });
  kipSec('tum');

  // ================================================================ Kış kış grafik
  var NS = 'http://www.w3.org/2000/svg';
  function el(ad, n, metin) {
    var e = document.createElementNS(NS, ad);
    Object.keys(n || {}).forEach(function (k) { e.setAttribute(k, n[k]); });
    if (metin !== undefined) { e.textContent = metin; }
    return e;
  }
  function grafikCiz(kislar) {
    var G = 960, Y = 360, sol = 50, sag = 52, ust = 22, alt = 46;
    var parca = [['eski_gol_km2', '#08519c', 'eski göl yatağı'], ['ova_diger_km2', '#9ecae1', 'ovanın geri kalanı'], ['baraj_km2', '#7a7a7a', 'baraj gölü']];
    var yMax = 60, yagMax = 150;
    var genis = (G - sol - sag) / kislar.length;
    function y(v) { return Y - alt - v / yMax * (Y - ust - alt); }
    function yy(v) { return Y - alt - v / yagMax * (Y - ust - alt); }
    var svg = el('svg', { viewBox: '0 0 ' + G + ' ' + Y, 'aria-hidden': 'true', 'font-family': 'Alegreya Sans, sans-serif' });
    for (var i = 0; i <= 6; i++) {
      var v = yMax * i / 6;
      svg.appendChild(el('line', { x1: sol, x2: G - sag, y1: y(v), y2: y(v), stroke: i ? '#d3dad5' : '#8a979d' }));
      svg.appendChild(el('text', { x: sol - 8, y: y(v) + 5, 'text-anchor': 'end', 'font-size': 14, fill: '#56656c' }, sayi.format(v)));
      if (i % 2 === 0) { svg.appendChild(el('text', { x: G - sag + 8, y: yy(yagMax * i / 6) + 5, 'font-size': 14, fill: '#c2551b' }, sayi.format(yagMax * i / 6))); }
    }
    svg.appendChild(el('text', { x: sol - 8, y: 12, 'text-anchor': 'end', 'font-size': 14, fill: '#56656c' }, 'km²'));
    svg.appendChild(el('text', { x: G - sag + 8, y: 12, 'font-size': 14, fill: '#c2551b' }, 'mm'));
    var nokta = [];
    kislar.forEach(function (k, n) {
      var x0 = sol + n * genis + genis * 0.17, w = genis * 0.66, taban = 0;
      parca.forEach(function (p) {
        var d = Number(k[p[0]] || 0);
        var r = el('rect', { x: x0, y: y(taban + d), width: w, height: Math.max(0, y(taban) - y(taban + d)), fill: p[1] });
        r.appendChild(el('title', {}, kisAdi(k.kis) + ', ' + p[2] + ': ' + sayi.format(d) + ' km²'));
        svg.appendChild(r);
        taban += d;
      });
      svg.appendChild(el('text', { x: x0 + w / 2, y: Y - alt + 20, 'text-anchor': 'middle', 'font-size': 14, fill: '#56656c' }, kisAdi(k.kis)));
      nokta.push([x0 + w / 2, yy(Number(k.yagis30_mm) || 0), k]);
    });
    svg.appendChild(el('polyline', { points: nokta.map(function (p) { return p[0] + ',' + p[1]; }).join(' '), fill: 'none', stroke: '#e6550d', 'stroke-width': 2.2 }));
    nokta.forEach(function (p) {
      var c = el('circle', { cx: p[0], cy: p[1], r: 4, fill: '#e6550d' });
      c.appendChild(el('title', {}, kisAdi(p[2].kis) + ': ortalama 30 günlük yağış ' + sayi.format(p[2].yagis30_mm) + ' mm'));
      svg.appendChild(c);
    });
    var dx = sol + 7.5 * genis;
    svg.appendChild(el('line', { x1: dx, x2: dx, y1: ust, y2: Y - alt, stroke: '#d6336c', 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }));
    svg.appendChild(el('text', { x: dx + 6, y: ust + 14, 'font-size': 14, fill: '#d6336c' }, '6 Şubat 2023 depremleri'));
    document.getElementById('grafik').appendChild(svg);
  }
  json('sonuclar.json').then(function (s) { grafikCiz(s.kislar); }).catch(function () {
    document.querySelector('.grafik-kap').hidden = true;
  });
})();
