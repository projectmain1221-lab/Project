// Bilskoç — sesli okuma (Android'de cihazın Türkçe sesi, tarayıcıda Web Speech) ve efektler
import { yukle } from './depo.js';

const android = () => window.BilskocAndroid;
let turkceSes = null;

function sesSec() {
  if (!('speechSynthesis' in window)) return;
  const sesler = speechSynthesis.getVoices();
  turkceSes = sesler.find((s) => /tr[-_]TR/i.test(s.lang)) || sesler.find((s) => /^tr/i.test(s.lang)) || null;
}
if ('speechSynthesis' in window) {
  sesSec();
  speechSynthesis.onvoiceschanged = sesSec;
}

// Emojileri ve işaretleri okumadan temizle
function temizle(metin) {
  return String(metin)
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ')
    .replace(/→/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function konus(metin) {
  if (!yukle().ayarlar.ses) return;
  const t = temizle(metin);
  if (!t) return;
  const a = android();
  if (a && a.konus) { a.konus(t); return; }
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'tr-TR';
  if (turkceSes) u.voice = turkceSes;
  u.rate = 0.92;
  u.pitch = 1.05;
  speechSynthesis.speak(u);
}

export function sustur() {
  const a = android();
  if (a && a.sustur) { a.sustur(); return; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

let ctx = null;
function nota(frek, bas, sure, tip = 'sine', ses = 0.15) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tip; o.frequency.value = frek;
  g.gain.setValueAtTime(0, ctx.currentTime + bas);
  g.gain.linearRampToValueAtTime(ses, ctx.currentTime + bas + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + bas + sure);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + bas); o.stop(ctx.currentTime + bas + sure + 0.05);
}
export function efekt(tur) {
  if (!yukle().ayarlar.ses) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (tur === 'dogru') { nota(660, 0, 0.15); nota(880, 0.12, 0.25); }
    else if (tur === 'yanlis') { nota(300, 0, 0.18, 'triangle', 0.12); nota(240, 0.15, 0.25, 'triangle', 0.12); }
    else if (tur === 'bitti') { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.12, 0.3)); }
    else if (tur === 'tik') { nota(1000, 0, 0.05, 'square', 0.04); }
  } catch { /* ses yoksa sessiz devam */ }
}
