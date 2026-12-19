// Bilskoç — sözlü soru provası (bireysel değerlendirmeye hazırlık).
// Baykuş açık uçlu bir soru sorar; çocuk cevabını sesli söyler (ya da yazar). Yapay zekâ açıksa cevabı
// yazıya döküp (Groq Whisper / Gemini) Gemini ve Groq'un harmanladığı bir geri bildirim verir.
// Yapay zekâ kapalıysa çocuk kendi cevabını dinler ve baykuşun genel önerilerini alır.
import { $ekran, ekranKaydet, git, kocBalonu, kocGuncelle, zamanlayici, kacis, konfeti } from './arayuz.js';
import { yukle, kaydet, gunKaydi, bugunAnahtari } from './depo.js';
import { konus, konusYZ, yzDestekDuyur, sustur, efekt } from './ses.js';
import { sec } from './yardimci.js';
import { yzHazirMi, sozluGeriBildirim } from './yz.js';

export const SOZLU_SORULAR = [
  'Bir kalemi yazı yazmak dışında hangi işler için kullanabilirsin? Ne kadar çok fikir söylersen o kadar iyi.',
  'Bir gün hayvanların dilini anlasaydın ilk kime ne sorardın? Neden?',
  'Dünyada hiç yağmur yağmasaydı neler değişirdi?',
  'Bir şemsiyeyle bir sandalyeyi birleştirip yeni bir şey icat etsen ne olurdu? Ne işe yarardı?',
  'Okulun bir gün çocuklar tarafından yönetilseydi neleri değiştirirdin?',
  'Bir ağaç konuşabilseydi bize ne anlatırdı?',
  'Bir arkadaşın üzgün görünüyor. Onu neşelendirmek için neler yapardın?',
  'Kuşlar ve uçaklar arasında ne gibi benzerlikler ve farklar var?',
  'Bir günlüğüne görünmez olsaydın ne yapardın? Bu neden iyi ya da kötü olabilirdi?',
  'Bir kutunun içinde ne olabileceğini, açmadan nasıl tahmin edebilirsin?',
  'Ay’da bir ev yapsaydın evinde neler olurdu? Neden?',
  'Eğer insanların kanatları olsaydı şehirlerimiz nasıl değişirdi?',
  'Bir düğmeyle bir pul arasındaki benzerlikleri söyleyebilir misin?',
  'Sence bir kitap neden önemlidir? En sevdiğin kitabı bir cümleyle anlat.',
  'Dünyadaki bütün renkler kaybolsaydı ne olurdu?',
  'Bir robot arkadaşın olsaydı ona hangi üç işi öğretirdin? Neden?',
  'Bir bardak suyla neler yapılabilir? Aklına gelen her şeyi söyle.',
  'Sence çocuklar neden oyun oynamalı?',
  'Bir ormanda kaybolsan neler yapardın? Adım adım anlat.',
  'Bir sabah uyandığında herkes senin boyunun iki katı olmuş. Neler değişirdi?',
  'Bir hayvan seçip onun gibi bir gün yaşasaydın hangisini seçerdin? Neden?',
  'Bir telefonu ve bir saati karşılaştır. Benzerlikleri ve farkları neler?',
  'Eğer zamanı durdurabilseydin bunu ne için kullanırdın?',
  'Sınıfınıza yeni bir öğrenci geldi ve kimseyi tanımıyor. Ona nasıl yardım edersin?',
  'Bulutlar neden farklı şekillerde olabilir? Kendi tahminini anlat.',
];
const IPUCLARI = [
  'Cevabına "Çünkü…" diye bir neden eklemek onu çok daha güçlü yapar.',
  'Bir örnek vermek, söylediğini anlamamızı kolaylaştırır.',
  'Tek bir fikirde durma: "Bir de şöyle olabilir…" diyerek başka fikirler ekle.',
  'Kimsenin aklına gelmeyecek, sana özel bir fikir söylemekten çekinme.',
  'Acele etme. Önce biraz düşün, sonra tane tane anlat.',
];
const EN_UZUN = 60; // saniye

let durum = null;

ekranKaydet('sozlu', (p = {}) => {
  const onceki = new Set(((yukle().sozlu || []).slice(-15)).map((x) => x.soru));
  const aday = SOZLU_SORULAR.filter((s) => !onceki.has(s));
  durum = { soru: p.soru || sec(aday.length ? aday : SOZLU_SORULAR), gorevId: p.gorevId || null, kayit: null, url: null };
  soruEkrani();
});

function soruEkrani() {
  const sesVar = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  $ekran.innerHTML = `
    ${kocBalonu(durum.soru, 'normal', 'sozluKoc')}
    <div class="kart" style="text-align:center">
      <p class="kucuk soluk">Bireysel değerlendirmede böyle sorular sorulur. Tek bir doğru cevap yoktur: düşünceni açıkça, nedenleriyle anlat.</p>
      ${sesVar ? `<button class="btn sari mikrofon" id="kaydet">🎤 Cevabımı söyle</button>
        <div class="zamanlayici" id="kSure" hidden>0:00</div>` : '<p class="kucuk">Bu cihazda ses kaydı yapılamıyor; cevabını yazabilirsin.</p>'}
      <details ${sesVar ? '' : 'open'} style="margin-top:12px"><summary>⌨️ Yazarak cevap ver</summary>
        <textarea id="yazi" class="json-alan" style="min-height:90px;font-family:inherit" maxlength="800" placeholder="Cevabını buraya yaz"></textarea>
        <button class="btn" id="yaziGonder">Gönder</button></details>
    </div>
    <div id="sozluSonuc"></div>
    <div class="satir"><button class="btn acik" id="baskaSoru">🎲 Başka soru</button><button class="btn acik" id="anaya">🏠 Ana sayfa</button></div>`;
  if (yukle().ayarlar.otomatikOku) konus(durum.soru);
  document.getElementById('baskaSoru').onclick = () => git('sozlu', { gorevId: durum.gorevId });
  document.getElementById('anaya').onclick = () => git('ana');
  document.getElementById('yaziGonder').onclick = () => {
    const y = document.getElementById('yazi').value.trim();
    if (y) degerlendir({ yazi: y });
  };
  const k = document.getElementById('kaydet');
  if (k) k.onclick = () => (durum.kayit ? durdur() : basla());
}

async function basla() {
  sustur();
  const k = document.getElementById('kaydet');
  let akis;
  try { akis = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch {
    k.textContent = '🎤 Mikrofon izni verilmedi'; k.disabled = true; return;
  }
  const tur = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  const kaydedici = new MediaRecorder(akis, tur ? { mimeType: tur, audioBitsPerSecond: 32000 } : undefined);
  const parcalar = [];
  kaydedici.ondataavailable = (e) => { if (e.data.size) parcalar.push(e.data); };
  kaydedici.onstop = () => {
    akis.getTracks().forEach((t) => t.stop());
    const blob = new Blob(parcalar, { type: kaydedici.mimeType || tur || 'audio/webm' });
    durum.kayit = null;
    if (blob.size < 1500) { kocGuncelle('sozluKoc', 'Sesini duyamadım. Mikrofona biraz daha yakın konuşup tekrar dener misin?'); soruEkrani(); return; }
    degerlendir({ blob });
  };
  durum.kayit = { kaydedici, bas: Date.now() };
  kaydedici.start();
  efekt('tik');
  k.textContent = '⏹️ Bitirdim'; k.classList.add('kayitta');
  const sureEl = document.getElementById('kSure');
  sureEl.hidden = false;
  zamanlayici(() => {
    if (!durum.kayit) return;
    const s = Math.floor((Date.now() - durum.kayit.bas) / 1000);
    sureEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (s >= EN_UZUN) durdur();
  }, 250, true);
}
function durdur() { if (durum.kayit && durum.kayit.kaydedici.state === 'recording') durum.kayit.kaydedici.stop(); }

const base64 = (blob) => new Promise((coz, reddet) => { const r = new FileReader(); r.onload = () => coz(String(r.result).split(',')[1]); r.onerror = reddet; r.readAsDataURL(blob); });

async function degerlendir({ blob, yazi }) {
  const sonuc = document.getElementById('sozluSonuc');
  if (!sonuc) return;
  if (blob) durum.url = URL.createObjectURL(blob);
  const v = yukle();
  const kayit = { tarih: bugunAnahtari(), soru: durum.soru, sesli: !!blob };
  const g = gunKaydi();
  g.sozlu = (g.sozlu || 0) + 1;
  if (durum.gorevId) g.gorevler[durum.gorevId] = true;
  v.yildiz += 2;
  v.sozlu = [...(v.sozlu || []), kayit].slice(-40);
  kaydet();
  const dinle = durum.url ? `<audio controls src="${durum.url}" style="width:100%;margin-top:8px"></audio>` : '';
  const genel = `Cevap verdiğin için aferin! ${sec(IPUCLARI)}`;
  sonuc.innerHTML = `<div class="kart">${dinle}<div id="yzSozlu"></div></div>`;
  efekt('bitti');
  const alan = document.getElementById('yzSozlu');
  if (!(await yzHazirMi())) {
    alan.innerHTML = kocBalonu(kacis(genel) + ' Kaydını dinle: Söylemek istediğin her şeyi anlatabildin mi?', 'mutlu');
    konus(genel);
    return;
  }
  alan.innerHTML = `<p class="soluk">🦉 Cevabını dinliyorum…</p>`;
  yzDestekDuyur();
  try {
    const y = await sozluGeriBildirim(durum.soru, blob ? { veri: await base64(blob), mime: blob.type } : null, yazi);
    if (!document.body.contains(alan)) return;
    kayit.dokum = y.dokum || yazi || ''; kayit.yz = y.metin; kaydet(true);
    alan.innerHTML = `${y.dokum && blob ? `<p class="kucuk soluk">📝 Duyduğum: “${kacis(y.dokum)}”</p>` : ''}${kocBalonu(kacis(y.metin), 'mutlu')}`;
    konusYZ(y.metin);
    konfeti();
  } catch (e) {
    alan.innerHTML = kocBalonu(kacis(genel), 'mutlu') + `<p class="kucuk soluk">Yapay zekâya ulaşılamadı: ${kacis(e.message)}</p>`;
    konus(genel);
  }
}
