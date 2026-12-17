// Bilskoç videoları: baykuşun sahne sahne anlattığı tanıtım ve kullanım filmleri.
// Hazır bir MP4 yoksa sahneler tarayıcıda oynatılır; anlatımı baykuşun sesi (ElevenLabs "Perihan", yoksa cihaz sesi) okur.
// Her cümlenin sesi bir kez üretilir ve saklanır; sonraki izlemeler ücretsizdir.
// Hem uygulamada (video ekranı) hem tanıtım sitesinde kullanılır: kendi stilini kendisi ekler.
import { maskotSVG } from './maskot.js';
import { konus, sustur, sesiHazirla, tahminiSure } from './ses.js';
import { apiAdresi } from './hesap.js';

export const medyaAdresi = (yol) => apiAdresi('x').replace(/\/api\/x$/, '/medya/') + yol;
const ekran = (ad) => ({ tip: 'ekran', resim: ad });
const kart = (emoji, baslik, alt = '') => ({ tip: 'kart', emoji, baslik, alt });

export const VIDEOLAR = {
  tanitim: {
    baslik: '🦉 Bilskoç’u tanıyın',
    acik: 'Bilskoç nedir, neler yapar? Baykuş anlatıyor.',
    sahneler: [
      { metin: 'Merhaba! Ben Bilskoç, BİLSEM sınavına hazırlanan çocukların baykuş koçuyum.', gorsel: kart('🦉🎓', 'Bilskoç', 'BİLSEM hazırlık koçu'), duygu: 'mutlu' },
      { metin: 'Her gün seninle birlikte kısa ve eğlenceli çalışmalar yapıyorum.', gorsel: ekran('ana') },
      { metin: 'Genel yetenek bölümünde desenleri, şekilleri, sayıları ve dikkat sorularını birlikte çözüyoruz.', gorsel: ekran('soru') },
      { metin: 'Resim atölyesinde sana bir tema veriyorum; sen çiziyorsun, ben de nazikçe yorum yapıyorum.', gorsel: ekran('resim') },
      { metin: 'Beyin oyunlarıyla hafızanı ve dikkatini güçlendiriyoruz.', gorsel: ekran('oyunlar') },
      { metin: 'Yanlış yaptığın sorular hata defterine yazılıyor ve birkaç gün sonra yeniden karşına çıkıyor. Böylece hiç unutmuyorsun.', gorsel: ekran('defter') },
      { metin: 'Sınav yaklaşınca, gerçek sınav gibi provalar yapıyoruz: tam ekran, süreli ve sakin.', gorsel: ekran('prova') },
      { metin: 'Sınavdan sonra da bireysel değerlendirme için sözlü sorular ve resim provalarıyla çalışmaya devam ediyoruz.', gorsel: ekran('sozlu') },
      { metin: 'Annen ya da baban da kendi telefonundan ilerlemeni görebiliyor ve günlük raporu paylaşabiliyor.', gorsel: ekran('veli') },
      { metin: 'Hazırsan, haydi birlikte başlayalım!', gorsel: kart('🚀⭐', 'Haydi başlayalım!', 'Her gün biraz, her gün daha iyi'), duygu: 'mutlu' },
    ],
  },
  kullanim: {
    baslik: '📖 Bilskoç nasıl kullanılır?',
    acik: 'Kurulumdan günlük görevlere, adım adım.',
    sahneler: [
      { metin: 'Şimdi sana Bilskoç’u nasıl kullanacağını anlatayım.', gorsel: kart('📖🦉', 'Nasıl kullanılır?', 'Adım adım'), duygu: 'mutlu' },
      { metin: 'Önce web sitemizden uygulamayı telefona indir ya da tarayıcıdan aç.', gorsel: kart('📲🌐', 'bilskoc.bozkurtnecim.workers.dev', 'Android için indir ya da tarayıcıda aç') },
      { metin: 'İlk açılışta adını, sınav tarihini ve alanlarını seç, sonra Başlayalım düğmesine bas.', gorsel: ekran('kurulum') },
      { metin: 'Veli, Hesap aç bölümünden bir hesap açar. Böylece ilerleme internete kaydedilir ve hiç kaybolmaz.', gorsel: ekran('hesap') },
      { metin: 'Ana sayfada bugünün görevlerini görürsün. Sırayla dokun ve tamamla; her görev bitince yıldız kazanırsın.', gorsel: ekran('ana') },
      { metin: 'Soruyu dikkatle oku ya da hoparlör düğmesine basıp beni dinle. Sonra doğru olduğunu düşündüğün cevaba dokun.', gorsel: ekran('soru') },
      { metin: 'Yanlış yaparsan üzülme! Sana açıklamasını anlatırım ve o soru hata defterine eklenir.', gorsel: ekran('cevap') },
      { metin: 'Resim atölyesinde temayı oku, süre başlasın, kâğıdına çiz ve bitince fotoğrafını çek.', gorsel: ekran('resim') },
      { metin: 'Sınav provasında ekran tam ekran olur; üstteki çubuk kalan süreni gösterir.', gorsel: ekran('prova') },
      { metin: 'Her yirmi dakikada bir kısa mola veriyoruz; gözlerini dinlendir ve biraz su iç.', gorsel: kart('☕💧👀', 'Mola zamanı', 'Her yirmi dakikada iki dakika dinlen') },
      { metin: 'Veliler, Veli bölümünden günlük raporu görebilir, çalışma süresini ve hatırlatma saatini ayarlayabilir, birden fazla çocuk ekleyebilir.', gorsel: ekran('veli-ayar') },
      { metin: 'Hepsi bu kadar! Her gün biraz çalışırsak büyük başarılar geliyor. Seni bekliyorum!', gorsel: kart('🌟🦉', 'Seni bekliyorum!', 'Bilskoç'), duygu: 'mutlu' },
    ],
  },
};

const STIL = `
.vo { --vm: #4527a0; font-family: inherit; }
.vo-sahne { position: relative; aspect-ratio: 16 / 9; width: 100%; border-radius: 18px; overflow: hidden; color: #fff; user-select: none;
  background: radial-gradient(circle at 20% 20%, #7e57c2 0, #4527a0 55%, #311b92 100%); box-shadow: 0 10px 30px rgba(49,27,146,.25); container-type: inline-size; }
.vo-baslik { position: absolute; left: 3%; top: 4%; background: rgba(255,255,255,.16); padding: .3em .8em; border-radius: 999px; font-weight: 800; font-size: 2.6cqw; }
.vo-baykus { position: absolute; left: 6%; bottom: 24%; width: 24%; transition: transform .3s; }
.vo-baykus svg { width: 100%; height: auto; display: block; filter: drop-shadow(0 10px 18px rgba(0,0,0,.3)); }
.vo.konusuyor .vo-baykus { animation: vo-sallan 1.1s ease-in-out infinite; }
@keyframes vo-sallan { 0%,100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-4%) rotate(2deg); } }
.vo-gorsel { position: absolute; right: 6%; top: 4%; bottom: 25%; width: 56%; display: grid; place-items: center; }
.vo-telefon { height: 100%; aspect-ratio: 1 / 2; border-radius: 7% / 3.5%; background: #111; padding: 1.4%; box-shadow: 0 14px 30px rgba(0,0,0,.35); overflow: hidden; animation: vo-gir .6s ease; }
.vo-telefon img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 6% / 3%; display: block; background: #f7f4ff; animation: vo-kay 9s ease-in-out forwards; }
@keyframes vo-kay { from { object-position: 50% 0; } to { object-position: 50% 30%; } }
.vo-kart { background: #fff; color: #311b92; border-radius: 3cqw; padding: 3cqw 5cqw; text-align: center; max-width: 90%; box-shadow: 0 14px 30px rgba(0,0,0,.3); animation: vo-gir .6s ease; }
.vo-kart .e { font-size: 8cqw; line-height: 1.1; }
.vo-kart b { display: block; font-size: 4.4cqw; margin-top: .2em; }
.vo-kart small { display: block; color: #66617a; font-size: 2.4cqw; margin-top: .3em; }
@keyframes vo-gir { from { opacity: 0; transform: scale(.92) translateY(4%); } to { opacity: 1; transform: none; } }
.vo-altyazi { position: absolute; left: 3%; right: 3%; bottom: 4%; min-height: 14%; display: flex; align-items: center; justify-content: center; text-align: center;
  background: rgba(20, 12, 60, .72); border-radius: 2cqw; padding: .5em 1em; font-weight: 700; font-size: 3.1cqw; line-height: 1.3; }
.vo-buyuk { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(20,12,60,.35); border: 0; color: #fff; cursor: pointer; }
.vo-buyuk span { width: 18%; aspect-ratio: 1; border-radius: 50%; background: #ffca28; color: #3e2723; display: grid; place-items: center; font-size: 6cqw; box-shadow: 0 .8cqw 0 #c79a00; }
.vo-denetim { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
.vo-denetim button { border: 0; border-radius: 12px; background: #ede7f6; color: var(--vm); font-weight: 800; padding: 8px 12px; cursor: pointer; font-size: 16px; }
.vo-noktalar { flex: 1; display: flex; gap: 4px; }
.vo-noktalar i { flex: 1; height: 6px; border-radius: 3px; background: #e3ddf3; cursor: pointer; }
.vo-noktalar i.tamam { background: #b39ddb; } .vo-noktalar i.simdi { background: var(--vm); }
.vo video { width: 100%; border-radius: 18px; background: #000; display: block; }
`;
function stilEkle() {
  if (document.getElementById('vo-stil')) return;
  const s = document.createElement('style'); s.id = 'vo-stil'; s.textContent = STIL; document.head.appendChild(s);
}

const kacis = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function gorselHTML(g) {
  if (g.tip === 'ekran') return `<div class="vo-telefon"><img src="${medyaAdresi(`video/ekran/${g.resim}.jpg`)}" alt=""></div>`;
  return `<div class="vo-kart"><div class="e">${g.emoji}</div><b>${kacis(g.baslik)}</b>${g.alt ? `<small>${kacis(g.alt)}</small>` : ''}</div>`;
}

let etkin = null; // aynı anda tek oynatıcı konuşsun
export function oynaticilariDurdur() { if (etkin) etkin.durdur(); }

// Bir kutuya oynatıcı kurar. Hazır MP4 (medya/video/<ad>.mp4) varsa onu gösterir.
export async function oynaticiKur(kutu, ad) {
  stilEkle();
  const v = VIDEOLAR[ad];
  kutu.classList.add('vo');
  const mp4 = medyaAdresi(`video/${ad}.mp4`);
  try {
    const c = await fetch(mp4, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
    if (c.ok) { kutu.innerHTML = `<video controls preload="metadata" playsinline src="${mp4}"></video>`; return; }
  } catch { /* çevrimdışı ya da yok: sahneli oynatıcı */ }

  let i = 0, oynuyor = false, tur = 0;
  kutu.innerHTML = `<div class="vo-sahne"><div class="vo-baslik">${kacis(v.baslik)}</div><div class="vo-baykus"></div><div class="vo-gorsel"></div><div class="vo-altyazi"></div>
      <button class="vo-buyuk" aria-label="Oynat"><span>▶</span></button></div>
    <div class="vo-denetim"><button data-e="geri" aria-label="Önceki">⏮</button><button data-e="oynat" aria-label="Oynat">▶️</button><button data-e="ileri" aria-label="Sonraki">⏭</button>
      <div class="vo-noktalar">${v.sahneler.map((_, k) => `<i data-k="${k}"></i>`).join('')}</div></div>`;
  const $ = (s) => kutu.querySelector(s);
  function ciz() {
    const s = v.sahneler[i];
    $('.vo-baykus').innerHTML = maskotSVG(s.duygu || 'normal');
    $('.vo-gorsel').innerHTML = gorselHTML(s.gorsel);
    $('.vo-altyazi').textContent = s.metin;
    kutu.querySelectorAll('.vo-noktalar i').forEach((n, k) => { n.className = k < i ? 'tamam' : k === i ? 'simdi' : ''; });
    $('[data-e="oynat"]').textContent = oynuyor ? '⏸' : '▶️';
    $('.vo-buyuk').hidden = oynuyor;
    kutu.classList.toggle('konusuyor', oynuyor);
    const sonraki = v.sahneler[i + 1];
    if (sonraki) { sesiHazirla(sonraki.metin, true); if (sonraki.gorsel.tip === 'ekran') new Image().src = medyaAdresi(`video/ekran/${sonraki.gorsel.resim}.jpg`); }
  }
  async function oynat() {
    const benim = ++tur;
    oynuyor = true; etkin = denetim;
    while (oynuyor && benim === tur && i < v.sahneler.length) {
      ciz();
      const bas = Date.now();
      const metin = v.sahneler[i].metin;
      await konus(metin, true); // videoda ses, uygulamanın ses ayarından bağımsız açıktır
      // Ses çalınamadıysa (ör. tarayıcıda Türkçe ses yok) altyazıyı okuyacak kadar bekle
      const kalan = tahminiSure(metin) * 0.6 - (Date.now() - bas);
      await new Promise((r) => setTimeout(r, Math.max(400, kalan)));
      if (!oynuyor || benim !== tur) return;
      if (i < v.sahneler.length - 1) i++; else { oynuyor = false; i = 0; ciz(); $('.vo-buyuk span').textContent = '↻'; return; }
    }
  }
  function durdur() { if (!oynuyor) return; oynuyor = false; tur++; sustur(); ciz(); }
  const denetim = { durdur };
  function git(k) { const calsin = oynuyor; durdur(); i = Math.max(0, Math.min(v.sahneler.length - 1, k)); ciz(); if (calsin) oynat(); }
  $('.vo-buyuk').onclick = () => { if (etkin && etkin !== denetim) etkin.durdur(); oynat(); };
  $('[data-e="oynat"]').onclick = () => { if (oynuyor) durdur(); else { if (etkin && etkin !== denetim) etkin.durdur(); oynat(); } };
  $('[data-e="geri"]').onclick = () => git(i - 1);
  $('[data-e="ileri"]').onclick = () => git(i + 1);
  kutu.querySelectorAll('.vo-noktalar i').forEach((n) => n.onclick = () => git(Number(n.dataset.k)));
  ciz();
  return denetim;
}
