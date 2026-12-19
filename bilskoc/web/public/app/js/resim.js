// Bilskoç — Resim Atölyesi: tema, süre, tuval, öz değerlendirme, galeri ve yapay zekâ yorumu
import { $ekran, ekranKaydet, git, kocBalonu, kocGuncelle, zamanlayici, kacis, konfeti } from './arayuz.js';
import { yukle, kaydet, gunKaydi, bugunAnahtari } from './depo.js';
import { konus, konusYZ, yzDestekDuyur, efekt } from './ses.js';
import { IPUCLARI, OZ_DEGERLENDIRME, OZ_ONERI, rastgeleGorev, gununResimGorevi, provaGorevi } from './resim-veri.js';
import { mesgulAyarla } from './sure.js';
import { yzHazirMi, resimYorumu, gorseliKucult } from './yz.js';

const TUR_ADI = { hayal: 'Hayal gücü', tamamla: 'Şekil tamamlama', gozlem: 'Bakarak çizim' };
const sekilKutusu = (s) => `<div class="baslangic-sekil"><svg viewBox="0 0 160 120" xmlns="http://www.w3.org/2000/svg">${s.svg}</svg></div>`;

let durum = null;

ekranKaydet('resim', (param = {}) => {
  const gorev = param.gorev || gununResimGorevi(bugunAnahtari());
  durum = { gorev, gorevId: param.gorevId || null, dakika: param.dakika || gorev.dakika || 20, mod: null, gorsel: null, oz: {} };
  hazirlik();
});

// ---------- Resim provası: bireysel değerlendirme gibi 35 dakika, hikâye anlatan bir konu ----------
ekranKaydet('resimProva', (param = {}) => {
  durum = { gorev: provaGorevi(), gorevId: param.gorevId || null, dakika: 35, mod: null, gorsel: null, oz: {}, prova: true };
  provaGiris();
});
function provaGiris() {
  const g = durum.gorev;
  const metin = `Resim provasına hoş geldin! Konun şu: ${g.tema} Otuz beş dakikan var. Önce bir dakika düşün, sonra kâğıdın tamamını kullanarak çiz ve boya.`;
  $ekran.innerHTML = `
    ${kocBalonu(metin, 'normal', 'resimKoc')}
    <div class="tema-kart kart"><div class="soluk kucuk">🎓 Resim provası · 35 dakika</div>
      <div class="tema">${kacis(g.tema)}</div><p class="kucuk"><b>İpucu:</b> ${kacis(g.ipucu)}</p>
      <button class="btn acik" id="baskaTema">🎲 Başka konu</button></div>
    <div class="kart"><h3>Sınavdaki gibi</h3><ul class="ipucu-liste">
      <li>Konuyu kendi hayal gücünle bir hikâyeye dönüştür.</li><li>Kâğıdın tamamını kullan; ön ve arka planı unutma.</li>
      <li>İnsanları ve hayvanları hareket hâlinde çiz.</li><li>Süreyi iyi kullan: son 10 dakikayı boyamaya ayır.</li></ul>
      <div class="satir" style="margin-top:12px"><button class="btn sari" id="kagit">📝 Kâğıda çizeceğim</button><button class="btn" id="tablet">🖌️ Tablette çizeceğim</button></div>
      <p class="kucuk soluk">Bitince resminin fotoğrafını çek: galerine eklenir ve veli panelinde görünür.</p></div>`;
  if (yukle().ayarlar.otomatikOku) konus(metin);
  document.getElementById('baskaTema').onclick = () => { durum.gorev = provaGorevi(); provaGiris(); };
  document.getElementById('kagit').onclick = () => { durum.mod = 'kagit'; cizim(); };
  document.getElementById('tablet').onclick = () => { durum.mod = 'tablet'; cizim(); };
}

// Veli paneli ve galeri için: resimler (küçük resim + konu + koç yorumu)
export function resimGalerisiHTML(resimler, adet = 12) {
  const r = resimler.filter((x) => x.kucukResim).slice(-adet).reverse();
  if (!r.length) return '<p class="soluk">Henüz fotoğrafı olan resim yok.</p>';
  return `<div class="galeri">${r.map((x) => `<figure><img src="${x.kucukResim}" alt="" loading="lazy"><figcaption>${x.prova ? '🎓 ' : ''}${kacis(x.tarih)} · ${kacis(String(x.tema || '').slice(0, 60))}${x.yz ? `<details><summary>🤖 Koçun yorumu</summary>${kacis(x.yz)}</details>` : ''}</figcaption></figure>`).join('')}</div>`;
}

function hazirlik() {
  const g = durum.gorev;
  const metin = g.tur === 'hayal'
    ? `Bugünün resim konusu: ${g.tema}. Önce gözlerini kapat ve bu konuyu hayal et. Kimler var, ne yapıyorlar?`
    : g.tur === 'tamamla'
      ? 'Ekrandaki şekli kâğıdına çiz ve onu bir resmin parçası yap. Kimsenin aklına gelmeyecek bir şeye dönüştür!'
      : g.tema;
  const v = yukle();
  $ekran.innerHTML = `
    ${kocBalonu(metin, 'normal', 'resimKoc')}
    <div class="satir" style="margin-bottom:10px">${['hayal', 'tamamla', 'gozlem'].map((t) => `<button class="btn ${t === g.tur ? '' : 'acik'}" data-tur="${t}">${TUR_ADI[t]}</button>`).join('')}</div>
    <div class="tema-kart kart">
      <div class="soluk kucuk">${TUR_ADI[g.tur]}</div>
      <div class="tema">${kacis(g.tur === 'gozlem' ? g.baslik : g.tema)}</div>
      ${g.tur === 'gozlem' ? `<p>${kacis(g.tema)}</p>` : ''}
      ${g.sekil ? sekilKutusu(g.sekil) : ''}
      <p class="kucuk"><b>İpucu:</b> ${kacis(g.ipucu)}</p>
      <button class="btn acik" id="baskaTema">🎲 Başka konu</button>
    </div>
    <div class="kart">
      <label class="alan">Süre</label>
      <div class="secim">${[15, 20, 30, 40].map((d) => `<label><input type="radio" name="dk" value="${d}" ${d === durum.dakika ? 'checked' : ''}> ${d} dakika</label>`).join('')}</div>
      <p class="kucuk soluk">BİLSEM resim değerlendirmesinde süre sınırlıdır. Süreyi kullanmayı öğrenmek önemli.</p>
      <div class="satir" style="margin-top:12px">
        <button class="btn sari" id="kagit">📝 Kâğıda çizeceğim</button>
        <button class="btn" id="tablet">🖌️ Tablette çizeceğim</button>
      </div>
    </div>
    <div class="kart"><h3>Resim ipuçları</h3><ul class="ipucu-liste">${IPUCLARI.slice(0, 6).map((i) => `<li>${kacis(i)}</li>`).join('')}</ul></div>
    <div class="kart"><h3>🎓 Resim provası</h3><p class="kucuk">Bireysel değerlendirmedeki gibi: hikâye anlatan bir konu, 35 dakika, sonunda fotoğraf ve koç yorumu.</p><button class="btn sari" id="provaBtn">🎓 Provaya başla</button></div>
    ${galeriHTML(v.resimler)}`;
  if (v.ayarlar.otomatikOku) konus(metin);
  $ekran.querySelectorAll('[data-tur]').forEach((b) => b.onclick = () => { durum.gorev = rastgeleGorev(b.dataset.tur); hazirlik(); });
  document.getElementById('baskaTema').onclick = () => { durum.gorev = rastgeleGorev(g.tur); hazirlik(); };
  document.getElementById('provaBtn').onclick = () => git('resimProva', { gorevId: durum.gorevId });
  const dk = () => Number($ekran.querySelector('input[name=dk]:checked').value);
  document.getElementById('kagit').onclick = () => { durum.dakika = dk(); durum.mod = 'kagit'; cizim(); };
  document.getElementById('tablet').onclick = () => { durum.dakika = dk(); durum.mod = 'tablet'; cizim(); };
}

function galeriHTML(resimler) {
  const r = resimler.filter((x) => x.kucukResim).slice(-12).reverse();
  if (!r.length) return '';
  return `<div class="kart"><h3>Resim galerim</h3><div class="galeri">${r.map((x) => `<figure><img src="${x.kucukResim}" alt=""><figcaption>${kacis(x.tarih)} · ${kacis(x.tema.slice(0, 40))}</figcaption></figure>`).join('')}</div></div>`;
}

function sureMetni(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }

function cizim() {
  const g = durum.gorev;
  let kalan = durum.dakika * 60;
  const baslangic = Date.now();
  $ekran.innerHTML = `
    ${kocBalonu(durum.mod === 'kagit' ? 'Haydi başla! Süre işliyor. Kâğıdın tamamını kullanmayı unutma.' : 'Haydi başla! Parmağınla ya da kalemle çizebilirsin.', 'normal', 'cizimKoc')}
    <div class="kart" style="text-align:center">
      <div class="soluk">${kacis(g.tur === 'gozlem' ? g.baslik : g.tema)}</div>
      <div class="zamanlayici" id="sayac">${sureMetni(kalan)}</div>
      ${g.sekil && durum.mod === 'kagit' ? sekilKutusu(g.sekil) : ''}
    </div>
    ${durum.mod === 'tablet' ? tuvalHTML() : ''}
    <button class="btn yesil tam" id="bitir">✅ Bitirdim</button>`;
  if (durum.mod === 'tablet') tuvalKur(g.sekil);
  mesgulAyarla(true);
  let ipucuSirasi = 0;
  zamanlayici(() => {
    kalan = Math.max(0, durum.dakika * 60 - Math.floor((Date.now() - baslangic) / 1000));
    const el = document.getElementById('sayac');
    if (el) el.textContent = sureMetni(kalan);
    const gecen = durum.dakika * 60 - kalan;
    if (gecen > 0 && gecen % 180 === 0 && kalan > 0) {
      ipucuSirasi += 1;
      kocGuncelle('cizimKoc', IPUCLARI[(ipucuSirasi * 5) % IPUCLARI.length]);
    }
    if (kalan === 300) kocGuncelle('cizimKoc', 'Son 5 dakika! Boyamayı ve ayrıntıları tamamla.');
    if (kalan === 0 && !durum.sureBitti) {
      durum.sureBitti = true;
      efekt('bitti');
      kocGuncelle('cizimKoc', 'Süre bitti! Son dokunuşlarını yap ve Bitirdim düğmesine bas.', 'mutlu');
    }
  }, 1000, true);
  document.getElementById('bitir').onclick = () => {
    mesgulAyarla(false);
    durum.saniye = Math.floor((Date.now() - baslangic) / 1000);
    if (durum.mod === 'tablet') durum.gorsel = document.getElementById('tuval').toDataURL('image/jpeg', 0.85);
    degerlendirme();
  };
}

// ---------- Tuval ----------
const TUVAL_RENKLERI = ['#212121', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#3949ab', '#8e24aa', '#ec407a', '#795548', '#90caf9', '#a5d6a7', '#ffcc80', '#ffffff'];
function tuvalHTML() {
  return `<div class="arac-cubugu" id="araclar">
    ${TUVAL_RENKLERI.map((r, i) => `<button class="renk ${i === 0 ? 'secili' : ''}" data-renk="${r}" style="background:${r}" aria-label="renk"></button>`).join('')}
  </div>
  <div class="arac-cubugu">
    <button class="arac" data-kalin="4">ince</button><button class="arac secili" data-kalin="10">orta</button><button class="arac" data-kalin="24">kalın</button><button class="arac" data-kalin="48">fırça</button>
    <button class="arac" id="silgi">🧽 silgi</button><button class="arac" id="geriAl">↩️ geri al</button><button class="arac" id="temizle">🗑️ temizle</button>
  </div>
  <div class="tuval-kap"><canvas id="tuval" width="1200" height="900"></canvas></div>`;
}
function tuvalKur(sekil) {
  const c = document.getElementById('tuval');
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.lineCap = 'round'; x.lineJoin = 'round';
  let renk = '#212121', kalin = 10, silgi = false, ciziyor = false, son = null;
  const gecmis = [];
  const anlik = () => { gecmis.push(x.getImageData(0, 0, c.width, c.height)); if (gecmis.length > 25) gecmis.shift(); };
  if (sekil) {
    const img = new Image();
    img.onload = () => { x.drawImage(img, 300, 225, 600, 450); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">${sekil.svg}</svg>`);
  }
  const nokta = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)]; };
  c.addEventListener('pointerdown', (e) => {
    e.preventDefault(); c.setPointerCapture(e.pointerId); anlik(); ciziyor = true; son = nokta(e);
    x.beginPath(); x.fillStyle = silgi ? '#fff' : renk; x.arc(son[0], son[1], kalin / 2, 0, Math.PI * 2); x.fill();
  });
  c.addEventListener('pointermove', (e) => {
    if (!ciziyor) return;
    const p = nokta(e);
    const baski = e.pressure && e.pointerType === 'pen' ? 0.5 + e.pressure : 1;
    x.strokeStyle = silgi ? '#fff' : renk; x.lineWidth = kalin * baski;
    x.beginPath(); x.moveTo(son[0], son[1]); x.lineTo(p[0], p[1]); x.stroke();
    son = p;
  });
  const bitir = () => { ciziyor = false; };
  c.addEventListener('pointerup', bitir); c.addEventListener('pointercancel', bitir);
  $ekran.querySelectorAll('[data-renk]').forEach((b) => b.onclick = () => {
    renk = b.dataset.renk; silgi = false;
    $ekran.querySelectorAll('[data-renk]').forEach((y) => y.classList.toggle('secili', y === b));
    document.getElementById('silgi').classList.remove('secili');
  });
  $ekran.querySelectorAll('[data-kalin]').forEach((b) => b.onclick = () => {
    kalin = Number(b.dataset.kalin);
    $ekran.querySelectorAll('[data-kalin]').forEach((y) => y.classList.toggle('secili', y === b));
  });
  document.getElementById('silgi').onclick = (e) => { silgi = !silgi; e.currentTarget.classList.toggle('secili', silgi); };
  document.getElementById('geriAl').onclick = () => { const s = gecmis.pop(); if (s) x.putImageData(s, 0, 0); };
  document.getElementById('temizle').onclick = () => { if (confirm('Resmi tamamen silmek istiyor musun?')) { anlik(); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } };
}

// ---------- Değerlendirme ----------
function degerlendirme() {
  const fotoAlani = durum.mod === 'kagit'
    ? `<label class="btn acik" style="cursor:pointer">📷 Resmimin fotoğrafını çek<input type="file" accept="image/*" capture="environment" id="foto" hidden></label>`
    : '';
  $ekran.innerHTML = `
    ${kocBalonu('Harika bir iş çıkardın! Şimdi resmine birlikte bakalım. Her cümle için yüzlerden birini seç.', 'mutlu', 'degKoc')}
    <div class="kart">
      <div id="onizleme">${durum.gorsel ? `<img src="${durum.gorsel}" style="width:100%;border-radius:14px" alt="Resmim">` : ''}</div>
      <div class="satir" style="margin-top:8px">${fotoAlani}</div>
    </div>
    <div class="kart"><h3>Kendimi değerlendiriyorum</h3><div class="oz-degerlendirme">
      ${OZ_DEGERLENDIRME.map((o) => `<div class="oz-satir"><span class="metin">${kacis(o.metin)}</span>${['😐', '🙂', '😃'].map((y, i) => `<button data-oz="${o.id}" data-puan="${i}" aria-label="${i}">${y}</button>`).join('')}</div>`).join('')}
    </div></div>
    <button class="btn yesil tam" id="kaydet">💾 Kaydet ve koçun yorumunu gör</button>`;
  konus('Harika bir iş çıkardın! Şimdi resmine birlikte bakalım.');
  $ekran.querySelectorAll('[data-oz]').forEach((b) => b.onclick = () => {
    durum.oz[b.dataset.oz] = Number(b.dataset.puan);
    $ekran.querySelectorAll(`[data-oz="${b.dataset.oz}"]`).forEach((y) => y.classList.toggle('secili', y === b));
  });
  const foto = document.getElementById('foto');
  if (foto) foto.onchange = async () => {
    const f = foto.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    durum.gorsel = await gorseliKucult(url, 1400, 0.85);
    URL.revokeObjectURL(url);
    document.getElementById('onizleme').innerHTML = `<img src="${durum.gorsel}" style="width:100%;border-radius:14px" alt="Resmim">`;
  };
  document.getElementById('kaydet').onclick = kaydetVeYorumla;
}

async function kaydetVeYorumla() {
  const v = yukle();
  const kayit = { tarih: bugunAnahtari(), tema: durum.gorev.tur === 'gozlem' ? durum.gorev.baslik : durum.gorev.tema, tur: durum.gorev.tur, dakika: Math.round((durum.saniye || 0) / 60), oz: durum.oz, ...(durum.prova ? { prova: true } : {}) };
  if (durum.gorsel) kayit.kucukResim = await gorseliKucult(durum.gorsel, 360, 0.7);
  v.resimler.push(kayit);
  if (v.resimler.length > 60) v.resimler.splice(0, v.resimler.length - 60);
  // Kayıt sunucuya sığsın diye yalnızca son 24 resmin küçük resmi saklanır
  v.resimler.forEach((r, i) => { if (i < v.resimler.length - 24) delete r.kucukResim; });
  const g = gunKaydi();
  g.saniye += Math.min(durum.saniye || 0, 3600);
  g.resim = (g.resim || 0) + 1;
  if (durum.gorevId) g.gorevler[durum.gorevId] = true;
  v.yildiz += 3;
  kaydet();
  konfeti(); efekt('bitti');

  const puanlar = OZ_DEGERLENDIRME.map((o) => ({ ...o, p: durum.oz[o.id] ?? 1 }));
  const zayif = puanlar.filter((p) => p.p < 2).sort((a, b) => a.p - b.p).slice(0, 2);
  const guclu = puanlar.filter((p) => p.p === 2).map((p) => p.metin.toLocaleLowerCase('tr'));
  let yorum = guclu.length ? `Çok güzel! Özellikle şunu başarmışsın: ${guclu.slice(0, 2).join(', ')}. ` : 'Resmini bitirdin, bu çok önemli! ';
  yorum += zayif.length ? 'Bir sonraki resim için önerim: ' + zayif.map((z) => OZ_ONERI[z.id]).join(' ') : 'Her şeyi denemişsin, harikasın! Bir sonraki resimde daha da cesur fikirler dene.';

  $ekran.innerHTML = `
    ${kocBalonu(yorum, 'mutlu', 'sonKoc')}
    ${durum.gorsel ? `<div class="kart" style="text-align:center"><img src="${durum.gorsel}" alt="Resmim" style="max-width:100%;max-height:50vh;border-radius:14px"></div>` : ''}
    <div class="kart" id="yzKart" hidden><h3>🤖 Yapay zekâ koçunun yorumu</h3><div id="yzYorum" class="yz-yorum">Resmine bakıyorum…</div></div>
    <div class="satir">
      <button class="btn" id="yzBtn" hidden>🤖 Yapay zekâ koçu da baksın</button>
      <button class="btn sari" id="anaya">🏠 Ana sayfaya dön</button>
      <button class="btn acik" id="yeniResim">🎨 Yeni bir resim</button>
    </div>`;
  if (v.ayarlar.otomatikOku) konus(yorum);
  document.getElementById('anaya').onclick = () => git('ana');
  document.getElementById('yeniResim').onclick = () => (durum.prova ? git('resimProva') : git('resim', { gorev: rastgeleGorev(durum.gorev.tur) }));
  if (durum.gorsel && await yzHazirMi()) {
    const b = document.getElementById('yzBtn');
    if (!b) return;
    b.hidden = false;
    b.onclick = async () => {
      b.disabled = true;
      document.getElementById('yzKart').hidden = false;
      yzDestekDuyur();
      try {
        const metin = await resimYorumu(durum.gorsel, durum.gorev, durum.oz);
        document.getElementById('yzYorum').textContent = metin;
        kayit.yz = metin; kaydet();
        konusYZ(metin);
      } catch (e) {
        document.getElementById('yzYorum').textContent = 'Yapay zekâ koçuna şu an ulaşılamadı: ' + e.message + '. Kendi değerlendirmen ve Bilskoç’un önerileri yine de kaydedildi.';
        b.disabled = false;
      }
    };
  }
}
