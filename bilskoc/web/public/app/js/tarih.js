// Bilskoç — tarih yardımcıları (yerel saat, 'YYYY-AA-GG' biçimi)
export function bugunAnahtari(t = new Date()) {
  const y = t.getFullYear(), a = String(t.getMonth() + 1).padStart(2, '0'), g = String(t.getDate()).padStart(2, '0');
  return `${y}-${a}-${g}`;
}
export const tarihNesnesi = (s) => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g, 12); };
export function gunFarki(a, b) { return Math.round((tarihNesnesi(b) - tarihNesnesi(a)) / 86400000); }
export function tarihEkle(s, n) { const d = tarihNesnesi(s); d.setDate(d.getDate() + n); return bugunAnahtari(d); }
export const GUN_ADLARI = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export function guzelTarih(s) { const d = tarihNesnesi(s); return `${d.getDate()} ${AY_ADLARI[d.getMonth()]} ${GUN_ADLARI[d.getDay()]}`; }
// Günden güne değişen sabit sayı (aynı gün hep aynı görev gelsin)
export const gunNo = (s) => Math.floor(Date.UTC(...s.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0))) / 86400000);
