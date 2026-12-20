-- K1 Kütüphane deposu (src/varlik.js): kullanıcıya ait kalıcı dosyalar (logo, görsel, video, PDF). Dosyanın kendisi R2'de
-- (bağlama VARLIK, kova smc-varlik); bu tablo yalnız üst veri ve sahiplik. Uçlar tablo yokken 503 not_ready döner.
-- Yalnız ekleme: AUTOINCREMENT yok, sqlite_sequence'e yazılmaz.
CREATE TABLE IF NOT EXISTS marka_varlik (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, site TEXT NOT NULL,
  tur TEXT NOT NULL,          -- logo | gorsel | video | pdf
  mime TEXT NOT NULL, boyut INTEGER NOT NULL, anahtar TEXT NOT NULL UNIQUE,
  kucuk TEXT,                 -- küçük resim nesne anahtarı (istemci üretir, webp/jpeg ≤64 KB)
  ad TEXT NOT NULL DEFAULT '', etiket TEXT NOT NULL DEFAULT '',  -- etiket: virgüllü, ≤200
  en INTEGER, boy INTEGER, sure REAL,
  durum TEXT NOT NULL DEFAULT 'yukleniyor',  -- yukleniyor | hazir
  created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS marka_varlik_kul ON marka_varlik(user_id, site, tur, id);
