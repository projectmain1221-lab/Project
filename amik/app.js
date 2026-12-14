/* Amik Ovası taşkın haritası
 * Analiz çıktıları "veri/" klasörüne konduğunda sayfa onları kendiliğinden gösterir:
 *   veri/siklik_tum.png, veri/siklik_once.png, veri/siklik_sonra.png  (EPSG:3857, sınırlar aşağıda)
 *   veri/eski_gol.geojson   (özellik "ad": eski_gol_81m / eski_gol_83_4m)
 *   veri/zaman_serisi.csv   (sütunlar: tarih, su_km2, gecerli_km2, ...)
 *   veri/sonuclar.json      (Bölüm 6'daki değerler)
 * Dosya yoksa ilgili bölüm "analiz sürüyor" notu gösterir.
 */
(function () {
  'use strict';

  var VERI = 'veri/';
  // Earth Engine betiğindeki çalışma kutusu: [batı, güney, doğu, kuzey] = [36.15, 36.18, 36.62, 36.58]
  var SINIR = [[36.18, 36.15], [36.58, 36.62]];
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
  function metinGetir(dosya) {
    return fetch(VERI + dosya, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) { throw new Error(dosya + ' yok'); }
      return r.text();
    });
  }

  var SIKLIK = [
    ['siklik_tum.png', 'Taşkın sıklığı — tüm kışlar (2015–2026)', true],
    ['siklik_once.png', 'Taşkın sıklığı — deprem öncesi (2015–2022)', false],
    ['siklik_sonra.png', 'Taşkın sıklığı — deprem sonrası (2023–2026)', false]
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
      var katman = L.imageOverlay(VERI + k[0], SINIR, { opacity: 0.85, interactive: false });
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
      ['ova_tabani_km2', function (x) { return sayi.format(x) + ' km²'; }, 'Analiz edilen ova tabanı'],
      ['eski_gol_81m_km2', function (x) { return sayi.format(x) + ' km²'; }, 'Eski göl alanı (≤81 m)'],
      ['sik_taskin_km2', function (x) { return sayi.format(x) + ' km²'; }, 'Sık taşkına uğrayan alan (gözlemlerin ≥%30’u)'],
      ['sik_taskinin_eski_goldeki_payi', function (x) { return yuzde.format(x); }, 'Sık taşkın alanının eski göl içindeki payı'],
      ['yogunlasma_orani', function (x) { return sayi.format(x) + ' kat'; }, 'Eski göl içinde beklenenden yoğunlaşma']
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

  function csvOku(metin) {
    var satirlar = metin.trim().split(/\r?\n/);
    var basliklar = satirlar.shift().split(',').map(function (b) { return b.trim().replace(/^"|"$/g, ''); });
    return satirlar.map(function (satir) {
      var hucre = satir.split(',');
      var o = {};
      basliklar.forEach(function (b, i) { o[b] = (hucre[i] || '').trim().replace(/^"|"$/g, ''); });
      return o;
    });
  }

  function grafikCiz(kayitlar) {
    // Ovayı tam kapsayan görüntüleri tut (geçerli alan en büyük değerin %95'i ve üstü)
    var veri = kayitlar.map(function (k) {
      return { t: new Date(k.tarih + 'T00:00:00Z'), su: Number(k.su_km2), gecerli: Number(k.gecerli_km2) };
    }).filter(function (d) { return !isNaN(d.t) && isFinite(d.su) && isFinite(d.gecerli); });
    if (!veri.length) { throw new Error('boş'); }
    var enGecerli = Math.max.apply(null, veri.map(function (d) { return d.gecerli; }));
    veri = veri.filter(function (d) { return d.gecerli >= 0.95 * enGecerli; })
               .sort(function (a, b) { return a.t - b.t; });

    var G = 960, Y = 330, sol = 56, sag = 16, ust = 30, alt = 36;
    var t0 = veri[0].t.getTime(), t1 = veri[veri.length - 1].t.getTime();
    var yMax = Math.max(1, Math.max.apply(null, veri.map(function (d) { return d.su; })));
    var adim = Math.pow(10, Math.floor(Math.log10(yMax)));
    yMax = Math.ceil(yMax / adim) * adim;
    function x(t) { return sol + (t - t0) / Math.max(1, t1 - t0) * (G - sol - sag); }
    function y(v) { return Y - alt - v / yMax * (Y - ust - alt); }

    var svg = el('svg', { viewBox: '0 0 ' + G + ' ' + Y, 'aria-hidden': 'true' });
    for (var i = 0; i <= 4; i++) {
      var v = yMax * i / 4;
      svg.appendChild(el('line', { x1: sol, x2: G - sag, y1: y(v), y2: y(v), stroke: '#e5e1d8' }));
      svg.appendChild(el('text', { x: sol - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#5d6a70' }, sayi.format(v)));
    }
    var yil0 = new Date(t0).getUTCFullYear(), yil1 = new Date(t1).getUTCFullYear();
    for (var yl = yil0; yl <= yil1 + 1; yl++) {
      var ty = Date.UTC(yl, 0, 1);
      if (ty < t0 || ty > t1) { continue; }
      svg.appendChild(el('line', { x1: x(ty), x2: x(ty), y1: ust, y2: Y - alt, stroke: '#efece5' }));
      svg.appendChild(el('text', { x: x(ty), y: Y - alt + 18, 'text-anchor': 'middle', 'font-size': 12, fill: '#5d6a70' }, String(yl)));
    }
    svg.appendChild(el('text', { x: sol - 8, y: 16, 'text-anchor': 'end', 'font-size': 12, fill: '#5d6a70' }, 'km²'));
    veri.forEach(function (d) {
      var c = el('circle', { cx: x(d.t.getTime()), cy: y(d.su), r: 3, fill: '#2c7fb8', 'fill-opacity': 0.8 });
      c.appendChild(el('title', {}, d.t.toISOString().slice(0, 10) + ': ' + sayi.format(d.su) + ' km²'));
      svg.appendChild(c);
    });
    document.getElementById('grafik').appendChild(svg);
  }

  metinGetir('zaman_serisi.csv').then(function (m) {
    grafikCiz(csvOku(m));
  }).catch(function () {
    document.querySelector('.grafik-kap').hidden = true;
    document.getElementById('sonuc-not').hidden = false;
    eksik();
  });
})();
