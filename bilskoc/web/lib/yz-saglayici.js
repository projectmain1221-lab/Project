// Bilskoç yapay zekâ sağlayıcıları: Gemini (Google) ve Groq.
// Anahtarlar Cloudflare gizli değişkenlerinden (GEMINI_API_KEY, GROQ_API_KEY) ya da yönetici
// ekranından kaydedilip KV'de duran "ayar:api" kaydından okunur.
// Model adları zamanla değiştiği için sağlayıcının model listesinden en uygun olanı seçilir.

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
const GROQ = 'https://api.groq.com/openai/v1';
const LISTE_SURESI = 6 * 60 * 60 * 1000;

export async function anahtarlar(env) {
  if (env.BILSKOC_KV) kvDeposu = env.BILSKOC_KV;
  let kayit = null;
  if (env.BILSKOC_KV) { try { kayit = JSON.parse((await env.BILSKOC_KV.get('ayar:api')) || 'null'); } catch { kayit = null; } }
  return {
    gemini: env.GEMINI_API_KEY || (kayit && kayit.gemini) || '',
    groq: env.GROQ_API_KEY || (kayit && kayit.groq) || '',
  };
}

class SaglayiciHatasi extends Error {
  constructor(saglayici, durum, mesaj) { super(`${saglayici}: ${mesaj}`); this.saglayici = saglayici; this.durum = durum; }
}

async function istek(saglayici, url, secim, zamanAsimi = 60000) {
  let c;
  try { c = await fetch(url, { ...secim, signal: AbortSignal.timeout(zamanAsimi) }); } catch (e) {
    throw new SaglayiciHatasi(saglayici, 0, e.name === 'TimeoutError' ? 'zaman aşımı' : 'bağlanılamadı');
  }
  const metin = await c.text();
  let j = null;
  try { j = JSON.parse(metin); } catch { /* JSON değil */ }
  if (!c.ok) throw new SaglayiciHatasi(saglayici, c.status, (j && j.error && (j.error.message || j.error)) || `HTTP ${c.status}`);
  return j;
}

// ---------------- Model seçimi ----------------
const onbellek = {};
let kvDeposu = null; // anahtarlar() çağrılınca env.BILSKOC_KV buraya konur: model listesi isolate'ler arasında da saklanır
const kvAnahtari = async (saglayici, anahtar) => {
  const ozet = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(anahtar));
  return `yzmodeller:${saglayici}:${[...new Uint8Array(ozet)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
};
async function modelListesi(saglayici, anahtar) {
  const o = onbellek[saglayici];
  if (o && o.anahtar === anahtar && Date.now() - o.zaman < LISTE_SURESI) return o.liste;
  const kv = kvDeposu;
  if (kv) {
    try {
      const k = await kv.get(await kvAnahtari(saglayici, anahtar), 'json');
      if (k && Array.isArray(k.liste) && k.liste.length) { onbellek[saglayici] = { anahtar, zaman: Date.now(), liste: k.liste }; return k.liste; }
    } catch { /* KV okunamadı: listeyi sağlayıcıdan al */ }
  }
  let liste;
  if (saglayici === 'gemini') {
    const j = await istek('Gemini', `${GEMINI}/models?pageSize=1000`, { headers: { 'x-goog-api-key': anahtar } }, 15000);
    liste = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace(/^models\//, ''));
  } else {
    const j = await istek('Groq', `${GROQ}/models`, { headers: { authorization: `Bearer ${anahtar}` } }, 15000);
    liste = (j.data || []).filter((m) => m.active !== false).map((m) => m.id);
  }
  onbellek[saglayici] = { anahtar, zaman: Date.now(), liste };
  if (kv && liste.length) kv.put(await kvAnahtari(saglayici, anahtar), JSON.stringify({ liste }), { expirationTtl: LISTE_SURESI / 1000 }).catch(() => {});
  return liste;
}

const surumu = (ad) => { const m = /gemini-(\d+(?:\.\d+)?)/.exec(ad); return m ? Number(m[1]) : 0; };
export function geminiModeliSec(liste, tercih) { return geminiModelleri(liste, tercih)[0] || null; }
export function geminiModelleri(liste, tercih) {
  const uygun = liste.filter((a) => /^gemini-\d/.test(a) && !/(lite|tts|image|live|audio|embed|robotics|computer|nano|learnlm|thinking-exp)/.test(a));
  const puan = (a) => surumu(a) * 10 + (/flash/.test(a) ? 3 : /pro/.test(a) ? 1 : 0) + (/(preview|exp)/.test(a) ? -2 : 0) + (/-\d{3,}$|-latest$/.test(a) ? -0.5 : 0);
  const sirali = uygun.sort((x, y) => puan(y) - puan(x));
  return tercih && liste.includes(tercih) ? [tercih, ...sirali.filter((a) => a !== tercih)] : sirali;
}
const GROQ_METIN = [/gpt-oss-120b/, /llama-4-maverick/, /kimi-k2/, /llama-3\.3-70b/, /qwen3?-?\d*.*32b/, /gpt-oss-20b/, /llama-4-scout/, /llama/];
const GROQ_GORSEL = [/llama-4-maverick/, /llama-4-scout/, /vision/, /-vl/];
const GROQ_DISI = /(whisper|tts|guard|playai|orpheus|compound|distil|safeguard|embed)/;
export function groqModeliSec(liste, gorsel, tercih) { return groqModelleri(liste, gorsel, tercih)[0] || null; }
export function groqModelleri(liste, gorsel, tercih) {
  const uygun = liste.filter((a) => !GROQ_DISI.test(a));
  const sirali = [];
  for (const d of gorsel ? GROQ_GORSEL : GROQ_METIN) for (const m of uygun) if (d.test(m) && !sirali.includes(m)) sirali.push(m);
  if (!gorsel) for (const m of uygun) if (!sirali.includes(m)) sirali.push(m);
  return tercih && liste.includes(tercih) ? [tercih, ...sirali.filter((a) => a !== tercih)] : sirali;
}

// Model kullanılamıyorsa (kaldırılmış, kota dolmuş, geçici hata) sıradakini dene
const YENIDEN = new Set([404, 429, 500, 502, 503, 504]);
async function sirayla(modeller, saglayici, cagir) {
  if (!modeller.length) throw new SaglayiciHatasi(saglayici, 0, 'uygun model bulunamadı');
  let son;
  for (const model of modeller.slice(0, 3)) {
    try { return await cagir(model); } catch (e) { son = e; if (!YENIDEN.has(e.durum)) throw e; }
  }
  throw son;
}

// ---------------- Çağrılar ----------------
export async function geminiYaz(env, anahtar, { sistem, metin, gorsel, ses, enFazla = 2048 }) {
  const modeller = geminiModelleri(await modelListesi('gemini', anahtar), env.GEMINI_MODEL);
  return sirayla(modeller, 'Gemini', (model) => geminiBir(anahtar, model, { sistem, metin, gorsel, ses, enFazla }));
}
async function geminiBir(anahtar, model, { sistem, metin, gorsel, ses, enFazla }) {
  const parts = [{ text: metin }];
  if (gorsel) parts.push({ inline_data: { mime_type: 'image/jpeg', data: gorsel } });
  if (ses) parts.push({ inline_data: { mime_type: ses.mime, data: ses.veri } });
  const j = await istek('Gemini', `${GEMINI}/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': anahtar },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sistem }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { maxOutputTokens: enFazla + 6000, temperature: 0.7 },
    }),
  });
  const aday = (j.candidates || [])[0];
  const yazi = aday && aday.content && (aday.content.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join('').trim();
  if (!yazi) throw new SaglayiciHatasi('Gemini', 200, (aday && aday.finishReason) || (j.promptFeedback && j.promptFeedback.blockReason) || 'boş yanıt');
  return { metin: yazi, model };
}

export async function groqYaz(env, anahtar, { sistem, metin, gorsel, enFazla = 2048, hizli = false }) {
  const modeller = groqModelleri(await modelListesi('groq', anahtar), !!gorsel, gorsel ? env.GROQ_GORSEL_MODEL : env.GROQ_MODEL);
  if (!modeller.length) throw new SaglayiciHatasi('Groq', 0, gorsel ? 'resim okuyabilen model yok' : 'uygun model bulunamadı');
  return sirayla(modeller, 'Groq', (model) => groqBir(anahtar, model, { sistem, metin, gorsel, enFazla, hizli }));
}
async function groqBir(anahtar, model, { sistem, metin, gorsel, enFazla, hizli }) {
  const icerik = gorsel ? [{ type: 'text', text: metin }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${gorsel}` } }] : metin;
  const j = await istek('Groq', `${GROQ}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${anahtar}` },
    body: JSON.stringify({
      model, messages: [{ role: 'system', content: sistem }, { role: 'user', content: icerik }],
      max_completion_tokens: hizli ? enFazla + 1500 : enFazla + 6000, temperature: 0.7,
      // gpt-oss modelleri düşünür: hızlı istekte kısa düşünsün, düşünce metni hiç gönderilmesin
      ...(/gpt-oss/.test(model) ? { reasoning_effort: hizli ? 'low' : 'medium', include_reasoning: false } : {}),
    }),
  }, hizli ? 20000 : undefined);
  const yazi = (((j.choices || [])[0] || {}).message || {}).content;
  const temiz = String(yazi || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  if (!temiz) throw new SaglayiciHatasi('Groq', 200, 'boş yanıt');
  return { metin: temiz, model };
}

// Anahtar geçerli mi? (yönetici ekranı için)
export async function anahtarDene(saglayici, anahtar) {
  try {
    delete onbellek[saglayici];
    const kv = kvDeposu; kvDeposu = null; // denemede listeyi sağlayıcıdan taze al
    let liste;
    try { liste = await modelListesi(saglayici, anahtar); } finally { kvDeposu = kv; }
    const model = saglayici === 'gemini' ? geminiModeliSec(liste) : groqModeliSec(liste, false);
    return model ? { tamam: true, model } : { tamam: false, hata: 'uygun model yok' };
  } catch (e) {
    return { tamam: false, hata: e.durum === 400 || e.durum === 401 || e.durum === 403 ? 'anahtar geçersiz' : e.message };
  }
}

const HARMAN_SISTEM = `Sen Bilskoç'un baş koçusun. Sana aynı iş için iki farklı yapay zekânın yazdığı iki yanıt gelecek (Anlatım 1 ve Anlatım 2).
Görevin: ikisinin en doğru, en anlaşılır ve en sıcak yanlarını birleştirerek TEK bir yanıt yazmak.
- İki anlatım çelişiyorsa, verilen bilgilere (soru, açıklama, veriler) en sadık olanı seç; uydurma ayrıntı ekleme.
- Asıl görevin kurallarına (hitap, uzunluk, biçim) aynen uy; o kurallar aşağıda "Görev kuralları" olarak verilmiştir.
- "Anlatım 1/2", "yapay zekâ", "birleştirdim" gibi ifadeler kullanma; doğrudan son yanıtı yaz.`;

// İki sağlayıcıya ayrı ayrı yazdırır, sonra Gemini ikisini harmanlar.
// Dönüş: { metin, anlatimlar: [{ kaynak, metin }], harman: bool }
export async function ikiliAnlatim(env, istekBilgisi) {
  const a = await anahtarlar(env);
  const isler = [];
  if (a.gemini) isler.push(geminiYaz(env, a.gemini, istekBilgisi).then((r) => ({ kaynak: 'Gemini', ...r })));
  if (a.groq) isler.push(groqYaz(env, a.groq, istekBilgisi).then((r) => ({ kaynak: 'Groq', ...r })));
  if (!isler.length) throw new SaglayiciHatasi('Bilskoç', 503, 'anahtar yok');
  const sonuclar = await Promise.allSettled(isler);
  const iyi = sonuclar.filter((s) => s.status === 'fulfilled').map((s) => s.value);
  const hatalar = sonuclar.filter((s) => s.status === 'rejected').map((s) => s.reason && s.reason.message);
  if (!iyi.length) throw new SaglayiciHatasi('Bilskoç', 502, hatalar.join(' | ') || 'yanıt yok');
  const anlatimlar = iyi.map(({ kaynak, metin, model }) => ({ kaynak, model, metin }));
  if (iyi.length < 2 || !a.gemini) return { metin: iyi[0].metin, anlatimlar, harman: false, hatalar };
  try {
    const h = await geminiYaz(env, a.gemini, {
      sistem: HARMAN_SISTEM,
      metin: `Görev kuralları:\n${istekBilgisi.sistem}\n\nKullanıcının isteği:\n${istekBilgisi.metin}\n\nAnlatım 1:\n${iyi[0].metin}\n\nAnlatım 2:\n${iyi[1].metin}\n\nŞimdi tek, birleşik yanıtı yaz.`,
      gorsel: istekBilgisi.gorsel,
      enFazla: istekBilgisi.enFazla,
    });
    return { metin: h.metin, anlatimlar, harman: true, hatalar };
  } catch (e) {
    return { metin: iyi[0].metin, anlatimlar, harman: false, hatalar: [...hatalar, e.message] };
  }
}

// Hızlı tek anlatım ("başka türlü anlat" gibi çocuğun beklediği yerler): tek istek, harmanlama yok.
// Önce Groq (çok hızlı), olmazsa Gemini.
export async function hizliAnlatim(env, istekBilgisi) {
  const a = await anahtarlar(env);
  const hatalar = [];
  if (a.groq) {
    try { const r = await groqYaz(env, a.groq, { ...istekBilgisi, hizli: true }); return { metin: r.metin, anlatimlar: [{ kaynak: 'Groq', model: r.model, metin: r.metin }], harman: false, hatalar }; } catch (e) { hatalar.push(e.message); }
  }
  if (a.gemini) {
    const r = await geminiYaz(env, a.gemini, istekBilgisi);
    return { metin: r.metin, anlatimlar: [{ kaynak: 'Gemini', model: r.model, metin: r.metin }], harman: false, hatalar };
  }
  throw new SaglayiciHatasi('Bilskoç', hatalar.length ? 502 : 503, hatalar.join(' | ') || 'anahtar yok');
}

// ---------------- Ses kaydını yazıya dökme (sözlü soru provası) ----------------
// Önce Groq Whisper (hızlı), olmazsa Gemini. ses: { veri: base64, mime }
export async function sesiYaziyaDok(env, ses) {
  const a = await anahtarlar(env);
  const hatalar = [];
  if (a.groq) {
    try {
      const ikili = Uint8Array.from(atob(ses.veri), (c) => c.charCodeAt(0));
      const uzanti = /ogg/.test(ses.mime) ? 'ogg' : /mp4|m4a|aac/.test(ses.mime) ? 'm4a' : /wav/.test(ses.mime) ? 'wav' : 'webm';
      const form = new FormData();
      form.append('file', new Blob([ikili], { type: ses.mime }), 'cevap.' + uzanti);
      form.append('model', env.GROQ_DOKUM_MODEL || 'whisper-large-v3');
      form.append('language', 'tr');
      form.append('response_format', 'json');
      const j = await istek('Groq', `${GROQ}/audio/transcriptions`, { method: 'POST', headers: { authorization: `Bearer ${a.groq}` }, body: form }, 60000);
      const yazi = String((j && j.text) || '').trim();
      if (yazi) return { yazi, kaynak: 'Groq' };
      hatalar.push('Groq: boş döküm');
    } catch (e) { hatalar.push(e.message); }
  }
  if (a.gemini) {
    try {
      const r = await geminiYaz(env, a.gemini, {
        sistem: 'Sana bir çocuğun Türkçe sesli cevabı gelecek. Yalnızca söylenenleri olduğu gibi yazıya dök. Yorum ekleme. Hiçbir şey anlaşılmıyorsa yalnızca "(anlaşılmadı)" yaz.',
        metin: 'Bu ses kaydını yazıya dök.', ses, enFazla: 600,
      });
      return { yazi: r.metin.trim(), kaynak: 'Gemini' };
    } catch (e) { hatalar.push(e.message); }
  }
  throw new SaglayiciHatasi('Bilskoç', 502, hatalar.join(' | ') || 'döküm için anahtar yok');
}
