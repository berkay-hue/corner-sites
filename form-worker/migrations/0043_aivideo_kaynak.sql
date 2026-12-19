-- F18-2 AI Video "Posttan videoya": kaynak anlık kopyası (plan ~/smc-ai-video/F18-VIRAL-PLAN.md §2B).
-- 0042_aivideo_puan_ogren.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Göçten önce yeni kod çökmez: /gen/aivideo mod "posttan" tablo yoksa 503 migration_pending döner; temizlik, hesap silme
-- ve dışa aktarma tablo yoksa atlar. Bayrak AIVIDEO_F18.posttan kapalıyken uç 404 (yönetim hariç).
-- YALNIZ EKLEME: bir yeni tablo + bir indeks; var olan satırlara ve sütunlara dokunulmaz. sqlite_sequence'e yazılmaz
-- (AUTOINCREMENT yok; id düz INTEGER PRIMARY KEY). Tek seferlik: wrangler uygulanan göçleri takip eder.
--
-- "Videoya çevir" taslağı (d:, 3 gün) ya da yayın işini (j:) buraya kopyalar; istemci URL'yi k:<id>'ye çevirir, böylece
-- taslak silinse de kaynak 30 gün açılır. Saatlik cron 30 günden eski satırları siler. Her okuma id + user_id ile.
CREATE TABLE IF NOT EXISTS aivideo_kaynak (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  tur TEXT NOT NULL CHECK (tur IN ('d','j')),   -- d = drafts.id, j = publish_jobs.id
  kaynak_id INTEGER NOT NULL,
  platform TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  meta TEXT,                                    -- JSON: taslak meta (kind/tone/lang) ya da iş medyası (media_url/media_type)
  created_at INTEGER NOT NULL,                  -- ms
  UNIQUE (user_id, tur, kaynak_id)
);
CREATE INDEX IF NOT EXISTS aivideo_kaynak_created ON aivideo_kaynak (created_at);
