// "Nasıl kullanılır?" ve "Bilskoç'u tanıyın" videolarındaki telefon ekranlarını yeniden çeker.
// Uygulamayı yerelde açın (ör. npx wrangler pages dev public --port 8788), sonra:
//   node araclar/ekran-goruntuleri.cjs [http://localhost:8788]
// Çıktı: medya/video/ekran/<ad>.jpg (480×960). Canlıya yüklemek için: araclar/medya-yukle.sh
const { chromium } = require('playwright');
const path = require('path');

const ADRES = (process.argv[2] || 'http://localhost:8788').replace(/\/$/, '');
const CIKTI = path.join(__dirname, '..', 'medya', 'video', 'ekran');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const tarayici = await chromium.launch();
  const yeniSayfa = async () => {
    const s = await tarayici.newPage({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 4 / 3, isMobile: true, hasTouch: true });
    s.on('dialog', (d) => d.accept());
    await s.addInitScript(() => { window.speechSynthesis && (window.speechSynthesis.speak = () => {}); });
    return s;
  };
  const cek = async (s, ad) => { await bekle(500); await s.screenshot({ path: path.join(CIKTI, ad + '.jpg'), type: 'jpeg', quality: 86 }); console.log('✓', ad); };
  const anaya = async (s) => { await s.evaluate(() => { location.hash = ''; }); await s.goto(ADRES + '/app/'); await bekle(900); };
  const menu = async (s, hedef) => { await anaya(s); await s.locator(`[data-git="${hedef}"]`).first().click(); await bekle(900); };

  // 1) İlk açılış ve hesap açma
  let s = await yeniSayfa();
  await s.goto(ADRES + '/app/'); await bekle(1200);
  await s.fill('input[type=text]', 'Elif');
  await cek(s, 'kurulum');
  await s.locator('button', { hasText: 'Hesap aç' }).first().click(); await bekle(900);
  const alanlar = s.locator('input[type=text], input[type=password]');
  const ornek = ['elif.ailesi', 'gizli-sifre', 'gizli-sifre', 'Elif', '2468'];
  for (let i = 0; i < Math.min(await alanlar.count(), ornek.length); i++) await alanlar.nth(i).fill(ornek[i]).catch(() => {});
  await s.evaluate(() => document.activeElement && document.activeElement.blur());
  await s.evaluate(() => scrollTo(0, 0));
  await cek(s, 'hesap');
  await s.close();

  // 2) Çocuğun günlük akışı
  s = await yeniSayfa();
  await s.goto(ADRES + '/app/'); await bekle(1200);
  await s.fill('input[type=text]', 'Elif');
  await s.getByText('Başlayalım').click(); await bekle(1000);
  await s.evaluate(() => { const v = JSON.parse(localStorage.getItem('bilskoc-v1')); v.yildiz = 37; localStorage.setItem('bilskoc-v1', JSON.stringify(v)); });
  await anaya(s);
  await cek(s, 'ana');

  // Soru ve (yanlış) cevap ekranı: ilk seçenek yanlış çıkana kadar yeni soru dene
  for (let deneme = 0; deneme < 12; deneme++) {
    await anaya(s);
    await s.locator('.gorev').first().click(); await bekle(1000);
    if (deneme === 0) await cek(s, 'soru');
    await s.locator('.secenek').first().click(); await bekle(900);
    if (await s.locator('.geri-bildirim.kotu').count()) {
      await s.locator('.geri-bildirim').scrollIntoViewIfNeeded();
      await s.evaluate(() => scrollBy(0, -120));
      await cek(s, 'cevap'); break;
    }
  }
  await menu(s, 'hataDefteri'); await cek(s, 'defter');
  await menu(s, 'resim'); await cek(s, 'resim');
  await menu(s, 'etkinlikler'); await cek(s, 'oyunlar');
  await menu(s, 'sozlu'); await cek(s, 'sozlu');
  await menu(s, 'denemeSec');
  await s.locator('[data-adet="15"]').click(); await bekle(1200);
  await s.locator('#ekran button.btn').filter({ hasText: /Başla/ }).first().click().catch(() => {}); await bekle(1600);
  await s.evaluate(() => scrollTo(0, 0));
  await cek(s, 'prova');
  await s.goto(ADRES + '/app/'); await bekle(800);

  // 3) Veli bölümü (çarpım sorusuyla girilir)
  await menu(s, 'veliKapi');
  const soru = await s.locator('label[for="cvp"]').textContent();
  const [a, b] = soru.match(/\d+/g).map(Number);
  await s.fill('#cvp', String(a * b)); await s.click('#gir'); await bekle(1200);
  await cek(s, 'veli');
  await s.evaluate(() => {
    const h = [...document.querySelectorAll('h3')].find((x) => /Ekran süresi/.test(x.textContent));
    if (h) scrollTo(0, h.getBoundingClientRect().top + scrollY - 90); else scrollTo(0, document.body.scrollHeight * 0.55);
  });
  await cek(s, 'veli-ayar');

  await tarayici.close();
})().catch((e) => { console.error(e); process.exit(1); });
