/* Amik Ovası taşkın haritası
 * Analiz çıktıları "veri/" klasörüne konduğunda sayfa onları kendiliğinden gösterir:
 *   veri/siklik_*.png, veri/baraj_golu.png  (EPSG:3857, sınırlar: KATMAN_SINIR)
 *   veri/eski_gol.geojson   (özellik "ad": eski_gol_81m / eski_gol_83_4m)
 *   veri/sonuclar.json      (özet değerler ve kış kış su alanları)
 * Dosya yoksa ilgili bölüm "analiz sürüyor" notu gösterir.
 */
(function () {
  'use strict';

  var VERI = 'veri/';
  // Earth Engine betiğindeki çalışma kutusu: [batı, güney, doğu, kuzey] = [36.15, 36.18, 36.62, 36.58]
  var SINIR = [[36.18, 36.15], [36.58, 36.62]];
  // Dışa aktarılan 30 m katmanların kesin sınırları (piksel kenarları)
  var KATMAN_SINIR = [[36.17987, 36.14973], [36.58018, 36.62000]];
  var HAVALIMANI = [36.3622, 36.2819]; // yaklaşık

  function eksik() {
    document.getElementById('durum').hidden = false;
  }

  // ---------------------------------------------------------------- Harita
  var harita = L.map('harita', { scrollWheelZoom: false, zoomSnap: 0.5 }).fitBounds(SINIR);

  var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
  }).addTo(harita);

  var uydu = L.tileLayer('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg', {
    maxZoom: 16,
    attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless 2020</a> &copy; EOX IT Services GmbH (değiştirilmiş Copernicus Sentinel verisi içerir)'
  });

  var kontrol = L.control.layers(
    { 'Harita (OpenStreetMap)': osm, 'Uydu görüntüsü (2020)': uydu },
    {},
    { collapsed: window.innerWidth < 760 }
  ).addTo(harita);
  L.control.scale({ imperial: false }).addTo(harita);

  var calismaAlani = L.rectangle(SINIR, { color: '#5d6a70', weight: 1.5, dashArray: '6 4', fill: false, interactive: false }).addTo(harita);
  kontrol.addOverlay(calismaAlani, 'Çalışma alanı');

  var havalimani = L.circleMarker(HAVALIMANI, {
    radius: 7, color: '#ffffff', weight: 2, fillColor: '#b3261e', fillOpacity: 1
  }).bindTooltip('Havalimanı (yaklaşık konum)').addTo(harita);
  kontrol.addOverlay(havalimani, 'Havalimanı');

  function resimVarMi(dosya) {
    return new Promise(function (coz) {
      var img = new Image();
      img.onload = function () { coz(true); };
      img.onerror = function () { coz(false); };
      img.src = VERI + dosya;
    });
  }
  function jsonGetir(dosya) {
    return fetch(VERI + dosya, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) { throw new Error(dosya + ' yok'); }
      return r.json();
    });
  }

  var SIKLIK = [
    ['siklik_tum.png', 'Taşkın sıklığı — tüm kışlar (2015–2026)', true],
    ['siklik_once.png', 'Taşkın sıklığı — deprem öncesi (2015–2022)', false],
    ['siklik_sonra.png', 'Taşkın sıklığı — deprem sonrası (2023–2026)', false],
    ['siklik_2018_19.png', 'Taşkın sıklığı — 2018–19 kışı (en büyük taşkın)', false],
    ['baraj_golu.png', 'Reyhanlı Baraj Gölü (analiz dışı)', true]
  ];
  var GOL_STIL = {
    'eski_gol_81m': [{ color: '#e91e63', weight: 2.5, fill: false }, 'Eski göl sınırı — 81 m (olağan seviye)', true],
    'eski_gol_83_4m': [{ color: '#ff9800', weight: 2, dashArray: '6 5', fill: false }, 'Eski göl sınırı — 83,4 m (1953 en yüksek)', false]
  };

  // Katmanlar menüde hep aynı sırada görünsün diye önce hepsi yüklenir, sonra sırayla eklenir
  Promise.all(SIKLIK.map(function (k) { return resimVarMi(k[0]); })
    .concat([jsonGetir('eski_gol.geojson').catch(function () { return null; })])
  ).then(function (sonuc) {
    var gj = sonuc.pop();
    var katmanVar = false;
    SIKLIK.forEach(function (k, i) {
      if (!sonuc[i]) { return; }
      var katman = L.imageOverlay(VERI + k[0], KATMAN_SINIR, { opacity: 0.9, interactive: false });
      kontrol.addOverlay(katman, k[1]);
      if (k[2]) { katman.addTo(harita); }
      katmanVar = true;
    });
    if (gj) {
      Object.keys(GOL_STIL).forEach(function (ad) {
        var katman = L.geoJSON(gj, {
          filter: function (f) { return f.properties && f.properties.ad === ad; },
          style: function () { return GOL_STIL[ad][0]; },
          interactive: false
        });
        if (katman.getLayers().length) {
          kontrol.addOverlay(katman, GOL_STIL[ad][1]);
          if (GOL_STIL[ad][2]) { katman.addTo(harita); }
          katmanVar = true;
        }
      });
    }
    if (katmanVar) { document.getElementById('lejant').hidden = false; }
    if (!sonuc[0] || !gj) {
      document.getElementById('harita-not').hidden = false;
      eksik();
    }
  });

  // ---------------------------------------------------------------- Sayısal sonuçlar
  var sayi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
  var yuzde = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 0 });

  function sonucKarti(deger, etiket) {
    var d = document.createElement('div');
    d.className = 'sonuc';
    var v = document.createElement('div');
    v.className = 'deger';
    v.textContent = deger;
    var e = document.createElement('div');
    e.className = 'etiket';
    e.textContent = etiket;
    d.appendChild(v);
    d.appendChild(e);
    return d;
  }

  jsonGetir('sonuclar.json').then(function (s) {
    var kap = document.getElementById('sonuc-kartlari');
    var kartlar = [
      ['goruntu_sayisi', function (x) { return sayi.format(x); }, 'İncelenen radar görüntüsü (2015–2026 kışları)'],
      ['eski_gol_81m_km2', function (x) { return sayi.format(x) + ' km²'; }, 'Eski göl alanı (≤81 m)'],
      ['sik_taskinin_eski_goldeki_payi', function (x) { return yuzde.format(x); }, 'Sık taşkın alanının eski göl içindeki payı'],
      ['yogunlasma_orani', function (x) { return sayi.format(x) + ' kat'; }, 'Sık taşkının eski gölde beklenenden yoğun olma oranı'],
      ['genel_dogruluk', function (x) { return yuzde.format(x); }, 'Radar sınıflandırmasının doğruluğu']
    ];
    kartlar.forEach(function (k) {
      var x = Number(s[k[0]]);
      if (isFinite(x)) { kap.appendChild(sonucKarti(k[1](x), k[2])); }
    });
    if (typeof s.not === 'string' && s.not) {
      var p = document.createElement('p');
      p.className = 'not';
      p.textContent = s.not;
      kap.parentNode.insertBefore(p, kap.nextSibling);
    }
  }).catch(function () {
    document.getElementById('sonuc-not').hidden = false;
    eksik();
  });

  // ---------------------------------------------------------------- Zaman serisi grafiği (SVG)
  var NS = 'http://www.w3.org/2000/svg';
  function el(ad, nitelik, metin) {
    var e = document.createElementNS(NS, ad);
    Object.keys(nitelik || {}).forEach(function (k) { e.setAttribute(k, nitelik[k]); });
    if (metin !== undefined) { e.textContent = metin; }
    return e;
  }

  function grafikCiz(kislar) {
    if (!Array.isArray(kislar) || !kislar.length) { throw new Error('boş'); }
    var G = 960, Y = 340, sol = 56, sag = 60, ust = 24, alt = 44;
    var parca = [['eski_gol_km2', '#08519c'], ['ova_diger_km2', '#9ecae1'], ['baraj_km2', '#7a7a7a']];
    var toplam = kislar.map(function (k) { return parca.reduce(function (t, p) { return t + Number(k[p[0]] || 0); }, 0); });
    var yMax = Math.ceil(Math.max.apply(null, toplam) / 10) * 10;
    var yagMax = Math.ceil(Math.max.apply(null, kislar.map(function (k) { return Number(k.yagis30_mm) || 0; })) / 50) * 50;
    var genis = (G - sol - sag) / kislar.length;
    function y(v) { return Y - alt - v / yMax * (Y - ust - alt); }
    function yy(v) { return Y - alt - v / yagMax * (Y - ust - alt); }
    var svg = el('svg', { viewBox: '0 0 ' + G + ' ' + Y, 'aria-hidden': 'true' });
    for (var i = 0; i <= 5; i++) {
      var v = yMax * i / 5;
      svg.appendChild(el('line', { x1: sol, x2: G - sag, y1: y(v), y2: y(v), stroke: '#e5e1d8' }));
      svg.appendChild(el('text', { x: sol - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#5d6a70' }, sayi.format(v)));
      svg.appendChild(el('text', { x: G - sag + 8, y: yy(yagMax * i / 5) + 4, 'font-size': 12, fill: '#c2551b' }, sayi.format(yagMax * i / 5)));
    }
    svg.appendChild(el('text', { x: sol - 8, y: 14, 'text-anchor': 'end', 'font-size': 12, fill: '#5d6a70' }, 'km²'));
    svg.appendChild(el('text', { x: G - sag + 8, y: 14, 'font-size': 12, fill: '#c2551b' }, 'mm'));
    var noktalar = [];
    kislar.forEach(function (k, n) {
      var x0 = sol + n * genis + genis * 0.18, w = genis * 0.64, taban = 0;
      parca.forEach(function (p) {
        var d = Number(k[p[0]] || 0);
        var r = el('rect', { x: x0, y: y(taban + d), width: w, height: Math.max(0, y(taban) - y(taban + d)), fill: p[1] });
        r.appendChild(el('title', {}, k.kis + ': ' + sayi.format(d) + ' km²'));
        svg.appendChild(r);
        taban += d;
      });
      svg.appendChild(el('text', { x: x0 + w / 2, y: Y - alt + 18, 'text-anchor': 'middle', 'font-size': 12, fill: '#5d6a70' }, k.kis));
      noktalar.push((x0 + w / 2) + ',' + yy(Number(k.yagis30_mm) || 0));
    });
    svg.appendChild(el('polyline', { points: noktalar.join(' '), fill: 'none', stroke: '#e6550d', 'stroke-width': 2 }));
    noktalar.forEach(function (p, n) {
      var xy = p.split(',');
      var c = el('circle', { cx: xy[0], cy: xy[1], r: 3.5, fill: '#e6550d' });
      c.appendChild(el('title', {}, kislar[n].kis + ': ortalama 30 günlük yağış ' + sayi.format(kislar[n].yagis30_mm) + ' mm'));
      svg.appendChild(c);
    });
    // deprem çizgisi (2022–23 kışının ortası)
    var dx = sol + 7.5 * genis;
    svg.appendChild(el('line', { x1: dx, x2: dx, y1: ust, y2: Y - alt, stroke: '#b3261e', 'stroke-dasharray': '4 4' }));
    svg.appendChild(el('text', { x: dx + 6, y: ust + 12, 'font-size': 12, fill: '#b3261e' }, '6 Şubat 2023'));
    document.getElementById('grafik').appendChild(svg);
  }

  jsonGetir('sonuclar.json').then(function (s) {
    grafikCiz(s.kislar);
  }).catch(function () {
    document.querySelector('.grafik-kap').hidden = true;
  });
})();
