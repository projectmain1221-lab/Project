// Bilskoç — giriş yap / kayıt ol ve ilerlemenin sunucuya (Cloudflare) yedeklenmesi
import { yukle, kayitDinle, disaridanYukle } from './depo.js';

const HESAP_ANAHTARI = 'bilskoc-hesap';
const durumDinleyicileri = [];

export function hesap() {
  try { return JSON.parse(localStorage.getItem(HESAP_ANAHTARI) || 'null'); } catch { return null; }
}
function hesapYaz(h) {
  if (h) localStorage.setItem(HESAP_ANAHTARI, JSON.stringify(h)); else localStorage.removeItem(HESAP_ANAHTARI);
  durumDinleyicileri.forEach((fn) => fn(h));
}
export function hesapDurumuDinle(fn) { durumDinleyicileri.push(fn); }

function adres(yol) {
  const a = yukle().ayarlar;
  if (a.yzAdres) return a.yzAdres.replace(/\/$/, '') + '/api/' + yol;
  const android = window.BilskocAndroid;
  if (android && android.siteAdresi) return android.siteAdresi().replace(/\/$/, '') + '/api/' + yol;
  if (location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname)) return new URL('../api/' + yol, location.href).href;
  return 'https://bilskoc.pages.dev/api/' + yol;
}

async function istek(yol, secim = {}) {
  const h = hesap();
  const c = await fetch(adres(yol), {
    ...secim,
    headers: { 'content-type': 'application/json', ...(h ? { authorization: 'Bearer ' + h.jeton } : {}), ...(secim.headers || {}) },
    signal: AbortSignal.timeout(20000),
  });
  const j = await c.json().catch(() => ({}));
  if (c.status === 401 && yol === 'ilerleme') { hesapYaz(null); }
  if (!c.ok) throw new Error(j.hata || `Sunucuya ulaşılamadı (${c.status})`);
  return j;
}

// Giriş ya da kayıt. Başarılıysa ilerlemeyi hemen eşitler; dönen değer eşitleme sonucudur.
export async function girisYap(kullanici, sifre, kayit) {
  const j = await istek('hesap', { method: 'POST', body: JSON.stringify({ islem: kayit ? 'kayit' : 'giris', kullanici, sifre }) });
  hesapYaz({ kullanici: j.kullanici, jeton: j.jeton, sonEsitleme: 0 });
  return esitle(true);
}

export async function cikisYap() {
  const h = hesap();
  if (!h) return;
  await gonder().catch(() => {});
  istek('hesap', { method: 'POST', body: JSON.stringify({ islem: 'cikis' }) }).catch(() => {});
  hesapYaz(null);
}

const bosMu = (v) => !v || (!Object.keys(v.gunler || {}).length && !(v.resimler || []).length && !v.yildiz);

let gonderiliyor = null;
async function gonder() {
  const h = hesap();
  if (!h) return;
  const v = yukle();
  gonderiliyor = istek('ilerleme', { method: 'PUT', body: JSON.stringify({ veri: v, guncelleme: v.guncelleme || Date.now() }) });
  try {
    await gonderiliyor;
    const s = hesap();
    if (s) { s.sonEsitleme = Date.now(); localStorage.setItem(HESAP_ANAHTARI, JSON.stringify(s)); }
  } finally { gonderiliyor = null; }
}

let bekleyenCatisma = null;
// Sunucudaki kayıtla cihazdakini karşılaştırır: yenisi kazanır.
// Dönüş: 'indirildi' (cihaz verisi değişti, ekran yeniden çizilmeli), 'gonderildi', 'ayni', 'hata',
// ya da ilk girişte iki tarafta da ilerleme varsa 'catisma' (catismayiCoz ile karar verilir).
export async function esitle(ilkGiris = false) {
  if (!hesap()) return 'giris-yok';
  try {
    const s = await istek('ilerleme');
    const v = yukle();
    const yerel = v.guncelleme || 0;
    const sunucuVar = s.veri && s.veri.profil;
    if (ilkGiris && sunucuVar && !bosMu(s.veri) && !bosMu(v)) { bekleyenCatisma = s; return 'catisma'; }
    if (sunucuVar && (s.guncelleme > yerel || (ilkGiris && bosMu(v)))) { sunucudakiniYukle(s); return 'indirildi'; }
    if (!sunucuVar || yerel > s.guncelleme) { await gonder(); return 'gonderildi'; }
    return 'ayni';
  } catch {
    return 'hata';
  }
}
function sunucudakiniYukle(s) {
  disaridanYukle({ ...s.veri, guncelleme: s.guncelleme });
  const h = hesap();
  if (h) { h.sonEsitleme = Date.now(); localStorage.setItem(HESAP_ANAHTARI, JSON.stringify(h)); }
}
// Çatışmada veli seçer: true → hesaptaki ilerleme bu cihaza gelir, false → bu cihazdaki hesaba yazılır
export async function catismayiCoz(sunucudakiniAl) {
  const s = bekleyenCatisma; bekleyenCatisma = null;
  if (sunucudakiniAl && s) { sunucudakiniYukle(s); return 'indirildi'; }
  const v = yukle(); v.guncelleme = Date.now();
  await gonder(); return 'gonderildi';
}

export function sonEsitleme() { const h = hesap(); return h && h.sonEsitleme; }

// Her kayıttan 3 saniye sonra sunucuya gönder (art arda kayıtlar tek gönderime iner)
let bekleyen = null;
kayitDinle(() => {
  if (!hesap()) return;
  clearTimeout(bekleyen);
  bekleyen = setTimeout(() => { gonder().catch(() => {}); }, 3000);
});
// Uygulama arka plana atılırken bekleyen kaydı hemen gönder
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && bekleyen && hesap()) { clearTimeout(bekleyen); bekleyen = null; gonder().catch(() => {}); }
});
