// Bilskoç — veliler için günlük rapor (veli panelinde gösterilir, WhatsApp vb. ile paylaşılır)
import { yukle } from './depo.js';
import { bugunAnahtari, tarihEkle, guzelTarih, gunFarki } from './tarih.js';
import { TURLER } from './sorular.js';
import { gunPlani } from './plan.js';
import { defter, bekleyenler } from './tekrar.js';

export function ardArdaGun(v = yukle()) {
  let n = 0, t = bugunAnahtari();
  const calisti = (g) => g && (g.soru || g.resim || g.etkinlik || g.sozlu);
  if (!calisti(v.gunler[t])) t = tarihEkle(t, -1);
  while (calisti(v.gunler[t])) { n++; t = tarihEkle(t, -1); }
  return n;
}

// Dönüş: { tarih, satirlar: [[simge, metin]], metin (paylaşmak için düz yazı) }
export function gunlukRapor(tarih = bugunAnahtari()) {
  const v = yukle();
  const g = v.gunler[tarih] || { soru: 0, dogru: 0, saniye: 0, gorevler: {}, turler: {} };
  const ad = v.profil.ad || 'Çocuğum';
  const plan = gunPlani(tarih);
  const biten = plan.gorevler.filter((x) => g.gorevler && g.gorevler[x.id]).length;
  const dakika = Math.round(Math.max(g.kullanim || 0, g.saniye || 0) / 60);
  const turler = Object.entries(g.turler || {}).filter(([, [n]]) => n >= 2).map(([t, [n, d]]) => ({ t, n, d, o: d / n }));
  const zayif = turler.slice().sort((a, b) => a.o - b.o)[0];
  const guclu = turler.slice().sort((a, b) => b.o - a.o)[0];
  const deneme = v.denemeler.filter((d) => d.tarih === tarih).pop();
  const resimler = v.resimler.filter((r) => r.tarih === tarih);
  const satirlar = [];
  satirlar.push(['📅', `${guzelTarih(tarih)}`]);
  if (!g.soru && !resimler.length && !g.etkinlik && !g.sozlu) satirlar.push(['😴', 'Bugün henüz çalışma yapılmadı.']);
  if (g.soru) satirlar.push(['🧩', `${g.soru} soru çözdü, ${g.dogru} doğru (%${Math.round((g.dogru / g.soru) * 100)})`]);
  if (dakika) satirlar.push(['⏱️', `${dakika} dakika çalıştı`]);
  if (plan.gorevler.length) satirlar.push(['✅', `Günün görevleri: ${biten}/${plan.gorevler.length}`]);
  if (guclu && guclu.o >= 0.7) satirlar.push(['💪', `En iyi olduğu tür: ${TURLER[guclu.t].ad} (${guclu.d}/${guclu.n})`]);
  if (zayif && zayif.o < 0.6) satirlar.push(['🎯', `En çok zorlandığı tür: ${TURLER[zayif.t].ad} (${zayif.d}/${zayif.n})`]);
  if (deneme) satirlar.push(['📝', `Deneme sınavı: ${deneme.dogru}/${deneme.toplam} doğru, ${deneme.bos} boş`]);
  if (resimler.length) satirlar.push(['🎨', `${resimler.length} resim yaptı: ${resimler.map((r) => r.tema).join(', ')}`]);
  if (g.etkinlik) satirlar.push(['🎲', `${g.etkinlik} zekâ oyunu oynadı`]);
  if (g.sozlu) satirlar.push(['🗣️', `${g.sozlu} sözlü soruya cevap verdi`]);
  const seri = ardArdaGun(v);
  if (seri > 1) satirlar.push(['🔥', `${seri} gündür ara vermeden çalışıyor`]);
  const d = defter();
  if (d.length) satirlar.push(['🔁', `Hata defterinde ${d.length} soru var; bugün tekrar edilecek: ${bekleyenler(tarih).length}`]);
  if (v.ogrenilen) satirlar.push(['🌟', `Tekrarla öğrenilen soru: ${v.ogrenilen}`]);
  const kalan = gunFarki(tarih, v.profil.sinavTarihi);
  if (kalan > 0) satirlar.push(['⏳', `Sınava ${kalan} gün kaldı`]);
  const metin = `🦉 Bilskoç günlük rapor — ${ad}\n` + satirlar.map(([s, m]) => `${s} ${m}`).join('\n');
  return { tarih, satirlar, metin };
}

// Raporu paylaş: Android'de paylaşma menüsü, tarayıcıda Web Share ya da WhatsApp bağlantısı
export async function raporuPaylas(metin) {
  const a = window.BilskocAndroid;
  if (a && a.paylas) { a.paylas(metin); return 'android'; }
  if (navigator.share) { try { await navigator.share({ text: metin }); return 'paylasildi'; } catch { /* vazgeçildi */ } }
  window.open('https://wa.me/?text=' + encodeURIComponent(metin), '_blank', 'noopener');
  return 'whatsapp';
}

// Son 7 günün özeti (veli paneli): her gün ne yapıldı, en çok zorlandığı türler ve ne yapılmalı
export function haftalikOzet(bitis = bugunAnahtari()) {
  const v = yukle();
  const ad = v.profil.ad || 'Çocuğum';
  const gunler = [];
  const turToplam = {};
  for (let i = 6; i >= 0; i--) {
    const t = tarihEkle(bitis, -i);
    const g = v.gunler[t] || { soru: 0, dogru: 0, saniye: 0, gorevler: {}, turler: {} };
    const plan = gunPlani(t);
    const biten = plan.gorevler.filter((x) => g.gorevler && g.gorevler[x.id]).length;
    const calisti = !!(g.soru || g.resim || g.etkinlik || g.sozlu);
    gunler.push({ t, dakika: Math.round(Math.max(g.kullanim || 0, g.saniye || 0) / 60), soru: g.soru || 0, dogru: g.dogru || 0, biten, gorev: plan.gorevler.length, calisti, resim: g.resim || 0 });
    for (const [tur, [n, d]] of Object.entries(g.turler || {})) { turToplam[tur] = turToplam[tur] || [0, 0]; turToplam[tur][0] += n; turToplam[tur][1] += d; }
  }
  const turler = Object.entries(turToplam).filter(([t, [n]]) => n >= 3 && TURLER[t]).map(([t, [n, d]]) => ({ t, n, d, o: d / n }));
  const zorlanilan = turler.filter((x) => x.o < 0.7).sort((a, b) => a.o - b.o).slice(0, 3);
  const guclu = turler.filter((x) => x.o >= 0.8).sort((a, b) => b.o - a.o || b.n - a.n).slice(0, 2);
  const calisilanGun = gunler.filter((g) => g.calisti).length;
  const soru = gunler.reduce((a, g) => a + g.soru, 0), dogru = gunler.reduce((a, g) => a + g.dogru, 0);
  const dakika = gunler.reduce((a, g) => a + g.dakika, 0);
  const ilk = tarihEkle(bitis, -6);
  const denemeler = v.denemeler.filter((d) => d.tarih >= ilk && d.tarih <= bitis);
  const kalan = gunFarki(bitis, v.profil.sinavTarihi);
  const oneriler = [];
  if (calisilanGun < 4 && kalan > 0) oneriler.push('Bu hafta çalışılan gün az. Sınava kadar her gün kısa da olsa (15–20 dk) görevleri yapmak en etkili yol.');
  for (const z of zorlanilan) oneriler.push(`${TURLER[z.t].ad}: ${TURLER[z.t].ipucu}`);
  if (kalan > 1 && !denemeler.length) oneriler.push('Bu hafta deneme sınavı yapılmadı. Sessiz bir ortamda bir deneme sınavı, süre yönetimini görmek için çok faydalı.');
  if (kalan === 1) oneriler.push('Yarın sınav: bugün hafif çalışma, erken yatma ve çantanın akşamdan hazırlanması yeterli.');
  const yuzde = soru ? Math.round((dogru / soru) * 100) : null;
  const satirlar = [
    ['📆', `${guzelTarih(ilk).split(' ').slice(0, 2).join(' ')} – ${guzelTarih(bitis).split(' ').slice(0, 2).join(' ')}`],
    ['✅', `7 günün ${calisilanGun} gününde çalıştı`],
    ['🧩', soru ? `${soru} soru çözdü, %${yuzde} doğru` : 'Bu hafta soru çözülmedi'],
    ['⏱️', `Toplam ${dakika} dakika`],
  ];
  if (denemeler.length) satirlar.push(['📝', `Denemeler: ${denemeler.map((d) => `%${Math.round((d.dogru / d.toplam) * 100)}`).join(' → ')}`]);
  if (guclu.length) satirlar.push(['💪', `Güçlü olduğu türler: ${guclu.map((x) => `${TURLER[x.t].ad} (%${Math.round(x.o * 100)})`).join(', ')}`]);
  if (zorlanilan.length) satirlar.push(['🎯', `En çok zorlandığı türler: ${zorlanilan.map((x) => `${TURLER[x.t].ad} (%${Math.round(x.o * 100)})`).join(', ')}`]);
  if (kalan > 0) satirlar.push(['⏳', `Sınava ${kalan} gün kaldı`]);
  const metin = `🦉 Bilskoç haftalık özet — ${ad}\n` + satirlar.map(([s, m]) => `${s} ${m}`).join('\n')
    + (oneriler.length ? '\n\nÖneriler:\n' + oneriler.map((o) => '• ' + o).join('\n') : '');
  return { gunler, satirlar, zorlanilan, guclu, oneriler, denemeler, metin, calisilanGun, yuzde };
}
