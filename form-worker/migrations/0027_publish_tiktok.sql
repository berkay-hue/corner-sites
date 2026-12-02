-- Yayın kuyruğunda TikTok (Content Posting API, Direct Post, FILE_UPLOAD; src/publish.js, src/publish-providers.js).
-- 0026_publish_media_type.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yeni kodla deploy'dan ÖNCE uygulanmalı (TikTok işi açmak için). Uygulanmadan da LinkedIn/Instagram çalışır: platform_opts
-- sütununa yalnız TikTok kodu dokunur; TikTok işi INSERT'i eski CHECK'e ve olmayan sütuna takılır (400/500, IG etkilenmez).
-- 1) publish_jobs.platform CHECK'ine 'tiktok' eklenir; gövde sınırı LinkedIn 3000, Instagram ve TikTok 2200 (DOĞRULANMALI:
--    TikTok post_info.title 2200 karakter). SQLite CHECK'i ALTER ile değiştiremez: tablo yeniden kurulur (0020 düzeni).
-- 2) platform_opts TEXT (JSON, boş olabilir): TikTok paylaşım ayarları (privacy_level, disable_comment, disable_duet,
--    disable_stitch, brand_organic_toggle, brand_content_toggle, is_aigc, duration_sec). privacy_level'ın varsayılanı yok;
--    ayarsız TikTok işi onaylanamaz (publish.js). LinkedIn/Instagram satırlarında NULL.
-- publish_events publish_jobs'a ON DELETE CASCADE ile bağlı: DROP TABLE publish_jobs (D1'de yabancı anahtarlar hep açık)
-- olayları da siler. Bu yüzden olaylar önce yedeklenir, tablo değiştikten sonra aynı kimliklerle geri yazılır.
-- publish_jobs ve publish_events AUTOINCREMENT değil (INTEGER PRIMARY KEY): sqlite_sequence'e yazılmaz ve gerekmez.
-- Tek seferlik: wrangler uygulanan migration'ları takip eder, elle ikinci kez çalıştırmayın.
PRAGMA defer_foreign_keys = true;

CREATE TABLE publish_events_yedek AS SELECT id, job_id, at, actor, from_state, to_state, note FROM publish_events;

CREATE TABLE publish_jobs_new (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  site TEXT NOT NULL,
  account_id INTEGER NOT NULL REFERENCES social_accounts(id) ON DELETE CASCADE,
  account_external_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('linkedin', 'instagram', 'tiktok')),
  body TEXT NOT NULL CHECK (length(body) <= CASE platform WHEN 'linkedin' THEN 3000 ELSE 2200 END),
  media_url TEXT,
  body_hash TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'taslak' CHECK (state IN ('taslak', 'onay_bekliyor', 'planlandi', 'yayinlaniyor',
    'yayinlandi', 'basarisiz', 'kontrol', 'iptal')),
  run_at TEXT,
  approved_by INTEGER REFERENCES users(id),
  approved_at TEXT,
  approved_hash TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_try_at TEXT,
  lease_until TEXT,
  idem_key TEXT UNIQUE,
  rid TEXT UNIQUE,
  remote_id TEXT,
  container_id TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  platform_opts TEXT
);

INSERT INTO publish_jobs_new (id, user_id, site, account_id, account_external_id, platform, body, media_url, body_hash, state,
    run_at, approved_by, approved_at, approved_hash, attempts, next_try_at, lease_until, idem_key, rid, remote_id, container_id,
    last_error, created_at, updated_at, media_type, platform_opts)
  SELECT id, user_id, site, account_id, account_external_id, platform, body, media_url, body_hash, state,
    run_at, approved_by, approved_at, approved_hash, attempts, next_try_at, lease_until, idem_key, rid, remote_id, container_id,
    last_error, created_at, updated_at, media_type, NULL FROM publish_jobs;

DROP TABLE publish_jobs;
ALTER TABLE publish_jobs_new RENAME TO publish_jobs;

CREATE INDEX IF NOT EXISTS publish_due ON publish_jobs (state, next_try_at);
CREATE INDEX IF NOT EXISTS publish_user ON publish_jobs (user_id, id);

-- Olaylar geri yazılır (DROP'taki CASCADE silmişti); zaten duran satır varsa atlanır
INSERT OR IGNORE INTO publish_events (id, job_id, at, actor, from_state, to_state, note)
  SELECT id, job_id, at, actor, from_state, to_state, note FROM publish_events_yedek WHERE job_id IN (SELECT id FROM publish_jobs);
DROP TABLE publish_events_yedek;
