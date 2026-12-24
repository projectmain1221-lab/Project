/* Amik Ovası — alt bölümler: hipotezler, kış grafiği, kesit, yöntem, zaman çizelgesi, kaynaklar */
(function () {
  'use strict';

  var VERI = 'veri/';
  var NS = 'http://www.w3.org/2000/svg';
  var sayi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
  var azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(ad, n, metin) {
    var e = document.createElementNS(NS, ad);
    Object.keys(n || {}).forEach(function (k) { e.setAttribute(k, n[k]); });
    if (metin !== undefined) { e.textContent = metin; }
    return e;
  }
  function kisAdi(k) { return k.replace('-', '–'); }
  function yuzde(x) { return '%' + sayi.format(x); }

  // Sekme listesi: ok tuşlarıyla gezinme (ARIA sekme deseni)
  function sekmeler(dugmeler, sec) {
    dugmeler.forEach(function (d, i) {
      d.addEventListener('click', function () { sec(i, true); });
      d.addEventListener('keydown', function (e) {
        var y = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { y = (i + 1) % dugmeler.length; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { y = (i - 1 + dugmeler.length) % dugmeler.length; }
        if (e.key === 'Home') { y = 0; }
        if (e.key === 'End') { y = dugmeler.length - 1; }
        if (y !== null) { e.preventDefault(); sec(y, true); dugmeler[y].focus(); }
      });
    });
  }

  // ================================================================ Hipotezler
  var hs = Array.prototype.slice.call(document.querySelectorAll('.hip-sekme'));
  sekmeler(hs, function (i) {
    hs.forEach(function (d, k) {
      d.setAttribute('aria-selected', String(k === i));
      d.tabIndex = k === i ? 0 : -1;
      document.getElementById(d.getAttribute('aria-controls')).hidden = k !== i;
    });
  });

  // H1: beklenen ve gözlenen pay çubukları
  var HESAP = {
    duzeltilmis: { beklenen: 29.4, gozlenen: 92.6, metin: 'Gözlenen pay beklenenin 3,2 katı: sık taşkınlar eski gölde yoğunlaşıyor.' },
    ilk: { beklenen: 28.6, gozlenen: 21.0, metin: 'İlk hesapta gözlenen pay beklenenden bile düşüktü: doğudaki baraj gölü taşkın sayılmıştı.' }
  };
  function hesapGoster(ad) {
    var h = HESAP[ad];
    document.getElementById('oran-beklenen').style.width = h.beklenen + '%';
    document.getElementById('oran-gozlenen').style.width = h.gozlenen + '%';
    document.getElementById('oran-gozlenen').classList.toggle('ilk', ad === 'ilk');
    document.getElementById('oran-beklenen-d').textContent = yuzde(h.beklenen);
    document.getElementById('oran-gozlenen-d').textContent = yuzde(h.gozlenen);
    document.getElementById('oran-sonuc').textContent = h.metin;
    document.querySelectorAll('.anahtar-d').forEach(function (d) { d.setAttribute('aria-pressed', String(d.dataset.hesap === ad)); });
  }
  document.querySelectorAll('.anahtar-d').forEach(function (d) { d.addEventListener('click', function () { hesapGoster(d.dataset.hesap); }); });
  hesapGoster('duzeltilmis');

  // H3: eski göl yatağının sıklık sınıflarına göre alanı + havalimanı işareti
  (function () {
    var SINIF = [
      ['%1’den az', 116.4, '#e4ebe6'], ['%1–5', 69.9, '#c6dbef'], ['%5–10', 36.1, '#6baed6'],
      ['%10–20', 26.8, '#3182bd'], ['%20–30', 7.7, '#08519c'], ['%30+', 4.2, '#08306b']
    ];
    var top = SINIF.reduce(function (t, s) { return t + s[1]; }, 0);
    var serit = document.getElementById('serit');
    SINIF.forEach(function (s, i) {
      var p = document.createElement('div');
      p.className = 'serit-parca' + (i >= 3 ? ' koyu' : '');
      p.style.flexGrow = s[1];
      p.style.background = s[2];
      p.title = s[0] + ': ' + sayi.format(s[1]) + ' km²';
      p.innerHTML = '<span>' + s[0] + '</span>';
      serit.appendChild(p);
    });
    // %9,5 sıklık: %5–10 sınıfının üst ucuna yakın; eski göl alanının %85'i bundan seyrek
    var isaret = document.createElement('div');
    isaret.className = 'serit-isaret';
    isaret.style.left = '85%';
    isaret.innerHTML = '<i></i><b>Havalimanı çevresi (%9,5)</b>';
    serit.appendChild(isaret);
    serit.setAttribute('role', 'img');
    serit.setAttribute('aria-label', 'Eski göl yatağının ' + sayi.format(top) + ' km²’si sıklık sınıflarına bölünmüş; havalimanı çevresi en sık su basan yüzde 15’lik kesimin başında.');
  })();

  // ================================================================ Veri: kış kış
  fetch(VERI + 'sonuclar.json', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) { throw new Error('sonuclar'); }
    return r.json();
  }).then(function (s) {
    grafikCiz(s.kislar);
    sacilimCiz(s.kislar);
  }).catch(function () {
    document.querySelector('.grafik-kap').hidden = true;
  });

  // H2: yağış–su alanı saçılımı ve iki dönemin doğrusal ilişkisi
  function dogru(nokta) {
    var n = nokta.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    nokta.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
    var b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    return { b: b, a: (sy - b * sx) / n };
  }
  function sacilimCiz(kislar) {
    var G = 520, Y = 340, sol = 52, sag = 16, ust = 16, alt = 48;
    var xMin = 40, xMax = 140, yMax = 55;
    function x(v) { return sol + (v - xMin) / (xMax - xMin) * (G - sol - sag); }
    function y(v) { return Y - alt - v / yMax * (Y - ust - alt); }
    var svg = el('svg', { viewBox: '0 0 ' + G + ' ' + Y, 'font-family': 'Alegreya Sans, sans-serif' });
    for (var v = 0; v <= 50; v += 10) {
      svg.appendChild(el('line', { x1: sol, x2: G - sag, y1: y(v), y2: y(v), stroke: v ? '#d3dad5' : '#8a979d' }));
      svg.appendChild(el('text', { x: sol - 8, y: y(v) + 5, 'text-anchor': 'end', 'font-size': 13, fill: '#56656c' }, v));
    }
    for (var u = 40; u <= 140; u += 20) {
      svg.appendChild(el('text', { x: x(u), y: Y - alt + 20, 'text-anchor': 'middle', 'font-size': 13, fill: '#56656c' }, u));
    }
    svg.appendChild(el('text', { x: (G + sol) / 2, y: Y - 8, 'text-anchor': 'middle', 'font-size': 14, fill: '#1c2a32' }, 'Ortalama 30 günlük yağış (mm)'));
    svg.appendChild(el('text', { x: 14, y: (Y - alt + ust) / 2, 'text-anchor': 'middle', 'font-size': 14, fill: '#1c2a32', transform: 'rotate(-90 14 ' + ((Y - alt + ust) / 2) + ')' }, 'Eski gölde su (km²)'));
    var once = [], sonra = [];
    kislar.forEach(function (k, i) {
      var p = [Number(k.yagis30_mm), Number(k.eski_gol_km2)];
      if (i < 7) { once.push(p); } else if (i > 7) { sonra.push(p); }
    });
    [[once, '#2f6f9a', ''], [sonra, '#e6550d', '6 5']].forEach(function (d) {
      var r = dogru(d[0]);
      var x0 = Math.max(xMin, -r.a / r.b), x1 = 135;
      svg.appendChild(el('line', { x1: x(x0), y1: y(r.a + r.b * x0), x2: x(x1), y2: y(Math.min(yMax, r.a + r.b * x1)), stroke: d[1], 'stroke-width': 2, 'stroke-dasharray': d[2] }));
    });
    var bilgi = el('text', { x: sol + 10, y: ust + 14, 'font-size': 14, fill: '#1c2a32' }, 'Bir noktanın üzerine gel');
    kislar.forEach(function (k, i) {
      var cx = x(Number(k.yagis30_mm)), cy = y(Number(k.eski_gol_km2));
      var renk = i < 7 ? '#2f6f9a' : i > 7 ? '#e6550d' : '#8a979d';
      var g = el('g', { tabindex: 0, class: 'sac-nokta', role: 'button', 'aria-label': kisAdi(k.kis) + ': ' + sayi.format(k.yagis30_mm) + ' mm yağış, ' + sayi.format(k.eski_gol_km2) + ' km² su' });
      g.appendChild(el(i > 7 ? 'rect' : 'circle', i > 7 ? { x: cx - 7, y: cy - 7, width: 14, height: 14, fill: renk } : { cx: cx, cy: cy, r: 7.5, fill: i === 7 ? '#fff' : renk, stroke: renk, 'stroke-width': 2 }));
      if (['2018-19', '2025-26', '2023-24', '2024-25'].indexOf(k.kis.replace('–', '-')) >= 0) {
        var sagda = cx > G - 110;
        g.appendChild(el('text', { x: sagda ? cx - 11 : cx + 11, y: cy + 4, 'text-anchor': sagda ? 'end' : 'start', 'font-size': 13, fill: '#1c2a32' }, kisAdi(k.kis)));
      }
      function goster() { bilgi.textContent = kisAdi(k.kis) + ': ' + sayi.format(k.yagis30_mm) + ' mm yağış → ' + sayi.format(k.eski_gol_km2) + ' km² su'; }
      g.addEventListener('mouseenter', goster); g.addEventListener('focus', goster);
      svg.appendChild(g);
    });
    svg.appendChild(bilgi);
    var lej = el('g', { transform: 'translate(' + (sol + 12) + ',' + (ust + 30) + ')', 'font-size': 13 });
    lej.appendChild(el('circle', { cx: 6, cy: 6, r: 6, fill: '#2f6f9a' }));
    lej.appendChild(el('text', { x: 18, y: 11, fill: '#1c2a32' }, 'Deprem öncesi (7 kış)'));
    lej.appendChild(el('rect', { x: 0, y: 20, width: 12, height: 12, fill: '#e6550d' }));
    lej.appendChild(el('text', { x: 18, y: 31, fill: '#1c2a32' }, 'Deprem sonrası (3 kış)'));
    svg.appendChild(lej);
    document.getElementById('sacilim').appendChild(svg);
  }

  // Kış kış çubuk grafik; bir çubuğa dokununca o kışın haritası açılır
  function grafikCiz(kislar) {
    var G = 760, Y = 360, sol = 46, sag = 46, ust = 24, alt = 46;
    var parca = [['eski_gol_km2', '#08519c', 'eski göl yatağı'], ['ova_diger_km2', '#9ecae1', 'ovanın geri kalanı'], ['baraj_km2', '#7a7a7a', 'baraj gölü']];
    var yMax = 60, yagMax = 150;
    var genis = (G - sol - sag) / kislar.length;
    function y(v) { return Y - alt - v / yMax * (Y - ust - alt); }
    function yy(v) { return Y - alt - v / yagMax * (Y - ust - alt); }
    var svg = el('svg', { viewBox: '0 0 ' + G + ' ' + Y, 'font-family': 'Alegreya Sans, sans-serif' });
    for (var i = 0; i <= 6; i++) {
      var v = yMax * i / 6;
      svg.appendChild(el('line', { x1: sol, x2: G - sag, y1: y(v), y2: y(v), stroke: i ? '#d3dad5' : '#8a979d' }));
      svg.appendChild(el('text', { x: sol - 8, y: y(v) + 5, 'text-anchor': 'end', 'font-size': 13, fill: '#56656c' }, sayi.format(v)));
      if (i % 2 === 0) { svg.appendChild(el('text', { x: G - sag + 8, y: yy(yagMax * i / 6) + 5, 'font-size': 13, fill: '#c2551b' }, sayi.format(yagMax * i / 6))); }
    }
    svg.appendChild(el('text', { x: sol - 8, y: 13, 'text-anchor': 'end', 'font-size': 13, fill: '#56656c' }, 'km²'));
    svg.appendChild(el('text', { x: G - sag + 8, y: 13, 'font-size': 13, fill: '#c2551b' }, 'mm'));
    var dx = sol + 7.5 * genis;
    svg.appendChild(el('line', { x1: dx, x2: dx, y1: ust, y2: Y - alt, stroke: '#d6336c', 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }));
    svg.appendChild(el('text', { x: dx + 6, y: ust + 12, 'font-size': 13, fill: '#d6336c' }, '6 Şubat 2023'));
    var gruplar = [], nokta = [];
    kislar.forEach(function (k, n) {
      var x0 = sol + n * genis + genis * 0.15, w = genis * 0.7, taban = 0;
      var g = el('g', { class: 'kis-cubuk', tabindex: 0, role: 'button', 'aria-label': kisAdi(k.kis) + ' kışını göster' });
      g.appendChild(el('rect', { x: sol + n * genis, y: ust, width: genis, height: Y - alt - ust, fill: 'transparent', class: 'cubuk-arka' }));
      parca.forEach(function (p) {
        var d = Number(k[p[0]] || 0);
        g.appendChild(el('rect', { x: x0, y: y(taban + d), width: w, height: Math.max(0, y(taban) - y(taban + d)), fill: p[1] }));
        taban += d;
      });
      g.appendChild(el('text', { x: x0 + w / 2, y: Y - alt + 20, 'text-anchor': 'middle', 'font-size': 12.5, fill: '#56656c' }, kisAdi(k.kis).slice(2)));
      g.addEventListener('click', function () { kisSec(n); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kisSec(n); } });
      svg.appendChild(g);
      gruplar.push(g);
      nokta.push([x0 + w / 2, yy(Number(k.yagis30_mm) || 0)]);
    });
    svg.appendChild(el('polyline', { points: nokta.map(function (p) { return p[0] + ',' + p[1]; }).join(' '), fill: 'none', stroke: '#e6550d', 'stroke-width': 2.2, 'pointer-events': 'none' }));
    nokta.forEach(function (p) { svg.appendChild(el('circle', { cx: p[0], cy: p[1], r: 3.5, fill: '#e6550d', 'pointer-events': 'none' })); });
    document.getElementById('grafik').appendChild(svg);

    var onzSu = document.getElementById('onz-su');
    function kisSec(n) {
      var k = kislar[n];
      gruplar.forEach(function (g, i) { g.classList.toggle('secili', i === n); g.setAttribute('aria-pressed', String(i === n)); });
      onzSu.src = VERI + 'kis_' + k.kis.replace('–', '-') + '.png';
      document.getElementById('onz-baslik').textContent = kisAdi(k.kis) + ' kışı';
      document.getElementById('onz-sayilar').innerHTML =
        '<div><dt>Eski göl yatağında</dt><dd>' + sayi.format(k.eski_gol_km2) + ' km²</dd></div>' +
        '<div><dt>Ovanın geri kalanında</dt><dd>' + sayi.format(k.ova_diger_km2) + ' km²</dd></div>' +
        '<div><dt>Baraj gölünde</dt><dd>' + (k.baraj_km2 > 0.5 ? sayi.format(k.baraj_km2) + ' km²' : 'henüz yok') + '</dd></div>' +
        '<div><dt>30 günlük yağış</dt><dd>' + sayi.format(k.yagis30_mm) + ' mm</dd></div>';
    }
    kisSec(3);
  }

  // ================================================================ Kesit: nedenler ve yağışlı kış
  (function () {
    var kartlar = Array.prototype.slice.call(document.querySelectorAll('.neden'));
    var sicaklar = Array.prototype.slice.call(document.querySelectorAll('.sicak'));
    function nedenSec(no) {
      kartlar.forEach(function (k) { k.classList.toggle('etkin', k.dataset.neden === no); });
      sicaklar.forEach(function (s) { s.classList.toggle('etkin', s.dataset.neden === no); s.setAttribute('aria-pressed', String(s.dataset.neden === no)); });
    }
    sicaklar.forEach(function (s) {
      s.addEventListener('click', function () { nedenSec(s.dataset.neden); });
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nedenSec(s.dataset.neden); } });
    });
    kartlar.forEach(function (k) {
      k.addEventListener('mouseenter', function () { nedenSec(k.dataset.neden); });
      k.addEventListener('click', function () { nedenSec(k.dataset.neden); });
    });
    nedenSec('1');
    var su = document.getElementById('kesit-su');
    var kesit = document.getElementById('kesit');
    var dugme = document.getElementById('kis-baslat');
    dugme.addEventListener('click', function () {
      var acik = dugme.getAttribute('aria-pressed') !== 'true';
      dugme.setAttribute('aria-pressed', String(acik));
      dugme.textContent = acik ? 'Suyu çek' : 'Yağışlı kışı başlat';
      kesit.classList.toggle('kis', acik);
      su.style.y = (acik ? 252 : 300) + 'px';
    });
  })();

  // ================================================================ Yöntem adımları
  (function () {
    var ADIM = {
      1: { b: 'Görüntüleri seç', m: '<p>2015–2026 kışlarına (Kasım–Nisan) ait, aynı yörüngeden çekilmiş <strong>627 Sentinel-1 radar görüntüsü</strong>. Radar kendi sinyalini gönderip yansımasını ölçtüğü için bulutun içinden ve gece de görür.</p>',
        g: '<div class="mini-sayilar"><div><b>962</b><span>bulunan kış görüntüsü</span></div><div><b>627</b><span>aynı yörüngeden (alçalan)</span></div><div><b>11</b><span>kış</span></div><div><b>4</b><span>uydu (1A, 1B, 1C, 1D)</span></div></div>' },
      2: { b: 'Suyu ayır', m: '<p>Durgun su radar sinyalini aynaya çarpan ışık gibi uzağa yansıtır; görüntüde koyu çıkar. Görüntüdeki parlaklıkların dağılımında su ve kara iki ayrı tepe oluşturur. Otsu yöntemi bu iki tepeyi en iyi ayıran eşiği bulur <a class="ref" href="#k8">[8]</a>. 20 Ocak 2019 taşkın görüntüsünde eşik <strong>−18,1 dB</strong> çıktı.</p>',
        g: histogramSvg() },
      3: { b: 'Sıklığı say', m: '<p>Her 30 m’lik nokta için <strong>su görülen gözlem ÷ toplam gözlem</strong> oranını hesapladık. Ham sayı yerine oran kullandık, çünkü 2022–2025 arasında yörüngede tek uydu vardı ve gözlem sayısı azaldı. Gözlemlerin en az %30’unda su görülen yerlere <strong>sık taşkın</strong> dedik.</p>',
        g: '<div class="mini-formul"><span class="pay">su görülen gözlem</span><span class="cizgi"></span><span class="payda">toplam gözlem</span><span class="esit">= taşkın sıklığı</span></div>' },
      4: { b: 'Eski gölü çiz', m: '<p>Gölün kayıtlı su seviyelerini (olağan 81 m, en yüksek 83,4 m) <a class="ref" href="#k1">[1]</a> 30 m çözünürlüklü yükseklik modeline uyguladık. 81 m’nin altında kalan ova tabanı <strong>260 km²</strong> çıktı. Sonra sık taşkın alanının ne kadarının bu sınırın içinde kaldığını ölçtük.</p>',
        g: '<div class="mini-sayilar"><div><b>260 km²</b><span>81 m altı (olağan seviye)</span></div><div><b>389 km²</b><span>83,4 m altı (1953 seviyesi)</span></div><div><b>%29</b><span>eski gölün ovadaki payı</span></div></div>' },
      5: { b: 'Doğrula', m: '<p>Aynı günlere yakın 4 bulutsuz Sentinel-2 optik görüntüsünde rastgele seçilen <strong>1.200 noktayı</strong> radar sonucuyla karşılaştırdık. Genel doğruluk <strong>%83,9</strong>. Radarın su dediği yerlerin %99’u gerçekten su; ama sığ ve bitkili suyun yaklaşık üçte birini kaçırıyor. Bu yüzden haritadaki sıklıklar olduğundan düşük olabilir.</p>',
        g: '<table class="matris"><caption>Nokta sayısı</caption><thead><tr><th></th><th>Gerçekte su</th><th>Gerçekte su değil</th></tr></thead><tbody><tr><th>Radar: su</th><td class="dogru">411</td><td class="yanlis">4</td></tr><tr><th>Radar: su değil</th><td class="yanlis">189</td><td class="dogru">596</td></tr></tbody></table>' }
    };
    function histogramSvg() {
      // şematik iki tepeli dağılım (gerçek veri değildir)
      var s = '<svg viewBox="0 0 300 150" class="mini-hist" role="img" aria-label="Şematik histogram: solda su, sağda kara tepesi, aradaki eşik çizgisi">';
      for (var i = 0; i < 30; i++) {
        var xv = i / 29;
        var h = 70 * Math.exp(-Math.pow((xv - 0.18) / 0.08, 2)) + 100 * Math.exp(-Math.pow((xv - 0.68) / 0.15, 2)) + 3;
        s += '<rect x="' + (12 + i * 9.2) + '" y="' + (120 - h) + '" width="8" height="' + h + '" fill="' + (xv < 0.36 ? '#2f6f9a' : '#b9a57f') + '"/>';
      }
      s += '<line x1="122" x2="122" y1="8" y2="122" stroke="#d6336c" stroke-width="2.5"/><text x="128" y="20" font-size="13" fill="#d6336c">eşik −18,1 dB</text>';
      s += '<text x="20" y="142" font-size="12" fill="#56656c">koyu (su)</text><text x="220" y="142" font-size="12" fill="#56656c">parlak (kara)</text></svg><p class="kucuk">Şematik çizim; gerçek dağılım değildir.</p>';
      return s;
    }
    var dugmeler = Array.prototype.slice.call(document.querySelectorAll('.boru-adim'));
    var panel = document.getElementById('boru-panel');
    sekmeler(dugmeler, function (i) {
      dugmeler.forEach(function (d, k) { d.setAttribute('aria-selected', String(k === i)); d.tabIndex = k === i ? 0 : -1; });
      var a = ADIM[i + 1];
      panel.setAttribute('aria-labelledby', '');
      panel.innerHTML = '<div class="boru-metin"><p class="boru-sira">Adım ' + (i + 1) + ' / 5</p><h3>' + a.b + '</h3>' + a.m + '</div><div class="boru-gorsel">' + a.g + '</div>';
    });
    dugmeler[0].click();
  })();

  // ================================================================ Zaman çizelgesi (orantılı)
  (function () {
    var OLAY = [
      { y: 1950, b: "1950'ler", k: '1950', t: 'Ovanın ortasında bir göl', m: 'Göl ve bataklıklar yaklaşık 31.000 hektarı kaplıyor; bunun 9.000 hektarı açık su. 1953’te göl yüzeyi 83,4 metreye çıkıyor.', r: [1], tur: 'gol' },
      { y: 1954, b: '1954–1975', k: '1954', t: 'Kurutma', m: 'Taşkınları önlemek ve tarla kazanmak için önce bataklıklar, sonra göl kurutuluyor. 1975’te göl tamamen ortadan kalkıyor.', r: [1, 2], tur: 'kurutma', son: 1975 },
      { y: 1969, b: '1969', t: 'Kurutma sürerken taşkın', m: 'Yaklaşık 15.780 hektar su altında. Taşkınlar 1956, 1975, 1976, 1980, 1987 ve 1998’de de yaşanıyor.', r: [4], tur: 'taskin' },
      { y: 1972, b: '1972–1987', k: '1972', t: 'Uydudan görülen dönüşüm', m: 'Landsat görüntülerinde göl ve sulak alanlardan 53 km²’den fazlası tarlaya dönüşmüş.', r: [3], tur: 'diger', son: 1987 },
      { y: 2007, b: '2007', t: 'Havalimanı açılıyor', m: 'Havalimanı, eski gölün su aynasının bulunduğu alanda hizmete giriyor.', r: [7, 9], tur: 'diger' },
      { y: 2012, b: '2012', t: 'Büyük taşkın', m: 'Yaklaşık 13.000 hektar su altında; havalimanı pisti ve apronu dahil. Su 81,13 metreye, gölün eski seviyesine çıkıyor.', r: [4], tur: 'taskin' },
      { y: 2015, b: '2015–2026', k: '2015', t: 'Bu çalışmanın gözlem dönemi', m: 'Sentinel-1 radar uydularının 11 kışta çektiği 627 görüntü inceleniyor.', r: [], tur: 'gozlem', son: 2026 },
      { y: 2019, b: '2018–19', k: '2019', t: 'Gözlem dönemindeki en büyük taşkın', m: 'Su, kurutulan gölün yatağını yeniden dolduruyor: o kış sık su görülen alanın %98,6’sı eski göl kıyısının içinde.', r: [], tur: 'taskin' },
      { y: 2020, b: '2020', t: 'Reyhanlı Barajı su tutuyor', m: 'Ovanın doğusundaki baraj su tutmaya başlıyor. Sulamanın yanı sıra taşkın koruma görevi de var.', r: [11], tur: 'diger' },
      { y: 2023, b: '6 Şubat 2023', k: '2023', t: 'Depremler', m: 'Havalimanında zemin sıvılaşması gözleniyor.', r: [5], tur: 'deprem' },
      { y: 2026, b: '2026', t: 'Ova yine su altında', m: 'Kurak 2025’in ardından gelen yağışlı kışta ova yeniden su altında kalıyor.', r: [10], tur: 'taskin' }
    ];
    var Y0 = 1948, Y1 = 2028;
    function konum(yil) { return (yil - Y0) / (Y1 - Y0) * 100; }
    var c = document.getElementById('cizelge');
    // dönem şeritleri
    [['Göl', 1948, 1954, 'gol'], ['Kurutma', 1954, 1975, 'kurutma'], ['Kurutulmuş ova', 1975, 2028, 'ova']].forEach(function (d) {
      var s = document.createElement('div');
      s.className = 'donem donem-' + d[3];
      s.style.left = konum(d[1]) + '%'; s.style.width = (konum(d[2]) - konum(d[1])) + '%';
      s.innerHTML = '<span>' + d[0] + '</span>';
      c.appendChild(s);
    });
    var gozlem = document.createElement('div');
    gozlem.className = 'gozlem-bandi';
    gozlem.style.left = konum(2015) + '%'; gozlem.style.width = (konum(2026.4) - konum(2015)) + '%';
    gozlem.innerHTML = '<span>Uydu gözlemi</span>';
    c.appendChild(gozlem);
    for (var yil = 1950; yil <= 2020; yil += 10) {
      var t = document.createElement('span');
      t.className = 'yil-cetvel'; t.style.left = konum(yil) + '%'; t.textContent = yil;
      t.setAttribute('aria-hidden', 'true');
      c.appendChild(t);
    }
    var kart = document.getElementById('olay-kart');
    var dugmeler = [];
    OLAY.forEach(function (o, i) {
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'olay olay-' + o.tur + (i % 2 ? ' olay-alt' : '');
      d.setAttribute('role', 'option');
      d.style.left = konum(o.y) + '%';
      d.innerHTML = '<i></i><span>' + (o.k || o.b) + '</span>';
      d.setAttribute('aria-label', o.b + ': ' + o.t);
      d.addEventListener('click', function () { sec(i); });
      d.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); sec(Math.min(OLAY.length - 1, i + 1), true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); sec(Math.max(0, i - 1), true); }
      });
      c.appendChild(d);
      dugmeler.push(d);
    });
    function sec(i, odakla) {
      var o = OLAY[i];
      dugmeler.forEach(function (d, k) { d.setAttribute('aria-selected', String(k === i)); d.tabIndex = k === i ? 0 : -1; });
      if (odakla) { dugmeler[i].focus(); }
      dugmeler[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: azHareket ? 'auto' : 'smooth' });
      kart.className = 'olay-kart olay-kart-' + o.tur;
      kart.innerHTML = '<p class="olay-yil">' + o.b + '</p><h3>' + o.t + '</h3><p>' + o.m + (o.r.length ? ' ' + o.r.map(function (r) { return '<a class="ref" href="#k' + r + '">[' + r + ']</a>'; }).join(' ') : '') + '</p>' +
        '<div class="olay-gezinti"><button type="button" class="ok-kucuk" data-y="-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Önceki olay"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
        '<span>' + (i + 1) + ' / ' + OLAY.length + '</span>' +
        '<button type="button" class="ok-kucuk" data-y="1"' + (i === OLAY.length - 1 ? ' disabled' : '') + ' aria-label="Sonraki olay"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>';
      kart.querySelectorAll('.ok-kucuk').forEach(function (b) { b.addEventListener('click', function () { sec(i + Number(b.dataset.y)); }); });
    }
    sec(0);
  })();

  // ================================================================ Kaynak süzgeci
  (function () {
    var suz = Array.prototype.slice.call(document.querySelectorAll('.suz'));
    var ogeler = Array.prototype.slice.call(document.querySelectorAll('.kaynak-liste li'));
    function uygula(tur) {
      suz.forEach(function (s) { s.setAttribute('aria-pressed', String(s.dataset.tur === tur)); });
      ogeler.forEach(function (o) { o.hidden = tur !== 'hepsi' && o.dataset.tur !== tur; });
    }
    suz.forEach(function (s) { s.addEventListener('click', function () { uygula(s.dataset.tur); }); });
    // metindeki bir kaynak bağlantısına tıklanınca süzgeç o kaynağı gizliyorsa sıfırla
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.ref');
      if (!a) { return; }
      var hedef = document.querySelector(a.getAttribute('href'));
      if (hedef && hedef.hidden) { uygula('hepsi'); }
    });
  })();
})();
