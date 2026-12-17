// Bilskoç — hesaplar ve ilerlemenin sunucuya (Cloudflare) kaydı
// Bir aile = bir veli hesabı. Cihaz iki şekilde kullanılır:
//   rol 'cocuk': çocuğun çalıştığı cihaz. İlerleme her kayıttan sonra sunucuya gönderilir.
//   rol 'veli' : velinin cihazı. Çocuğun ilerlemesinin bir kopyası görüntülenir, ayarlar uzaktan değiştirilir.
// Veli ayarları (ad, sınav tarihi, alanlar, ses) sunucuda ayrı durur; çocuğun cihazı eşitlemede uygular.
// Yönetici (D1 tablosunda yonetici = 1) bütün hesapları görür, şifre değiştirir, hesaplara girer.
import { yukle, kaydet, kayitDinle, disaridanYukle, sifirla } from './depo.js';

const HESAP_ANAHTARI = 'bilskoc-hesap';

// Sunucu adresi ve aile kodu bu cihaza aittir: başka cihazdan gelen veri bunları ezmesin
function cihazAyariniKoru(fn) {
  const { yzAdres, yzKod } = yukle().ayarlar;
  const sonuc = fn();
  Object.assign(yukle().ayarlar, { yzAdres, yzKod });
  kaydet(true);
  return sonuc;
}
let geciciVeli = null; // çocuk cihazında veli şifresiyle açılan 1 saatlik veli jetonu (yalnızca bellekte)

export function hesap() {
  try { return JSON.parse(localStorage.getItem(HESAP_ANAHTARI) || 'null'); } catch { return null; }
}
function hesapYaz(h) {
  if (h) localStorage.setItem(HESAP_ANAHTARI, JSON.stringify(h)); else localStorage.removeItem(HESAP_ANAHTARI);
}
function hesapGuncelle(ek) { const h = hesap(); if (h) hesapYaz({ ...h, ...ek }); }
export const veliCihaziMi = () => { const h = hesap(); return !!h && h.rol === 'veli'; };
export const cocukCihaziMi = () => { const h = hesap(); return !!h && h.rol !== 'veli'; };
export const veliYetkisiVar = () => veliCihaziMi() || !!geciciVeli;
export const yoneticiMi = () => { const h = hesap(); return !!h && (!!h.yonetici || !!h.donus); };

export function apiAdresi(yol) {
  const a = yukle().ayarlar;
  if (a.yzAdres) return a.yzAdres.replace(/\/$/, '') + '/api/' + yol;
  const android = window.BilskocAndroid;
  if (android && android.siteAdresi) return android.siteAdresi().replace(/\/$/, '') + '/api/' + yol;
  if (location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname)) return new URL('../api/' + yol, location.href).href;
  return 'https://bilskoc.pages.dev/api/' + yol;
}
export function oturumJetonu() { const h = hesap(); return (h && h.jeton) || geciciVeli || null; }

async function istek(yol, secim = {}, jeton = oturumJetonu()) {
  let c;
  try {
    c = await fetch(apiAdresi(yol), {
      ...secim,
      headers: { 'content-type': 'application/json', ...(jeton ? { authorization: 'Bearer ' + jeton } : {}), ...(secim.headers || {}) },
      signal: AbortSignal.timeout(25000),
    });
  } catch {
    const e = new Error('Sunucuya ulaşılamadı. İnternet bağlantısını kontrol edin.'); e.ag = true; throw e;
  }
  const j = await c.json().catch(() => ({}));
  if (!c.ok) { const e = new Error(j.hata || `Sunucu hatası (${c.status})`); e.durum = c.status; e.yanit = j; throw e; }
  return j;
}
const post = (yol, govde, jeton) => istek(yol, { method: 'POST', body: JSON.stringify(govde) }, jeton);

// ---------------- Giriş / kayıt ----------------
// Veli girişi ve kayıt cihaza hemen yazılmaz: ardından "bu cihazı kim kullanacak?" sorulur (cihazAyarla).
export const veliGirisi = (kullanici, sifre) => post('hesap', { islem: 'giris', kullanici, sifre }, null);
export const kayitOl = (kullanici, sifre, pin, cocukAdi) => post('hesap', { islem: 'kayit', kullanici, sifre, pin, cocukAdi }, null);

export async function cihazAyarla(giris, kim, pin) {
  geciciVeli = null;
  if (kim === 'veli') {
    hesapYaz({ kullanici: giris.kullanici, jeton: giris.jeton, rol: 'veli', yonetici: !!giris.yonetici });
    return esitle(true);
  }
  if (pin) await post('hesap', { islem: 'pinAyarla', pin }, giris.jeton);
  const c = await post('hesap', { islem: 'cocukJetonu' }, giris.jeton);
  post('hesap', { islem: 'cikis' }, giris.jeton).catch(() => {});
  hesapYaz({ kullanici: c.kullanici, jeton: c.jeton, rol: 'cocuk', sonEsitleme: 0 });
  return esitle(true);
}

export async function cocukGirisi(kullanici, pin) {
  const c = await post('hesap', { islem: 'cocukGiris', kullanici, pin }, null);
  geciciVeli = null;
  hesapYaz({ kullanici: c.kullanici, jeton: c.jeton, rol: 'cocuk', sonEsitleme: 0 });
  return esitle(true);
}

// Çocuğun cihazında veli panelini açmak için veli şifresini sunucuda doğrular
export async function veliDogrula(sifre) {
  const h = hesap();
  const j = await post('hesap', { islem: 'giris', kullanici: h.kullanici, sifre, gecici: true }, null);
  geciciVeli = j.jeton;
  hesapGuncelle({ yonetici: !!j.yonetici });
  return j;
}
export function veliOturumunuKapat() {
  if (geciciVeli) { post('hesap', { islem: 'cikis' }, geciciVeli).catch(() => {}); geciciVeli = null; }
}

export async function cikisYap() {
  const h = hesap();
  if (!h) return;
  if (h.rol !== 'veli') await gonder().catch(() => {});
  veliOturumunuKapat();
  post('hesap', { islem: 'cikis' }).catch(() => {});
  if (h.donus) post('hesap', { islem: 'cikis' }, h.donus.jeton).catch(() => {});
  hesapYaz(null);
}

// ---------------- Veli işlemleri ----------------
const veliJetonu = () => (veliCihaziMi() ? hesap().jeton : geciciVeli);
function veliGerekli() { const j = veliJetonu(); if (!j) throw new Error('Veli şifresiyle yeniden girin.'); return j; }

export async function veliAyarKaydet(ayar) {
  const j = await istek('veli', { method: 'PUT', body: JSON.stringify({ ayar }) }, veliGerekli());
  if (veliAyarUygula(yukle(), j.veliAyar)) kaydet();
}
export async function uzaktanSifirla() {
  await post('veli', { islem: 'sifirla' }, veliGerekli());
  return esitle();
}
export const pinDegistir = (pin) => post('hesap', { islem: 'pinAyarla', pin }, veliGerekli());
export const sifreDegistir = (eski, yeni) => post('hesap', { islem: 'sifreDegistir', eski, yeni }, veliGerekli());

// Veli cihazını çocuğun çalışma cihazına çevirir
export async function cocugaVer() {
  const h = hesap();
  const c = await post('hesap', { islem: 'cocukJetonu' }, h.jeton);
  if (!h.donus) post('hesap', { islem: 'cikis' }, h.jeton).catch(() => {});
  hesapYaz({ kullanici: c.kullanici, jeton: c.jeton, rol: 'cocuk', sonEsitleme: 0 });
  return esitle(true);
}

// ---------------- Yönetici ----------------
function yoneticiJetonu() { const h = hesap(); return (h && h.donus && h.donus.jeton) || veliJetonu(); }
export const yonetim = (islem, veri = {}) => post('yonetim', { islem, ...veri }, yoneticiJetonu());
export async function hesabaGir(hedef) {
  const j = await yonetim('hesabaGir', { hedef });
  const h = hesap();
  const donus = h.donus || (h.rol === 'veli' ? h : { kullanici: h.kullanici, jeton: geciciVeli, rol: 'veli', yonetici: true });
  hesapYaz({ kullanici: j.kullanici, jeton: j.jeton, rol: 'veli', donus });
  return esitle(true);
}
export async function yoneticiyeDon() {
  const h = hesap();
  if (!h || !h.donus) return;
  post('hesap', { islem: 'cikis' }).catch(() => {});
  hesapYaz(h.donus);
  return esitle(true);
}

// ---------------- Eşitleme ----------------
const bosMu = (v) => !v || (!Object.keys(v.gunler || {}).length && !(v.resimler || []).length && !v.yildiz);

// Velinin ayarlarını (ve uzaktan sıfırlamayı) cihazdaki veriye uygular; değişiklik olduysa true.
// Sıfırlama gerekirse cihazdaki veri yenilenir: sonrasında yukle() ile güncel nesneyi alın.
export function veliAyarUygula(v, va) {
  if (!va || !(va.zaman > (v.veliAyarZamani || 0))) return false;
  if (va.sifirlama && va.sifirlama > (v.veliAyarZamani || 0)) v = cihazAyariniKoru(sifirla);
  const a = va.ayar || {};
  if (a.ad !== undefined) v.profil.ad = a.ad;
  if (a.sinavTarihi) v.profil.sinavTarihi = a.sinavTarihi;
  if (a.alanlar) v.profil.alanlar = a.alanlar;
  if (a.ses !== undefined) v.ayarlar.ses = a.ses;
  if (a.otomatikOku !== undefined) v.ayarlar.otomatikOku = a.otomatikOku;
  if (a.ad) v.profil.kurulum = true;
  v.veliAyarZamani = va.zaman;
  return true;
}

let gonderiliyor = null;
async function gonder() {
  if (!cocukCihaziMi()) return;
  if (gonderiliyor) await gonderiliyor.catch(() => {});
  const v = yukle();
  const guncelleme = v.guncelleme || Date.now();
  gonderiliyor = istek('ilerleme', { method: 'PUT', body: JSON.stringify({ veri: v, guncelleme, temel: (hesap() || {}).temel || 0 }) });
  try {
    await gonderiliyor;
    hesapGuncelle({ sonEsitleme: Date.now(), temel: guncelleme });
  } catch (e) {
    if (e.durum === 401) hesapYaz(null);
    else if (e.durum === 409 && e.yanit && e.yanit.yenidenEsitle) esitle(false, !!e.yanit.sunucuOncelikli).then(yenilemeIste);
    throw e;
  } finally { gonderiliyor = null; }
}

let bekleyenCatisma = null;
const yenilemeDinleyicileri = [];
export function yenilemeDinle(fn) { yenilemeDinleyicileri.push(fn); }
export function yenilemeIste(sonuc) { if (sonuc === 'indirildi') yenilemeDinleyicileri.forEach((fn) => fn()); return sonuc; }

// Dönüş: 'indirildi' (cihaz verisi değişti, ekran yeniden çizilmeli), 'gonderildi', 'ayni', 'hata', 'giris-yok'
// ya da ilk girişte iki tarafta da ilerleme varsa 'catisma' (catismayiCoz ile karar verilir).
// sunucuOncelikli: sunucudaki kayıt başkası tarafından değiştirildi; cihazdakinin yerine o alınır.
export async function esitle(ilkGiris = false, sunucuOncelikli = false) {
  const h = hesap();
  if (!h) return 'giris-yok';
  try {
    if (h.rol === 'veli') return await veliAynasi();
    const s = await istek('ilerleme');
    hesapGuncelle({ temel: (s.veri && s.guncelleme) || 0 });
    const v = yukle();
    const yerel = v.guncelleme || 0;
    const sunucuVar = s.veri && s.veri.profil;
    if (ilkGiris && sunucuVar && !bosMu(s.veri) && !bosMu(v)) { bekleyenCatisma = s; return 'catisma'; }
    let degisti = false;
    if (sunucuVar && (sunucuOncelikli || s.guncelleme > yerel || (ilkGiris && bosMu(v)))) { sunucudakiniYukle(s); degisti = true; }
    if (veliAyarUygula(yukle(), s.veliAyar)) {
      yukle().guncelleme = Date.now(); kaydet(true); degisti = true;
      await gonder();
    } else if (!degisti && (!sunucuVar || yerel > s.guncelleme)) { await gonder(); return 'gonderildi'; }
    return degisti ? 'indirildi' : 'ayni';
  } catch (e) {
    if (e.durum === 401) { hesapYaz(null); return 'giris-yok'; }
    return 'hata';
  }
}
// Veli cihazı: çocuğun sunucudaki ilerlemesini görüntülemek için cihaza kopyalar (geri gönderilmez)
async function veliAynasi() {
  const s = await istek('veli');
  hesapGuncelle({ yonetici: !!s.yonetici || !!(hesap().donus), pinVar: !!s.pinVar, sonEsitleme: Date.now() });
  const onceki = JSON.stringify(yukle());
  const veri = s.ilerleme && s.ilerleme.veri;
  cihazAyariniKoru(() => (veri && veri.profil ? disaridanYukle({ ...veri, guncelleme: s.ilerleme.guncelleme }) : sifirla()));
  veliAyarUygula(yukle(), s.veliAyar);
  kaydet(true);
  return JSON.stringify(yukle()) !== onceki ? 'indirildi' : 'ayni';
}
function sunucudakiniYukle(s) {
  cihazAyariniKoru(() => disaridanYukle({ ...s.veri, guncelleme: s.guncelleme }));
  hesapGuncelle({ sonEsitleme: Date.now() });
}
// Çatışmada veli seçer: true → hesaptaki ilerleme bu cihaza gelir, false → bu cihazdaki hesaba yazılır
export async function catismayiCoz(sunucudakiniAl) {
  const s = bekleyenCatisma; bekleyenCatisma = null;
  if (sunucudakiniAl && s) sunucudakiniYukle(s);
  else { const v = yukle(); v.guncelleme = Date.now(); kaydet(true); }
  await esitle();
  return 'indirildi';
}

export function sonEsitleme() { const h = hesap(); return h && h.sonEsitleme; }

// Çocuk cihazında her kayıttan 3 saniye sonra sunucuya gönder (art arda kayıtlar tek gönderime iner)
let bekleyen = null;
kayitDinle(() => {
  if (!cocukCihaziMi()) return;
  clearTimeout(bekleyen);
  bekleyen = setTimeout(() => { bekleyen = null; gonder().catch(() => {}); }, 3000);
});
// Uygulama arka plana atılırken bekleyen kaydı hemen gönder
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && bekleyen && cocukCihaziMi()) { clearTimeout(bekleyen); bekleyen = null; gonder().catch(() => {}); }
});
