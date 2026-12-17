// Bilskoç — Etkinlikler: zekâ oyunları (Hanoi, labirent, sudoku, kart eşleştirme, desen kopyalama)
import { $ekran, ekranKaydet, git, kocBalonu, kacis, konfeti, yildizGuncelle, zamanlayici } from './arayuz.js';
import { yukle, kaydet, gunKaydi } from './depo.js';
import { konus, efekt } from './ses.js';
import { ETKINLIKLER, SEVIYE_ADI } from './etkinlik-liste.js';
import { karistir, rastgele } from './yardimci.js';

function kayit(id) {
  const v = yukle();
  v.etkinlikler = v.etkinlikler || {};
  v.etkinlikler[id] = v.etkinlikler[id] || { seviye: 1, tamam: 0 };
  return v.etkinlikler[id];
}
const oku = (m) => { if (yukle().ayarlar.otomatikOku) konus(m); };

// ---------------- Liste ----------------
ekranKaydet('etkinlikler', () => {
  $ekran.innerHTML = `
    ${kocBalonu('Zekâ oyunları hem eğlenceli hem de beynini çalıştırır! Hangisini oynamak istersin?')}
    <div class="etk-liste">${ETKINLIKLER.map((e) => {
      const k = kayit(e.id);
      return `<button class="etk-kart" data-id="${e.id}"><span class="simge">${e.simge}</span>
        <span><b>${kacis(e.ad)}</b><small>${kacis(e.beceri)}</small><small class="seviye">${SEVIYE_ADI[k.seviye]} · ${k.tamam} kez bitirdin</small></span></button>`;
    }).join('')}</div>`;
  $ekran.querySelectorAll('[data-id]').forEach((b) => b.onclick = () => git('etkinlik', { id: b.dataset.id }));
});

// ---------------- Oyun ekranı ----------------
let aktif = null;
ekranKaydet('etkinlik', (p) => {
  aktif = { id: p.id, seviye: p.seviye || kayit(p.id).seviye, gorevId: p.gorevId || null, baslangic: Date.now() };
  ciz(true);
});

function ciz(ilk) {
  const e = ETKINLIKLER.find((x) => x.id === aktif.id);
  $ekran.innerHTML = `
    ${kocBalonu(e.acik)}
    <div class="satir seviye-sec">${[1, 2, 3].map((s) => `<button class="btn ${s === aktif.seviye ? '' : 'acik'}" data-sev="${s}">${SEVIYE_ADI[s]}</button>`).join('')}</div>
    <div class="kart etk-alan" id="etkAlan"></div>
    <div id="etkSonuc"></div>`;
  $ekran.querySelectorAll('[data-sev]').forEach((b) => b.onclick = () => { aktif.seviye = Number(b.dataset.sev); aktif.baslangic = Date.now(); ciz(false); });
  if (ilk) oku(e.acik);
  OYUNLAR[aktif.id](document.getElementById('etkAlan'), aktif.seviye);
}

function bitti(mesaj) {
  const v = yukle();
  const k = kayit(aktif.id);
  k.tamam++;
  if (aktif.seviye >= k.seviye && k.seviye < 3 && k.tamam % 2 === 0) {
    k.seviye++;
    mesaj += ` Artık ${SEVIYE_ADI[k.seviye].toLocaleLowerCase('tr')} seviyeye hazırsın!`;
  }
  const g = gunKaydi();
  g.etkinlik = (g.etkinlik || 0) + 1;
  g.saniye += Math.min(Math.round((Date.now() - aktif.baslangic) / 1000), 1200);
  if (aktif.gorevId) g.gorevler[aktif.gorevId] = true;
  v.yildiz += 2;
  kaydet();
  yildizGuncelle();
  konfeti();
  efekt('bitti');
  const s = document.getElementById('etkSonuc');
  if (!s) return;
  s.innerHTML = `${kocBalonu(mesaj + ' +2 ⭐', 'mutlu')}
    <div class="satir"><button class="btn sari" id="birDaha">🔁 Bir daha</button><button class="btn acik" id="digerleri">🎲 Diğer oyunlar</button><button class="btn acik" id="anaya">🏠 Ana sayfa</button></div>`;
  s.scrollIntoView({ behavior: 'smooth', block: 'center' });
  oku(mesaj);
  document.getElementById('birDaha').onclick = () => git('etkinlik', { id: aktif.id, seviye: kayit(aktif.id).seviye });
  document.getElementById('digerleri').onclick = () => git('etkinlikler');
  document.getElementById('anaya').onclick = () => git('ana');
}

// ---------------- 1. Hanoi Kuleleri ----------------
function hanoi(alan, sev) {
  const n = sev + 2;
  const enAz = 2 ** n - 1;
  const direkler = [Array.from({ length: n }, (_, i) => n - i), [], []];
  const renk = ['#e53935', '#fb8c00', '#fbc02d', '#43a047', '#1e88e5'];
  let secili = null, hamle = 0, bittiMi = false, uyari = 'Bir direğe dokun, sonra halkayı koyacağın direğe dokun. Hepsini en sağdaki direğe taşı!';
  const goster = () => {
    alan.innerHTML = `<div class="etk-bilgi">Hamle: <b>${hamle}</b> · En az: <b>${enAz}</b></div>
      <div class="hanoi">${direkler.map((d, i) => `<button class="direk ${secili === i ? 'secili' : ''} ${i === 2 ? 'hedef' : ''}" data-d="${i}" aria-label="${i + 1}. direk">
        <span class="cubuk"></span>${d.map((h) => `<span class="halka" style="width:${28 + h * 13}%;background:${renk[h - 1]}"></span>`).join('')}</button>`).join('')}</div>
      <p class="kucuk soluk etk-uyari">${uyari}</p>`;
    alan.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => dokun(Number(b.dataset.d)));
  };
  const dokun = (i) => {
    if (bittiMi) return;
    if (secili === null) { if (direkler[i].length) { secili = i; efekt('tik'); } }
    else if (secili === i) secili = null;
    else {
      const kaynak = direkler[secili], hedef = direkler[i];
      const halka = kaynak[kaynak.length - 1];
      if (hedef.length && hedef[hedef.length - 1] < halka) { efekt('yanlis'); uyari = '⚠️ Büyük halka küçük halkanın üstüne konamaz!'; secili = null; }
      else { hedef.push(kaynak.pop()); hamle++; secili = null; efekt('tik'); uyari = 'Güzel! Devam et.'; }
    }
    goster();
    if (direkler[2].length === n) {
      bittiMi = true;
      bitti(hamle === enAz ? `Mükemmel! ${hamle} hamlede, yani en az hamleyle bitirdin!` : `Bravo, ${hamle} hamlede bitirdin! En az ${enAz} hamlede de olabilirdi; bir daha denemek ister misin?`);
    }
  };
  goster();
}

// ---------------- 2. Labirent ----------------
function labirent(alan, sev) {
  const N = [6, 8, 10][sev - 1];
  const ac = Array.from({ length: N * N }, () => ({ u: 0, d: 0, l: 0, r: 0 }));
  const YON = { u: [0, -1, 'd'], d: [0, 1, 'u'], l: [-1, 0, 'r'], r: [1, 0, 'l'] };
  // Derinlik öncelikli arama ile labirent oluştur
  const gezildi = new Set([0]); const yigin = [0];
  while (yigin.length) {
    const h = yigin[yigin.length - 1], x = h % N, y = Math.floor(h / N);
    const komsu = Object.entries(YON).filter(([, [dx, dy]]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < N && ny < N && !gezildi.has(ny * N + nx); });
    if (!komsu.length) { yigin.pop(); continue; }
    const [yon, [dx, dy, ters]] = komsu[rastgele(0, komsu.length - 1)];
    const s = (y + dy) * N + x + dx;
    ac[h][yon] = 1; ac[s][ters] = 1; gezildi.add(s); yigin.push(s);
  }
  const H = 10;
  let duvar = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = ac[y * N + x], X = x * H, Y = y * H;
    if (!c.u) duvar += `M${X},${Y}h${H}`;
    if (!c.l) duvar += `M${X},${Y}v${H}`;
    if (y === N - 1) duvar += `M${X},${Y + H}h${H}`;
    if (x === N - 1) duvar += `M${X + H},${Y}v${H}`;
  }
  let px = 0, py = 0, adim = 0, bittiMi = false;
  alan.innerHTML = `<div class="etk-bilgi">Adım: <b id="labAdim">0</b></div>
    <svg class="labirent" viewBox="-1 -1 ${N * H + 2} ${N * H + 2}" xmlns="http://www.w3.org/2000/svg">
      <g id="labIz"></g>
      <text x="${(N - 0.5) * H}" y="${(N - 0.5) * H}" font-size="7" text-anchor="middle" dominant-baseline="central">🧀</text>
      <path d="${duvar}" stroke="#4527a0" stroke-width="1.1" stroke-linecap="round" fill="none"/>
      <text id="labFare" x="${H / 2}" y="${H / 2}" font-size="7" text-anchor="middle" dominant-baseline="central">🐭</text>
    </svg>
    <div class="lab-tuslar"><span></span><button data-y="u" aria-label="yukarı">⬆️</button><span></span><button data-y="l" aria-label="sola">⬅️</button><button data-y="d" aria-label="aşağı">⬇️</button><button data-y="r" aria-label="sağa">➡️</button></div>`;
  const fare = alan.querySelector('#labFare'), iz = alan.querySelector('#labIz');
  const yuru = (yon) => {
    if (bittiMi) return;
    if (!ac[py * N + px][yon]) { efekt('yanlis'); return; }
    iz.insertAdjacentHTML('beforeend', `<circle cx="${px * H + H / 2}" cy="${py * H + H / 2}" r="1.3" fill="#ffca28"/>`);
    px += YON[yon][0]; py += YON[yon][1]; adim++;
    fare.setAttribute('x', px * H + H / 2); fare.setAttribute('y', py * H + H / 2);
    alan.querySelector('#labAdim').textContent = adim;
    if (px === N - 1 && py === N - 1) { bittiMi = true; bitti(`Fare peynire ulaştı! ${adim} adımda labirentten çıktın.`); }
  };
  alan.querySelectorAll('[data-y]').forEach((b) => b.onclick = () => yuru(b.dataset.y));
  const tus = (e) => {
    if (!alan.isConnected) { document.removeEventListener('keydown', tus); return; }
    const y = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }[e.key];
    if (y) { e.preventDefault(); yuru(y); }
  };
  document.addEventListener('keydown', tus);
  // Parmakla kaydırma
  let bas = null;
  const svg = alan.querySelector('svg');
  svg.addEventListener('touchstart', (e) => { bas = e.touches[0]; }, { passive: true });
  svg.addEventListener('touchend', (e) => {
    if (!bas) return;
    const t = e.changedTouches[0], dx = t.clientX - bas.clientX, dy = t.clientY - bas.clientY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) yuru(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'));
    bas = null;
  });
}

// ---------------- 3. Meyve Sudokusu (4×4) ----------------
const MEYVE = ['🍎', '🍌', '🍇', '🍊'];
function sudokuCozum() {
  let t = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];
  const sembol = karistir([0, 1, 2, 3]);
  t = t.map((r) => r.map((x) => sembol[x]));
  if (Math.random() < 0.5) t = [t[1], t[0], t[2], t[3]];
  if (Math.random() < 0.5) t = [t[0], t[1], t[3], t[2]];
  if (Math.random() < 0.5) t = [t[2], t[3], t[0], t[1]];
  if (Math.random() < 0.5) t = t.map((r) => [r[1], r[0], r[2], r[3]]);
  if (Math.random() < 0.5) t = t.map((r) => [r[0], r[1], r[3], r[2]]);
  if (Math.random() < 0.5) t = t[0].map((_, c) => t.map((r) => r[c]));
  return t;
}
function sudoku(alan, sev) {
  const cozum = sudokuCozum();
  const bos = new Set(karistir([...Array(16).keys()]).slice(0, [5, 7, 9][sev - 1]));
  const tablo = cozum.flat().map((x, i) => (bos.has(i) ? null : x));
  let secili = [...bos][0], bittiMi = false;
  const cakisiyor = (i) => {
    const v = tablo[i]; if (v === null) return false;
    const r = Math.floor(i / 4), c = i % 4;
    return tablo.some((w, j) => {
      if (j === i || w !== v) return false;
      const r2 = Math.floor(j / 4), c2 = j % 4;
      return r2 === r || c2 === c || (Math.floor(r2 / 2) === Math.floor(r / 2) && Math.floor(c2 / 2) === Math.floor(c / 2));
    });
  };
  const goster = () => {
    alan.innerHTML = `<div class="sudoku">${tablo.map((v, i) => `<button class="hucre ${bos.has(i) ? 'bos' : 'sabit'} ${i === secili ? 'secili' : ''} ${cakisiyor(i) ? 'cakisma' : ''} ${i % 4 === 1 ? 'sag' : ''} ${Math.floor(i / 4) === 1 ? 'alt' : ''}" data-i="${i}">${v === null ? '' : MEYVE[v]}</button>`).join('')}</div>
      <div class="palet">${MEYVE.map((m, k) => `<button data-m="${k}">${m}</button>`).join('')}<button data-m="sil" aria-label="sil">🧽</button></div>
      <p class="kucuk soluk etk-uyari">Boş bir kareye dokun, sonra aşağıdan bir meyve seç. Kırmızı olan kareler kurala uymuyor.</p>`;
    alan.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => { const i = Number(b.dataset.i); if (bos.has(i) && !bittiMi) { secili = i; efekt('tik'); goster(); } });
    alan.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
      if (bittiMi || secili === null) return;
      tablo[secili] = b.dataset.m === 'sil' ? null : Number(b.dataset.m);
      if (cakisiyor(secili)) efekt('yanlis'); else efekt('tik');
      // Sonraki boş kareye geç
      const sonraki = [...bos].find((i) => tablo[i] === null);
      if (tablo[secili] !== null && !cakisiyor(secili) && sonraki !== undefined) secili = sonraki;
      goster();
      if (tablo.every((v, i) => v !== null && !cakisiyor(i))) { bittiMi = true; bitti('Harika! Her satırda, her sütunda ve her karede bütün meyveler birer kez var.'); }
    });
  };
  goster();
}

// ---------------- 4. Kart Eşleştirme ----------------
const KART_RESIM = ['🐶', '🐱', '🦊', '🐸', '🐵', '🐰', '🐼', '🐨', '🦁', '🐯', '🐮', '🐷'];
function eslestir(alan, sev) {
  const cift = [6, 8, 10][sev - 1];
  const kartlar = karistir(karistir(KART_RESIM).slice(0, cift).flatMap((r) => [r, r]));
  const sutun = sev === 3 ? 5 : 4;
  const bulunan = new Set();
  let acik = [], deneme = 0, kilit = false;
  alan.innerHTML = `<div class="etk-bilgi">Deneme: <b id="esDeneme">0</b> · Bulunan: <b id="esBulunan">0</b>/${cift}</div>
    <div class="esle" style="grid-template-columns:repeat(${sutun},1fr)">${kartlar.map((_, i) => `<button class="kart-esle" data-k="${i}"><span>❓</span></button>`).join('')}</div>`;
  const kart = (i) => alan.querySelector(`[data-k="${i}"]`);
  const cevir = (i, ac) => { const k = kart(i); k.classList.toggle('acik', ac); k.firstChild.textContent = ac ? kartlar[i] : '❓'; };
  alan.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
    const i = Number(b.dataset.k);
    if (kilit || bulunan.has(i) || acik.includes(i)) return;
    cevir(i, true); acik.push(i); efekt('tik');
    if (acik.length < 2) return;
    deneme++; alan.querySelector('#esDeneme').textContent = deneme;
    const [a, c] = acik;
    if (kartlar[a] === kartlar[c]) {
      bulunan.add(a); bulunan.add(c); acik = [];
      kart(a).classList.add('bulundu'); kart(c).classList.add('bulundu');
      alan.querySelector('#esBulunan').textContent = bulunan.size / 2;
      efekt('dogru');
      if (bulunan.size === kartlar.length) bitti(`Bütün eşleri ${deneme} denemede buldun! Hafızan çok güçlü.`);
    } else {
      kilit = true;
      zamanlayici(() => { cevir(a, false); cevir(c, false); acik = []; kilit = false; }, 900);
    }
  });
}

// ---------------- 5. Desen Kopyalama ----------------
function desen(alan, sev) {
  const N = sev === 3 ? 5 : 4;
  const adet = [4, 6, 7][sev - 1];
  const capraz = sev >= 2, ayna = sev === 3;
  const anahtar = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const komsu = (a, b) => { const dx = Math.abs((a % N) - (b % N)), dy = Math.abs(Math.floor(a / N) - Math.floor(b / N)); return a !== b && dx <= 1 && dy <= 1 && (capraz || dx + dy === 1); };
  // Bağlantılı rastgele desen
  const ornek = new Set(); const uclar = [rastgele(0, N * N - 1)];
  for (let d = 0; d < 300 && ornek.size < adet; d++) {
    const a = uclar[rastgele(0, uclar.length - 1)];
    const adaylar = [...Array(N * N).keys()].filter((b) => komsu(a, b) && !ornek.has(anahtar(a, b)));
    if (!adaylar.length) continue;
    const b = adaylar[rastgele(0, adaylar.length - 1)];
    ornek.add(anahtar(a, b)); uclar.push(b);
  }
  const yansit = (n) => Math.floor(n / N) * N + (N - 1 - (n % N));
  const hedef = new Set([...ornek].map((k) => { const [a, b] = k.split('-').map(Number); return ayna ? anahtar(yansit(a), yansit(b)) : k; }));
  const cizilen = new Set();
  let secili = null, bittiMi = false;
  const A = 40, M = 20, B = M * 2 + A * (N - 1);
  const xy = (n) => [M + (n % N) * A, M + Math.floor(n / N) * A];
  const cizgiler = (kume, renk, fazla) => [...kume].map((k) => {
    const [a, b] = k.split('-').map(Number); const [x1, y1] = xy(a), [x2, y2] = xy(b);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${fazla && fazla.has(k) ? '#e53935' : renk}" stroke-width="6" stroke-linecap="round"/>`;
  }).join('');
  const noktalar = (tikla) => [...Array(N * N).keys()].map((n) => { const [x, y] = xy(n); return `${tikla ? `<circle cx="${x}" cy="${y}" r="17" fill="transparent" data-n="${n}"/>` : ''}<circle cx="${x}" cy="${y}" r="${n === secili && tikla ? 9 : 5}" fill="${n === secili && tikla ? '#ff8f00' : '#9e9e9e'}" pointer-events="none"/>`; }).join('');
  let fazlaGoster = null, mesaj = ayna ? 'Dikkat: deseni aynada görünen hâliyle çiz! Sağ ve sol yer değiştirir.' : 'Bir noktaya dokun, sonra yanındaki noktaya dokunarak çizgi çiz. Aynı çizgiye tekrar dokunursan silinir.';
  const goster = () => {
    alan.innerHTML = `<div class="desen-alan">
        <div><div class="kucuk"><b>Örnek</b>${ayna ? ' · 🪞 aynada' : ''}</div><svg viewBox="0 0 ${B} ${B}" class="desen">${cizgiler(ornek, '#5e35b1')}${noktalar(false)}${ayna ? `<line x1="${B - 2}" y1="0" x2="${B - 2}" y2="${B}" stroke="#90caf9" stroke-width="4" stroke-dasharray="6 5"/>` : ''}</svg></div>
        <div><div class="kucuk"><b>Senin çizimin</b></div><svg viewBox="0 0 ${B} ${B}" class="desen senin">${cizgiler(cizilen, '#43a047', fazlaGoster)}${noktalar(true)}</svg></div>
      </div>
      <p class="kucuk soluk etk-uyari">${mesaj}</p>
      <div class="satir"><button class="btn yesil" id="desenKontrol">✅ Kontrol et</button><button class="btn acik" id="desenTemizle">🗑️ Temizle</button></div>`;
    alan.querySelector('.senin').onclick = (e) => {
      const n = e.target.dataset && e.target.dataset.n;
      if (n === undefined || bittiMi) return;
      const i = Number(n);
      if (secili === null || secili === i) secili = secili === i ? null : i;
      else if (komsu(secili, i)) { const k = anahtar(secili, i); cizilen.has(k) ? cizilen.delete(k) : cizilen.add(k); secili = i; fazlaGoster = null; efekt('tik'); }
      else secili = i;
      goster();
    };
    alan.querySelector('#desenTemizle').onclick = () => { cizilen.clear(); secili = null; fazlaGoster = null; goster(); };
    alan.querySelector('#desenKontrol').onclick = () => {
      if (bittiMi) return;
      const eksik = [...hedef].filter((k) => !cizilen.has(k)).length;
      const fazla = new Set([...cizilen].filter((k) => !hedef.has(k)));
      if (!eksik && !fazla.size) { bittiMi = true; secili = null; mesaj = 'Desen tıpatıp aynı! 👏'; goster(); bitti(ayna ? 'Aynadaki görüntüyü kusursuz çizdin! Bu gerçekten zor bir işti.' : 'Deseni tıpatıp aynı çizdin! Gözün çok dikkatli.'); return; }
      efekt('yanlis');
      fazlaGoster = fazla;
      mesaj = [eksik ? `${eksik} çizgi eksik` : '', fazla.size ? `${fazla.size} çizgi fazla (kırmızı olanlar)` : ''].filter(Boolean).join(', ') + '. Örneğe tekrar bak, noktaları sayarak ilerle.';
      goster();
      oku(mesaj);
    };
  };
  goster();
}

const OYUNLAR = { hanoi, labirent, sudoku, eslestir, desen };
