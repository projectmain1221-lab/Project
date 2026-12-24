// Bilskoç — sınav sabahı akışı. Sıra bilerek böyle: önce birkaç kolay soruyla ısınma (beyin uyansın),
// sonra sakinleştirici konuşma ve nefes egzersizi, en son veliyle birlikte hazırlık listesi.
import { $ekran, ekranKaydet, git, kocBalonu, kacis, konfeti } from './arayuz.js';
import { yukle, kaydet, gunKaydi } from './depo.js';
import { konus, sustur } from './ses.js';
import { SABAH_KONUSMASI, NEFES_AL, NEFES_VER, SABAH_LISTESI, SABAH_SON, SABAH_LISTE_MESAJI } from './sabah-metinleri.js';

const ISINMA_TURLERI = ['oruntu', 'analoji', 'farkli', 'matris', 'sayisal', 'golge', 'iliski'];

const bitir = (p) => { if (p.gorevId) { gunKaydi().gorevler[p.gorevId] = true; kaydet(); } };

ekranKaydet('sinavSabahi', (p = {}) => {
  const adim = p.adim || 'giris';
  const ad = yukle().profil.ad;
  sustur();

  if (adim === 'giris') {
    const m = `Günaydın${ad ? ' ' + ad : ''}! Bugün büyük gün. Önce beynimizi ısıtalım: beş kolay soru çözeceğiz. Sonra birlikte nefes alıp çantanı kontrol edeceğiz.`;
    $ekran.innerHTML = `${kocBalonu(kacis(m), 'mutlu')}
      <div class="kart sabah-kart"><h2>🌅 Sınav sabahı</h2>
        <ol class="sabah-adimlar"><li class="aktif">🧩 5 kolay soruyla ısınma</li><li>🌬️ Sakinleşme ve nefes</li><li>🎒 Hazırlık listesi</li></ol>
        <button class="btn sari tam" id="isinma">▶️ Isınmaya başla</button>
        <button class="btn acik tam kucuk-btn" id="gec" style="margin-top:8px">Isınmayı atla</button>
        ${p.onizleme ? '<p class="kucuk soluk">👀 Önizleme: sınav günü bu ekran uygulama açılınca kendiliğinden gelir. Önizlemede ısınma soruları çözülmez ve hiçbir şey kaydedilmez.</p>' : ''}</div>`;
    konus(m);
    document.getElementById('isinma').onclick = () => p.onizleme ? git('sinavSabahi', { ...p, adim: 'sakin' }) : git('oturum', {
      mod: 'alistirma', adet: 5, havuz: ISINMA_TURLERI, kolay: true, baslik: 'Sabah ısınması',
      donus: { ekran: 'sinavSabahi', param: { ...p, adim: 'sakin' } },
    });
    document.getElementById('gec').onclick = () => git('sinavSabahi', { ...p, adim: 'sakin' });
    return;
  }

  if (adim === 'sakin') {
    $ekran.innerHTML = `${kocBalonu(kacis(SABAH_KONUSMASI.join(' ')), 'mutlu')}
      <div class="kart sabah-kart"><h2>🌬️ Nefes egzersizi</h2>
        <div class="nefes"><div class="nefes-daire" id="daire"></div><p class="nefes-yazi" id="nefesYazi">Hazır olduğunda başla</p></div>
        <button class="btn sari tam" id="nefesBasla">🌬️ Birlikte nefes alalım</button>
        <button class="btn acik tam" id="ileri" hidden>➡️ Devam</button></div>`;
    konus(SABAH_KONUSMASI.join(' '));
    const daire = document.getElementById('daire'), yazi = document.getElementById('nefesYazi');
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    document.getElementById('nefesBasla').onclick = async (e) => {
      e.currentTarget.hidden = true;
      for (let i = 1; i <= 3; i++) {
        if (!document.body.contains(daire)) return;
        daire.className = 'nefes-daire al'; yazi.textContent = `${i}. nefes: burnundan al…`;
        await Promise.all([konus(NEFES_AL, false), bekle(4000)]);
        if (!document.body.contains(daire)) return;
        daire.className = 'nefes-daire ver'; yazi.textContent = 'Ağzından yavaşça ver…';
        await Promise.all([konus(NEFES_VER, false), bekle(5000)]);
      }
      if (!document.body.contains(daire)) return;
      daire.className = 'nefes-daire'; yazi.textContent = 'Çok güzel! Şimdi daha sakinsin. 😊';
      document.getElementById('ileri').hidden = false;
    };
    document.getElementById('ileri').onclick = () => git('sinavSabahi', { ...p, adim: 'liste' });
    // Nefes egzersizi isteğe bağlı: biraz sonra Devam düğmesi de görünür
    setTimeout(() => { const b = document.getElementById('ileri'); if (b) b.hidden = false; }, 6000);
    return;
  }

  if (adim === 'liste') {
    const g = gunKaydi();
    g.sabahListe = g.sabahListe || {};
    const m = SABAH_LISTE_MESAJI;
    $ekran.innerHTML = `${kocBalonu(m)}
      <div class="kart sabah-kart"><h2>🎒 Hazırlık listesi</h2>
        <div class="kontrol-liste">${SABAH_LISTESI.map(([id, sm, metin]) => `<label class="kontrol"><input type="checkbox" data-id="${id}" ${g.sabahListe[id] ? 'checked' : ''}><span>${sm}</span>${kacis(metin)}</label>`).join('')}</div>
        <button class="btn yesil tam" id="hazirim" style="margin-top:12px">✅ Hazırım!</button></div>`;
    konus(m);
    $ekran.querySelectorAll('[data-id]').forEach((c) => c.onchange = () => { g.sabahListe[c.dataset.id] = c.checked; if (!p.onizleme) kaydet(); });
    document.getElementById('hazirim').onclick = () => git('sinavSabahi', { ...p, adim: 'son' });
    return;
  }

  // son
  bitir(p);
  const eksik = SABAH_LISTESI.filter(([id]) => !(gunKaydi().sabahListe || {})[id]);
  $ekran.innerHTML = `${kocBalonu(kacis(SABAH_SON.join(' ')), 'mutlu')}
    <div class="kart sabah-kart" style="text-align:center"><div style="font-size:64px">🏆</div><h2>Haydi şampiyon!</h2>
      ${eksik.length ? `<p class="kucuk">Unutma: ${eksik.map(([, sm, metin]) => `${sm} ${kacis(metin.toLocaleLowerCase('tr'))}`).join(' · ')}</p>` : '<p class="kucuk">Her şey hazır. 🎒</p>'}
      <button class="btn sari tam" id="anaya">🏠 Ana sayfa</button></div>`;
  konfeti();
  konus(SABAH_SON.join(' '));
  document.getElementById('anaya').onclick = () => git('ana');
});
