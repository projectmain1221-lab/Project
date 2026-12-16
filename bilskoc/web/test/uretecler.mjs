// Her soru türünü her seviyede çok kez üretir; hata, aynı seçenek ya da geçersiz cevap arar.
import { TURLER, soruUret } from '../public/app/js/sorular.js';
import { sozelSoru } from '../public/app/js/sozel.js';

const N = Number(process.env.ADET || 300);
const kimliksiz = (s) => String(s).replace(/d\d+-/g, 'X-').replace(/data-desen="d\d+"/g, '').replace(/id="d\d+/g, 'id="X');
let hata = 0;
const bildir = (...m) => { hata++; console.log('✗', ...m); };

for (const tur of Object.keys(TURLER)) for (const sev of [1, 2, 3]) {
  for (let i = 0; i < N; i++) {
    let q;
    try { q = soruUret(tur, sev); } catch (e) { bildir(tur, sev, e.message); break; }
    if (!Array.isArray(q.secenekler) || !(q.dogru >= 0 && q.dogru < q.secenekler.length)) { bildir(tur, sev, 'geçersiz doğru cevap'); break; }
    const norm = q.secenekler.map(kimliksiz);
    if (q.duzen !== 'izgara' && tur !== 'farkli' && new Set(norm).size !== norm.length) { bildir(tur, sev, 'aynı seçenek:', q.soru); break; }
  }
}
for (const sev of [1, 2, 3]) for (let i = 0; i < N; i++) {
  const q = sozelSoru(sev);
  if (!(q.dogru >= 0 && q.dogru < q.secenekler.length) || new Set(q.secenekler).size !== q.secenekler.length) { bildir('sözel', sev, q.soru); break; }
}
console.log(hata ? `${hata} hata` : `Tüm üreteçler sağlam (${Object.keys(TURLER).length} tür × 3 seviye × ${N}).`);
process.exit(hata ? 1 : 0);
