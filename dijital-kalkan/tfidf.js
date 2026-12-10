// Dijital Kalkan – Yöntem 2 (TF-IDF + Lojistik Regresyon) tarayıcı sürümü.
// TfidfLrAnalyzer.kt ile aynı hesap: harf (char_wb 2–5) + kelime TF-IDF, sublinear tf, L2, softmax.
// Metin hiçbir yere gönderilmez; model dosyası yalnızca indirilir.
(function (g) {
  'use strict';

  function charWb(metin, minN, maxN) {
    const out = [];
    for (const ham of metin.split(' ')) {
      if (!ham) continue;
      const w = ' ' + ham + ' ';
      for (let n = minN; n <= maxN; n++) {
        let ofs = 0;
        out.push(w.substring(ofs, Math.min(ofs + n, w.length)));
        while (ofs + n < w.length) { ofs++; out.push(w.substring(ofs, ofs + n)); }
        if (ofs === 0) break;
      }
    }
    return out;
  }

  function tfidf(terimler, vec, ofset, hedef) {
    const say = new Map();
    for (const t of terimler) {
      const i = vec.vocabulary[t];
      if (i !== undefined) say.set(i, (say.get(i) || 0) + 1);
    }
    let norm = 0; const deg = [];
    for (const [i, c] of say) { const v = (1 + Math.log(c)) * vec.idf[i]; deg.push([i, v]); norm += v * v; }
    norm = Math.sqrt(norm);
    if (norm === 0) return;
    for (const [i, v] of deg) hedef.push([i + ofset, v / norm]);
  }

  function olusturucu(model) {
    const wordOfs = model.char.idf.length;
    return {
      siniflar: model.classes,
      olasiliklar(metin) {
        const hazir = g.DKDene.parcala(metin, true).join(' ');
        const oz = [];
        tfidf(charWb(hazir, model.char.ngram_min, model.char.ngram_max), model.char, 0, oz);
        tfidf(hazir.split(' ').filter(Boolean), model.word, wordOfs, oz);
        const z = model.intercept.map((b, k) => { let s = b; const c = model.coef[k]; for (const [i, v] of oz) s += c[i] * v; return s; });
        const mx = Math.max(...z); const e = z.map(x => Math.exp(x - mx)); const t = e.reduce((a, b) => a + b, 0);
        const p = {}; model.classes.forEach((k, i) => { p[k] = e[i] / t; });
        return p;
      }
    };
  }

  g.DKModel = {
    yukle(url) { return fetch(url).then(r => { if (!r.ok) throw new Error('model'); return r.json(); }).then(olusturucu); },
    olusturucu
  };
})(window);
