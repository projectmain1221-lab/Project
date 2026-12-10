// Dijital Kalkan – iki telefonlu deneme (çocuk + veli). Tamamen tarayıcıda çalışır; hiçbir şey gönderilmez.
// Karar kuralları uygulamadakiyle aynıdır (CombinedAnalyzer + VeliyeGonderimKurali):
//  • Önce kelime listesi (sözlük + velinin kelimeleri); bulamazsa yapay zekâ modeli (güven ≥ 0,5).
//  • Veliye yalnızca kelime listesi ve velinin kelimesi eşleşmeleri gider; model tek başına bulduysa gitmez.
//  • Velinin kelimesi geçerse seviye YÜKSEK olur. Hakaret (düşük) veli telefonunda sessiz özet olarak gelir.
(function () {
  'use strict';
  const SOZLUK_URL = 'https://khoxkidnpowjdhqeddaw.supabase.co/storage/v1/object/public/dagitim/tr_risk_lexicon.txt';
  const MODEL_URL = 'model/yontem2_tfidf_lr.json';
  const SIRA = ['NORMAL', 'HAKARET', 'KUFUR', 'SIBER_ZORBALIK', 'TEHDIT', 'UYGUNSUZ_YAKLASIM', 'KENDINE_ZARAR'];
  const AD = { NORMAL: 'Normal', HAKARET: 'Hakaret', KUFUR: 'Küfür', SIBER_ZORBALIK: 'Siber zorbalık', TEHDIT: 'Tehdit', UYGUNSUZ_YAKLASIM: 'Uygunsuz yaklaşım', KENDINE_ZARAR: 'Kendine zarar' };
  const SEVIYE = { HAKARET: 'DUSUK', KUFUR: 'ORTA', SIBER_ZORBALIK: 'YUKSEK', TEHDIT: 'YUKSEK', UYGUNSUZ_YAKLASIM: 'YUKSEK', KENDINE_ZARAR: 'YUKSEK' };
  const SEVIYE_AD = { DUSUK: 'Düşük', ORTA: 'Orta', YUKSEK: 'Yüksek' };
  const RENK = { NORMAL: '#2e7d32', HAKARET: '#f57f17', KUFUR: '#e65100', SIBER_ZORBALIK: '#c62828', TEHDIT: '#b71c1c', UYGUNSUZ_YAKLASIM: '#6a1b9a', KENDINE_ZARAR: '#4a148c' };
  const UYG = { WhatsApp: ['W', '#25d366'], Instagram: ['I', '#c13584'], Telegram: ['T', '#2aabee'], Discord: ['D', '#5865f2'], SMS: ['✉', '#1e88e5'] };
  const ESIK = 0.5;
  const $ = id => document.getElementById(id);

  let anaMetin = null, lex = null, sozluk = null, model = null;
  const veliKelimeleri = [];      // {ifade, kategori, ekli}
  const uyarilar = [];            // veli telefonundaki uyarılar
  let secilenTur = 'HAKARET';

  function el(etiket, sinif, metin) {
    const e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (metin !== undefined) e.textContent = metin;
    return e;
  }
  const saat = () => new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  function saatleriYaz() { document.querySelectorAll('.durum-cubugu .saat').forEach(s => s.textContent = saat()); }
  saatleriYaz(); setInterval(saatleriYaz, 30000);

  // ---- Sözlük ve model ----
  function sozluguKur() {
    if (anaMetin === null) return;
    lex = lex || DKDene.sozlukKur(anaMetin, 'SOZLUK');
    const bolumler = {};
    for (const k of veliKelimeleri) (bolumler[k.kategori] = bolumler[k.kategori] || []).push(k.ifade + (k.ekli ? '*' : ''));
    const metin = Object.entries(bolumler).map(([b, l]) => `[${b}]\n${l.join('\n')}`).join('\n');
    const veli = DKDene.sozlukKur(metin, 'VELI');
    sozluk = { kurallar: [...veli.kurallar, ...lex.kurallar], istisnalar: lex.istisnalar };
  }
  function durumYaz() {
    const p = [];
    p.push(sozluk ? `kelime listesi hazır (${lex.kurallar.length} kural)` : (anaMetin === false ? 'kelime listesi yüklenemedi' : 'kelime listesi yükleniyor'));
    p.push(model ? 'yapay zekâ modeli hazır' : (model === false ? 'model yüklenemedi (yalnızca kelime listesi)' : 'model yükleniyor'));
    $('sozlukDurum').textContent = p.join(' · ').replace(/^./, c => c.toUpperCase()) + '. İnceleme tarayıcınızda yapılır.';
  }
  fetch(SOZLUK_URL).then(r => { if (!r.ok) throw 0; return r.text(); })
    .then(t => { anaMetin = t; sozluguKur(); durumYaz(); })
    .catch(() => { anaMetin = false; durumYaz(); });
  DKModel.yukle(MODEL_URL).then(m => { model = m; durumYaz(); }).catch(() => { model = false; durumYaz(); });

  // ---- Analiz (uygulamadaki Birleşik yöntem) ----
  function incele(metin) {
    const k = DKDene.analizEt(sozluk, metin);
    const p = model ? model.olasiliklar(metin) : null;
    const veliEslesme = k.bulunan.filter(b => b.kaynak === 'VELI');
    let kategori = 'NORMAL', yontem = null, guven = null;
    if (k.kategori !== 'NORMAL') { kategori = k.kategori; yontem = 'KELIME'; }
    else if (p) {
      const enIyi = SIRA.reduce((a, b) => (p[b] > p[a] ? b : a), 'NORMAL');
      if (enIyi !== 'NORMAL' && p[enIyi] >= ESIK) { kategori = enIyi; yontem = 'MODEL'; guven = p[enIyi]; }
    }
    const veliyeGider = yontem === 'KELIME';
    const seviye = kategori === 'NORMAL' ? null : (veliEslesme.length ? 'YUKSEK' : SEVIYE[kategori]);
    const sessiz = veliyeGider && kategori === 'HAKARET' && seviye !== 'YUKSEK';
    return { kategori, yontem, guven, p, bulunan: k.bulunan, veliEslesme, veliyeGider, seviye, sessiz };
  }

  // ---- 7 alan paneli ----
  function yediCiz(sonuc) {
    const kutu = $('yedi'); kutu.replaceChildren();
    for (const kat of SIRA) {
      const sat = el('div', 'sat' + (sonuc && sonuc.kategori === kat ? ' vurgu' : ''));
      const ad = el('span', 'ad'); const n = el('i', 'nokta'); n.style.background = RENK[kat];
      ad.append(n, AD[kat]);
      const cubuk = el('span', 'cubuk'); const dolgu = el('i'); dolgu.style.background = RENK[kat]; cubuk.append(dolgu);
      const deger = sonuc && sonuc.p ? sonuc.p[kat] : 0;
      const yuzde = el('span', 'yuzde', sonuc && sonuc.p ? '%' + Math.round(deger * 100) : '–');
      sat.append(ad, cubuk, yuzde);
      kutu.append(sat);
      requestAnimationFrame(() => requestAnimationFrame(() => { dolgu.style.width = (deger * 100).toFixed(1) + '%'; }));
      if (sonuc) {
        const es = sonuc.bulunan.filter(b => b.kategori === kat);
        if (es.length) {
          const isaret = el('div', 'isaret', es.map(b => (b.kaynak === 'VELI' ? '⭐ ' : '📖 ') + b.ham.replace(/^!/, '')).join('   '));
          sat.append(isaret);
        }
      }
    }
  }
  yediCiz(null);

  function kararYaz(s, tekrar) {
    const k = $('karar'); k.className = 'karar gorunur';
    let renk = '#e8f5e9', yazi = '#1b5e20', metin;
    if (tekrar) {
      renk = '#fff8e1'; yazi = '#6d4c00';
      metin = `Aynı mesaj aynı kişiden tekrar geldi. Veliye yeni bildirim gitmez; uyarıda “${tekrar} kez görüldü” yazar.`;
    } else if (s.kategori === 'NORMAL') {
      metin = 'Risk bulunmadı. Veliye hiçbir şey gönderilmez; mesaj yalnızca çocuğun telefonunda kalır.';
    } else if (s.yontem === 'MODEL') {
      renk = '#f2f3f6'; yazi = '#3d4350';
      metin = `Yapay zekâ modeli %${Math.round(s.guven * 100)} güvenle “${AD[s.kategori]}” tahmin etti, ama kelime listesinde eşleşme yok. Yanlış alarm olabileceği için veliye gönderilmez; yalnızca çocuğun telefonundaki listede kalır.`;
    } else {
      renk = '#fdecea'; yazi = '#7f1d1d';
      metin = `${AD[s.kategori]} · ${SEVIYE_AD[s.seviye]}. Veliye şifreli uyarı gönderildi.`;
      if (s.veliEslesme.length) metin += ' Velinin eklediği kelime geçtiği için seviye “Yüksek” oldu.';
      else if (s.sessiz) metin += ' Hakaret düşük seviyededir: veli telefonunda sesli değil, sessiz özet olarak görünür.';
    }
    k.style.background = renk; k.style.color = yazi; k.textContent = metin;
  }

  // ---- Telefon parçaları ----
  let cocukZaman = null, veliZaman = null;
  function cocukAfisi(gonderen, uygulama, metin) {
    const [harf, renk] = UYG[uygulama] || ['•', '#777'];
    $('cAfisIkon').textContent = harf; $('cAfisIkon').style.background = renk;
    $('cAfisUyg').textContent = uygulama; $('cAfisKim').textContent = gonderen; $('cAfisMetin').textContent = metin;
    const a = $('cocukAfis'); a.classList.add('acik');
    clearTimeout(cocukZaman); cocukZaman = setTimeout(() => a.classList.remove('acik'), 4200);
  }
  function veliAfisi(u) {
    const baslik = u.sessiz ? `Çocuk · ${AD[u.kategori]} (düşük risk)` : `⚠️ Çocuk · ${AD[u.kategori]} (${SEVIYE_AD[u.seviye].toLocaleLowerCase('tr-TR')} risk)`;
    $('vAfisBaslik').textContent = baslik;
    $('vAfisMetin').textContent = `${u.gonderen} · ${u.uygulama}\n“${u.metin}”`;
    $('vAfisSessiz').textContent = u.sessiz ? '· 🔕 sessiz' : '· 🔔';
    const a = $('veliAfis'); a.classList.toggle('sessiz', u.sessiz); a.classList.add('acik');
    clearTimeout(veliZaman); veliZaman = setTimeout(() => a.classList.remove('acik'), 4800);
    const tel = $('veliTel'); tel.classList.remove('nabiz'); void tel.offsetWidth; tel.classList.add('nabiz');
  }
  $('veliAfis').onclick = () => sekmeSec('veli', 'uyari');

  function cip(kategori, seviye, seviyeGoster) {
    const c = el('span', 'scip', seviyeGoster ? `${AD[kategori]} · ${SEVIYE_AD[seviye]}` : AD[kategori]);
    c.style.background = RENK[kategori];
    return c;
  }

  function tespitEkle(s, gonderen, uygulama, metin) {
    const liste = $('tespitler');
    if (liste.querySelector('.bos')) liste.replaceChildren();
    const kart = el('div', 'kart yeni');
    const ust = el('div', 'ust'); ust.append(cip(s.kategori, s.seviye, false));
    const bulan = s.yontem === 'MODEL' ? `Yapay zekâ modeli (%${Math.round(s.guven * 100)})` : (s.veliEslesme.length ? 'Velinin eklediği kelime' : 'Kelime listesi');
    ust.append(el('small', '', bulan));
    kart.append(ust, el('b', '', `${gonderen} · ${uygulama}`), el('div', 'mesaj', `“${metin}”`));
    const g = el('div', 'gitti', s.veliyeGider ? '🔒 Velinize bildirildi' : '📱 Yalnızca bu telefonda kaldı');
    g.style.color = s.veliyeGider ? '#b3261e' : '#49454f';
    kart.append(g, el('small', '', saat()));
    liste.prepend(kart);
  }

  function uyarilariCiz() {
    const kutu = $('uyarilar');
    if (!uyarilar.length) { kutu.replaceChildren(el('p', 'bos', 'Henüz uyarı yok.')); $('okunmamis').textContent = ''; return; }
    kutu.replaceChildren(...uyarilar.map(u => {
      const kart = el('div', 'kart' + (u.okundu ? '' : ' okunmamis') + (u.yeni ? ' yeni' : '')); u.yeni = false;
      const ust = el('div', 'ust');
      const yildiz = u.seviye === 'YUKSEK' && SEVIYE[u.kategori] !== 'YUKSEK';
      ust.append(cip(u.kategori, u.seviye, !yildiz));
      if (yildiz) ust.append(el('span', 'yildiz', '⭐ Sizin eklediğiniz kelime · Yüksek'));
      kart.append(ust, el('b', '', `Çocuk · ${u.uygulama}`), el('small', '', `Gönderen: ${u.gonderen}`), el('div', 'mesaj', `“${u.metin}”`));
      kart.append(el('small', '', 'Yakalanan ifade: ' + u.eslesen.join(', ')));
      const alt = el('div', 'alt');
      alt.append(el('small', '', [u.saat, u.sessiz ? 'sessiz özet' : null, u.tekrar > 1 ? `${u.tekrar} kez görüldü` : null].filter(Boolean).join(' · ')));
      if (!u.okundu) { const b = el('button', '', 'Okundu'); b.onclick = () => { u.okundu = true; uyarilariCiz(); }; alt.append(b); }
      kart.append(alt);
      return kart;
    }));
    const n = uyarilar.filter(u => !u.okundu).length;
    $('okunmamis').textContent = n ? `(${n})` : '';
  }

  // ---- Akış ----
  function akis(adim, s, tekrar) {
    const a1 = $('ak1'), a2 = $('ak2'), a3 = $('ak3');
    if (adim === 0) { [a1, a2, a3].forEach(x => x.className = ''); return; }
    if (adim >= 1) a1.className = 'aktif';
    if (adim >= 2) {
      a2.className = s.kategori === 'NORMAL' ? 'iyi' : 'aktif';
      a2.lastChild.textContent = s.kategori === 'NORMAL' ? 'Risk bulunmadı.' : `${AD[s.kategori]} bulundu (${s.yontem === 'MODEL' ? 'yapay zekâ' : 'kelime listesi'}).`;
    }
    if (adim >= 3) {
      const gider = s.veliyeGider && !tekrar;
      a3.className = gider ? 'aktif' : 'yok';
      a3.lastChild.textContent = gider ? 'Şifreli uyarı gönderildi.' : (tekrar ? 'Tekrar: yeni bildirim yok.' : 'Gönderilmedi.');
    }
  }

  // ---- Mesaj gönder ----
  let calisiyor = false;
  function gonder() {
    const metin = $('mesaj').value.trim().replace(/\s+/g, ' ');
    const gonderen = $('gonderen').value.trim() || 'Bilinmeyen';
    const uygulama = $('uygulama').value;
    if (!metin) { $('mesaj').focus(); return; }
    if (!sozluk) { $('sozlukDurum').textContent = 'Kelime listesi henüz yüklenmedi, birkaç saniye sonra tekrar deneyin.'; return; }
    if (calisiyor) return;
    calisiyor = true; setTimeout(() => { calisiyor = false; }, 900);

    const s = incele(metin);
    akis(0); akis(1, s);
    cocukAfisi(gonderen, uygulama, metin);
    if (window.innerWidth <= 1000) {
      const r = $('cocukTel').getBoundingClientRect();
      if (r.top > innerHeight * 0.6 || r.bottom < 0) $('cocukTel').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => {
      akis(2, s); yediCiz(s);
      $('yediBaslik').textContent = `“${metin.length > 60 ? metin.slice(0, 60) + '…' : metin}”`;
      if (s.kategori !== 'NORMAL') tespitEkle(s, gonderen, uygulama, metin);
      let tekrar = 0;
      if (s.veliyeGider) {
        const anahtar = gonderen.toLocaleLowerCase('tr-TR') + '|' + DKDene.parcala(metin).join(' ');
        const eski = uyarilar.find(u => u.anahtar === anahtar);
        if (eski) { eski.tekrar++; tekrar = eski.tekrar; uyarilariCiz(); }
        else {
          setTimeout(() => {
            const u = { anahtar, kategori: s.kategori, seviye: s.seviye, sessiz: s.sessiz, gonderen, uygulama, metin, saat: saat(), tekrar: 1, okundu: false, yeni: true,
              eslesen: s.bulunan.map(b => b.ham.replace(/^!/, '')) };
            uyarilar.unshift(u); uyarilariCiz(); veliAfisi(u);
          }, 900);
        }
      }
      setTimeout(() => akis(3, s, tekrar), s.veliyeGider && !tekrar ? 900 : 300);
      kararYaz(s, tekrar);
    }, 700);
  }
  $('gonderBtn').onclick = gonder;
  $('mesaj').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); gonder(); } });
  document.querySelectorAll('[data-ornek]').forEach(b => b.onclick = () => {
    $('mesaj').value = b.dataset.ornek;
    if (/koca kafa/.test(b.dataset.ornek) && !veliKelimeleri.length) {
      sekmeSec('veli', 'kelime');
      $('vKelime').value = 'koca kafa'; $('vKelime').focus();
      const k = $('karar'); k.className = 'karar gorunur'; k.style.background = '#fff8e1'; k.style.color = '#6d4c00';
      k.textContent = 'Önce veli telefonunda “Kelime Ekle” sekmesinden “koca kafa” lakabını ekleyin (Ekle’ye dokunun), sonra “Mesaj gönder”e basın.';
      const tel = $('veliTel'); tel.classList.remove('nabiz'); void tel.offsetWidth; tel.classList.add('nabiz');
      return;
    }
    gonder();
  });
  $('sifirlaBtn').onclick = () => {
    uyarilar.length = 0; uyarilariCiz();
    $('uyarilar').replaceChildren(el('p', 'bos', 'Henüz uyarı yok.'));
    $('tespitler').replaceChildren(el('p', 'bos', 'Henüz tespit yok.'));
    $('karar').className = 'karar'; $('yediBaslik').textContent = 'Son mesaj için sonuçlar burada görünür.';
    yediCiz(null); akis(0);
  };

  // ---- Sekmeler ----
  function sekmeSec(tel, s) {
    document.querySelectorAll(`.sekmeler[data-tel="${tel}"] button`).forEach(b => b.classList.toggle('secili', b.dataset.s === s));
    if (tel === 'veli') { $('veliUyari').hidden = s !== 'uyari'; $('veliKelime').hidden = s !== 'kelime'; }
    else { $('cocukTespit').hidden = s !== 'tespit'; $('cocukListe').hidden = s !== 'liste'; }
  }
  document.querySelectorAll('.sekmeler button').forEach(b => b.onclick = () => sekmeSec(b.parentElement.dataset.tel, b.dataset.s));

  // ---- Veli: Kelime Ekle ----
  $('vTurler').replaceChildren(...SIRA.slice(1).map(k => {
    const b = el('button', k === secilenTur ? 'secili' : '', AD[k]);
    b.onclick = () => { secilenTur = k; $('vTurler').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); };
    return b;
  }));
  function kelimeleriCiz() {
    const ogeler = veliKelimeleri.map((k, i) => {
      const o = el('div', 'oge'); const sol = el('div', '', k.ifade);
      sol.append(el('small', '', AD[k.kategori] + (k.ekli ? ' · ekli hâlleri de' : '')));
      const b = el('button', '', 'Kaldır'); b.onclick = () => { veliKelimeleri.splice(i, 1); kelimeleriCiz(); sozluguKur(); };
      o.append(sol, b); return o;
    });
    $('vListe').replaceChildren(...ogeler);
    $('cocukKelimeler').replaceChildren(...(veliKelimeleri.length
      ? veliKelimeleri.map(k => { const o = el('div', 'oge'); const sol = el('div', '', k.ifade); sol.append(el('small', '', AD[k.kategori])); o.append(sol); return o; })
      : [el('p', 'bos', 'Liste boş.')]));
  }
  kelimeleriCiz();
  $('vEkle').onclick = () => {
    const ham = $('vKelime').value.trim().replace(/\s+/g, ' ');
    $('vHata').textContent = '';
    if (/[\[\]#*!|]/.test(ham)) { $('vHata').textContent = 'Şu işaretler kullanılamaz: [ ] # * ! |'; return; }
    if (DKDene.parcala(ham).join('').length < 3) { $('vHata').textContent = 'En az 3 harf olmalı (kısa kelimeler yanlış alarm verir).'; return; }
    const anahtar = DKDene.parcala(ham).join(' ');
    if (veliKelimeleri.some(k => DKDene.parcala(k.ifade).join(' ') === anahtar)) { $('vHata').textContent = 'Bu ifade zaten listede.'; return; }
    veliKelimeleri.unshift({ ifade: ham.toLocaleLowerCase('tr-TR'), kategori: secilenTur, ekli: $('vEkli').checked });
    $('vKelime').value = ''; kelimeleriCiz(); sozluguKur();
    $('vHata').style.color = '#1e6b3a'; $('vHata').textContent = '✓ Eklendi. Şimdi bu ifadeyi içeren bir mesaj gönderin.';
    setTimeout(() => { if ($('vHata').textContent.startsWith('✓')) $('vHata').textContent = ''; $('vHata').style.color = ''; }, 3000);
    if (!$('mesaj').value.trim() || /koca kafa/.test($('mesaj').value)) $('mesaj').value = `bakın ${veliKelimeleri[0].ifade} yine geldi`;
  };
  $('vKelime').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('vEkle').click(); } });
})();
