// Bilskoç video anlatımlarının metinleri (yalnızca veri; uygulama ve sunucu birlikte kullanır).
// ElevenLabs sesi YALNIZCA bu cümleler için üretilir; uygulamanın geri kalanını cihazın sesi okur.
// Emojileri ve işaretleri okumadan temizle
export function temizle(metin) {
  return String(metin)
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ')
    .replace(/→/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}
export const cumleler = (t) => temizle(t).split(/(?<=[.!?…])\s+/).map((c) => c.trim()).filter(Boolean);

const ekran = (ad) => ({ tip: 'ekran', resim: ad });
const kart = (emoji, baslik, alt = '') => ({ tip: 'kart', emoji, baslik, alt });

export const VIDEOLAR = {
  tanitim: {
    baslik: '🦉 Bilskoç’u tanıyın',
    acik: 'Bilskoç nedir, neler yapar? Baykuş anlatıyor.',
    sahneler: [
      { metin: 'Merhaba! Ben Bilskoç, BİLSEM sınavına hazırlanan çocukların baykuş koçuyum.', gorsel: kart('🦉🎓', 'Bilskoç', 'BİLSEM hazırlık koçu'), duygu: 'mutlu' },
      { metin: 'Her gün seninle birlikte kısa ve eğlenceli çalışmalar yapıyorum.', gorsel: ekran('ana') },
      { metin: 'Genel yetenek bölümünde desenleri, şekilleri, sayıları ve dikkat sorularını birlikte çözüyoruz.', gorsel: ekran('soru') },
      { metin: 'Resim atölyesinde sana bir tema veriyorum; sen çiziyorsun, ben de nazikçe yorum yapıyorum.', gorsel: ekran('resim') },
      { metin: 'Beyin oyunlarıyla hafızanı ve dikkatini güçlendiriyoruz.', gorsel: ekran('oyunlar') },
      { metin: 'Yanlış yaptığın sorular hata defterine yazılıyor ve birkaç gün sonra yeniden karşına çıkıyor. Böylece hiç unutmuyorsun.', gorsel: ekran('defter') },
      { metin: 'Sınav yaklaşınca, gerçek sınav gibi provalar yapıyoruz: tam ekran, süreli ve sakin.', gorsel: ekran('prova') },
      { metin: 'Sınavdan sonra da bireysel değerlendirme için sözlü sorular ve resim provalarıyla çalışmaya devam ediyoruz.', gorsel: ekran('sozlu') },
      { metin: 'Annen ya da baban da kendi telefonundan ilerlemeni görebiliyor ve günlük raporu paylaşabiliyor.', gorsel: ekran('veli') },
      { metin: 'Hazırsan, haydi birlikte başlayalım!', gorsel: kart('🚀⭐', 'Haydi başlayalım!', 'Her gün biraz, her gün daha iyi'), duygu: 'mutlu' },
    ],
  },
  kullanim: {
    baslik: '📖 Bilskoç nasıl kullanılır?',
    acik: 'Kurulumdan günlük görevlere, adım adım.',
    sahneler: [
      { metin: 'Şimdi sana Bilskoç’u nasıl kullanacağını anlatayım.', gorsel: kart('📖🦉', 'Nasıl kullanılır?', 'Adım adım'), duygu: 'mutlu' },
      { metin: 'Önce web sitemizden uygulamayı telefona indir ya da tarayıcıdan aç.', gorsel: kart('📲🌐', 'bilskoc.bozkurtnecim.workers.dev', 'Android için indir ya da tarayıcıda aç') },
      { metin: 'İlk açılışta adını, sınav tarihini ve alanlarını seç, sonra Başlayalım düğmesine bas.', gorsel: ekran('kurulum') },
      { metin: 'Veli, Hesap aç bölümünden bir hesap açar. Böylece ilerleme internete kaydedilir ve hiç kaybolmaz.', gorsel: ekran('hesap') },
      { metin: 'Ana sayfada bugünün görevlerini görürsün. Sırayla dokun ve tamamla; her görev bitince yıldız kazanırsın.', gorsel: ekran('ana') },
      { metin: 'Soruyu dikkatle oku ya da hoparlör düğmesine basıp beni dinle. Sonra doğru olduğunu düşündüğün cevaba dokun.', gorsel: ekran('soru') },
      { metin: 'Yanlış yaparsan üzülme! Sana açıklamasını anlatırım ve o soru hata defterine eklenir.', gorsel: ekran('cevap') },
      { metin: 'Resim atölyesinde temayı oku, süre başlasın, kâğıdına çiz ve bitince fotoğrafını çek.', gorsel: ekran('resim') },
      { metin: 'Sınav provasında ekran tam ekran olur; üstteki çubuk kalan süreni gösterir.', gorsel: ekran('prova') },
      { metin: 'Her yirmi dakikada bir kısa mola veriyoruz; gözlerini dinlendir ve biraz su iç.', gorsel: kart('☕💧👀', 'Mola zamanı', 'Her yirmi dakikada iki dakika dinlen') },
      { metin: 'Veliler, Veli bölümünden günlük raporu görebilir, çalışma süresini ve hatırlatma saatini ayarlayabilir, birden fazla çocuk ekleyebilir.', gorsel: ekran('veli-ayar') },
      { metin: 'Hepsi bu kadar! Her gün biraz çalışırsak büyük başarılar geliyor. Seni bekliyorum!', gorsel: kart('🌟🦉', 'Seni bekliyorum!', 'Bilskoç'), duygu: 'mutlu' },
    ],
  },
};

// ElevenLabs ile okunabilecek cümleler (sunucu bu listede olmayan cümle için ses üretmez)
export const VIDEO_CUMLELERI = new Set(Object.values(VIDEOLAR).flatMap((v) => v.sahneler.flatMap((s) => cumleler(s.metin))));
