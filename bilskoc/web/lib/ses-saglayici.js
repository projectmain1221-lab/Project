// Bilskoç video anlatımının sesi: ElevenLabs hazır sesi "Sarah" (sıcak, güven veren kadın sesi).
// Hazır (premade) ses seçildi: ücretsiz planda kütüphane sesleri API ile kullanılamıyor.
// Sabit cümleler önceden üretilip /medya/ses/ altında durur (uygulama önce onlara bakar).
// Diğer cümleler, ElevenLabs anahtarı varsa sunucuda bir kez üretilir ve D1 "sesler" tablosunda saklanır.
// Anahtar: Cloudflare gizli değişkeni ELEVENLABS_API_KEY ya da yönetici ekranı (KV "ayar:api" → elevenlabs).
export const SES_KIMLIGI = 'EXAVITQu4vr4xnSDxMaL';
// Sakin okuma: yüksek kararlılık, abartısız üslup, biraz yavaş.
const SES_AYARLARI = { stability: 0.65, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 0.92 };
export const SES_MODELI = 'eleven_multilingual_v2';
const ELEVEN = 'https://api.elevenlabs.io/v1';

export async function sesAyari(env) {
  let kayit = null;
  if (env.BILSKOC_KV) { try { kayit = JSON.parse((await env.BILSKOC_KV.get('ayar:api')) || 'null'); } catch { kayit = null; } }
  return {
    anahtar: env.ELEVENLABS_API_KEY || (kayit && kayit.elevenlabs) || '',
    ses: env.ELEVENLABS_VOICE_ID || SES_KIMLIGI,
    model: env.ELEVENLABS_MODEL || SES_MODELI,
    aylik: Number(kayit && kayit.elevenlabsAylik) || 0,
  };
}

export async function sesUret(ayar, metin) {
  let c;
  try {
    c = await fetch(`${ELEVEN}/text-to-speech/${ayar.ses}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'xi-api-key': ayar.anahtar, accept: 'audio/mpeg' },
      body: JSON.stringify({ text: metin, model_id: ayar.model, language_code: 'tr', voice_settings: SES_AYARLARI }),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    const e = new Error('ElevenLabs’e bağlanılamadı'); e.durum = 502; throw e;
  }
  if (!c.ok) {
    let mesaj = `HTTP ${c.status}`;
    try { const j = await c.json(); mesaj = (j.detail && (j.detail.message || j.detail.status || j.detail)) || mesaj; } catch { /* yok */ }
    const e = new Error(String(mesaj).slice(0, 200)); e.durum = c.status; throw e;
  }
  return c.arrayBuffer();
}

// Yönetici ekranı: anahtar ve ses çalışıyor mu? (kısa bir deneme cümlesi üretir)
export async function elevenDene(anahtar, env = {}) {
  try {
    const b = await sesUret({ anahtar, ses: env.ELEVENLABS_VOICE_ID || SES_KIMLIGI, model: env.ELEVENLABS_MODEL || SES_MODELI }, 'Merhaba.');
    return b.byteLength > 500 ? { tamam: true, model: 'Sarah sesi' } : { tamam: false, hata: 'boş ses' };
  } catch (e) {
    return { tamam: false, hata: e.durum === 401 ? 'anahtar geçersiz' : e.message };
  }
}
