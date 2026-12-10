// Dijital Kalkan – tarayıcıda kelime listesi (Yöntem 1) denemesi.
// TurkishTextNormalizer.kt ve KeywordAnalyzer.kt ile AYNI kurallar. Yazılan metin hiçbir yere gönderilmez.
(function (g) {
  'use strict';
  const LEET = { '@': 'a', '4': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '5': 's', '$': 's', '7': 't', '€': 'e' };
  const FOLD = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  const HARF = /\p{L}/u;
  const KELIME = /[\p{L}\p{N}]+/gu;
  const TEKRAR = /(.)\1+/gu;

  const trKucuk = s => s.toLocaleLowerCase('tr-TR');
  const sadelestir = s => Array.from(s, c => FOLD[c] || c).join('');

  function leet(s) {
    const a = Array.from(s); let o = '';
    for (let i = 0; i < a.length; i++) {
      const c = a[i];
      const once = i > 0 && HARF.test(a[i - 1]);
      const sonra = i + 1 < a.length && HARF.test(a[i + 1]);
      if (c === '*' && once && sonra) continue;
      const m = LEET[c];
      o += (m !== undefined && (once || sonra)) ? m : c;
    }
    return o;
  }

  function parcala(metin, fold = true) {
    const ham = leet(trKucuk(metin)).match(KELIME) || [];
    const birlesik = [], tampon = [];
    const bosalt = () => { if (tampon.length >= 2) birlesik.push(tampon.join('')); else birlesik.push(...tampon); tampon.length = 0; };
    for (const w of ham) {
      if (Array.from(w).length === 1 && HARF.test(w)) tampon.push(w); else { bosalt(); birlesik.push(w); }
    }
    bosalt();
    return birlesik.map(w => w.replace(TEKRAR, '$1')).map(w => fold ? sadelestir(w) : w);
  }

  const ONCELIK = { HAKARET: 1, KUFUR: 2, SIBER_ZORBALIK: 3, TEHDIT: 4, UYGUNSUZ_YAKLASIM: 5, KENDINE_ZARAR: 6 };

  function sozlukKur(metin, kaynak) {
    const kurallar = [], istisnalar = [];
    let bolum = null;
    for (const satir of metin.split(/\r?\n/)) {
      const s = satir.trim();
      if (!s || s.startsWith('#')) continue;
      if (s.startsWith('[') && s.endsWith(']')) { bolum = s.slice(1, -1).trim(); continue; }
      const istisna = bolum === 'ISTISNA';
      if (!istisna && !ONCELIK[bolum]) continue;
      const duyarli = s.startsWith('!');
      let govde = duyarli ? s.slice(1) : s;
      const onek = govde.endsWith('*');
      govde = govde.replace(/\*+$/, '');
      const parcalar = parcala(govde, !duyarli);
      if (!parcalar.length) continue;
      (istisna ? istisnalar : kurallar).push({ ham: s, kategori: bolum, parcalar, onek, duyarli, kaynak: kaynak || 'SOZLUK' });
    }
    return { kurallar, istisnalar };
  }

  function eslesir(k, sade, tr, i) {
    const w = k.duyarli ? tr : sade;
    if (i + k.parcalar.length > w.length) return false;
    for (let j = 0; j < k.parcalar.length; j++) {
      const son = j === k.parcalar.length - 1;
      if (son && k.onek) { if (!w[i + j].startsWith(k.parcalar[j])) return false; }
      else if (w[i + j] !== k.parcalar[j]) return false;
    }
    return true;
  }

  function analizEt(sozluk, metin) {
    const sade = parcala(metin, true), tr = parcala(metin, false);
    const bulunan = [];
    for (let i = 0; i < sade.length; i++) {
      for (const k of sozluk.kurallar) {
        if (!eslesir(k, sade, tr, i)) continue;
        if (k.parcalar.length === 1 && sozluk.istisnalar.some(x => x.parcalar.length === 1 && eslesir(x, sade, tr, i))) continue;
        if (!bulunan.some(b => b.ham === k.ham)) bulunan.push(k);
      }
    }
    let kategori = 'NORMAL';
    for (const b of bulunan) if (ONCELIK[b.kategori] > (ONCELIK[kategori] || 0)) kategori = b.kategori;
    return { kategori, eslesen: bulunan.map(b => b.ham), bulunan: bulunan.map(b => ({ ham: b.ham, kategori: b.kategori, kaynak: b.kaynak || 'SOZLUK' })) };
  }

  g.DKDene = { parcala, sozlukKur, analizEt };
})(window);
