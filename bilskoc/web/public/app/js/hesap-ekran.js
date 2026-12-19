// Bilskoç — hesap ekranları: veli girişi, çocuk girişi, hesap açma, cihaz seçimi, veli şifresi,
// PIN/şifre değiştirme ve yönetici paneli
import { $ekran, ekranKaydet, git, kacis, simdikiEkran } from './arayuz.js';
import { yukle } from './depo.js';
import {
  hesap, veliGirisi, kayitOl, cihazAyarla, cocukGirisi, esitle, catismayiCoz, veliDogrula, pinDegistir,
  sifreDegistir, yonetim, hesabaGir, yenilemeDinle, yenilemeIste, cocukCihaziMi,
} from './hesap.js';

const evGit = () => git(yukle().profil.kurulum || !cocukCihaziMi() ? 'ana' : 'kurulum');
const hataMetni = (err) => err.message || 'Bir hata oluştu.';

function formBagla(formId, isle) {
  const form = document.getElementById(formId);
  const hata = form.querySelector('.hata');
  const btn = form.querySelector('button[type=submit]');
  const yazi = btn.textContent;
  form.onsubmit = async (e) => {
    e.preventDefault();
    hata.hidden = true;
    btn.disabled = true; btn.textContent = 'Bekleyin…';
    try { await isle((m) => { throw new Error(m); }); } catch (err) {
      hata.textContent = hataMetni(err); hata.hidden = false;
    } finally { if (document.body.contains(btn)) { btn.disabled = false; btn.textContent = yazi; } }
  };
}
const deger = (id) => document.getElementById(id).value;

function catismaSor() {
  return new Promise((coz) => {
    $ekran.innerHTML = `<div class="kart hesap-kart"><h2>☁️ Hangi ilerleme kalsın?</h2>
      <p>Bu hesapta daha önce kaydedilmiş ilerleme var, bu cihazda da ilerleme var.</p>
      <button class="btn sari tam" id="sunucu">☁️ Hesaptaki ilerlemeyi bu cihaza getir</button>
      <p class="kucuk soluk">Bu cihazdaki ilerlemenin yerine geçer.</p>
      <button class="btn acik tam" id="cihaz">📱 Bu cihazdaki ilerlemeyi hesaba kaydet</button>
      <p class="kucuk soluk">Hesaptaki eski kaydın yerine geçer.</p></div>`;
    document.getElementById('sunucu').onclick = () => coz(true);
    document.getElementById('cihaz').onclick = () => coz(false);
  });
}
// Ailede birden fazla çocuk varsa "Sen hangisisin?" diye sorar; seçilen çocuğun kimliğini döner
function cocukSor(liste, baslik = '🧒 Sen hangisisin?') {
  return new Promise((coz) => {
    $ekran.innerHTML = `<div class="kart hesap-kart"><h2>${baslik}</h2>
      <div class="cocuk-liste">${liste.map((c, i) => `<button class="cihaz-secim" data-i="${i}"><span>${['🦊', '🐼', '🦁', '🐸', '🐵', '🐧'][i % 6]}</span><b>${kacis(c.ad || 'Çocuk ' + (i + 1))}</b></button>`).join('')}</div></div>`;
    $ekran.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => coz(liste[Number(b.dataset.i)].kimlik));
  });
}
async function girisSonrasi(sonuc) {
  if (sonuc === 'catisma') sonuc = await catismayiCoz(await catismaSor());
  if (sonuc === 'hata') alert('Giriş yapıldı ama ilerleme şu an eşitlenemedi; internet gelince otomatik denenecek.');
  evGit();
}

// ---------------- Giriş / kayıt ----------------
ekranKaydet('hesap', (p = {}) => {
  const sekme = p.sekme || 'veli';
  const h = hesap();
  if (h) {
    $ekran.innerHTML = `<div class="kart hesap-kart"><h2>☁️ Hesap</h2><p><b>${kacis(h.kullanici)}</b> ailesiyle giriş yapıldı (${h.rol === 'veli' ? 'veli cihazı' : 'çocuğun cihazı'}).</p>
      <button class="btn tam" id="tamam">Ana sayfaya dön</button></div>`;
    document.getElementById('tamam').onclick = evGit;
    return;
  }
  const sekmeler = [['veli', '👪 Veli girişi'], ['cocuk', '🧒 Çocuk girişi'], ['kayit', '✨ Hesap aç']];
  let form;
  if (sekme === 'veli') {
    form = `<p class="kucuk soluk">Velinin kullanıcı adı ve şifresiyle girin. Sonra bu cihazı kimin kullanacağını seçeceksiniz.</p>
      <label class="alan" for="kAd">Kullanıcı adı</label>
      <input type="text" id="kAd" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" required>
      <label class="alan" for="kSifre">Şifre</label>
      <input type="password" id="kSifre" autocomplete="current-password" maxlength="100" required>
      <p class="hata" role="alert" hidden></p>
      <button class="btn sari tam" type="submit">🔑 Giriş yap</button>`;
  } else if (sekme === 'cocuk') {
    form = `<p class="kucuk soluk">Velinin kullanıcı adını ve velinin sana verdiği PIN'i yaz.</p>
      <label class="alan" for="kAd">Ailenin kullanıcı adı</label>
      <input type="text" id="kAd" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" required>
      <label class="alan" for="kPin">PIN (4-6 rakam)</label>
      <input type="password" id="kPin" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6" required class="pin">
      <p class="hata" role="alert" hidden></p>
      <button class="btn sari tam" type="submit">🚀 Gir</button>`;
  } else {
    form = `<p class="kucuk soluk">Veli hesabı açınca çocuğun ilerlemesi Bilskoç sunucusuna kaydedilir. Telefon değişse ya da uygulama silinse bile kaldığı yerden devam eder. Veli kendi telefonundan ilerlemeyi izler ve ayarları yönetir. E-posta gerekmez.</p>
      <label class="alan" for="kAd">Veli kullanıcı adı</label>
      <input type="text" id="kAd" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" required placeholder="ör. ayse.yilmaz">
      <label class="alan" for="kSifre">Veli şifresi</label>
      <input type="password" id="kSifre" autocomplete="new-password" maxlength="100" required placeholder="En az 6 karakter">
      <label class="alan" for="kSifre2">Veli şifresi (tekrar)</label>
      <input type="password" id="kSifre2" autocomplete="new-password" maxlength="100" required>
      <label class="alan" for="kCocuk">Çocuğun adı</label>
      <input type="text" id="kCocuk" maxlength="20" value="${kacis(yukle().profil.ad)}">
      <label class="alan" for="kPin">Çocuk girişi için PIN (4-6 rakam)</label>
      <input type="password" id="kPin" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6" required class="pin">
      <p class="kucuk soluk" style="margin:6px 0 0">Çocuk kendi cihazında ailenin kullanıcı adı ve bu PIN ile girer; veli paneline giremez.</p>
      <p class="hata" role="alert" hidden></p>
      <button class="btn sari tam" type="submit">✨ Hesap aç</button>
      <p class="kucuk soluk">Şifreyi bir yere not edin; e-posta olmadığı için unutulursa yalnızca yönetici sıfırlayabilir.</p>`;
  }
  $ekran.innerHTML = `
    <div class="kart hesap-kart">
      <div class="sekmeler">${sekmeler.map(([id, ad]) => `<button class="${id === sekme ? 'secili' : ''}" data-sekme="${id}">${ad}</button>`).join('')}</div>
      <form id="hesapForm" autocomplete="on">${form}</form>
      ${!yukle().profil.kurulum ? '<button class="btn acik tam" id="kGec" style="margin-top:12px">Hesapsız devam et</button>' : ''}
    </div>`;
  $ekran.querySelectorAll('[data-sekme]').forEach((b) => b.onclick = () => git('hesap', { sekme: b.dataset.sekme }));
  const gec = document.getElementById('kGec');
  if (gec) gec.onclick = () => git('kurulum');
  formBagla('hesapForm', async (hata) => {
    const ad = deger('kAd').trim();
    if (sekme === 'cocuk') {
      const pin = deger('kPin');
      let sonuc = await cocukGirisi(ad, pin);
      if (sonuc && sonuc.secim) sonuc = await cocukGirisi(ad, pin, await cocukSor(sonuc.cocuklar));
      return girisSonrasi(sonuc);
    }
    if (sekme === 'veli') return git('cihazSec', await veliGirisi(ad, deger('kSifre')));
    if (deger('kSifre') !== deger('kSifre2')) hata('Şifreler aynı değil.');
    if (!/^\d{4,6}$/.test(deger('kPin'))) hata('PIN 4-6 rakam olmalı.');
    git('cihazSec', await kayitOl(ad, deger('kSifre'), deger('kPin'), deger('kCocuk').trim()));
  });
});

// ---------------- Bu cihazı kim kullanacak? ----------------
ekranKaydet('cihazSec', (giris) => {
  $ekran.innerHTML = `<div class="kart hesap-kart"><h2>📱 Bu cihazı kim kullanacak?</h2>
    <p class="kucuk soluk"><b>${kacis(giris.kullanici)}</b> olarak giriş yapıldı.</p>
    <button class="cihaz-secim" id="cCocuk"><span>🧒</span><b>Çocuğum burada çalışacak</b><small>Sorular, oyunlar ve resimler bu cihazda; ilerleme otomatik kaydedilir. Veli paneli şifreyle açılır.</small></button>
    <div id="pinAlan" hidden>
      <form id="pinForm"><label class="alan" for="cPin">Önce çocuk için bir PIN belirleyin (4-6 rakam)</label>
      <input type="password" id="cPin" inputmode="numeric" pattern="[0-9]*" maxlength="6" required class="pin">
      <p class="hata" role="alert" hidden></p><button class="btn sari tam" type="submit">Devam</button></form>
    </div>
    <button class="cihaz-secim" id="cVeli"><span>👪</span><b>Ben kullanacağım (veli cihazı)</b><small>Çocuğun ilerlemesini uzaktan izleyin, ayarlarını değiştirin.</small></button>
  </div>`;
  const bitir = async (kim, pin) => {
    const liste = giris.cocuklar || [];
    const cocuk = kim === 'cocuk' && liste.length > 1 ? await cocukSor(liste, '🧒 Bu cihazda hangi çocuk çalışacak?') : undefined;
    return girisSonrasi(await cihazAyarla(giris, kim, pin, cocuk));
  };
  document.getElementById('cCocuk').onclick = async (e) => {
    if (giris.pinVar === false) { document.getElementById('pinAlan').hidden = false; document.getElementById('cPin').focus(); return; }
    e.currentTarget.disabled = true;
    try { await bitir('cocuk'); } catch (err) { alert(hataMetni(err)); e.currentTarget.disabled = false; }
  };
  document.getElementById('cVeli').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try { await bitir('veli'); } catch (err) { alert(hataMetni(err)); e.currentTarget.disabled = false; }
  };
  formBagla('pinForm', async (hata) => {
    if (!/^\d{4,6}$/.test(deger('cPin'))) hata('PIN 4-6 rakam olmalı.');
    await bitir('cocuk', deger('cPin'));
  });
});

// ---------------- Çocuğun cihazında veli paneli kapısı ----------------
ekranKaydet('veliSifre', () => {
  $ekran.innerHTML = `<div class="kart hesap-kart"><h2>👪 Veli bölümü</h2>
    <form id="vForm"><p>Devam etmek için <b>${kacis(hesap().kullanici)}</b> hesabının veli şifresini yazın.</p>
    <label class="alan" for="vSifre">Veli şifresi</label><input type="password" id="vSifre" autocomplete="current-password" required>
    <p class="hata" role="alert" hidden></p><button class="btn tam" type="submit">Gir</button></form></div>`;
  document.getElementById('vSifre').focus();
  formBagla('vForm', async () => {
    try { await veliDogrula(deger('vSifre')); } catch (err) {
      if (err.ag) { git('veliKapi', { cevrimdisi: true }); return; }
      throw err;
    }
    git('veli');
  });
});

// ---------------- PIN / şifre değiştir ----------------
ekranKaydet('hesapIslem', ({ tur }) => {
  const pin = tur === 'pin';
  const yoneticiGirdi = !!(hesap() && hesap().donus);
  $ekran.innerHTML = `<div class="kart hesap-kart"><h2>${pin ? '🔢 Çocuk PIN’ini değiştir' : '🔑 Veli şifresini değiştir'}</h2>
    <form id="iForm">${pin ? `<label class="alan" for="iYeni">Yeni PIN (4-6 rakam)</label>
      <input type="password" id="iYeni" inputmode="numeric" pattern="[0-9]*" maxlength="6" required class="pin">`
      : `${yoneticiGirdi ? '' : `<label class="alan" for="iEski">Şu anki şifre</label><input type="password" id="iEski" autocomplete="current-password" required>`}
      <label class="alan" for="iYeni">Yeni şifre</label><input type="password" id="iYeni" autocomplete="new-password" required>
      <label class="alan" for="iYeni2">Yeni şifre (tekrar)</label><input type="password" id="iYeni2" autocomplete="new-password" required>`}
    <p class="hata" role="alert" hidden></p><button class="btn tam" type="submit">💾 Kaydet</button></form>
    <button class="btn acik tam" id="iGeri" style="margin-top:10px">Vazgeç</button></div>`;
  document.getElementById('iGeri').onclick = () => git('veli');
  formBagla('iForm', async (hata) => {
    if (pin) {
      if (!/^\d{4,6}$/.test(deger('iYeni'))) hata('PIN 4-6 rakam olmalı.');
      await pinDegistir(deger('iYeni'));
    } else {
      if (deger('iYeni') !== deger('iYeni2')) hata('Yeni şifreler aynı değil.');
      await sifreDegistir(yoneticiGirdi ? '' : deger('iEski'), deger('iYeni'));
    }
    alert(pin ? 'PIN değiştirildi.' : 'Şifre değiştirildi.');
    git('veli');
  });
});

// ---------------- Yönetici paneli ----------------
const tarihYaz = (t) => (t ? new Date(String(t).replace(' ', 'T') + (/Z|\+/.test(t) ? '' : 'Z')).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '–');
function anahtarSatiri(ad, d) {
  if (!d || !d.var) return `<li>⚪ <b>${ad}</b>: anahtar yok</li>`;
  return `<li>${d.tamam ? '✅' : '❌'} <b>${ad}</b> (…${kacis(d.son4 || '')}): ${d.tamam ? `çalışıyor · model ${kacis(d.model)}` : kacis(d.hata || 'çalışmıyor')}</li>`;
}

ekranKaydet('yonetici', async () => {
  $ekran.innerHTML = `
    <div class="kart hesap-kart"><h2>👑 Yönetici paneli</h2>
      <p class="kucuk soluk">Yönetici yetkisi Cloudflare D1 veritabanındaki <code>kullanicilar</code> tablosunun <code>yonetici</code> sütunundan gelir (1 = yönetici).</p></div>
    <div class="kart hesap-kart"><h3>🤖 Yapay zekâ anahtarları</h3>
      <p class="kucuk soluk">Gemini ve Groq ayrı ayrı anlatır, Gemini ikisini harmanlayıp çocuğa tek anlatım verir. Anahtarlar yalnızca Cloudflare sunucusunda saklanır, uygulamaya gönderilmez.</p>
      <ul class="anahtar-durum" id="aDurum"><li>Durum okunuyor…</li></ul>
      <form id="aForm">
        <label class="alan" for="aGemini">Gemini API anahtarı <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">(al)</a></label>
        <input type="password" id="aGemini" autocomplete="off" placeholder="Değiştirmek için yapıştırın">
        <label class="alan" for="aGroq">Groq API anahtarı <a href="https://console.groq.com/keys" target="_blank" rel="noopener">(al)</a></label>
        <input type="password" id="aGroq" autocomplete="off" placeholder="Değiştirmek için yapıştırın">
        <label class="alan" for="aEleven">ElevenLabs API anahtarı — baykuşun sesi <a href="https://elevenlabs.io/app/settings/api-keys" target="_blank" rel="noopener">(al)</a></label>
        <input type="password" id="aEleven" autocomplete="off" placeholder="Değiştirmek için yapıştırın">
        <p class="kucuk soluk" style="margin:4px 0 0">ElevenLabs (sıcak, sakin kadın sesi “Sarah”) <b>uygulamanın kendi cümlelerini</b> okur: videolar, koçun sözleri, soru metinleri ve kural açıklamaları. Her cümle bir kez üretilip saklanır. <b>Yapay zekâ yanıtları ElevenLabs’e gönderilmez</b>: Sarah “Yapay zekâdan destek alıyorum.” der, yanıtı cihazın sesi okur. Anahtar Cloudflare’de <code>ELEVENLABS_API_KEY</code> secret’ı olarak da girilebilir.</p>
        <p class="hata" role="alert" hidden></p>
        <button class="btn tam" type="submit">💾 Anahtarları dene ve kaydet</button>
      </form>
      <button class="btn acik tam" id="aVideoSes" style="margin-top:8px">🎬 Video ve koç seslerini şimdi hazırla (bir kez)</button>
      <p class="kucuk soluk" id="aVideoDurum"></p></div>
    <div class="kart hesap-kart"><h3>💾 Otomatik yedekler</h3>
      <p class="kucuk soluk">Her gün bütün hesaplar ve ilerlemeler otomatik yedeklenir; son 30 günün yedeği saklanır. Ayrıca Cloudflare D1 “Time Travel” ile son 30 günün herhangi bir anına dönülebilir.</p>
      <div id="yListe">Yükleniyor…</div>
      <button class="btn acik" id="yAl" style="margin-top:8px">📸 Şimdi yedek al</button></div>
    <div class="kart hesap-kart"><h3>👥 Hesaplar</h3><div id="hListe">Yükleniyor…</div></div>`;
  const durumYaz = (d) => { if (!document.getElementById('aDurum')) return; document.getElementById('aDurum').innerHTML = anahtarSatiri('Gemini', d.gemini) + anahtarSatiri('Groq', d.groq) + anahtarSatiri('ElevenLabs', d.elevenlabs); };
  document.getElementById('aVideoSes').onclick = async (e) => {
    const b = e.currentTarget, d = document.getElementById('aVideoDurum');
    b.disabled = true;
    try {
      const [{ VIDEOLAR }, { ONCE_HAZIRLANACAK }, { sesleriOnceUret }] = await Promise.all([import('./video-metinleri.js'), import('./klasik-cumleler.js'), import('./ses.js')]);
      const metinler = [...Object.values(VIDEOLAR).flatMap((v) => v.sahneler.map((s) => s.metin)), ...ONCE_HAZIRLANACAK];
      const r = await sesleriOnceUret(metinler, (t, n) => { d.textContent = `Hazırlanıyor: ${t}/${n}`; });
      d.textContent = r.tamam === r.toplam ? `✅ ${r.toplam} cümlenin sesi hazır.` : `⚠️ ${r.tamam}/${r.toplam} hazır. ${r.hata || ''}`;
    } catch (err) { d.textContent = '⚠️ ' + err.message; }
    b.disabled = false;
  };
  const yedekleriYaz = async () => {
    const el = document.getElementById('yListe');
    if (!el) return;
    try {
      const { yedekler } = await yonetim('yedekler');
      el.innerHTML = yedekler.length ? `<table class="tablo"><tr><th>Yedek</th><th>Hesap</th><th>Boyut</th><th></th></tr>${yedekler.slice(0, 31).map((y) => `<tr>
        <td>${kacis(y.ad)}<br><span class="kucuk soluk">${tarihYaz(y.zaman)}</span></td><td>${(y.satir && y.satir.kullanicilar) ?? '–'}</td><td>${y.boyut ? Math.ceil(y.boyut / 1024) + ' KB' : '–'}</td>
        <td><button class="btn acik kucuk-btn" data-yindir="${kacis(y.ad)}">⬇️</button> <button class="btn acik kucuk-btn" data-ygeri="${kacis(y.ad)}">↩️</button></td></tr>`).join('')}</table>`
        : '<p class="soluk">Henüz yedek yok (ilk yedek bugünün ilk kullanımında alınır).</p>';
      el.querySelectorAll('[data-yindir]').forEach((b) => b.onclick = async () => {
        try {
          const y = await yonetim('yedekIndir', { ad: b.dataset.yindir });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify(y)], { type: 'application/json' }));
          a.download = `bilskoc-sunucu-yedegi-${b.dataset.yindir}.json`; a.click();
        } catch (e) { alert(hataMetni(e)); }
      });
      el.querySelectorAll('[data-ygeri]').forEach((b) => b.onclick = async () => {
        if (prompt(`Bütün hesaplar ve ilerlemeler ${b.dataset.ygeri} yedeğindeki hâline dönecek (şimdiki hâl önce ayrıca yedeklenir). Onaylamak için GERİ YÜKLE yazın:`) !== 'GERİ YÜKLE') return;
        try { const s = await yonetim('yedekGeriYukle', { ad: b.dataset.ygeri }); alert(`Geri yüklendi. Önceki hâl "${s.once}" adıyla yedeklendi.`); git('yonetici'); } catch (e) { alert(hataMetni(e)); }
      });
    } catch (e) { el.innerHTML = `<p class="hata">${kacis(hataMetni(e))}</p>`; }
  };
  yedekleriYaz();
  document.getElementById('yAl').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try { await yonetim('yedekAl'); } catch (err) { alert(hataMetni(err)); }
    yedekleriYaz();
    if (document.getElementById('yAl')) document.getElementById('yAl').disabled = false;
  };
  formBagla('aForm', async () => {
    const govde = {};
    if (deger('aGemini').trim()) govde.gemini = deger('aGemini').trim();
    if (deger('aGroq').trim()) govde.groq = deger('aGroq').trim();
    if (deger('aEleven').trim()) govde.elevenlabs = deger('aEleven').trim();
    durumYaz(await yonetim('anahtarKaydet', govde));
    ['aGemini', 'aGroq', 'aEleven'].forEach((id) => { document.getElementById(id).value = ''; });
  });
  yonetim('anahtarDurumu', { hafif: true }).then(durumYaz).catch((e) => { document.getElementById('aDurum').innerHTML = `<li>❌ ${kacis(hataMetni(e))}</li>`; });

  let liste;
  try { liste = (await yonetim('liste')).hesaplar; } catch (e) {
    document.getElementById('hListe').innerHTML = `<p class="hata">${kacis(hataMetni(e))}</p>`; return;
  }
  if (simdikiEkran() !== 'yonetici') return;
  document.getElementById('hListe').innerHTML = liste.length ? liste.map((k) => `
    <div class="hesap-satir">
      <div><b>${kacis(k.gorunenAd || k.kullanici)}</b> ${k.yonetici ? '👑' : ''} ${k.pinVar ? '' : '<span class="etiket">PIN yok</span>'}<br>
        <span class="kucuk soluk">${(k.cocuklar || []).length > 1 ? `${k.cocuklar.length} çocuk: ${kacis(k.cocukAdi)}` : `Çocuk: ${kacis(k.cocukAdi || '–')}`} · ⭐ ${k.yildiz} · ${k.soru} soru (${k.soru ? Math.round((k.dogru / k.soru) * 100) : 0}% doğru) · ${k.gun} gün<br>
        Açılış: ${tarihYaz(k.olusturma)} · Son giriş: ${tarihYaz(k.sonGiris)}</span></div>
      <div class="satir">
        <button class="btn kucuk-btn" data-gir="${kacis(k.kullanici)}">🚪 Hesabına gir</button>
        <button class="btn acik kucuk-btn" data-sifre="${kacis(k.kullanici)}">🔑 Şifre</button>
        <button class="btn acik kucuk-btn" data-pin="${kacis(k.kullanici)}">🔢 PIN</button>
        ${(k.cocuklar && k.cocuklar.length ? k.cocuklar : [{ kimlik: k.kullanici, ad: '' }]).map((c) => `<button class="btn acik kucuk-btn" data-ilerleme="${kacis(k.kullanici)}" data-cocuk="${kacis(c.kimlik)}">📝 ${k.cocuklar && k.cocuklar.length > 1 ? kacis(c.ad || 'Çocuk') : 'İlerleme'}</button>`).join('')}
        ${k.yonetici ? '' : `<button class="btn acik kucuk-btn" data-sil="${kacis(k.kullanici)}" style="color:#c62828">🗑️</button>`}
      </div></div>`).join('') : '<p class="soluk">Henüz hesap yok.</p>';
  const islem = async (fn) => { try { await fn(); } catch (e) { alert(hataMetni(e)); } };
  $ekran.querySelectorAll('[data-gir]').forEach((b) => b.onclick = () => islem(async () => { await hesabaGir(b.dataset.gir); git('veli'); }));
  $ekran.querySelectorAll('[data-sifre]').forEach((b) => b.onclick = () => islem(async () => {
    const s = prompt(`${b.dataset.sifre} hesabının yeni veli şifresi:`);
    if (s) { await yonetim('sifreAyarla', { hedef: b.dataset.sifre, sifre: s }); alert('Şifre değiştirildi.'); }
  }));
  $ekran.querySelectorAll('[data-pin]').forEach((b) => b.onclick = () => islem(async () => {
    const s = prompt(`${b.dataset.pin} hesabının yeni çocuk PIN'i (4-6 rakam):`);
    if (s) { await yonetim('pinAyarla', { hedef: b.dataset.pin, pin: s.trim() }); alert('PIN değiştirildi.'); }
  }));
  $ekran.querySelectorAll('[data-ilerleme]').forEach((b) => b.onclick = () => git('yoneticiIlerleme', { hedef: b.dataset.ilerleme, cocuk: b.dataset.cocuk }));
  $ekran.querySelectorAll('[data-sil]').forEach((b) => b.onclick = () => islem(async () => {
    if (prompt(`${b.dataset.sil} hesabı ve bütün ilerlemesi silinecek. Onaylamak için kullanıcı adını yazın:`) !== b.dataset.sil) return;
    await yonetim('hesapSil', { hedef: b.dataset.sil }); git('yonetici');
  }));
});

ekranKaydet('yoneticiIlerleme', async ({ hedef, cocuk }) => {
  $ekran.innerHTML = `<div class="kart hesap-kart"><h2>📝 ${kacis(cocuk && cocuk !== hedef ? cocuk : hedef)} — ilerleme</h2>
    <p class="kucuk soluk">Çocuğun bütün kaydı (JSON). Değiştirip kaydedince çocuğun cihazı bir sonraki eşitlemede bu kaydı alır. Örnek: <code>"yildiz"</code> yıldız sayısı, <code>"beceri"</code> soru türlerine göre seviye, <code>"profil"</code> ad ve sınav tarihi.</p>
    <form id="jForm"><textarea id="jMetin" class="json-alan" spellcheck="false">Yükleniyor…</textarea>
    <p class="hata" role="alert" hidden></p>
    <div class="satir"><button class="btn" type="submit">💾 Kaydet</button><button class="btn acik" type="button" id="jGeri">Geri</button></div></form></div>`;
  document.getElementById('jGeri').onclick = () => git('yonetici');
  try {
    const i = await yonetim('ilerlemeAl', { hedef, cocuk });
    document.getElementById('jMetin').value = i.veri ? JSON.stringify(i.veri, null, 2) : '{\n  "profil": { "ad": "", "kurulum": true }\n}';
  } catch (e) { document.getElementById('jMetin').value = hataMetni(e); }
  formBagla('jForm', async (hata) => {
    let veri;
    try { veri = JSON.parse(deger('jMetin')); } catch (e) { hata('JSON hatalı: ' + e.message); }
    await yonetim('ilerlemeKaydet', { hedef, cocuk, veri });
    alert('Kaydedildi.');
    git('yonetici');
  });
});

// ---------------- Eşitleme ----------------
// Eşitleme cihazdaki veriyi değiştirdiyse, çocuk bir şey çözmüyorsa ekranı yeniden çiz
yenilemeDinle(() => {
  const e = simdikiEkran();
  if (e === 'ana' || e === 'kurulum' || e === 'veli' || e === 'ilerleme') git(e === 'kurulum' ? (yukle().profil.kurulum ? 'ana' : 'kurulum') : e);
});
export function eslemeyiBaslat() {
  if (hesap()) esitle().then(yenilemeIste);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && hesap() && ['ana', 'veli'].includes(simdikiEkran())) esitle().then(yenilemeIste);
  });
}
