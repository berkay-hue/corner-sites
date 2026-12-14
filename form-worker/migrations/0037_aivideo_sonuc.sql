-- F3 AI Video (src/aivideo.js POST /gen/aivideo). 0036_llm_usage.sql'den sonra uygulanır (numara PR açılırken o anki
-- origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Göçten önce yeni kod çökmez: plan önbelleği atlanır (her istek modele gider), revize 503 migration_pending döner;
-- genCleanup ve hesap silme tablo yoksa adımı atlar.
-- 1) aivideo_sonuc: temizlenmiş plan/revize sonucu (JSON) 24 saat; aynı (kullanıcı, proje, istem özeti) yeniden gelirse model
--    çağrılmaz, hak düşmez. istem_hash = sha256(istem sürümü | mod | model | doğrulanmış girdi). created_at = ms epoch;
--    1 günden eskisi saatlik genCleanup'ta silinir. Brif metni saklanmaz, yalnız üretilen film/sahneler.
-- 2) aivideo_proje: proje başına revize sayacı (en çok 12); updated_at = ms epoch, 30 gün değişmeyen satır genCleanup'ta silinir.
-- Yalnız yeni tablolar; var olan tablolara dokunulmaz, sqlite_sequence'e yazılmaz. Tek seferlik: wrangler uygulanan göçleri takip eder.
CREATE TABLE IF NOT EXISTS aivideo_sonuc (
  user_id INTEGER NOT NULL,
  proje_id TEXT NOT NULL,
  istem_hash TEXT NOT NULL,
  mod TEXT NOT NULL CHECK (mod IN ('plan','revize')),
  sonuc TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, proje_id, istem_hash)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS aivideo_sonuc_created ON aivideo_sonuc (created_at);

CREATE TABLE IF NOT EXISTS aivideo_proje (
  user_id INTEGER NOT NULL,
  proje_id TEXT NOT NULL,
  revize INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, proje_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS aivideo_proje_updated ON aivideo_proje (updated_at);
