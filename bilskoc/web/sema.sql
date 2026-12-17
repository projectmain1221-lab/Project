-- Bilskoç hesap tablosu (Cloudflare D1, veritabanı adı: bilskoc)
-- Bir satır = bir aile (veli hesabı). Çocuk aynı kullanıcı adı + PIN ile girer.
-- yonetici = 1 olan hesap yöneticidir: herkesin şifresini değiştirir, hesabına girer, ilerlemesini düzenler.
-- Cloudflare panelinden: Storage & Databases → D1 → bilskoc → kullanicilar → yonetici sütunu.
CREATE TABLE IF NOT EXISTS kullanicilar (
  kullanici_adi TEXT PRIMARY KEY,          -- küçük harfle, girişte büyük/küçük harf fark etmez
  gorunen_ad    TEXT,                      -- kayıtta yazıldığı hâli
  yonetici      INTEGER NOT NULL DEFAULT 0,
  sifre_tuz     TEXT NOT NULL,             -- şifre düz metin saklanmaz: PBKDF2-SHA256 özeti
  sifre_ozet    TEXT NOT NULL,
  pin_tuz       TEXT,                      -- çocuk girişi PIN'i (özet)
  pin_ozet      TEXT,
  olusturma     TEXT NOT NULL,
  son_giris     TEXT
);

-- Çocuğun ilerlemesi (uygulamadaki bütün kayıt, JSON) — D1 anında tutarlı olduğu için burada
CREATE TABLE IF NOT EXISTS ilerlemeler (
  kullanici_adi TEXT PRIMARY KEY,
  veri          TEXT NOT NULL,
  guncelleme    INTEGER NOT NULL
);

-- Velinin uzaktan değiştirdiği ayarlar: { ayar: {ad, sinavTarihi, alanlar, ses, otomatikOku}, zaman, sifirlama }
CREATE TABLE IF NOT EXISTS veli_ayarlari (
  kullanici_adi TEXT PRIMARY KEY,
  ayar          TEXT NOT NULL
);
