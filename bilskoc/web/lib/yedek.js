// Bilskoç otomatik yedek: günde bir kez (o günün ilk API isteğinde) D1 tablolarının tamamı JSON olarak
// KV'ye yazılır: "yedek:YYYY-AA-GG". Yedekler 30 gün saklanır; yönetici panelinden indirilir ya da geri yüklenir.
// Ayrıca Cloudflare D1'in kendi "Time Travel" özelliği son 30 günün herhangi bir anına dönmeyi sağlar.
const TABLOLAR = ['kullanicilar', 'ilerlemeler', 'veli_ayarlari', 'cocuklar'];
const SAKLAMA_GUN = 30;
export const bugun = () => new Date().toISOString().slice(0, 10);

let sonYedekGunu = null; // bu çalışma örneğinde bugün yedek kontrol edildi mi

async function tabloOku(env, t) {
  try { return (await env.DB.prepare(`SELECT * FROM ${t}`).all()).results; } catch { return []; }
}

export async function yedekAl(env, anahtar = 'yedek:' + bugun()) {
  const zaman = new Date().toISOString();
  const tablolar = {};
  for (const t of TABLOLAR) tablolar[t] = await tabloOku(env, t);
  const metin = JSON.stringify({ uygulama: 'Bilskoç', surum: 1, zaman, tablolar });
  const satir = Object.fromEntries(Object.entries(tablolar).map(([t, r]) => [t, r.length]));
  await env.BILSKOC_KV.put(anahtar, metin, { expirationTtl: (SAKLAMA_GUN + 1) * 86400, metadata: { zaman, boyut: metin.length, satir } });
  return { anahtar, zaman, boyut: metin.length, satir };
}

// Her API isteğinde arka planda çağrılır; günde bir kez gerçekten yedek alır
export async function gunlukYedek(env) {
  const gun = bugun();
  if (sonYedekGunu === gun) return;
  sonYedekGunu = gun;
  try {
    if ((await env.BILSKOC_KV.get('yedek:son')) === gun) return;
    await env.BILSKOC_KV.put('yedek:son', gun, { expirationTtl: 3 * 86400 });
    await yedekAl(env);
  } catch (e) {
    sonYedekGunu = null;
    console.log('Bilskoç yedek hatası:', e && e.message);
  }
}

export async function yedekListesi(env) {
  const { keys } = await env.BILSKOC_KV.list({ prefix: 'yedek:2' });
  return keys.map((k) => ({ ad: k.name.slice(6), ...(k.metadata || {}) })).sort((a, b) => (a.ad < b.ad ? 1 : -1));
}
export async function yedekOku(env, ad) {
  if (!/^[0-9a-z-]{10,40}$/.test(ad)) return null;
  return env.BILSKOC_KV.get('yedek:' + ad);
}

// Yedeği geri yükler: önce şimdiki hâlin yedeğini alır, sonra tabloları yedektekiyle değiştirir
export async function yedekGeriYukle(env, ad) {
  const metin = await yedekOku(env, ad);
  if (!metin) return { hata: 'Yedek bulunamadı.' };
  const y = JSON.parse(metin);
  if (!y || !y.tablolar || !Array.isArray(y.tablolar.kullanicilar) || !y.tablolar.kullanicilar.length) return { hata: 'Yedek bozuk ya da boş.' };
  const once = await yedekAl(env, `yedek:${bugun()}-geri-yukleme-oncesi`);
  const komutlar = [];
  for (const t of TABLOLAR) {
    const satirlar = y.tablolar[t];
    if (!Array.isArray(satirlar)) continue;
    komutlar.push(env.DB.prepare(`DELETE FROM ${t}`));
    for (const r of satirlar) {
      const sutunlar = Object.keys(r).filter((s) => /^[a-z_]+$/.test(s));
      komutlar.push(env.DB.prepare(`INSERT INTO ${t} (${sutunlar.join(', ')}) VALUES (${sutunlar.map(() => '?').join(', ')})`).bind(...sutunlar.map((s) => r[s])));
    }
  }
  await env.DB.batch(komutlar);
  return { tamam: true, once: once.anahtar.slice(6), satir: Object.fromEntries(TABLOLAR.map((t) => [t, (y.tablolar[t] || []).length])) };
}
