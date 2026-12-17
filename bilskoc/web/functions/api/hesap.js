// Bilskoç hesap — Cloudflare Pages Function (/api/hesap)
// POST { islem: 'kayit' | 'giris' | 'cikis', kullanici, sifre } → { jeton, kullanici }
// Şifreler düz metin saklanmaz; KV'de yalnızca tuz ve PBKDF2 özeti durur.
import { json, secenekler, rastgeleHex, sha256, sifreOzeti, esitMi, OTURUM_SURESI } from '../../lib/hesap-ortak.js';

const AD_KURALI = /^[a-z0-9çğıöşü._-]{3,24}$/;
const EN_FAZLA_HATALI = 10;

export const onRequestOptions = secenekler;

export async function onRequestPost({ request, env }) {
  if (!env.BILSKOC_KV) return json({ hata: 'Hesap sistemi bu sunucuda kurulu değil.' }, 503);
  let g;
  try { g = await request.json(); } catch { return json({ hata: 'Geçersiz istek.' }, 400); }
  const kv = env.BILSKOC_KV;

  if (g.islem === 'cikis') {
    const m = /^Bearer\s+([0-9a-f]{64})$/i.exec(request.headers.get('authorization') || '');
    if (m) await kv.delete('oturum:' + (await sha256(m[1].toLowerCase())));
    return json({ tamam: true });
  }

  const kullanici = String(g.kullanici || '').trim().toLocaleLowerCase('tr');
  const sifre = String(g.sifre || '');
  if (!AD_KURALI.test(kullanici)) return json({ hata: 'Kullanıcı adı 3-24 karakter olmalı; harf, rakam, nokta, tire ve alt çizgi kullanılabilir.' }, 400);
  if (sifre.length < 6 || sifre.length > 100) return json({ hata: 'Şifre en az 6 karakter olmalı.' }, 400);

  const kayitAnahtari = 'kullanici:' + kullanici;
  if (g.islem === 'kayit') {
    if (await kv.get(kayitAnahtari)) return json({ hata: 'Bu kullanıcı adı alınmış. Başka bir ad deneyin.' }, 409);
    const tuz = rastgeleHex(16);
    await kv.put(kayitAnahtari, JSON.stringify({ tuz, ozet: await sifreOzeti(sifre, tuz), tarih: new Date().toISOString() }));
  } else if (g.islem === 'giris') {
    const hataAnahtari = 'hatali:' + kullanici;
    const hatali = Number(await kv.get(hataAnahtari)) || 0;
    if (hatali >= EN_FAZLA_HATALI) return json({ hata: 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.' }, 429);
    const k = JSON.parse((await kv.get(kayitAnahtari)) || 'null');
    const dogru = k && esitMi(await sifreOzeti(sifre, k.tuz), k.ozet);
    if (!dogru) {
      await kv.put(hataAnahtari, String(hatali + 1), { expirationTtl: 15 * 60 });
      return json({ hata: 'Kullanıcı adı ya da şifre yanlış.' }, 401);
    }
  } else {
    return json({ hata: 'Bilinmeyen işlem.' }, 400);
  }

  const jeton = rastgeleHex(32);
  await kv.put('oturum:' + (await sha256(jeton)), kullanici, { expirationTtl: OTURUM_SURESI });
  return json({ jeton, kullanici });
}
