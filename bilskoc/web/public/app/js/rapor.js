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
