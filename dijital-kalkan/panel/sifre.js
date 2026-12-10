// Dijital Kalkan veli paneli – uçtan uca şifreli mesajları bu tarayıcıda çözme.
// Uygulamadaki MesajSifreleme.kt ile aynı biçim:
//   sifreli   = base64( iv(12) + AES-256-GCM şifreli metin + etiket(16) )
//   anahtarlar = { cihaz: base64( RSA-2048-OAEP( AES anahtarı ) ) }   OAEP: SHA-256 özet + MGF1(SHA-1)
// Web Crypto, MGF1 için ayrı özet seçtirmediğinden RSA adımı BigInt ile burada yapılır.
// Özel anahtar yalnızca bu tarayıcıda (localStorage) durur; sunucuya yalnızca açık anahtar gider.
(function (g) {
  'use strict';
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64url = s => b64(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
  const toB64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  const sayi = u => { let h = '0x'; for (const b of u) h += b.toString(16).padStart(2, '0'); return BigInt(h); };
  const bayt = (n, k) => { let h = n.toString(16); h = h.padStart(k * 2, '0'); const o = new Uint8Array(k); for (let i = 0; i < k; i++) o[i] = parseInt(h.substr(i * 2, 2), 16); return o; };

  function usMod(t, e, m) {
    let s = 1n; t %= m;
    while (e > 0n) { if (e & 1n) s = (s * t) % m; t = (t * t) % m; e >>= 1n; }
    return s;
  }
  async function ozet(alg, veri) { return new Uint8Array(await crypto.subtle.digest(alg, veri)); }
  async function mgf1(tohum, uzunluk) {
    const o = new Uint8Array(uzunluk); let yaz = 0;
    for (let i = 0; yaz < uzunluk; i++) {
      const v = new Uint8Array(tohum.length + 4); v.set(tohum);
      v.set([(i >>> 24) & 255, (i >>> 16) & 255, (i >>> 8) & 255, i & 255], tohum.length);
      const h = await ozet('SHA-1', v);
      o.set(h.subarray(0, Math.min(h.length, uzunluk - yaz)), yaz); yaz += h.length;
    }
    return o;
  }

  async function rsaCoz(jwk, sifreli) {
    const n = sayi(b64url(jwk.n)), p = sayi(b64url(jwk.p)), q = sayi(b64url(jwk.q));
    const dp = sayi(b64url(jwk.dp)), dq = sayi(b64url(jwk.dq)), qi = sayi(b64url(jwk.qi));
    const k = b64url(jwk.n).length;
    const c = sayi(sifreli);
    if (c >= n) throw new Error('Geçersiz şifreli anahtar');
    const m1 = usMod(c, dp, p), m2 = usMod(c, dq, q);
    const h = (qi * (((m1 - m2) % p) + p)) % p;
    const em = bayt(m2 + h * q, k);
    const hLen = 32;
    if (em[0] !== 0) throw new Error('Çözülemedi');
    const maskeliTohum = em.subarray(1, 1 + hLen), maskeliDB = em.subarray(1 + hLen);
    const tohumMaske = await mgf1(maskeliDB, hLen);
    const tohum = maskeliTohum.map((b, i) => b ^ tohumMaske[i]);
    const dbMaske = await mgf1(tohum, maskeliDB.length);
    const db = maskeliDB.map((b, i) => b ^ dbMaske[i]);
    const lHash = await ozet('SHA-256', new Uint8Array(0));
    for (let i = 0; i < hLen; i++) if (db[i] !== lHash[i]) throw new Error('Çözülemedi');
    let i = hLen; while (i < db.length && db[i] === 0) i++;
    if (db[i] !== 1) throw new Error('Çözülemedi');
    return db.subarray(i + 1);
  }

  async function mesajCoz(jwk, sifreliB64, sarilmisB64) {
    const aes = await rsaCoz(jwk, b64(sarilmisB64));
    const govde = b64(sifreliB64);
    const anahtar = await crypto.subtle.importKey('raw', aes, 'AES-GCM', false, ['decrypt']);
    const duz = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: govde.subarray(0, 12), tagLength: 128 }, anahtar, govde.subarray(12));
    return JSON.parse(new TextDecoder().decode(duz));
  }

  async function anahtarUret() {
    const cift = await crypto.subtle.generateKey(
      { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
    const acik = toB64(await crypto.subtle.exportKey('spki', cift.publicKey));
    const ozel = await crypto.subtle.exportKey('jwk', cift.privateKey);
    return { acik, ozel };
  }

  g.DKSifre = { anahtarUret, mesajCoz };
})(window);
