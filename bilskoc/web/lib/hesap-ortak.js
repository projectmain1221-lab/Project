// Bilskoç hesap işlemleri için ortak yardımcılar (Cloudflare KV: BILSKOC_KV)
export const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
  'access-control-allow-headers': 'content-type, authorization',
  'access-control-max-age': '86400',
};
export const json = (veri, durum = 200) => new Response(JSON.stringify(veri), {
  status: durum,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS },
});
export const secenekler = () => new Response(null, { status: 204, headers: CORS });

const hex = (tampon) => [...new Uint8Array(tampon)].map((b) => b.toString(16).padStart(2, '0')).join('');
const hexten = (s) => new Uint8Array(s.match(/../g).map((h) => parseInt(h, 16)));
export const rastgeleHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async (metin) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin)));

// Şifre özeti: PBKDF2-SHA256, 100 000 tur, 16 baytlık tuz
export async function sifreOzeti(sifre, tuzHex) {
  const anahtar = await crypto.subtle.importKey('raw', new TextEncoder().encode(sifre), 'PBKDF2', false, ['deriveBits']);
  const bitler = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: hexten(tuzHex), iterations: 100000 }, anahtar, 256);
  return hex(bitler);
}
// Zamanlama farkı sızdırmayan karşılaştırma
export function esitMi(a, b) {
  if (a.length !== b.length) return false;
  let f = 0;
  for (let i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return f === 0;
}

export const OTURUM_SURESI = 60 * 60 * 24 * 365; // 1 yıl

export const bearer = (request) => {
  const m = /^Bearer\s+([0-9a-f]{64})$/i.exec(request.headers.get('authorization') || '');
  return m ? m[1].toLowerCase() : null;
};

// Yeni oturum: { kullanici, rol: 'veli' | 'cocuk', yonetici?: başka hesaba giren yöneticinin adı }
export async function oturumAc(env, kullanici, rol, sure = OTURUM_SURESI, ek = {}) {
  const jeton = rastgeleHex(32);
  await env.BILSKOC_KV.put('oturum:' + (await sha256(jeton)), JSON.stringify({ kullanici, rol, ...ek }), { expirationTtl: sure });
  return jeton;
}

// Authorization: Bearer <jeton> → { kullanici, rol } (yoksa null)
export async function oturum(request, env) {
  const j = bearer(request);
  if (!j) return null;
  const d = await env.BILSKOC_KV.get('oturum:' + (await sha256(j)));
  if (!d) return null;
  if (d.startsWith('{')) { try { return JSON.parse(d); } catch { return null; } }
  return { kullanici: d, rol: 'veli' }; // eski biçim
}
export async function oturumKullanicisi(request, env) {
  const o = await oturum(request, env);
  return o && o.kullanici;
}

// Hatalı deneme sayacı (15 dakikalık pencere)
export async function hataliSayisi(kv, anahtar) { return Number(await kv.get(anahtar)) || 0; }
export async function hataliArttir(kv, anahtar, n) { await kv.put(anahtar, String(n + 1), { expirationTtl: 15 * 60 }); }

// Velinin yönettiği ayarlar (çocuğun cihazına eşitlemede uygulanır)
export function veliAyariTemizle(a = {}) {
  const t = {};
  if (typeof a.ad === 'string') t.ad = a.ad.trim().slice(0, 20);
  if (typeof a.sinavTarihi === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.sinavTarihi)) t.sinavTarihi = a.sinavTarihi;
  if (Array.isArray(a.alanlar)) t.alanlar = ['genel', ...(a.alanlar.includes('resim') ? ['resim'] : [])];
  if (typeof a.ses === 'boolean') t.ses = a.ses;
  if (typeof a.otomatikOku === 'boolean') t.otomatikOku = a.otomatikOku;
  // Ekran süresi (dakika, 0 = sınırsız), mola aralığı (dakika, 0 = kapalı), günlük hatırlatma saati ('SS:DD', '' = kapalı)
  if (Number.isFinite(a.gunlukSure)) t.gunlukSure = Math.max(0, Math.min(240, Math.round(a.gunlukSure)));
  if (Number.isFinite(a.molaAraligi)) t.molaAraligi = Math.max(0, Math.min(60, Math.round(a.molaAraligi)));
  if (typeof a.hatirlatma === 'string' && (a.hatirlatma === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(a.hatirlatma))) t.hatirlatma = a.hatirlatma;
  if (a.ekSure && typeof a.ekSure.tarih === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.ekSure.tarih) && Number.isFinite(a.ekSure.dakika)) {
    t.ekSure = { tarih: a.ekSure.tarih, dakika: Math.max(0, Math.min(240, Math.round(a.ekSure.dakika))) };
  }
  return t;
}

// ---------------- Hesap tablosu (D1: kullanicilar) ----------------
export async function kullaniciGetir(env, ad) {
  return env.DB.prepare('SELECT * FROM kullanicilar WHERE kullanici_adi = ?').bind(ad).first();
}
export async function ozetli(metin) { const tuz = rastgeleHex(16); return { tuz, ozet: await sifreOzeti(metin, tuz) }; }
export async function sifreDogruMu(metin, tuz, ozet) { return !!(tuz && ozet) && esitMi(await sifreOzeti(metin, tuz), ozet); }
export async function sifreYaz(env, ad, sifre) {
  const o = await ozetli(sifre);
  await env.DB.prepare('UPDATE kullanicilar SET sifre_tuz = ?, sifre_ozet = ? WHERE kullanici_adi = ?').bind(o.tuz, o.ozet, ad).run();
}
export async function pinYaz(env, ad, pin) {
  const o = await ozetli(pin);
  await env.DB.prepare('UPDATE kullanicilar SET pin_tuz = ?, pin_ozet = ? WHERE kullanici_adi = ?').bind(o.tuz, o.ozet, ad).run();
}
// Oturumun sahibi yönetici mi? (her istekte tablodan okunur; sütun değişince hemen geçerli olur)
export async function yoneticiOturumu(request, env) {
  const o = await oturum(request, env);
  if (!o || o.rol !== 'veli' || o.yonetici) return null;
  const k = await kullaniciGetir(env, o.kullanici);
  return k && Number(k.yonetici) === 1 ? o : null;
}
export const PIN_KURALI = /^\d{4,6}$/;

// ---------------- İlerleme ve veli ayarları (D1: anında tutarlı) ----------------
const EN_BUYUK_SATIR = 1800000; // D1 satır sınırının (2 MB) altında kal
export async function ilerlemeOku(env, ad) {
  const r = await env.DB.prepare('SELECT veri, guncelleme FROM ilerlemeler WHERE kullanici_adi = ?').bind(ad).first();
  return r ? { veri: JSON.parse(r.veri), guncelleme: Number(r.guncelleme) } : null;
}
// Büyükse eski resimlerin küçük resimleri atılır. Sığmazsa false döner.
export async function ilerlemeYaz(env, ad, veri, guncelleme) {
  let metin = JSON.stringify(veri);
  const resimler = Array.isArray(veri.resimler) ? veri.resimler : [];
  for (let i = 0; metin.length > EN_BUYUK_SATIR && i < resimler.length; i++) {
    if (resimler[i] && resimler[i].kucukResim) { delete resimler[i].kucukResim; metin = JSON.stringify(veri); }
  }
  if (metin.length > EN_BUYUK_SATIR) return false;
  await env.DB.prepare('INSERT INTO ilerlemeler (kullanici_adi, veri, guncelleme) VALUES (?, ?, ?) ON CONFLICT(kullanici_adi) DO UPDATE SET veri = excluded.veri, guncelleme = excluded.guncelleme')
    .bind(ad, metin, guncelleme).run();
  return true;
}
export async function ilerlemeSil(env, ad) {
  await env.DB.prepare('DELETE FROM ilerlemeler WHERE kullanici_adi = ?').bind(ad).run();
}
export async function veliAyarOku(env, ad) {
  const r = await env.DB.prepare('SELECT ayar FROM veli_ayarlari WHERE kullanici_adi = ?').bind(ad).first();
  return r ? JSON.parse(r.ayar) : null;
}
export async function veliAyarYaz(env, ad, va) {
  await env.DB.prepare('INSERT INTO veli_ayarlari (kullanici_adi, ayar) VALUES (?, ?) ON CONFLICT(kullanici_adi) DO UPDATE SET ayar = excluded.ayar')
    .bind(ad, JSON.stringify(va)).run();
}

// ---------------- Çocuklar (bir veli hesabında birden fazla çocuk) ----------------
// İlk çocuğun kimliği velinin kullanıcı adıdır (eski kayıtlarla uyumlu); sonrakiler "ad#2", "ad#3" …
// İlerleme ve veli ayarları çocuğun kimliğiyle saklanır. Tablo boşsa tek (ilk) çocuk vardır.
export const EN_FAZLA_COCUK = 6;
export async function cocukListesi(env, veli) {
  const { results } = await env.DB.prepare('SELECT kimlik, ad FROM cocuklar WHERE veli = ? ORDER BY sira').bind(veli).all();
  if (results.length) return results.map((r) => ({ kimlik: r.kimlik, ad: r.ad || '' }));
  const va = await veliAyarOku(env, veli);
  let ad = (va && va.ayar && va.ayar.ad) || '';
  if (!ad) { const i = await ilerlemeOku(env, veli); ad = (i && i.veri && i.veri.profil && i.veri.profil.ad) || ''; }
  return [{ kimlik: veli, ad }];
}
// İstenen çocuk bu veliye ait mi? Aitse kimliği, değilse null döner. Boş istek → ilk çocuk.
export async function cocukGecerli(env, veli, kimlik) {
  if (!kimlik || kimlik === veli) return veli;
  if (typeof kimlik !== 'string' || !kimlik.startsWith(veli + '#')) return null;
  const r = await env.DB.prepare('SELECT kimlik FROM cocuklar WHERE kimlik = ? AND veli = ?').bind(kimlik, veli).first();
  return r ? kimlik : null;
}
// Oturumun eriştiği çocuk: çocuk oturumunda jetondaki çocuk, veli oturumunda istenen (doğrulanmış) çocuk
export async function hedefCocuk(env, o, istenen) {
  if (o.rol === 'cocuk') return o.cocuk || o.kullanici;
  return cocukGecerli(env, o.kullanici, istenen);
}
export async function cocukEkle(env, veli, ad) {
  const liste = await cocukListesi(env, veli);
  if (liste.length >= EN_FAZLA_COCUK) return null;
  const simdi = new Date().toISOString();
  const no = 1 + liste.reduce((m, c) => Math.max(m, c.kimlik === veli ? 1 : Number(c.kimlik.split('#')[1]) || 1), 1);
  const kimlik = `${veli}#${no}`;
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO cocuklar (kimlik, veli, ad, sira, olusturma) VALUES (?, ?, ?, 1, ?)').bind(veli, veli, liste[0].ad, simdi),
    env.DB.prepare('INSERT INTO cocuklar (kimlik, veli, ad, sira, olusturma) VALUES (?, ?, ?, ?, ?)').bind(kimlik, veli, ad, no, simdi),
  ]);
  await veliAyarYaz(env, kimlik, { ayar: { ad }, zaman: Date.now() });
  return { kimlik, ad };
}
export async function cocukAdiYaz(env, kimlik, ad) {
  await env.DB.prepare('UPDATE cocuklar SET ad = ? WHERE kimlik = ?').bind(ad, kimlik).run();
}
export async function cocukSil(env, veli, kimlik) {
  if (kimlik === veli) return false;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM cocuklar WHERE kimlik = ? AND veli = ?').bind(kimlik, veli),
    env.DB.prepare('DELETE FROM ilerlemeler WHERE kullanici_adi = ?').bind(kimlik),
    env.DB.prepare('DELETE FROM veli_ayarlari WHERE kullanici_adi = ?').bind(kimlik),
  ]);
  return true;
}
