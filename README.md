# Projeler

## Cimem — Dijital Kopya (`/cimem`)

Hatay'a özgü buğday sapı örücülüğü Cimem'in yapım aşamalarının kaynaklara dayalı üç boyutlu dijital rekonstrüksiyonu.

- 4 ürün (Dekoratif Sini, Ekmeklik, Meyvelik, Çerezlik), A1–A6 yapım aşamaları
- Her aşama için teknik animasyonlar, örgü şemaları
- "Cimem Ustası" eğitsel oyunu (fare ve dokunmatik ekran)

Sayfa tek dosyalık, statik bir HTML'dir (`cimem/index.html`); three.js içine gömülüdür, dış bağlantı gerektirmez ve kullanıcıdan veri toplamaz.

## Dijital Kalkan (`/dijital-kalkan`)

Çocuklar için yapay zekâ destekli dijital güvenlik uygulamasının tanıtım sitesi ve web veli paneli (TÜBİTAK 2204-A).

- Tanıtım, kullanım adımları, tanıtım videosu ve APK indirme bağlantısı
- İki telefonlu deneme: mesaj 7 risk alanında ve velinin eklediği kelimelerle tarayıcıda incelenir; hiçbir metin gönderilmez
- Web veli paneli (`/dijital-kalkan/panel/`): durum, uyarılar, Kelime Ekle; şifreli uyarılar tarayıcıda çözülür

## Minik Kodcular (`/minikkodcular`)

Okul öncesi çocuklar için okuma gerektirmeyen kodlama ve düşünme oyunları (her oyunda 30 seviye).

- Öğrenci girişi ve ilerleme kaydı, öğretmen modu (Supabase)
- Sürükle-bırak ve dokunarak oynanır; telefon, tablet ve bilgisayara uyumlu

## Amik Ovası — Taşkın Haritası (`/amik`)

Kurutulmuş Amik Gölü yatağında kış taşkınlarının radar uydu verileriyle haritalanması (2015–2026).

- Sorun, zaman çizelgesi, etkileşimli harita (Leaflet 1.9.4, `amik/lib/` içinde), yöntem ve kaynaklar
- Analiz çıktıları `amik/veri/` klasörüne konduğunda harita katmanları, sonuç kartları ve zaman serisi grafiği kendiliğinden görünür (bkz. `amik/veri/OKU.md`)
- Çerez kullanmaz, ziyaretçiden veri toplamaz; yalnızca altlık harita karoları dış sunuculardan yüklenir

### Yayın

GitHub Pages: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**.
Adresler: `https://projectmain1221-lab.github.io/Project/cimem/`, `https://projectmain1221-lab.github.io/Project/dijital-kalkan/`, `https://projectmain1221-lab.github.io/Project/minikkodcular/` ve `https://projectmain1221-lab.github.io/Project/amik/`
