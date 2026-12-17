// Bilskoç — "Giriş yap / Kayıt ol" ekranı ve eşitleme sonrası ekran yenileme
import { $ekran, ekranKaydet, git, kacis, simdikiEkran } from './arayuz.js';
import { yukle } from './depo.js';
import { hesap, girisYap, esitle, catismayiCoz } from './hesap.js';

// Eşitleme cihazdaki veriyi değiştirdiyse, çocuk bir şey çözmüyorsa ekranı yeniden çiz
function yenile(sonuc) {
  if (sonuc !== 'indirildi') return;
  const e = simdikiEkran();
  if (e === 'ana' || e === 'kurulum' || e === 'hesap' || e === 'veli') git(yukle().profil.kurulum ? 'ana' : 'kurulum');
}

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

ekranKaydet('hesap', (p = {}) => {
  const kayit = p.kayit ?? !yukle().profil.kurulum;
  const h = hesap();
  if (h) {
    $ekran.innerHTML = `<div class="kart hesap-kart"><h2>☁️ Hesap</h2><p><b>${kacis(h.kullanici)}</b> olarak giriş yapıldı. İlerleme otomatik kaydediliyor.</p>
      <button class="btn tam" id="tamam">Ana sayfaya dön</button></div>`;
    document.getElementById('tamam').onclick = () => git('ana');
    return;
  }
  $ekran.innerHTML = `
    <div class="kart hesap-kart">
      <div class="sekmeler">
        <button class="${kayit ? '' : 'secili'}" id="sGiris">Giriş yap</button>
        <button class="${kayit ? 'secili' : ''}" id="sKayit">Kayıt ol</button>
      </div>
      <p class="kucuk soluk">${kayit
        ? 'Hesap açınca çocuğun ilerlemesi Bilskoç sunucusuna kaydedilir. Telefon değişse ya da uygulama silinse bile aynı hesapla giriş yapıp kaldığı yerden devam eder. E-posta gerekmez.'
        : 'Daha önce açtığınız hesapla giriş yapın; kayıtlı ilerleme bu cihaza gelir.'}</p>
      <form id="hesapForm" autocomplete="on">
        <label class="alan" for="kAd">Kullanıcı adı</label>
        <input type="text" id="kAd" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" required placeholder="ör. ali.bilsem">
        <label class="alan" for="kSifre">Şifre</label>
        <input type="password" id="kSifre" name="password" autocomplete="${kayit ? 'new-password' : 'current-password'}" maxlength="100" required placeholder="En az 6 karakter">
        ${kayit ? `<label class="alan" for="kSifre2">Şifre (tekrar)</label>
        <input type="password" id="kSifre2" autocomplete="new-password" maxlength="100" required>` : ''}
        <p class="hata" id="kHata" role="alert" hidden></p>
        <button class="btn sari tam" id="kGonder" type="submit">${kayit ? '✨ Hesap aç' : '🔑 Giriş yap'}</button>
      </form>
      ${kayit ? '<p class="kucuk soluk">Şifreyi unutmamak için bir yere not edin; e-posta olmadığı için şifre sıfırlanamaz.</p>' : ''}
      ${!yukle().profil.kurulum ? '<button class="btn acik tam" id="kGec">Hesapsız devam et</button>' : ''}
    </div>`;
  document.getElementById('sGiris').onclick = () => git('hesap', { kayit: false });
  document.getElementById('sKayit').onclick = () => git('hesap', { kayit: true });
  const gec = document.getElementById('kGec');
  if (gec) gec.onclick = () => git('kurulum');
  document.getElementById('hesapForm').onsubmit = async (e) => {
    e.preventDefault();
    const ad = document.getElementById('kAd').value.trim();
    const sifre = document.getElementById('kSifre').value;
    const hata = document.getElementById('kHata');
    const goster = (m) => { hata.textContent = m; hata.hidden = false; };
    hata.hidden = true;
    if (kayit && sifre !== document.getElementById('kSifre2').value) return goster('Şifreler aynı değil.');
    const btn = document.getElementById('kGonder');
    btn.disabled = true; btn.textContent = 'Bekleyin…';
    try {
      let sonuc = await girisYap(ad, sifre, kayit);
      if (sonuc === 'catisma') sonuc = await catismayiCoz(await catismaSor());
      if (sonuc === 'hata') alert('Giriş yapıldı ama ilerleme şu an eşitlenemedi; internet gelince otomatik denenecek.');
      git(yukle().profil.kurulum ? 'ana' : 'kurulum');
    } catch (err) {
      btn.disabled = false; btn.textContent = kayit ? '✨ Hesap aç' : '🔑 Giriş yap';
      goster(err.name === 'TimeoutError' || err instanceof TypeError ? 'Sunucuya ulaşılamadı. İnternet bağlantısını kontrol edin.' : err.message);
    }
  };
});

// Açılışta ve uygulamaya geri dönüldüğünde sunucuyla eşitle
export function eslemeyiBaslat() {
  if (hesap()) esitle().then(yenile);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && hesap() && simdikiEkran() === 'ana') esitle().then(yenile);
  });
}
