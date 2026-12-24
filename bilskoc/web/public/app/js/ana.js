// Bilskoç — ana modül: ekranlar (kurulum, ana sayfa, soru oturumu, sonuç, serbest çalışma, plan, veli)
import { $ekran, ekranKaydet, ekranDinle, git, kocBalonu, kocGuncelle, zamanlayici, kacis, konfeti, yildizGuncelle } from './arayuz.js';
import { yukle, kaydet, gunKaydi, bugunAnahtari, sifirla, disaAktar, iceAktar } from './depo.js';
import { TURLER, KATEGORILER } from './sorular.js';
import * as tekrar from './tekrar.js';
import { mesgulAyarla, ekranDenetle, hatirlatmaUygula, sureDolduMu, bugunkuKullanim, gunlukSinir } from './sure.js';
import { gunlukRapor, raporuPaylas, ardArdaGun, haftalikOzet } from './rapor.js';
import { resimGalerisiHTML } from './resim.js';
import './sozlu.js';
import './video.js';
import { HARFLER, sec, karistir } from './yardimci.js';
import { konus, konusYZ, yzDestekDuyur, sustur, efekt, sesiHazirla } from './ses.js';
import * as koc from './koc.js';
import { gunPlani, takvim, guzelTarih, gunFarki, tarihEkle, SINAV_GUNU_IPUCLARI } from './plan.js';
import { maskotSVG } from './maskot.js';
import { yzHazirMi, veliAnalizi, yzDurumunuSifirla, soruyuAnlat } from './yz.js';
import './resim.js';
import './etkinlik.js';
import './sinav-sabahi.js';
import {
  hesap, cikisYap, esitle, sonEsitleme, veliCihaziMi, cocukCihaziMi, veliYetkisiVar, yoneticiMi, veliAyarKaydet,
  uzaktanSifirla, cocugaVer, yoneticiyeDon, veliOturumunuKapat, yenilemeIste, cocuklar, seciliCocuk, cocukSec, cocukEkle, cocukSil,
} from './hesap.js';
import { eslemeyiBaslat } from './hesap-ekran.js';

const android = () => window.BilskocAndroid;

// ---------------- Kurulum ----------------
ekranKaydet('kurulum', () => {
  if (veliCihaziMi()) return git('veli');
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
    ${hesap() ? '' : `<div class="kart hesap-kart"><p style="margin:0 0 10px"><b>Veli:</b> İlerlemenin kaybolmaması için veli hesabı açın ya da giriş yapın. Çocuk, velinin verdiği PIN ile girer.</p>
      <div class="satir"><button class="btn" data-hesap="kayit">✨ Hesap aç</button><button class="btn acik" data-hesap="veli">👪 Veli girişi</button><button class="btn acik" data-hesap="cocuk">🧒 Çocuk girişi</button></div></div>`}`;
  $ekran.querySelectorAll('[data-hesap]').forEach((b) => b.onclick = () => git('hesap', { sekme: b.dataset.hesap }));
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
    const var_ = g && (g.soru > 0 || g.resim || g.etkinlik || g.sozlu);
    const gunAdi = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'][new Date(t + 'T12:00:00').getDay()];
    h += `<span class="${var_ ? 'var' : ''} ${i === 0 ? 'bugun' : ''}" title="${t}"><small>${gunAdi}</small>${var_ ? '⭐' : Number(t.slice(8))}</span>`;
  }
  return h;
}

ekranKaydet('ana', () => {
  if (veliCihaziMi()) return git('veli');
  veliOturumunuKapat(); // çocuk cihazında veli panelinden çıkınca veli yetkisi kapanır
  const v = yukle();
  if (!v.profil.kurulum) return git('kurulum');
  const plan = gunPlani();
  const g = gunKaydi();
  // Sınav sabahı: uygulama o gün ilk açıldığında doğrudan sınav sabahı akışı gelir
  if (plan.evre === 'sinav' && !g.gorevler.sabah && !sessionStorage.getItem('sabahAcildi')) {
    sessionStorage.setItem('sabahAcildi', '1');
    return git('sinavSabahi', { gorevId: 'sabah' });
  }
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
    <div class="kart geri-sayim"><div class="gs-sol">${kalanMetni}</div>
      <div class="seri-cip"><span class="alev">🔥</span><b>${ardArda}</b><small>${ardArda >= 3 ? 'gün seri!' : 'gün seri'}</small></div></div>
    <div class="kart gorev-kart">
      <div class="gorev-baslik"><h2>Bugünün görevleri</h2><span class="sayac">${yapilan}/${hepsi}</span></div>
      <div class="gunluk-ilerleme" role="progressbar" aria-valuenow="${yapilan}" aria-valuemax="${hepsi}"><div style="width:${hepsi ? Math.round((yapilan / hepsi) * 100) : 0}%"></div></div>
      <div class="gorevler">${plan.gorevler.map((x, sira) => {
        const bitti = !!g.gorevler[x.id];
        const siradaki = !bitti && plan.gorevler.findIndex((y) => !g.gorevler[y.id]) === sira;
        return `
        <button class="gorev ${bitti ? 'bitti' : ''} ${siradaki ? 'siradaki' : ''}" data-gorev="${x.id}">
          <span class="simge">${x.simge}</span><span class="gorev-metin"><span class="ad">${kacis(x.ad)}</span><span class="acik">${kacis(x.acik)}</span></span>
          <span class="durum" aria-label="${bitti ? 'Bitti' : 'Başla'}">${bitti ? '✓' : siradaki ? 'Başla' : '▶'}</span>
        </button>`;
      }).join('')}</div>
      <p class="kucuk soluk" style="margin-bottom:0">💡 ${kacis(plan.not)}</p>
    </div>
    <h3 class="bolum-baslik">Çalışma köşesi</h3>
    <div class="menu ana-menu">
      <button data-git="serbest"><span>🧩</span>Serbest Çalışma</button>
      <button data-git="resim"><span>🎨</span>Resim Atölyesi</button>
      <button data-git="etkinlikler"><span>🎲</span>Zekâ Oyunları</button>
      <button data-git="denemeSec"><span>📝</span>Deneme Sınavı</button>
      <button data-git="hataDefteri"><span>🔁</span>Hata Defterim${tekrar.bekleyenler().length ? ` <b class="rozet-sayi">${tekrar.bekleyenler().length}</b>` : ''}</button>
      <button data-git="sozlu"><span>🗣️</span>Sözlü Prova</button>
      <button data-git="plan"><span>📅</span>Çalışma Planı</button>
      <button data-git="ilerleme"><span>🏆</span>İlerlemem</button>
      <button data-git="veliKapi"><span>👪</span>Veli</button>
      <button data-git="video"><span>🎬</span>Nasıl kullanılır?</button>
    </div>
    <div class="kart seri-kart"><h3>Son 7 gün</h3><div class="seri">${seriHTML()}</div></div>
    ${hesap() ? '' : '<button class="hesap-serit" id="hesapSerit">☁️ İlerleme yalnızca bu cihazda. <b>Veli girişi / Çocuk girişi / Hesap aç</b></button>'}`;
  const hs = document.getElementById('hesapSerit');
  if (hs) hs.onclick = () => git('hesap', { sekme: 'veli' });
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
  else if (x.tip === 'tekrar') git('oturum', { mod: 'tekrar', adet: x.ayar.adet, gorevId: x.id, baslik: x.ad });
  else if (x.tip === 'sozlu') git('sozlu', { gorevId: x.id });
  else if (x.tip === 'resimProva') git('resimProva', { gorevId: x.id });
  else if (x.tip === 'sabah') git('sinavSabahi', { gorevId: x.id });
}

// ---------------- Sınav provası modu (tam ekran, üst çubuk gizli) ----------------
function provaModu(acik) {
  document.body.classList.toggle('prova-modu', acik);
  try {
    if (acik && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    if (!acik && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  } catch { /* tam ekran desteklenmiyor */ }
  const a = android();
  if (a && a.tamEkran) try { a.tamEkran(acik); } catch { /* eski sürüm */ }
}
ekranDinle((ad) => { if (ad !== 'oturum' && document.body.classList.contains('prova-modu')) provaModu(false); });

// ---------------- Hata defteri ----------------
ekranKaydet('hataDefteri', () => {
  const d = tekrar.defter();
  const bekleyen = tekrar.bekleyenler();
  const v = yukle();
  const m = !d.length ? 'Hata defterin boş! Yanlış yaptığın sorular buraya yazılır ve birkaç gün sonra yeniden sorulur.'
    : bekleyen.length ? `Hata defterinde ${d.length} soru var. Bugün ${bekleyen.length} tanesini tekrar etme zamanı!`
      : `Hata defterinde ${d.length} soru var. Bugün tekrar edilecek soru yok; sıradakiler birkaç gün sonra.`;
  const gruplar = {};
  d.forEach((k) => { gruplar[k.tur] = (gruplar[k.tur] || 0) + 1; });
  $ekran.innerHTML = `
    ${kocBalonu(m, bekleyen.length ? 'normal' : 'mutlu')}
    ${bekleyen.length ? `<button class="btn sari tam" id="tekrarBasla" style="margin-bottom:14px">🔁 ${Math.min(bekleyen.length, 12)} soruyu tekrar et</button>` : ''}
    <div class="kart"><h3>Nasıl çalışır?</h3><p class="kucuk">Yanlış yaptığın her soru deftere yazılır ve <b>1, 3 ve 7 gün sonra</b> yeniden sorulur. Üçünde de doğru yaparsan öğrenilmiş sayılır ve defterden çıkar. 🌟 Şimdiye kadar öğrenilen: <b>${v.ogrenilen || 0}</b></p></div>
    ${d.length ? `<div class="kart"><h3>Defterdeki sorular</h3><div class="cubuk-liste">${Object.entries(gruplar).sort((a, b) => b[1] - a[1]).map(([t, n]) => cubuk(TURLER[t].ad, n / d.length, '#ef6c00', String(n))).join('')}</div>
      <table class="tablo" style="margin-top:10px"><tr><th>Tür</th><th>Aşama</th><th>Sıradaki</th></tr>${d.slice().sort((a, b) => (a.sonraki < b.sonraki ? -1 : 1)).slice(0, 30).map((k) => `<tr><td>${TURLER[k.tur].simge} ${kacis(TURLER[k.tur].ad)}</td><td>${'●'.repeat(k.asama)}${'○'.repeat(3 - k.asama)}</td><td>${k.sonraki <= bugunAnahtari() ? '<b>bugün</b>' : guzelTarih(k.sonraki).split(' ').slice(0, 2).join(' ')}</td></tr>`).join('')}</table></div>` : ''}`;
  konus(m);
  const b = document.getElementById('tekrarBasla');
  if (b) b.onclick = () => git('oturum', { mod: 'tekrar', adet: 12, baslik: 'Hata Defteri', gorevId: gunPlani().gorevler.some((g) => g.id === 'tekrar') ? 'tekrar' : null });
});

// ---------------- Soru oturumu ----------------
const DENEME_DAGILIM = { analoji: 3, oruntu: 3, matris: 3, farkli: 2, ayna: 2, dondurme: 2, kup: 2, sekilsay: 1, katlama: 2, parca: 2, sayisal: 3, sozel: 2, hafiza: 1, dikkat: 1, aynisi: 1, golge: 2, iliski: 2, renkKelime: 1 };
function denemeListesi(adet) {
  const toplam = Object.values(DENEME_DAGILIM).reduce((a, b) => a + b, 0);
  let liste = [];
  for (const [t, n] of Object.entries(DENEME_DAGILIM)) for (let i = 0; i < Math.max(1, Math.round((n * adet) / toplam)); i++) liste.push(t);
  liste = karistir(liste).slice(0, adet);
  while (liste.length < adet) liste.push(sec(Object.keys(DENEME_DAGILIM)));
  // Kolaydan zora: sınavlar genellikle karışıktır; hafif bir artış veriyoruz
  return liste.map((t, i) => ({ tur: t, seviye: i < adet * 0.15 ? 2 : i < adet * 0.4 ? sec([2, 3]) : 3 }));
}

let oturum = null;
ekranKaydet('oturum', (p) => {
  const havuz = p.havuz === 'hepsi' || !p.havuz ? Object.keys(TURLER) : p.havuz;
  const tekrarListesi = p.mod === 'tekrar' ? tekrar.bekleyenler().slice(0, p.adet || 12) : null;
  oturum = {
    ...p, havuz, i: 0, sonuclar: [], seri: 0, baslangic: Date.now(),
    liste: p.mod === 'deneme' ? denemeListesi(p.adet) : null,
    tekrarListesi,
    adet: tekrarListesi ? tekrarListesi.length : p.adet,
    soruSuresi: p.mod === 'deneme' ? 50 : null,
  };
  if (p.mod === 'tekrar' && !oturum.adet) return git('hataDefteri');
  if (p.mod === 'deneme') denemeGiris(); else soruGoster();
});

function denemeGiris() {
  const m = `Sınav provasına hoş geldin! Gerçek sınavdaki gibi tablette, tam ekranda çalışacağız. ${oturum.adet} soru var ve her soru için 50 saniyen olacak. Sorular sesli okunacak, dikkatle dinle. Cevabını seçince sonraki soruya geçilir ve geri dönülmez. Hazır olduğunda başla düğmesine bas.`;
  $ekran.innerHTML = `${kocBalonu(m)}<div class="kart"><h3>📝 Sınav provası kuralları</h3><ul class="ipucu-liste">
    <li>Sessiz bir yerde otur, mümkünse kulaklık tak.</li><li>Ekran tam ekran olur; üstteki süre çubuğu azalır. Süre biterse soru boş sayılır.</li>
    <li>Bir soruyu geçince geri dönemezsin; bu yüzden acele etme ama takılıp da kalma.</li>
    <li>Bilmediğin soruda en mantıklı olanı seç.</li><li>Sınav bitince yanlışlarına birlikte bakacağız.</li></ul>
    <button class="btn sari tam" id="basla">▶️ Başla</button></div>`;
  konus(m);
  document.getElementById('basla').onclick = () => { provaModu(true); oturum.baslangic = Date.now(); soruGoster(); };
}

function soruGoster() {
  const o = oturum;
  if (o.i >= o.adet) return oturumBitir();
  let q;
  if (o.mod === 'deneme') q = tekrar.tohumluUret(o.liste[o.i].tur, o.liste[o.i].seviye);
  else if (o.mod === 'tekrar') q = tekrar.tekrarSorusu(o.tekrarListesi[o.i]);
  else {
    const tur = koc.turSec(o.havuz);
    q = tekrar.tohumluUret(tur, o.kolay ? Math.max(1, koc.seviyeAl(tur) - 1) : koc.seviyeAl(tur));
  }
  o.soru = q;
  if (q.ezber) return ezberGoster(q);
  soruCiz(q);
}

function ustBilgi(q) {
  const o = oturum;
  return `<div class="soru-ust"><span>${TURLER[q.tur].simge} ${kacis(TURLER[q.tur].ad)}</span><span>· Soru ${o.i + 1}/${o.adet}</span>
    ${o.mod === 'deneme' ? `<span class="sure" id="sure">⏱️ ${o.soruSuresi}</span><button class="prova-cik" id="provaCik" aria-label="Sınavdan çık">✖</button>`
      : o.mod === 'tekrar' ? `<span class="sure">🔁 Tekrar ${q.tekrarAsama + 1}/3</span>` : `<span class="sure">Seviye ${q.seviye}</span>`}</div>
    ${o.mod === 'deneme' ? '<div class="sure-cubugu"><div id="sureCubugu"></div></div>' : ''}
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
  sesiHazirla(q.aciklama);
  $ekran.querySelectorAll('.secenek').forEach((b) => b.onclick = () => cevapla(Number(b.dataset.i)));
  if (o.mod === 'deneme') {
    mesgulAyarla(true);
    const pc = document.getElementById('provaCik');
    if (pc) pc.onclick = () => { if (confirm('Sınav provasından çıkılsın mı? Bu deneme kaydedilmez.')) { provaModu(false); git('ana'); } };
    const bas = Date.now(), toplam = o.soruSuresi * 1000;
    let kalan = o.soruSuresi;
    const cubuk = document.getElementById('sureCubugu');
    const id = zamanlayici(() => {
      if (o.cevaplandi || o.soru !== q) return clearInterval(id);
      const gecen = Date.now() - bas;
      if (cubuk) { const oran = Math.max(0, 1 - gecen / toplam); cubuk.style.width = `${oran * 100}%`; cubuk.classList.toggle('az', oran < 0.2); }
      const yeni = Math.max(0, Math.ceil((toplam - gecen) / 1000));
      if (yeni !== kalan) {
        kalan = yeni;
        const el = document.getElementById('sure');
        if (el) { el.textContent = `⏱️ ${kalan}`; el.classList.toggle('az', kalan <= 10); }
        if (kalan === 10) efekt('tik');
      }
      if (kalan <= 0) { clearInterval(id); cevapla(-1); }
    }, 200, true);
  }
}

function cevapla(i) {
  const o = oturum, q = o.soru;
  if (o.cevaplandi) return;
  o.cevaplandi = true;
  sustur();
  const saniye = Math.round((Date.now() - o.soruBaslangic) / 1000);
  const dogru = i === q.dogru;
  const tekrarSonucu = tekrar.cevapIsle(q, dogru);
  const { seviyeDegisti } = koc.yanitKaydet(q.tur, dogru, saniye, o.mod === 'alistirma');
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
    if (tekrarSonucu === 'ogrenildi') mesaj += ' Bu soruyu artık öğrendin, hata defterinden çıktı! 🌟';
    else if (tekrarSonucu === 'ilerledi') mesaj += ' Bu soruyu birkaç gün sonra bir kez daha soracağım.';
  } else {
    mesaj = `${koc.teselli()} ${q.aciklama}`;
    if (seviyeDegisti === 'asagi') mesaj += ' Bu türde biraz daha kolay sorularla pekiştirelim.';
    if (tekrarSonucu === 'eklendi') mesaj += ' Bu soruyu hata defterine yazdım, yarın yeniden soracağım.';
    else if (tekrarSonucu === 'basa') mesaj += ' Bu soruya yarın yeniden bakacağız.';
  }
  const gb = document.getElementById('geriBildirim');
  gb.innerHTML = `<div class="geri-bildirim ${dogru ? 'iyi' : 'kotu'}">
      ${kocBalonu(kacis(mesaj), dogru ? 'mutlu' : 'dusunceli')}
      ${dogru ? `<div class="kucuk">💡 ${kacis(q.aciklama)}</div>` : `<div class="kucuk">🧭 Genel ipucu: ${kacis(TURLER[q.tur].ipucu)}</div>`}
      <div id="yzAnlatim"></div>
      <div class="satir"><button class="btn ${dogru ? 'yesil' : ''}" id="devam">${o.i + 1 >= o.adet ? 'Bitir 🏁' : 'Devam ➡️'}</button>
        <button class="btn acik" id="anlatBtn" hidden>🦉 Başka türlü anlat</button></div></div>`;
  konus(mesaj);
  document.getElementById('devam').onclick = () => { o.i += 1; soruGoster(); };
  if (!dogru) yzHazirMi().then((hazir) => {
    const ab = document.getElementById('anlatBtn');
    if (!hazir || !ab) return;
    ab.hidden = false;
    ab.onclick = async () => {
      ab.disabled = true; ab.textContent = '🦉 Düşünüyorum…';
      yzDestekDuyur();
      const alan = document.getElementById('yzAnlatim');
      try {
        const y = await soruyuAnlat(q, TURLER[q.tur].ad, TURLER[q.tur].ipucu);
        if (!document.body.contains(alan)) return;
        alan.innerHTML = `${kocBalonu(kacis(y.metin), 'mutlu')}${(y.anlatimlar || []).length > 1 ? `<details class="kucuk"><summary>İki ayrı anlatımı gör</summary>${y.anlatimlar.map((a) => `<p><b>${kacis(a.kaynak)}:</b> ${kacis(a.metin)}</p>`).join('')}</details>` : ''}`;
        ab.remove();
        konusYZ(y.metin);
      } catch (err) {
        ab.disabled = false; ab.textContent = '🦉 Başka türlü anlat';
        alan.innerHTML = `<p class="kucuk soluk">${kacis(err.message)}</p>`;
      }
    };
  });
  gb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function oturumBitir() {
  const o = oturum, v = yukle();
  provaModu(false);
  mesgulAyarla(false);
  const dogru = o.sonuclar.filter((s) => s.dogru).length;
  const toplam = o.sonuclar.length;
  const g = gunKaydi();
  if (o.gorevId) g.gorevler[o.gorevId] = true;
  v.yildiz += 2;
  let analiz = null;
  if (o.mod === 'deneme') {
    const turlere = {};
    o.sonuclar.forEach((s) => { turlere[s.tur] = turlere[s.tur] || [0, 0]; turlere[s.tur][0]++; if (s.dogru) turlere[s.tur][1]++; });
    const onceki = v.denemeler[v.denemeler.length - 1] || null;
    analiz = denemeAnalizi(o.sonuclar, turlere, onceki);
    v.denemeler.push({ tarih: bugunAnahtari(), toplam, dogru, bos: o.sonuclar.filter((s) => s.bos).length, turlere, saniye: Math.round((Date.now() - o.baslangic) / 1000), oneri: analiz.oneri });
  }
  kaydet();
  const oran = toplam ? dogru / toplam : 0;
  const yildiz = oran >= 0.85 ? 3 : oran >= 0.6 ? 2 : oran > 0.2 ? 1 : 0;
  const yorum = o.donus ? (oran >= 0.6 ? 'Harika, beynin ısındı! Şimdi devam edelim.' : 'Güzel, beynin ısındı! Şimdi devam edelim.')
    : analiz ? `${koc.oturumYorumu(o.sonuclar)} ${analiz.konusma}` : koc.oturumYorumu(o.sonuclar);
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
    ${analiz ? analiz.html : ''}
    ${yanlislar.length && !o.donus ? `<div class="kart"><h3>Yanlışlarına birlikte bakalım</h3><button class="btn acik" id="yanlisGoster">👀 ${yanlislar.length} soruyu göster</button><div id="yanlisListe"></div></div>` : ''}
    ${o.donus ? '<button class="btn sari tam" id="donus">➡️ Devam</button>' : '<div class="satir"><button class="btn sari" id="anaya">🏠 Ana sayfa</button><button class="btn acik" id="tekrar">🔁 Tekrar çalış</button></div>'}`;
  efekt('bitti');
  if (oran >= 0.6) konfeti();
  konus(yorum);
  if (o.donus) { document.getElementById('donus').onclick = () => git(o.donus.ekran, o.donus.param); return; }
  const cb = document.getElementById('calisBtn');
  if (cb) cb.onclick = () => git('oturum', { mod: 'alistirma', adet: 10, havuz: analiz.oneri, baslik: 'Denemeden sonra' });
  document.getElementById('anaya').onclick = () => git('ana');
  document.getElementById('tekrar').onclick = () => (o.mod === 'tekrar' ? git('hataDefteri') : git('oturum', { mod: o.mod, adet: o.adet, havuz: o.havuz, baslik: o.baslik }));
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

// Deneme sonrası analiz: önceki denemeyle karşılaştırma, süre kullanımı ve "en çok şuna çalış"
function denemeAnalizi(sonuclar, turlere, onceki) {
  const toplam = sonuclar.length, dogru = sonuclar.filter((s) => s.dogru).length;
  const yuzde = toplam ? Math.round((dogru / toplam) * 100) : 0;
  const bos = sonuclar.filter((s) => s.bos).length;
  const cevaplanan = sonuclar.filter((s) => !s.bos);
  const ortSure = cevaplanan.length ? Math.round(cevaplanan.reduce((a, s) => a + s.saniye, 0) / cevaplanan.length) : 0;
  const hizliYanlis = sonuclar.filter((s) => !s.dogru && !s.bos && s.saniye < 8).length;
  const oncekiYuzde = onceki && onceki.toplam ? Math.round((onceki.dogru / onceki.toplam) * 100) : null;
  const turSirasi = Object.entries(turlere).map(([t, [n, d]]) => ({ t, n, d, o: d / n })).sort((a, b) => a.o - b.o || b.n - a.n);
  const zor = turSirasi.filter((x) => x.d < x.n).slice(0, 3);
  const oneri = zor.map((x) => x.t);
  const satirlar = [];
  if (oncekiYuzde !== null) {
    const fark = yuzde - oncekiYuzde;
    satirlar.push(fark > 0 ? `📈 Önceki denemeye göre <b>%${fark}</b> daha iyi! (%${oncekiYuzde} → %${yuzde})`
      : fark === 0 ? `➡️ Önceki denemeyle aynı: %${yuzde}` : `📉 Önceki deneme %${oncekiYuzde}, bu deneme %${yuzde}. Olur böyle günler; önemli olan öğrenmek.`);
  }
  satirlar.push(`⏱️ Soru başına ortalama <b>${ortSure} saniye</b> düşündün.${bos ? ` <b>${bos}</b> soruda süre bitti.` : ' Hiçbir soruda süre bitmedi, harika!'}`);
  if (hizliYanlis >= 2) satirlar.push(`🐢 ${hizliYanlis} soruyu çok hızlı (8 saniyeden kısa) cevaplayıp yanlış yaptın. Sınavda acele etme; her seçeneğe bir kez bak.`);
  else if (bos >= 3) satirlar.push('🐇 Birkaç soruda süre bitti. Takıldığın soruda en mantıklı olanı seçip geçmeyi dene.');
  const konusma = !oneri.length ? 'Bütün türlerde çok iyiydin!'
    : `En çok ${oneri.slice(0, 2).map((t) => TURLER[t].ad).join(' ve ')} sorularında zorlandın. Şimdi bunlara birlikte çalışalım.`;
  const html = `<div class="kart deneme-analiz"><h3>🔎 Deneme analizi</h3><ul class="analiz-liste">${satirlar.map((x) => `<li>${x}</li>`).join('')}</ul>
    ${oneri.length ? `<h3 style="margin-top:12px">🎯 En çok şuna çalış</h3><ol class="oneri-liste">${zor.map((x) => `<li><b>${TURLER[x.t].simge} ${kacis(TURLER[x.t].ad)}</b> <span class="soluk">(${x.d}/${x.n})</span><br><span class="kucuk">💡 ${kacis(TURLER[x.t].ipucu)}</span></li>`).join('')}</ol>
      <button class="btn sari tam" id="calisBtn">💪 Şimdi bunlara 10 soru çalış</button>` : '<p>🏆 Yanlış yaptığın tür yok. Muhteşem!</p>'}</div>`;
  return { oneri, html, konusma, yuzde };
}

function cubuk(ad, oran, renk, sag) {
  return `<div class="cubuk"><span>${kacis(ad)}</span><div class="bar"><div style="width:${Math.round(oran * 100)}%;background:${renk}"></div></div><span>${sag}</span></div>`;
}

// ---------------- Deneme seçimi ----------------
ekranKaydet('denemeSec', () => {
  const v = yukle();
  const son = v.denemeler.slice(-5).reverse();
  $ekran.innerHTML = `
    ${kocBalonu('Deneme sınavı, gerçek sınavın provasıdır. Süreli sorular gelir ve cevaplarını sınav bitince görürsün. Sonunda en çok neye çalışman gerektiğini birlikte bulacağız.')}
    <div class="menu">
      <button data-adet="15"><span>⏱️</span>Kısa deneme<br><small>15 soru</small></button>
      <button data-adet="30"><span>📝</span>Deneme<br><small>30 soru</small></button>
      <button data-adet="50"><span>🏁</span>Uzun deneme<br><small>50 soru</small></button>
    </div>
    ${son.length ? `<div class="kart" style="margin-top:14px"><h3>Önceki denemelerin</h3>
      <div class="cubuk-liste">${son.slice().reverse().map((d) => cubuk(guzelTarih(d.tarih).split(' ').slice(0, 2).join(' '), d.dogru / d.toplam, '#43a047', `%${Math.round((d.dogru / d.toplam) * 100)}`)).join('')}</div>
      <table class="tablo" style="margin-top:8px"><tr><th>Tarih</th><th>Doğru</th><th>Boş</th><th>Süre</th></tr>
      ${son.map((d) => `<tr><td>${d.tarih}</td><td>${d.dogru}/${d.toplam}</td><td>${d.bos || 0}</td><td>${Math.round(d.saniye / 60)} dk</td></tr>`).join('')}</table>
      ${son[0].oneri && son[0].oneri.length ? `<p class="kucuk">🎯 Son denemeden sonra çalışılacaklar: <b>${son[0].oneri.map((t) => kacis(TURLER[t].ad)).join(', ')}</b></p><button class="btn acik tam" id="oneriCalis">💪 Bunlara 10 soru çalış</button>` : ''}</div>` : ''}`;
  const oc = document.getElementById('oneriCalis');
  if (oc) oc.onclick = () => git('oturum', { mod: 'alistirma', adet: 10, havuz: son[0].oneri, baslik: 'Denemeden sonra' });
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
ekranKaydet('veliKapi', (p = {}) => {
  if (veliYetkisiVar()) return git('veli');
  if (hesap() && !p.cevrimdisi) return git('veliSifre');
  const a = 3 + Math.floor(Math.random() * 6), b = 4 + Math.floor(Math.random() * 6);
  $ekran.innerHTML = `<div class="kart"><h2>👪 Veli bölümü</h2>${p.cevrimdisi ? '<p class="kucuk soluk">İnternet olmadığı için veli şifresi denetlenemedi.</p>' : ''}<p>Bu bölüm veliler içindir. Devam etmek için işlemi yapın:</p>
    <label class="alan" for="cvp">${a} × ${b} = ?</label><input type="text" inputmode="numeric" id="cvp"><br><br>
    <button class="btn" id="gir">Gir</button></div>`;
  document.getElementById('gir').onclick = () => {
    if (Number(document.getElementById('cvp').value) === a * b) git('veli', { cevrimdisi: !!p.cevrimdisi });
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

function hesapKarti() {
  const h = hesap();
  if (!h) {
    return `<div class="kart hesap-kart"><h3>☁️ Veli hesabı</h3>
      <p>Şu an ilerleme yalnızca bu cihazda. Veli hesabı açarsanız telefon değişse ya da uygulama silinse bile ilerleme kaybolmaz; kendi telefonunuzdan çocuğun ilerlemesini izleyip ayarlarını yönetirsiniz. E-posta gerekmez.</p>
      <div class="satir"><button class="btn" data-hesap="kayit">✨ Hesap aç</button><button class="btn acik" data-hesap="veli">👪 Veli girişi</button><button class="btn acik" data-hesap="cocuk">🧒 Çocuk girişi</button></div></div>`;
  }
  const veliCihazi = veliCihaziMi();
  return `<div class="kart hesap-kart"><h3>☁️ Veli hesabı: ${kacis(h.kullanici)}</h3>
    ${h.donus ? `<p class="yonetici-serit">👑 Yönetici (${kacis(h.donus.kullanici)}) olarak bu hesaptasınız. <button class="btn kucuk-btn" id="yDon">Yönetici paneline dön</button></p>` : ''}
    <p>${veliCihazi ? 'Bu bir <b>veli cihazı</b>: çocuğun ilerlemesini sunucudan görüyorsunuz; yaptığınız ayar değişiklikleri çocuğun cihazına da geçer.'
      : 'Bu cihaz <b>çocuğun çalışma cihazı</b>: ilerleme her çalışmadan sonra sunucuya kaydedilir.'}</p>
    <p class="kucuk soluk" id="sonEsit">${veliCihazi ? 'Son yenileme' : 'Son kayıt'}: ${sonEsitleme() ? new Date(sonEsitleme()).toLocaleString('tr-TR') : 'henüz yok'}</p>
    <div class="satir">
      <button class="btn" id="esitleBtn">🔄 ${veliCihazi ? 'Yenile' : 'Şimdi kaydet'}</button>
      ${veliCihazi ? '<button class="btn acik" id="cocugaVerBtn">🧒 Bu cihazı çocuğa ver</button>' : ''}
      <button class="btn acik" data-islem="pin">🔢 Çocuk PIN’i</button>
      <button class="btn acik" data-islem="sifre">🔑 Veli şifresi</button>
      ${yoneticiMi() ? '<button class="btn acik" id="yoneticiBtn">👑 Yönetici paneli</button>' : ''}
      <button class="btn acik" id="cikisBtn">🚪 Çıkış yap</button>
    </div></div>`;
}

ekranKaydet('veli', async (p = {}) => {
  if (!veliYetkisiVar() && hesap() && !p.cevrimdisi) return git('veliSifre');
  const v = yukle();
  const veliCihazi = veliCihaziMi();
  const gunler = Object.entries(v.gunler).sort().slice(-14);
  const enCok = Math.max(1, ...gunler.map(([, g]) => g.saniye));
  const surum = (android() && android().surum && android().surum()) || window.BILSKOC_SURUM;
  const liste = veliCihazi ? cocuklar() : [];
  const rapor = gunlukRapor();
  const hafta = haftalikOzet();
  const GUN_KISA = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];
  const kullanim = Math.round(bugunkuKullanim() / 60);
  $ekran.innerHTML = `
    ${veliCihazi || veliYetkisiVar() ? `<div class="cocuk-secici">${liste.length > 1 ? liste.map((c, i) => `<button class="${c.kimlik === seciliCocuk() ? 'secili' : ''}" data-cocuk="${kacis(c.kimlik)}">${['🦊', '🐼', '🦁', '🐸', '🐵', '🐧'][i % 6]} ${kacis(c.ad || 'Çocuk ' + (i + 1))}</button>`).join('') : ''}
      ${veliCihazi ? '<button class="acik" id="cocukEkleBtn">➕ Çocuk ekle</button>' : ''}</div>` : ''}
    <div class="kart rapor-kart"><div class="satir" style="justify-content:space-between"><h2 style="margin:0">📋 Bugünün raporu</h2><button class="btn kucuk-btn" id="raporPaylas">📤 Paylaş</button></div>
      <ul class="rapor">${rapor.satirlar.map(([sm, m]) => `<li><span>${sm}</span>${kacis(m)}</li>`).join('')}</ul>
      <details><summary class="kucuk">Önceki günlerin raporu</summary><div class="satir" style="margin-top:6px">${[1, 2, 3, 4, 5, 6].map((n) => { const t = tarihEkle(bugunAnahtari(), -n); return `<button class="btn acik kucuk-btn" data-rapor="${t}">${guzelTarih(t).split(' ').slice(0, 2).join(' ')}</button>`; }).join('')}</div><div id="eskiRapor"></div></details></div>
    <div class="kart hafta-kart"><div class="satir" style="justify-content:space-between"><h2 style="margin:0">📊 Son 7 günün özeti</h2><button class="btn kucuk-btn" id="haftaPaylas">📤 Paylaş</button></div>
      <table class="tablo hafta-tablo"><tr><th>Gün</th><th>dk</th><th>Soru</th><th>Doğru</th><th>Görev</th></tr>
        ${hafta.gunler.map((g) => `<tr class="${g.calisti ? '' : 'bos-gun'}"><td>${GUN_KISA[new Date(g.t + 'T12:00:00').getDay()]} ${Number(g.t.slice(8))}</td><td>${g.dakika || '–'}</td><td>${g.soru || '–'}</td><td>${g.soru ? '%' + Math.round((g.dogru / g.soru) * 100) : '–'}</td><td>${g.gorev ? `${g.biten}/${g.gorev}` : '–'}</td></tr>`).join('')}</table>
      <ul class="rapor">${hafta.satirlar.slice(1).map(([sm, m]) => `<li><span>${sm}</span>${kacis(m)}</li>`).join('')}</ul>
      ${hafta.oneriler.length ? `<h3>Ne yapmalı?</h3><ul class="ipucu-liste kucuk">${hafta.oneriler.map((o) => `<li>${kacis(o)}</li>`).join('')}</ul>` : ''}
      ${hafta.zorlanilan.length && !veliCihazi ? `<button class="btn acik tam" id="zorCalis" style="margin-top:8px">💪 Zorlandığı türlerden 10 soru başlat</button>` : ''}
      <button class="btn acik tam" id="sabahOnizle" style="margin-top:8px">🌅 Sınav sabahı ekranını önizle</button></div>
    <div class="kart"><h2>👪 Veli paneli${v.profil.ad ? ` · ${kacis(v.profil.ad)}` : ''}</h2>
      <p class="soluk kucuk">Bilskoç ${kacis(surum)} · ${hesap() ? (veliCihazi ? 'Çocuğun ilerlemesi sunucudan gösteriliyor.' : 'İlerleme hesaba kaydediliyor.') : 'Veriler yalnızca bu cihazda tutulur.'} · ⭐ ${v.yildiz || 0}</p>
      <h3>Son 14 gün (dakika)</h3>
      <div class="cubuk-liste">${gunler.map(([t, g]) => cubuk(guzelTarih(t).split(' ').slice(0, 2).join(' '), g.saniye / enCok, '#7e57c2', `${Math.round(g.saniye / 60)} dk`)).join('') || '<p class="soluk">Henüz çalışma yok.</p>'}</div>
    </div>
    ${hesapKarti()}
    <div class="kart"><h3>Soru türlerine göre</h3><table class="tablo"><tr><th>Tür</th><th>Çözülen</th><th>Doğru</th><th>Seviye</th></tr>
      ${Object.entries(TURLER).map(([id, t]) => { const b = koc.beceri(id); return `<tr><td>${t.simge} ${kacis(t.ad)}</td><td>${b.n}</td><td>${b.n ? '%' + Math.round((b.d / b.n) * 100) : '–'}</td><td>${b.seviye}/3</td></tr>`; }).join('')}
    </table><p class="kucuk soluk">Koç, %80'in üzerinde başarı görünce seviyeyi yükseltir; zorlandığı türlere daha sık soru verir.</p></div>
    <div class="kart"><h3>🎨 Resim galerisi</h3>${resimGalerisiHTML(v.resimler, 12)}</div>
    ${(v.sozlu || []).length ? `<div class="kart"><h3>🗣️ Sözlü cevaplar</h3><ul class="ipucu-liste">${v.sozlu.slice(-6).reverse().map((x) => `<li><b>${kacis(x.soru)}</b>${x.dokum ? `<br><span class="kucuk">“${kacis(x.dokum)}”</span>` : ''}${x.yz ? `<br><span class="kucuk soluk">🦉 ${kacis(x.yz)}</span>` : ''}</li>`).join('')}</ul></div>` : ''}
    <div class="kart"><h3>🔁 Hata defteri</h3><p class="kucuk">Defterde <b>${tekrar.defter().length}</b> soru var, bugün tekrar edilecek: <b>${tekrar.bekleyenler().length}</b>. Tekrarla öğrenilen: <b>${v.ogrenilen || 0}</b>. Yanlış yapılan sorular 1, 3 ve 7 gün sonra yeniden sorulur.</p></div>
    <div class="kart"><h3>Denemeler</h3>${v.denemeler.length ? `<table class="tablo"><tr><th>Tarih</th><th>Doğru</th><th>Boş</th><th>Süre</th></tr>${v.denemeler.slice(-8).reverse().map((d) => `<tr><td>${d.tarih}</td><td>${d.dogru}/${d.toplam}</td><td>${d.bos}</td><td>${Math.round(d.saniye / 60)} dk</td></tr>`).join('')}</table>` : '<p class="soluk">Henüz deneme yapılmadı.</p>'}</div>
    <div class="kart" id="yzAnaliz" hidden><h3>🤖 Yapay zekâ koçunun analizi</h3><p class="kucuk soluk">Çalışma özetini (ad ve resimler gönderilmeden) Gemini ve Groq'a ayrı ayrı gönderir; Gemini iki görüşü harmanlayıp önümüzdeki günler için öneri verir.</p>
      <button class="btn" id="analizBtn">Analiz iste</button><div id="analizMetin" class="yz-yorum" style="margin-top:10px" hidden></div></div>
    <div class="kart"><h3>Ayarlar</h3>
      <label class="alan" for="ad">Çocuğun adı</label><input type="text" id="ad" maxlength="20" value="${kacis(v.profil.ad)}">
      <label class="alan" for="tarih">Sınav tarihi</label><input type="date" id="tarih" value="${v.profil.sinavTarihi}">
      <div class="secim" style="margin-top:12px">
        <label><input type="checkbox" id="resimAlan" ${v.profil.alanlar.includes('resim') ? 'checked' : ''}> Resim alanı</label>
        <label><input type="checkbox" id="ses" ${v.ayarlar.ses ? 'checked' : ''}> Ses</label>
        <label><input type="checkbox" id="oku" ${v.ayarlar.otomatikOku ? 'checked' : ''}> Soruları otomatik oku</label>
      </div>
      <h3 style="margin-top:16px">⏱️ Ekran süresi ve hatırlatma</h3>
      <p class="kucuk soluk">Bugün kullanım: <b>${kullanim} dk</b>${gunlukSinir() ? ` / ${Math.round(gunlukSinir() / 60)} dk` : ''}.${sureDolduMu() ? ' <b>Bugünkü süre doldu.</b>' : ''}</p>
      <div class="ayar-izgara">
        <label class="alan" for="gunlukSure">Günlük en fazla süre</label>
        <select id="gunlukSure">${[0, 30, 45, 60, 90, 120].map((d) => `<option value="${d}" ${(v.ayarlar.gunlukSure || 0) === d ? 'selected' : ''}>${d ? d + ' dakika' : 'Sınırsız'}</option>`).join('')}</select>
        <label class="alan" for="molaAraligi">Mola hatırlatması</label>
        <select id="molaAraligi">${[0, 15, 20, 30, 45].map((d) => `<option value="${d}" ${(v.ayarlar.molaAraligi ?? 20) === d ? 'selected' : ''}>${d ? `Her ${d} dakikada 2 dk mola` : 'Kapalı'}</option>`).join('')}</select>
        <label class="alan" for="hatirlatma">Günlük çalışma hatırlatması (Android bildirimi)</label>
        <input type="time" id="hatirlatma" value="${kacis(v.ayarlar.hatirlatma || '')}">
      </div>
      ${sureDolduMu() || (v.ayarlar.gunlukSure && kullanim >= v.ayarlar.gunlukSure - 5) ? '<button class="btn acik kucuk-btn" id="ekSure" style="margin-top:8px">➕ Bugün için 15 dakika ek süre ver</button>' : ''}
      ${liste.length > 1 && seciliCocuk() !== liste[0].kimlik ? `<p style="margin-top:12px"><button class="btn acik kucuk-btn" id="cocukSilBtn" style="color:#c62828">🗑️ ${kacis(v.profil.ad || 'Bu çocuğu')} hesaptan sil</button></p>` : ''}
      <details style="margin-top:12px"><summary><b>Yapay zekâ koçu</b></summary>
        <p class="kucuk soluk">Resim yorumu, “başka türlü anlat” ve veli analizi için veli hesabıyla giriş gerekir. API anahtarlarını (Gemini, Groq) yönetici, yönetici panelinden girer.</p>
        <label class="alan" for="yzAdres">Sunucu adresi (boş = varsayılan)</label><input type="url" id="yzAdres" placeholder="https://bilskoc.bozkurtnecim.workers.dev" value="${kacis(v.ayarlar.yzAdres)}">
        <p id="yzDurum" class="kucuk"></p>
      </details>
      <p class="hata" id="ayarHata" hidden></p>
      <div class="satir" style="margin-top:14px"><button class="btn" id="kaydetAyar">💾 Kaydet</button></div>
    </div>
    <div class="kart"><h3>Yedek ve güncelleme</h3><div class="satir">
      <button class="btn acik" id="yedekAl">⬇️ Yedek al</button>
      ${veliCihazi ? '' : '<label class="btn acik" style="cursor:pointer">⬆️ Yedeği yükle<input type="file" id="yedekYukle" accept=".json,application/json" hidden></label>'}
      ${android() && android().guncellemeDenetle ? '<button class="btn acik" id="guncelle">🔄 Güncellemeleri denetle</button>' : ''}
      <button class="btn acik" id="sifirla" style="color:#c62828">🗑️ ${hesap() ? 'İlerlemeyi sıfırla' : 'Her şeyi sıfırla'}</button></div></div>`;

  const bagla = (id, fn) => { const e = document.getElementById(id); if (e) e.onclick = fn; };
  bagla('kaydetAyar', async (e) => {
    const btn = e.currentTarget;
    const ayar = {
      ad: document.getElementById('ad').value.trim(),
      sinavTarihi: document.getElementById('tarih').value || v.profil.sinavTarihi,
      alanlar: ['genel', ...(document.getElementById('resimAlan').checked ? ['resim'] : [])],
      ses: document.getElementById('ses').checked,
      otomatikOku: document.getElementById('oku').checked,
      gunlukSure: Number(document.getElementById('gunlukSure').value),
      molaAraligi: Number(document.getElementById('molaAraligi').value),
      hatirlatma: document.getElementById('hatirlatma').value || '',
    };
    const yv = yukle();
    yv.ayarlar.yzAdres = document.getElementById('yzAdres').value.trim();
    if (hesap() && veliYetkisiVar()) {
      btn.disabled = true; btn.textContent = 'Kaydediliyor…';
      try { await veliAyarKaydet(ayar); } catch (err) {
        btn.disabled = false; btn.textContent = '💾 Kaydet';
        const h = document.getElementById('ayarHata'); h.textContent = err.message; h.hidden = false; return;
      }
    } else {
      Object.assign(yv.profil, { ad: ayar.ad, sinavTarihi: ayar.sinavTarihi, alanlar: ayar.alanlar });
      Object.assign(yv.ayarlar, { ses: ayar.ses, otomatikOku: ayar.otomatikOku, gunlukSure: ayar.gunlukSure, molaAraligi: ayar.molaAraligi, hatirlatma: ayar.hatirlatma });
      kaydet();
    }
    hatirlatmaUygula();
    yzDurumunuSifirla();
    git('veli', p);
  });
  bagla('yedekAl', () => {
    const metin = disaAktar();
    if (android() && android().dosyaKaydet) { android().dosyaKaydet(`bilskoc-yedek-${bugunAnahtari()}.json`, metin); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' }));
    a.download = `bilskoc-yedek-${bugunAnahtari()}.json`;
    a.click();
  });
  const yy = document.getElementById('yedekYukle');
  if (yy) yy.onchange = async (e) => {
    try { iceAktar(await e.target.files[0].text()); alert('Yedek yüklendi.'); git('ana'); } catch (err) { alert('Yedek yüklenemedi: ' + err.message); }
  };
  bagla('sifirla', async () => {
    if (hesap()) {
      if (!confirm('Çocuğun bütün ilerlemesi (sorular, denemeler, resimler, yıldızlar) hesaptan ve bütün cihazlardan silinecek. Emin misiniz?')) return;
      try { await uzaktanSifirla(); } catch (err) { alert(err.message); return; }
      git('veli', p);
      return;
    }
    if (confirm('Bütün ilerleme, resimler ve ayarlar silinecek. Emin misiniz?')) { sifirla(); git('kurulum'); }
  });
  $ekran.querySelectorAll('[data-hesap]').forEach((b) => b.onclick = () => git('hesap', { sekme: b.dataset.hesap }));
  $ekran.querySelectorAll('[data-islem]').forEach((b) => b.onclick = () => git('hesapIslem', { tur: b.dataset.islem }));
  bagla('yoneticiBtn', () => git('yonetici'));
  bagla('yDon', async () => { await yoneticiyeDon(); git('yonetici'); });
  bagla('esitleBtn', async (e) => {
    const eb = e.currentTarget;
    eb.disabled = true; eb.textContent = 'Bekleyin…';
    const sonuc = await esitle();
    if (sonuc === 'indirildi') return git('veli', p);
    if (sonuc === 'giris-yok') return git('veli', p);
    eb.disabled = false; eb.textContent = veliCihazi ? '🔄 Yenile' : '🔄 Şimdi kaydet';
    document.getElementById('sonEsit').textContent = sonuc === 'hata' ? '⚠️ Sunucuya ulaşılamadı; internet gelince otomatik denenecek.' : 'Son kayıt: ' + new Date().toLocaleString('tr-TR');
  });
  bagla('cocugaVerBtn', async () => {
    if (!confirm('Bu cihaz çocuğun çalışma cihazı olacak. Veli paneline sonra veli şifresiyle girilir. Devam edilsin mi?')) return;
    try { yenilemeIste(await cocugaVer()); } catch (err) { alert(err.message); return; }
    git(yukle().profil.kurulum ? 'ana' : 'kurulum');
  });
  bagla('cikisBtn', async () => {
    const m = veliCihazi ? 'Hesaptan çıkılsın mı?' : 'Hesaptan çıkılsın mı? Bu cihazdaki ilerleme kalır ama artık hesaba kaydedilmez.';
    if (!confirm(m)) return;
    await cikisYap();
    if (veliCihazi) { sifirla(); git('kurulum'); } else git('veli', { cevrimdisi: true });
  });
  bagla('guncelle', () => android().guncellemeDenetle());
  bagla('raporPaylas', () => raporuPaylas(rapor.metin));
  bagla('haftaPaylas', () => raporuPaylas(hafta.metin));
  bagla('zorCalis', () => git('oturum', { mod: 'alistirma', adet: 10, havuz: hafta.zorlanilan.map((x) => x.t), baslik: 'Zorlandığı türler' }));
  bagla('sabahOnizle', () => git('sinavSabahi', { onizleme: true }));
  $ekran.querySelectorAll('[data-rapor]').forEach((b) => b.onclick = () => {
    const r = gunlukRapor(b.dataset.rapor);
    document.getElementById('eskiRapor').innerHTML = `<ul class="rapor">${r.satirlar.map(([sm, m]) => `<li><span>${sm}</span>${kacis(m)}</li>`).join('')}</ul><button class="btn acik kucuk-btn" id="eskiPaylas">📤 Paylaş</button>`;
    document.getElementById('eskiPaylas').onclick = () => raporuPaylas(r.metin);
  });
  $ekran.querySelectorAll('[data-cocuk]').forEach((b) => b.onclick = async () => {
    b.disabled = true;
    await cocukSec(b.dataset.cocuk);
    git('veli', p);
  });
  bagla('cocukEkleBtn', async () => {
    const ad = (prompt('Eklenecek çocuğun adı:') || '').trim();
    if (!ad) return;
    try { const c = await cocukEkle(ad); await cocukSec(c.kimlik); alert(`${ad} eklendi. Çocuk kendi cihazında ailenin kullanıcı adı ve aynı PIN ile girip adını seçer.`); } catch (err) { alert(err.message); }
    git('veli', p);
  });
  bagla('cocukSilBtn', async () => {
    if (prompt(`${v.profil.ad || 'Bu çocuk'} ve bütün ilerlemesi silinecek. Onaylamak için SİL yazın:`) !== 'SİL') return;
    try { await cocukSil(seciliCocuk()); } catch (err) { alert(err.message); return; }
    git('veli', p);
  });
  bagla('ekSure', async () => {
    const g = gunKaydi();
    const dakika = (g.ekSure || 0) + 15;
    if (hesap() && veliCihazi) {
      try { await veliAyarKaydet({ ekSure: { tarih: bugunAnahtari(), dakika } }); } catch (err) { alert(err.message); return; }
    } else { g.ekSure = dakika; kaydet(); }
    alert('Bugün için 15 dakika ek süre verildi.' + (veliCihazi ? ' Çocuğun cihazı bir sonraki eşitlemede alır.' : ''));
    git('veli', p);
  });

  const hazir = await yzHazirMi();
  const yd = document.getElementById('yzDurum');
  if (yd) yd.textContent = hazir ? '✅ Yapay zekâ koçu çalışıyor.' : '⚪ Yapay zekâ koçu şu an kapalı (hesapla giriş ve sunucuda anahtar gerekir); uygulama çevrimdışı koçla çalışıyor.';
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

ekranDinle(ekranDenetle);
if (!veliCihaziMi()) koc.zorlukGecisi();
hatirlatmaUygula();
git(yukle().profil.kurulum ? 'ana' : 'kurulum');
eslemeyiBaslat();
