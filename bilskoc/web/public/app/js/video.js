// Bilskoç — tanıtım ve kullanım videoları (baykuş anlatır)
import { $ekran, ekranKaydet, ekranDinle, kocBalonu } from './arayuz.js';
import { VIDEOLAR, oynaticiKur, oynaticilariDurdur } from './video-oynatici.js';

ekranKaydet('video', () => {
  $ekran.innerHTML = `${kocBalonu('Merhaba! Bu videolarda sana kendimi ve Bilskoç’un nasıl kullanılacağını anlatıyorum. Oynat düğmesine bas!', 'mutlu')}
    ${Object.entries(VIDEOLAR).map(([ad, v]) => `<div class="kart"><h3>${v.baslik}</h3><p class="kucuk soluk">${v.acik}</p><div data-video="${ad}"></div></div>`).join('')}`;
  $ekran.querySelectorAll('[data-video]').forEach((k) => oynaticiKur(k, k.dataset.video));
});
ekranDinle((ad) => { if (ad !== 'video') oynaticilariDurdur(); });
