-- F11 AI Video "Yaratıcı" kip + sahne kodu kütüphanesi (src/aivideo-sahne.js, POST /gen/aivideo mod sahne/sahne_sonuc,
-- GET /app/admin/sahne, POST /app/admin/sahne-karar). 0038_publish_kaynak.sql'den sonra uygulanır (numara PR açılırken o anki
-- origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Göçten önce yeni kod çökmez: yaratıcı plan ve sahne uçları 503 migration_pending döner, standart plan etkilenmez;
-- yönetim Sahne kütüphanesi 503 döner; hesap silme tablo yoksa adımı atlar.
-- 1) aivideo_yaratici: kullanıcı+proje+gün başına yaratıcı plan kaydı (düşülen vg, özel sahne sayısı, sonuç sayaçları, iade
--    işareti, tohumla seçilen teknik ataması JSON). created_at = ms epoch.
-- 2) aivideo_sahne_kod: üretilen/kütüphaneden verilen sahne kodu (en çok 12 KB). Müşteri metni içermez (kod yalnız y.veri okur);
--    denetimden geçemeyen kod yazılmaz.
-- 3) aivideo_kutuphane: başarıyla çizilmiş ve metin içermeyen kodlardan aday havuzu; yalnız yönetici 'onayli' yapınca başkalarına
--    verilir. kod_hash = sha256(kod) tekil.
-- 4) aivideo_kutuphane_kullanim: kim hangi kütüphane kodunu ne zaman aldı (aynı kullanıcıya tekrar verilmesin).
-- Yalnız yeni tablolar; var olan tablolara dokunulmaz, sqlite_sequence'e yazılmaz. Tek seferlik: wrangler uygulanan göçleri takip eder.
CREATE TABLE IF NOT EXISTS aivideo_yaratici (
  user_id INTEGER NOT NULL,
  proje_id TEXT NOT NULL,
  day TEXT NOT NULL,
  vg INTEGER NOT NULL,
  ozel_plan INTEGER NOT NULL,
  ozel_ok INTEGER NOT NULL DEFAULT 0,
  ozel_hata INTEGER NOT NULL DEFAULT 0,
  iade INTEGER NOT NULL DEFAULT 0,
  atama TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, proje_id, day)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS aivideo_sahne_kod (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  proje_id TEXT NOT NULL,
  sahne_i INTEGER NOT NULL,
  teknik TEXT NOT NULL,
  kaynak TEXT NOT NULL CHECK (kaynak IN ('llm','kutuphane')),
  kutuphane_id INTEGER,
  istem_surum TEXT,
  model TEXT,
  kod TEXT NOT NULL,
  boyut INTEGER NOT NULL,
  aday INTEGER NOT NULL DEFAULT 0,
  durum TEXT NOT NULL DEFAULT 'uretildi' CHECK (durum IN ('uretildi','cizildi','hata')),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS aivideo_sahne_kod_user ON aivideo_sahne_kod (user_id, created_at);
CREATE INDEX IF NOT EXISTS aivideo_sahne_kod_proje ON aivideo_sahne_kod (proje_id);
CREATE INDEX IF NOT EXISTS aivideo_sahne_kod_kutuphane ON aivideo_sahne_kod (kutuphane_id, durum) WHERE kutuphane_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS aivideo_kutuphane (
  id INTEGER PRIMARY KEY,
  kod TEXT NOT NULL,
  kod_hash TEXT NOT NULL UNIQUE,
  teknik TEXT NOT NULL,
  oran TEXT,
  durum TEXT NOT NULL DEFAULT 'aday' CHECK (durum IN ('aday','onayli','gizli')),
  kullanim INTEGER NOT NULL DEFAULT 0,
  cizim_ok INTEGER NOT NULL DEFAULT 0,
  cizim_hata INTEGER NOT NULL DEFAULT 0,
  kaynak_kod_id INTEGER,
  kaynak_user_id INTEGER,
  created_at INTEGER NOT NULL,
  karar_at INTEGER,
  karar_admin INTEGER
);
CREATE INDEX IF NOT EXISTS aivideo_kutuphane_durum ON aivideo_kutuphane (durum, teknik);

CREATE TABLE IF NOT EXISTS aivideo_kutuphane_kullanim (
  user_id INTEGER NOT NULL,
  kutuphane_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, kutuphane_id, created_at)
) WITHOUT ROWID;
