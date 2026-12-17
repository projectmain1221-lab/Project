// Bilskoç — ana modül: ekranlar (kurulum, ana sayfa, soru oturumu, sonuç, serbest çalışma, plan, veli)
import { $ekran, ekranKaydet, git, kocBalonu, kocGuncelle, zamanlayici, kacis, konfeti, yildizGuncelle } from './arayuz.js';
import { yukle, kaydet, gunKaydi, bugunAnahtari, sifirla, disaAktar, iceAktar } from './depo.js';
import { TURLER, KATEGORILER, soruUret } from './sorular.js';
import { HARFLER, sec, karistir } from './yardimci.js';
import { konus, sustur, efekt } from './ses.js';
import * as koc from './koc.js';
import { gunPlani, takvim, guzelTarih, gunFarki, tarihEkle, SINAV_GUNU_IPUCLARI } from './plan.js';
import { maskotSVG } from './maskot.js';
import { yzHazirMi, veliAnalizi, yzDurumunuSifirla } from './yz.js';
import './resim.js';
import './etkinlik.js';
import { hesap, cikisYap, esitle, sonEsitleme } from './hesap.js';
import { eslemeyiBaslat } from './hesap-ekran.js';

const android = () => window.BilskocAndroid;

// ---------------- Kurulum ----------------
ekranKaydet('kurulum', () => {
  const v = yukle();
  $ekran.innerHTML = `
    ${kocBalonu('Merhaba! Ben Bilskoç, senin BİLSEM koçunum. Birlikte her gün biraz çalışacağız. Önce seni tanıyayım!', 'mutlu')}
    <div class="kart">
      <label class="alan" for="ad">Adın ne?</label>
      <input type="text" id="ad" maxlength="20" placeholder="Adını yaz" value="${kacis(v.profil.ad)}">
      <label class="alan" for="tarih">Sınav tarihi</label>
      <input type="date" id="tarih" value="${v.profil.sinavTarihi}">
      <label class="alan">Hangi alanlardan değerlendirileceksin?</label>
      <div class="secim">
        <label><input type="checkbox" value="genel" checked disabled> 🧩 Genel Yetenek</label>
        <label><input type="checkbox" value="resim" id="alanResim" ${v.profil.alanlar.includes('resim') ? 'checked' : ''}> 🎨 Resim</label>
      </div>
      <p class="kucuk soluk">${hesap() ? `☁️ İlerleme <b>${kacis(hesap().kullanici)}</b> hesabına kaydediliyor.` : 'İlerleme bu cihazda saklanır. Veli hesap açarsa sunucuya da kaydedilir.'}</p>
      <button class="btn sari tam" id="basla">🚀 Başlayalım!</button>
    </div>
    ${hesap() ? '' : `<div class="kart hesap-kart"><p style="margin:0 0 10px"><b>Veli:</b> İlerlemenin kaybolmaması için hesap açın ya da daha önce açtığınız hesapla giriş yapın.</p>
      <div class="satir"><button class="btn" id="hKayit">✨ Kayıt ol</button><button class="btn acik" id="hGiris">🔑 Giriş yap</button></div></div>`}`;
  const hk = document.getElementById('hKayit');
  if (hk) { hk.onclick = () => git('hesap', { kayit: true }); document.getElementById('hGiris').onclick = () => git('hesap', { kayit: false }); }
  konus('Merhaba! Ben Bilskoç, senin BİLSEM koçunum. Önce seni tanıyayım!');
  document.getElementById('basla').onclick = () => {
    v.profil.ad = document.getElementById('ad').value.trim();
    v.profil.sinavTarihi = document.getElementById('tarih').value || '2026-12-29';
    v.profil.alanlar = ['genel', ...(document.getElementById('alanResim').checked ? ['resim'] : [])];
    v.profil.kurulum = true;
    kaydet();
    git('ana');
  };
});

// ---------------- Ana sayfa ----------------
function seriHTML() {
  const v = yukle();
  const bugun = bugunAnahtari();
  let h = '';
  for (let i = 6; i >= 0; i--) {
    const t = tarihEkle(bugun, -i);
    const g = v.gunler[t];
    const var_ = g && (g.soru > 0 || g.resim);
    h += `<span class="${var_ ? 'var' : ''} ${i === 0 ? 'bugun' : ''}" title="${t}">${Number(t.slice(8))}</span>`;
  }
  return h;
}
function ardArdaGun() {
  const v = yukle();
  let n = 0, t = bugunAnahtari();
  if (!(v.gunler[t] && (v.gunler[t].soru || v.gunler[t].resim))) t = tarihEkle(t, -1);
  while (v.gunler[t] && (v.gunler[t].soru || v.gunler[t].resim)) { n++; t = tarihEkle(t, -1); }
  return n;
}

ekranKaydet('ana', () => {
  const v = yukle();
  if (!v.profil.kurulum) return git('kurulum');
  const plan = gunPlani();
  const g = gunKaydi();
  const yapilan = plan.gorevler.filter((x) => g.gorevler[x.id]).length;
  const hepsi = plan.gorevler.length;
  let mesaj = `${koc.selam(v.profil.ad)} `;
  if (plan.evre === 'sinav') mesaj += 'Bugün büyük gün! Derin bir nefes al. Sen buna hazırsın!';
  else if (hepsi && yapilan === hepsi) mesaj += 'Bugünün bütün görevlerini bitirdin! Seninle gurur duyuyorum. İstersen serbest çalışabilirsin.';
  else if (yapilan > 0) mesaj += `Bugün ${yapilan} görevi bitirdin. Haydi sıradakine geçelim!`;
  else mesaj += `${plan.baslik}. Bugün ${hepsi} görevimiz var. Hazır mısın?`;
  const ardArda = ardArdaGun();
  const kalanMetni = plan.kalan > 1 ? `<div class="gun">${plan.kalan}</div><div><b>gün kaldı</b><br><span class="kucuk">Sınav: ${guzelTarih(v.profil.sinavTarihi)}</span></div>`
    : plan.kalan === 1 ? '<div class="gun">1</div><div><b>Sınav yarın!</b><br><span class="kucuk">Bugün hafif çalışıp erken yatıyoruz.</span></div>'
      : plan.kalan === 0 ? '<div class="gun">🎉</div><div><b>Bugün sınav günü!</b><br><span class="kucuk">Başarılar şampiyon!</span></div>'
        : '<div class="gun">🏅</div><div><b>Grup taraması bitti</b><br><span class="kucuk">Bireysel değerlendirmeye hazırlanıyoruz.</span></div>';
  $ekran.innerHTML = `
    ${kocBalonu(mesaj, yapilan === hepsi && hepsi ? 'mutlu' : 'normal')}
    <div class="kart geri-sayim">${kalanMetni}<div style="margin-left:auto;text-align:right"><b>🔥 ${ardArda} gün</b><br><span class="kucuk">ara vermeden</span></div></div>
    <div class="kart">
      <div class="satir" style="justify-content:space-between"><h2>Bugünün görevleri</h2><span class="rozet" style="background:var(--mor-acik);color:var(--mor)">${yapilan}/${hepsi}</span></div>
      <div class="gorevler">${plan.gorevler.map((x) => `
        <button class="gorev ${g.gorevler[x.id] ? 'bitti' : ''}" data-gorev="${x.id}">
          <span class="simge">${x.simge}</span><span><div class="ad">${kacis(x.ad)}</div><div class="acik">${kacis(x.acik)}</div></span>
          <span class="durum">${g.gorevler[x.id] ? '✅' : '▶️'}</span>
        </button>`).join('')}</div>
      <p class="kucuk soluk" style="margin-bottom:0">💡 ${kacis(plan.not)}</p>
    </div>
    <div class="menu">
      <button data-git="serbest"><span>🧩</span>Serbest Çalışma</button>
      <button data-git="resim"><span>🎨</span>Resim Atölyesi</button>
      <button data-git="etkinlikler"><span>🎲</span>Zekâ Oyunları</button>
      <button data-git="denemeSec"><span>📝</span>Deneme Sınavı</button>
      <button data-git="plan"><span>📅</span>Çalışma Planı</button>
      <button data-git="ilerleme"><span>🏆</span>İlerlemem</button>
      <button data-git="veliKapi"><span>👪</span>Veli</button>
    </div>
    <div class="kart" style="margin-top:14px"><h3>Son 7 gün</h3><div class="seri">${seriHTML()}</div></div>
    ${hesap() ? '' : '<button class="hesap-serit" id="hesapSerit">☁️ İlerleme yalnızca bu cihazda. <b>Veli: Giriş yap / Kayıt ol</b></button>'}`;
  const hs = document.getElementById('hesapSerit');
  if (hs) hs.onclick = () => git('hesap', { kayit: false });
  if (v.ayarlar.otomatikOku && !sessionStorage.getItem('selamVerildi')) { konus(mesaj); sessionStorage.setItem('selamVerildi', '1'); }
  $ekran.querySelectorAll('[data-gorev]').forEach((b) => b.onclick = () => gorevBaslat(plan.gorevler.find((x) => x.id === b.dataset.gorev)));
  $ekran.querySelectorAll('[data-git]').forEach((b) => b.onclick = () => git(b.dataset.git));
});

function gorevBaslat(x) {
  if (x.tip === 'test') git('oturum', { mod: 'alistirma', adet: x.ayar.adet, havuz: x.ayar.havuz, kolay: x.ayar.kolay, gorevId: x.id, baslik: x.ad });
  else if (x.tip === 'deneme') git('oturum', { mod: 'deneme', adet: x.ayar.adet, gorevId: x.id, baslik: x.ad });
  else if (x.tip === 'resim') git('resim', { gorev: x.ayar, dakika: x.ayar.dakika, gorevId: x.id });
  else if (x.tip === 'bilgi') git('bilgi', { gorevId: x.id });
  else if (x.tip === 'oyun') git('etkinlik', { id: x.ayar.id, gorevId: x.id });
}

// ---------------- Soru oturumu ----------------
const DENEME_DAGILIM = { analoji: 3, oruntu: 3, matris: 3, farkli: 2, ayna: 2, dondurme: 2, kup: 2, sekilsay: 1, katlama: 2, parca: 2, sayisal: 3, sozel: 2, hafiza: 1, dikkat: 1, aynisi: 1, golge: 2, iliski: 2, renkKelime: 1 };
function denemeListesi(adet) {
  const toplam = Object.values(DENEME_DAGILIM).reduce((a, b) => a + b, 0);
  let liste = [];
  for (const [t, n] of Object.entries(DENEME_DAGILIM)) for (let i = 0; i < Math.max(1, Math.round((n * adet) / toplam)); i++) liste.push(t);
  liste = karistir(liste).slice(0, adet);
  while (liste.length < adet) liste.push(sec(Object.keys(DENEME_DAGILIM)));
  // Kolaydan zora: sınavlar genellikle karışıktır; hafif bir artış veriyoruz
  return liste.map((t, i) => ({ tur: t, seviye: i < adet * 0.3 ? 1 : i < adet * 0.75 ? 2 : sec([2, 3, 3]) }));
}

let oturum = null;
ekranKaydet('oturum', (p) => {
  const havuz = p.havuz === 'hepsi' || !p.havuz ? Object.keys(TURLER) : p.havuz;
  oturum = {
    ...p, havuz, i: 0, sonuclar: [], seri: 0, baslangic: Date.now(),
    liste: p.mod === 'deneme' ? denemeListesi(p.adet) : null,
    soruSuresi: p.mod === 'deneme' ? 60 : null,
  };
  if (p.mod === 'deneme') denemeGiris(); else soruGoster();
});

function denemeGiris() {
  const m = `Deneme sınavına hoş geldin! ${oturum.adet} soru var. Her soru için bir dakikan olacak. Sorular sesli okunacak, dikkatle dinle. Cevabını seçince otomatik olarak sonraki soruya geçeceğiz. Hazır olduğunda başla düğmesine bas.`;
  $ekran.innerHTML = `${kocBalonu(m)}<div class="kart"><ul class="ipucu-liste">
    <li>Sessiz bir yerde otur, mümkünse kulaklık tak.</li><li>Her soruda süre sayacı var; süre biterse soru boş sayılır.</li>
    <li>Bilmediğin soruda takılma, en mantıklı olanı seç.</li><li>Sınav bitince yanlışlarına birlikte bakacağız.</li></ul>
    <button class="btn sari tam" id="basla">▶️ Başla</button></div>`;
  konus(m);
  document.getElementById('basla').onclick = () => { oturum.baslangic = Date.now(); soruGoster(); };
}

function soruGoster() {
  const o = oturum;
  if (o.i >= o.adet) return oturumBitir();
  let q;
  if (o.mod === 'deneme') q = soruUret(o.liste[o.i].tur, o.liste[o.i].seviye);
  else {
    const tur = koc.turSec(o.havuz);
    q = soruUret(tur, o.kolay ? 1 : koc.seviyeAl(tur));
  }
  o.soru = q;
  if (q.ezber) return ezberGoster(q);
  soruCiz(q);
}

function ustBilgi(q) {
  const o = oturum;
  return `<div class="soru-ust"><span>${TURLER[q.tur].simge} ${kacis(TURLER[q.tur].ad)}</span><span>· Soru ${o.i + 1}/${o.adet}</span>
    ${o.mod === 'deneme' ? `<span class="sure" id="sure">⏱️ ${o.soruSuresi}</span>` : `<span class="sure">Seviye ${q.seviye}</span>`}</div>
    <div class="ilerleme"><div style="width:${(o.i / o.adet) * 100}%"></div></div>`;
}

function ezberGoster(q) {
  let kalan = q.ezber.sure;
  $ekran.innerHTML = `${ustBilgi(q)}${kocBalonu(q.ezber.metin, 'dusunceli')}${q.ezber.html}<div class="ezber-sayac" id="ezberSayac">${kalan}</div>`;
  konus(q.ezber.metin);
  const id = zamanlayici(() => {
    kalan -= 1;
    const el = document.getElementById('ezberSayac');
    if (el) el.textContent = kalan;
    if (kalan <= 0) { clearInterval(id); soruCiz(q); }
  }, 1000, true);
}

function soruCiz(q) {
  const o = oturum;
  // Ezber sayacı gibi eski zamanlayıcıları durdurmak için ekranı yeniden kurmadan önce temizle
  const sinif = q.duzen === 'metin' ? 'metin' : q.duzen === 'izgara' ? 'izgara' : q.secenekler.length === 5 ? 'bes' : '';
  const izgaraStil = q.duzen === 'izgara' ? ` style="grid-template-columns:repeat(${q.sutun},1fr);max-width:${q.sutun * 78}px;margin:0 auto"` : '';
  $ekran.innerHTML = `${ustBilgi(q)}
    <div class="soru-metin"><button class="dinle" data-oku="${kacis(q.soru)}" aria-label="Soruyu dinle">🔊</button><span>${kacis(q.soru)}</span></div>
    ${q.gorsel ? `<div class="gorsel">${q.gorsel}</div>` : ''}
    <div class="secenekler ${sinif}"${izgaraStil}>${q.secenekler.map((s, i) => `<button class="secenek" data-i="${i}"><span class="harf">${HARFLER[i] || ''}</span>${s}</button>`).join('')}</div>
    <div id="geriBildirim"></div>`;
  o.soruBaslangic = Date.now();
  o.cevaplandi = false;
  if (yukle().ayarlar.otomatikOku) konus(q.soru);
  $ekran.querySelectorAll('.secenek').forEach((b) => b.onclick = () => cevapla(Number(b.dataset.i)));
  if (o.mod === 'deneme') {
    let kalan = o.soruSuresi;
    const id = zamanlayici(() => {
      if (o.cevaplandi || o.soru !== q) return clearInterval(id);
      kalan -= 1;
      const el = document.getElementById('sure');
      if (el) { el.textContent = `⏱️ ${kalan}`; el.classList.toggle('az', kalan <= 10); }
      if (kalan <= 0) { clearInterval(id); cevapla(-1); }
    }, 1000, true);
  }
}

function cevapla(i) {
  const o = oturum, q = o.soru;
  if (o.cevaplandi) return;
  o.cevaplandi = true;
  sustur();
  const saniye = Math.round((Date.now() - o.soruBaslangic) / 1000);
  const dogru = i === q.dogru;
  const { seviyeDegisti } = koc.yanitKaydet(q.tur, dogru, saniye, o.mod !== 'deneme');
  o.sonuclar.push({ tur: q.tur, seviye: q.seviye, dogru, bos: i < 0, saniye, soru: q, secilen: i });
  yildizGuncelle();
  if (o.mod === 'deneme') {
    $ekran.querySelectorAll('.secenek').forEach((b) => b.classList.toggle('secili', Number(b.dataset.i) === i));
    efekt('tik');
    setTimeout(() => { o.i += 1; soruGoster(); }, 350);
    return;
  }
  const butonlar = $ekran.querySelectorAll('.secenek');
  butonlar.forEach((b) => { b.disabled = true; });
  butonlar[q.dogru].classList.add('dogru');
  if (!dogru && i >= 0) butonlar[i].classList.add('yanlis');
  o.seri = dogru ? o.seri + 1 : 0;
  efekt(dogru ? 'dogru' : 'yanlis');
  let mesaj;
  if (dogru) {
    mesaj = koc.ovgu();
    const s = koc.seriMesaji(o.seri);
    if (s) { mesaj += ' ' + s; konfeti(); }
    if (seviyeDegisti === 'yukari') mesaj += ` ${TURLER[q.tur].ad} sorularında bir üst seviyeye geçtin! 🎉`;
  } else {
    mesaj = `${koc.teselli()} ${q.aciklama}`;
    if (seviyeDegisti === 'asagi') mesaj += ' Bu türde biraz daha kolay sorularla pekiştirelim.';
  }
  const gb = document.getElementById('geriBildirim');
  gb.innerHTML = `<div class="geri-bildirim ${dogru ? 'iyi' : 'kotu'}">
      ${kocBalonu(kacis(mesaj), dogru ? 'mutlu' : 'dusunceli')}
      ${dogru ? `<div class="kucuk">💡 ${kacis(q.aciklama)}</div>` : `<div class="kucuk">🧭 Genel ipucu: ${kacis(TURLER[q.tur].ipucu)}</div>`}
      <div class="satir"><button class="btn ${dogru ? 'yesil' : ''}" id="devam">${o.i + 1 >= o.adet ? 'Bitir 🏁' : 'Devam ➡️'}</button></div></div>`;
  konus(mesaj);
  document.getElementById('devam').onclick = () => { o.i += 1; soruGoster(); };
  gb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function oturumBitir() {
  const o = oturum, v = yukle();
  const dogru = o.sonuclar.filter((s) => s.dogru).length;
  const toplam = o.sonuclar.length;
  const g = gunKaydi();
  if (o.gorevId) g.gorevler[o.gorevId] = true;
  v.yildiz += 2;
  if (o.mod === 'deneme') {
    const turlere = {};
    o.sonuclar.forEach((s) => { turlere[s.tur] = turlere[s.tur] || [0, 0]; turlere[s.tur][0]++; if (s.dogru) turlere[s.tur][1]++; });
    v.denemeler.push({ tarih: bugunAnahtari(), toplam, dogru, bos: o.sonuclar.filter((s) => s.bos).length, turlere, saniye: Math.round((Date.now() - o.baslangic) / 1000) });
  }
  kaydet();
  const oran = toplam ? dogru / toplam : 0;
  const yildiz = oran >= 0.85 ? 3 : oran >= 0.6 ? 2 : oran > 0.2 ? 1 : 0;
  const yorum = koc.oturumYorumu(o.sonuclar);
  const kat = {};
  o.sonuclar.forEach((s) => { const k = TURLER[s.tur].kategori; kat[k] = kat[k] || [0, 0]; kat[k][0]++; if (s.dogru) kat[k][1]++; });
  const yanlislar = o.sonuclar.filter((s) => !s.dogru);
  $ekran.innerHTML = `
    ${kocBalonu(yorum, oran >= 0.6 ? 'mutlu' : 'normal')}
    <div class="kart sonuc-buyuk">
      <div class="yildizlar">${'⭐'.repeat(yildiz)}${'☆'.repeat(3 - yildiz)}</div>
      <div class="puan">${dogru}/${toplam}</div><div class="soluk">doğru cevap</div>
    </div>
    <div class="kart"><h3>Alanlara göre</h3><div class="cubuk-liste">${Object.entries(kat).map(([k, [n, d]]) => cubuk(KATEGORILER[k].ad, d / n, KATEGORILER[k].renk, `${d}/${n}`)).join('')}</div></div>
    ${yanlislar.length ? `<div class="kart"><h3>Yanlışlarına birlikte bakalım</h3><button class="btn acik" id="yanlisGoster">👀 ${yanlislar.length} soruyu göster</button><div id="yanlisListe"></div></div>` : ''}
    <div class="satir"><button class="btn sari" id="anaya">🏠 Ana sayfa</button><button class="btn acik" id="tekrar">🔁 Tekrar çalış</button></div>`;
  efekt('bitti');
  if (oran >= 0.6) konfeti();
  konus(yorum);
  document.getElementById('anaya').onclick = () => git('ana');
  document.getElementById('tekrar').onclick = () => git('oturum', { mod: o.mod, adet: o.adet, havuz: o.havuz, baslik: o.baslik });
  const yb = document.getElementById('yanlisGoster');
  if (yb) yb.onclick = () => {
    yb.remove();
    document.getElementById('yanlisListe').innerHTML = yanlislar.map((s) => `
      <div class="kart" style="background:#faf8ff">
        <div class="soru-metin" style="font-size:18px">${kacis(s.soru.soru)}</div>
        ${s.soru.gorsel ? `<div class="gorsel">${s.soru.gorsel}</div>` : ''}
        <div class="secenekler ${s.soru.duzen === 'metin' ? 'metin' : s.soru.duzen === 'izgara' ? 'izgara' : s.soru.secenekler.length === 5 ? 'bes' : ''}"${s.soru.duzen === 'izgara' ? ` style="grid-template-columns:repeat(${s.soru.sutun},1fr);max-width:${s.soru.sutun * 60}px;margin:0 auto"` : ''}>
          ${s.soru.secenekler.map((x, i) => `<div class="secenek ${i === s.soru.dogru ? 'dogru' : i === s.secilen ? 'yanlis' : ''}"><span class="harf">${HARFLER[i] || ''}</span>${x}</div>`).join('')}</div>
        <p class="kucuk">${s.bos ? '⏱️ Süre bitti. ' : ''}💡 ${kacis(s.soru.aciklama)}</p>
      </div>`).join('');
  };
}

function cubuk(ad, oran, renk, sag) {
  return `<div class="cubuk"><span>${kacis(ad)}</span><div class="bar"><div style="width:${Math.round(oran * 100)}%;background:${renk}"></div></div><span>${sag}</span></div>`;
}

// ---------------- Deneme seçimi ----------------
ekranKaydet('denemeSec', () => {
  const v = yukle();
  const son = v.denemeler.slice(-5).reverse();
  $ekran.innerHTML = `
    ${kocBalonu('Deneme sınavı, gerçek sınavın provasıdır. Süreli sorular gelir ve cevaplarını sınav bitince görürsün.')}
    <div class="menu">
      <button data-adet="15"><span>⏱️</span>Kısa deneme<br><small>15 soru</small></button>
      <button data-adet="30"><span>📝</span>Deneme<br><small>30 soru</small></button>
      <button data-adet="50"><span>🏁</span>Uzun deneme<br><small>50 soru</small></button>
    </div>
    ${son.length ? `<div class="kart" style="margin-top:14px"><h3>Önceki denemelerin</h3><table class="tablo"><tr><th>Tarih</th><th>Doğru</th><th>Süre</th></tr>
      ${son.map((d) => `<tr><td>${d.tarih}</td><td>${d.dogru}/${d.toplam}</td><td>${Math.round(d.saniye / 60)} dk</td></tr>`).join('')}</table></div>` : ''}`;
  $ekran.querySelectorAll('[data-adet]').forEach((b) => b.onclick = () => git('oturum', { mod: 'deneme', adet: Number(b.dataset.adet), baslik: 'Deneme Sınavı', gorevId: gunPlani().gorevler.some((g) => g.id === 'deneme') ? 'deneme' : null }));
});

// ---------------- Serbest çalışma ----------------
ekranKaydet('serbest', () => {
  const satir = (k) => Object.entries(TURLER).filter(([, t]) => t.kategori === k).map(([id, t]) => {
    const b = koc.beceri(id);
    return `<button data-tur="${id}"><span>${t.simge}</span>${kacis(t.ad)}<small class="soluk">${b.n ? `Seviye ${b.seviye} · %${Math.round((b.d / b.n) * 100)}` : 'Yeni'}</small></button>`;
  }).join('');
  $ekran.innerHTML = `
    ${kocBalonu('Hangi tür soruyla çalışmak istersin? Ben senin için zorluğu ayarlayacağım.')}
    <button class="btn sari tam" id="karisik" style="margin-bottom:14px">🎲 Karışık 10 soru</button>
    ${Object.entries(KATEGORILER).map(([k, kat]) => `<h3 style="color:${kat.renk};margin-top:10px">${kat.ad}</h3><div class="menu">${satir(k)}</div>`).join('')}`;
  document.getElementById('karisik').onclick = () => git('oturum', { mod: 'alistirma', adet: 10, havuz: 'hepsi', baslik: 'Karışık' });
  $ekran.querySelectorAll('[data-tur]').forEach((b) => b.onclick = () => git('oturum', { mod: 'alistirma', adet: 8, havuz: [b.dataset.tur], baslik: TURLER[b.dataset.tur].ad }));
});

// ---------------- Plan ----------------
ekranKaydet('plan', () => {
  const v = yukle();
  const bugun = bugunAnahtari();
  const gunler = takvim();
  const EVRE = { yogun: 'Yoğun', 'son-hafta': 'Son hafta', 'son-gun': 'Hafif gün', sinav: 'SINAV', sonrasi: 'Bireysel değ. hazırlığı' };
  $ekran.innerHTML = `
    ${kocBalonu(`Sınavına kadar her günü planladım. İlk günlerde yoğun çalışıyoruz; son hafta deneme sınavları ve tekrar var; sınavdan önceki gün ise dinleniyoruz.`)}
    <div class="takvim">${gunler.map((p) => {
      const g = v.gunler[p.tarih];
      const biten = g ? p.gorevler.filter((x) => g.gorevler[x.id]).length : 0;
      return `<div class="takvim-gun ${p.tarih === bugun ? 'bugun' : ''} ${p.tarih < bugun ? 'gecti' : ''} ${p.evre === 'sinav' ? 'sinav' : ''}">
        <div class="tarih">${guzelTarih(p.tarih).split(' ').slice(0, 2).join(' ')}<br><span class="kucuk soluk">${guzelTarih(p.tarih).split(' ')[2]}</span></div>
        <div><span class="etiket">${EVRE[p.evre]}</span>${p.gorevler.map((x) => `<span class="etiket" style="background:#fff3e0;color:#6d3a00">${x.simge} ${kacis(x.ad)}</span>`).join('')}</div>
        <div style="font-weight:900">${p.gorevler.length ? `${biten}/${p.gorevler.length}` : ''}</div></div>`;
    }).join('')}</div>`;
});

// ---------------- İlerleme (çocuk) ----------------
ekranKaydet('ilerleme', () => {
  const v = yukle();
  const ozet = koc.kategoriOzeti();
  const toplamSoru = Object.values(v.gunler).reduce((a, g) => a + g.soru, 0);
  const toplamDogru = Object.values(v.gunler).reduce((a, g) => a + g.dogru, 0);
  const rozetler = [
    [toplamSoru >= 1, '🌱', 'İlk soru'], [toplamSoru >= 50, '🌿', '50 soru'], [toplamSoru >= 200, '🌳', '200 soru'], [toplamSoru >= 500, '🏔️', '500 soru'],
    [v.resimler.length >= 1, '🖍️', 'İlk resim'], [v.resimler.length >= 7, '🎨', '7 resim'], [v.denemeler.length >= 1, '📝', 'İlk deneme'],
    [v.yildiz >= 100, '🌟', '100 yıldız'], [ardArdaGun() >= 3, '🔥', '3 gün seri'], [ardArdaGun() >= 7, '🚀', '7 gün seri'],
  ];
  $ekran.innerHTML = `
    ${kocBalonu(`Şimdiye kadar ${toplamSoru} soru çözdün, ${toplamDogru} tanesi doğru! ${v.resimler.length} resim yaptın. Harika gidiyorsun!`, 'mutlu')}
    <div class="kart"><h3>Becerilerim</h3><div class="cubuk-liste">${Object.values(ozet).map((k) => cubuk(k.ad, k.puan / 100, k.renk, `%${k.puan}`)).join('')}</div></div>
    <div class="kart"><h3>Rozetlerim</h3><div class="menu">${rozetler.map(([var_, s, ad]) => `<button style="opacity:${var_ ? 1 : 0.35}" disabled><span>${s}</span>${ad}</button>`).join('')}</div></div>`;
});

// ---------------- Bilgi (sınav günü) ----------------
ekranKaydet('bilgi', (p = {}) => {
  $ekran.innerHTML = `${kocBalonu('Sınav günü için küçük hatırlatmalar. Hepsini birlikte okuyalım!', 'mutlu')}
    <div class="kart"><ol class="ipucu-liste">${SINAV_GUNU_IPUCLARI.map((x) => `<li>${kacis(x)}</li>`).join('')}</ol>
    <button class="btn yesil tam" id="tamam">✅ Okudum, hazırım!</button></div>`;
  konus(SINAV_GUNU_IPUCLARI.join(' '));
  document.getElementById('tamam').onclick = () => {
    if (p.gorevId) { gunKaydi().gorevler[p.gorevId] = true; kaydet(); }
    git('ana');
  };
});

// ---------------- Veli ----------------
ekranKaydet('veliKapi', () => {
  const a = 3 + Math.floor(Math.random() * 6), b = 4 + Math.floor(Math.random() * 6);
  $ekran.innerHTML = `<div class="kart"><h2>👪 Veli bölümü</h2><p>Bu bölüm veliler içindir. Devam etmek için işlemi yapın:</p>
    <label class="alan" for="cvp">${a} × ${b} = ?</label><input type="text" inputmode="numeric" id="cvp"><br><br>
    <button class="btn" id="gir">Gir</button></div>`;
  document.getElementById('gir').onclick = () => {
    if (Number(document.getElementById('cvp').value) === a * b) git('veli');
    else document.getElementById('cvp').value = '';
  };
});

function veliOzeti() {
  const v = yukle();
  const turler = Object.fromEntries(Object.keys(TURLER).map((t) => { const b = koc.beceri(t); return [TURLER[t].ad, { cozulen: b.n, dogruYuzde: b.n ? Math.round((b.d / b.n) * 100) : null, seviye: b.seviye, ortSaniye: Math.round(b.sure || 0) }]; }));
  const gunler = Object.entries(v.gunler).slice(-14).map(([t, g]) => ({ tarih: t, soru: g.soru, dogru: g.dogru, dakika: Math.round(g.saniye / 60), resim: g.resim || 0 }));
  return {
    sinif: v.profil.sinif, sinavTarihi: v.profil.sinavTarihi, kalanGun: gunFarki(bugunAnahtari(), v.profil.sinavTarihi),
    alanlar: v.profil.alanlar, turler, gunler, denemeler: v.denemeler.slice(-5),
    resimOzDegerlendirme: v.resimler.slice(-5).map((r) => ({ tarih: r.tarih, tema: r.tema, oz: r.oz })),
  };
}

ekranKaydet('veli', async () => {
  const v = yukle();
  const gunler = Object.entries(v.gunler).sort().slice(-14);
  const enCok = Math.max(1, ...gunler.map(([, g]) => g.saniye));
  const surum = (android() && android().surum && android().surum()) || window.BILSKOC_SURUM;
  $ekran.innerHTML = `
    <div class="kart"><h2>👪 Veli paneli</h2>
      <p class="soluk kucuk">Bilskoç ${kacis(surum)} · ${hesap() ? 'İlerleme hesaba kaydediliyor.' : 'Veriler yalnızca bu cihazda tutulur.'}</p>
      <h3>Son 14 gün (dakika)</h3>
      <div class="cubuk-liste">${gunler.map(([t, g]) => cubuk(guzelTarih(t).split(' ').slice(0, 2).join(' '), g.saniye / enCok, '#7e57c2', `${Math.round(g.saniye / 60)} dk`)).join('') || '<p class="soluk">Henüz çalışma yok.</p>'}</div>
    </div>
    <div class="kart"><h3>Soru türlerine göre</h3><table class="tablo"><tr><th>Tür</th><th>Çözülen</th><th>Doğru</th><th>Seviye</th></tr>
      ${Object.entries(TURLER).map(([id, t]) => { const b = koc.beceri(id); return `<tr><td>${t.simge} ${kacis(t.ad)}</td><td>${b.n}</td><td>${b.n ? '%' + Math.round((b.d / b.n) * 100) : '–'}</td><td>${b.seviye}/3</td></tr>`; }).join('')}
    </table><p class="kucuk soluk">Koç, %80'in üzerinde başarı görünce seviyeyi yükseltir; zorlandığı türlere daha sık soru verir.</p></div>
    <div class="kart"><h3>Denemeler</h3>${v.denemeler.length ? `<table class="tablo"><tr><th>Tarih</th><th>Doğru</th><th>Boş</th><th>Süre</th></tr>${v.denemeler.slice(-8).reverse().map((d) => `<tr><td>${d.tarih}</td><td>${d.dogru}/${d.toplam}</td><td>${d.bos}</td><td>${Math.round(d.saniye / 60)} dk</td></tr>`).join('')}</table>` : '<p class="soluk">Henüz deneme yapılmadı.</p>'}</div>
    <div class="kart hesap-kart"><h3>☁️ Hesap ve ilerleme kaydı</h3>${hesap()
      ? `<p><b>${kacis(hesap().kullanici)}</b> olarak giriş yapıldı. İlerleme her çalışmadan sonra Bilskoç sunucusuna kaydedilir; başka bir cihazda aynı hesapla giriş yaparak devam edebilirsiniz.</p>
        <p class="kucuk soluk" id="sonEsit">Son kayıt: ${sonEsitleme() ? new Date(sonEsitleme()).toLocaleString('tr-TR') : 'henüz yok'}</p>
        <div class="satir"><button class="btn" id="esitleBtn">🔄 Şimdi kaydet</button><button class="btn acik" id="cikisBtn">🚪 Çıkış yap</button></div>`
      : `<p>Şu an ilerleme yalnızca bu cihazda. Hesap açarsanız telefon değişse ya da uygulama silinse bile ilerleme kaybolmaz. E-posta gerekmez, yalnızca kullanıcı adı ve şifre.</p>
        <div class="satir"><button class="btn" id="hKayit">✨ Kayıt ol</button><button class="btn acik" id="hGiris">🔑 Giriş yap</button></div>`}</div>
    <div class="kart" id="yzAnaliz" hidden><h3>🤖 Yapay zekâ koçunun analizi</h3><p class="kucuk soluk">Çalışma özetini (ad ve resimler gönderilmeden) yapay zekâya gönderir ve önümüzdeki günler için öneri alır.</p>
      <button class="btn" id="analizBtn">Analiz iste</button><div id="analizMetin" class="yz-yorum" style="margin-top:10px" hidden></div></div>
    <div class="kart"><h3>Ayarlar</h3>
      <label class="alan" for="ad">Çocuğun adı</label><input type="text" id="ad" value="${kacis(v.profil.ad)}">
      <label class="alan" for="tarih">Sınav tarihi</label><input type="date" id="tarih" value="${v.profil.sinavTarihi}">
      <div class="secim" style="margin-top:12px">
        <label><input type="checkbox" id="resimAlan" ${v.profil.alanlar.includes('resim') ? 'checked' : ''}> Resim alanı</label>
        <label><input type="checkbox" id="ses" ${v.ayarlar.ses ? 'checked' : ''}> Ses</label>
        <label><input type="checkbox" id="oku" ${v.ayarlar.otomatikOku ? 'checked' : ''}> Soruları otomatik oku</label>
      </div>
      <details style="margin-top:12px"><summary><b>Yapay zekâ koçu (isteğe bağlı)</b></summary>
        <p class="kucuk soluk">Sunucuda ANTHROPIC_API_KEY tanımlıysa resimlere ve çalışma özetine yapay zekâ yorumu gelir. Sunucuda BILSKOC_KOD tanımladıysanız aynı kodu buraya yazın.</p>
        <label class="alan" for="yzAdres">Sunucu adresi (boş = varsayılan)</label><input type="url" id="yzAdres" placeholder="https://bilskoc.pages.dev" value="${kacis(v.ayarlar.yzAdres)}">
        <label class="alan" for="yzKod">Aile kodu</label><input type="password" id="yzKod" value="${kacis(v.ayarlar.yzKod)}">
        <p id="yzDurum" class="kucuk"></p>
      </details>
      <div class="satir" style="margin-top:14px"><button class="btn" id="kaydetAyar">💾 Kaydet</button></div>
    </div>
    <div class="kart"><h3>Yedek ve güncelleme</h3><div class="satir">
      <button class="btn acik" id="yedekAl">⬇️ Yedek al</button>
      <label class="btn acik" style="cursor:pointer">⬆️ Yedeği yükle<input type="file" id="yedekYukle" accept=".json,application/json" hidden></label>
      ${android() && android().guncellemeDenetle ? '<button class="btn acik" id="guncelle">🔄 Güncellemeleri denetle</button>' : ''}
      <button class="btn acik" id="sifirla" style="color:#c62828">🗑️ Her şeyi sıfırla</button></div></div>`;

  document.getElementById('kaydetAyar').onclick = () => {
    v.profil.ad = document.getElementById('ad').value.trim();
    v.profil.sinavTarihi = document.getElementById('tarih').value || v.profil.sinavTarihi;
    v.profil.alanlar = ['genel', ...(document.getElementById('resimAlan').checked ? ['resim'] : [])];
    v.ayarlar.ses = document.getElementById('ses').checked;
    v.ayarlar.otomatikOku = document.getElementById('oku').checked;
    v.ayarlar.yzAdres = document.getElementById('yzAdres').value.trim();
    v.ayarlar.yzKod = document.getElementById('yzKod').value;
    kaydet();
    yzDurumunuSifirla();
    git('veli');
  };
  document.getElementById('yedekAl').onclick = () => {
    const metin = disaAktar();
    if (android() && android().dosyaKaydet) { android().dosyaKaydet(`bilskoc-yedek-${bugunAnahtari()}.json`, metin); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' }));
    a.download = `bilskoc-yedek-${bugunAnahtari()}.json`;
    a.click();
  };
  document.getElementById('yedekYukle').onchange = async (e) => {
    try { iceAktar(await e.target.files[0].text()); alert('Yedek yüklendi.'); git('ana'); } catch (err) { alert('Yedek yüklenemedi: ' + err.message); }
  };
  document.getElementById('sifirla').onclick = async () => {
    const mesaj = hesap() ? 'Bu cihazdaki ilerleme silinecek ve hesaptan çıkış yapılacak (hesaptaki kayıt korunur). Emin misiniz?' : 'Bütün ilerleme, resimler ve ayarlar silinecek. Emin misiniz?';
    if (confirm(mesaj)) { await cikisYap(); sifirla(); git('kurulum'); }
  };
  const hk = document.getElementById('hKayit');
  if (hk) { hk.onclick = () => git('hesap', { kayit: true }); document.getElementById('hGiris').onclick = () => git('hesap', { kayit: false }); }
  const eb = document.getElementById('esitleBtn');
  if (eb) eb.onclick = async () => {
    eb.disabled = true; eb.textContent = 'Kaydediliyor…';
    const sonuc = await esitle();
    if (sonuc === 'indirildi') return git('veli');
    eb.disabled = false; eb.textContent = '🔄 Şimdi kaydet';
    document.getElementById('sonEsit').textContent = sonuc === 'hata' ? '⚠️ Sunucuya ulaşılamadı; internet gelince otomatik denenecek.'
      : sonuc === 'giris-yok' ? 'Oturum süresi dolmuş; yeniden giriş yapın.' : 'Son kayıt: ' + new Date().toLocaleString('tr-TR');
  };
  const cb = document.getElementById('cikisBtn');
  if (cb) cb.onclick = async () => {
    if (!confirm('Hesaptan çıkılsın mı? Bu cihazdaki ilerleme kalır, ama artık hesaba kaydedilmez.')) return;
    await cikisYap(); git('veli');
  };
  const gb = document.getElementById('guncelle');
  if (gb) gb.onclick = () => android().guncellemeDenetle();

  const hazir = await yzHazirMi();
  const yd = document.getElementById('yzDurum');
  if (yd) yd.textContent = hazir ? '✅ Yapay zekâ koçu çalışıyor.' : '⚪ Yapay zekâ koçu şu an kapalı; uygulama çevrimdışı koçla çalışıyor.';
  if (hazir && document.getElementById('yzAnaliz')) {
    document.getElementById('yzAnaliz').hidden = false;
    document.getElementById('analizBtn').onclick = async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      const m = document.getElementById('analizMetin'); m.hidden = false; m.textContent = 'Analiz hazırlanıyor…';
      try { m.textContent = await veliAnalizi(veliOzeti()); } catch (err) { m.textContent = 'Ulaşılamadı: ' + err.message; btn.disabled = false; }
    };
  }
});

// ---------------- Başlangıç ----------------
document.getElementById('markaIkon').innerHTML = maskotSVG('mutlu');
document.getElementById('geriBtn').onclick = () => git('ana');
document.getElementById('sesBtn').onclick = (e) => {
  const v = yukle();
  v.ayarlar.ses = !v.ayarlar.ses; kaydet();
  e.currentTarget.textContent = v.ayarlar.ses ? '🔊' : '🔇';
  if (!v.ayarlar.ses) sustur();
};
document.getElementById('sesBtn').textContent = yukle().ayarlar.ses ? '🔊' : '🔇';

// Android kabuğu yeni sürüm bulduğunda bu işlevi çağırır
window.bilskocGuncelleme = (surum, notlar) => {
  const k = document.getElementById('guncelleme');
  k.innerHTML = `<span>🎁 Bilskoç ${kacis(surum)} hazır! ${kacis(notlar || '')}</span><button class="btn sari" id="kurBtn">Güncelle</button>`;
  k.hidden = false;
  document.getElementById('kurBtn').onclick = () => { android().guncellemeyiKur(); k.hidden = true; };
};
// Android geri tuşu
window.bilskocGeri = () => {
  const ekran = document.getElementById('geriBtn');
  if (!ekran.hidden) { git('ana'); return true; }
  return false;
};

if ('serviceWorker' in navigator && location.protocol === 'https:' && !android()) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

git(yukle().profil.kurulum ? 'ana' : 'kurulum');
eslemeyiBaslat();
