-- F1 LLM token ölçümü (kullanıcıya görünmez): her faturalı LLM çağrısının token/önbellek/süre toplamı gün × kullanıcı × site ×
-- özellik × model kırılımında (src/llm-usage.js kaydet). 0035_chatbot_puan.sql'den sonra uygulanır (numara PR açılırken o anki
-- origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yayın sırası: bu göç → main'den wrangler deploy. Göçten önce yeni kod çökmez: kaydet "no such table" dahil her hatayı yutar
-- (kısa console.log), gen_daily ve üretim akışı etkilenmez; genCleanup ve hesap silme tablo yoksa adımı atlar.
-- 1) llm_usage: gün (Europe/Istanbul, generate.js genDay ile aynı) başına toplamlar. n = faturalı çağrı (başarılı + fail/refusal),
--    n_fail bunun alt kümesi; ortalama süre = ms / n. Toplam girdi = tok_in + cache_read + cache_w5m + cache_w1h.
--    busy/limit (faturasız) yazılmaz. Hesap silinince satırlar user_id = 0'a toplanarak taşınır; 13 aydan eskisi genCleanup'ta silinir.
-- 2) llm_price: model başına milyon token fiyatı (USD), gecerli_gun'den itibaren geçerli; updated_at = ms epoch. BOŞ başlar; fiyat yönetimden girilir.
-- 3) llm_ayar: anahtar/deger ayarları, updated_at = ms epoch (gunluk_usd_tavan = günlük toplam USD uyarı tavanı, varsayılan '10').
-- 4) llm_ayar_log: llm_price/llm_ayar değişikliklerinin izi (ts = ms epoch; id rowid takma adı, AUTOINCREMENT yok). 13 aydan eskisi genCleanup'ta silinir.
-- Yalnız yeni tablolar; var olan tablolara dokunulmaz, sqlite_sequence'e yazılmaz. Tek seferlik: wrangler uygulanan göçleri takip eder.
CREATE TABLE IF NOT EXISTS llm_usage (
  day TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  site TEXT NOT NULL DEFAULT '',
  feature TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,
  n_fail INTEGER NOT NULL DEFAULT 0,
  tok_in INTEGER NOT NULL DEFAULT 0,
  tok_out INTEGER NOT NULL DEFAULT 0,
  cache_read INTEGER NOT NULL DEFAULT 0,
  cache_w5m INTEGER NOT NULL DEFAULT 0,
  cache_w1h INTEGER NOT NULL DEFAULT 0,
  ms INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, user_id, site, feature, model)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS llm_usage_user_day ON llm_usage (user_id, day);

CREATE TABLE IF NOT EXISTS llm_price (
  model TEXT NOT NULL,
  gecerli_gun TEXT NOT NULL,
  in_per_m REAL NOT NULL,
  out_per_m REAL NOT NULL,
  cr_per_m REAL NOT NULL,
  cw5_per_m REAL NOT NULL,
  cw1h_per_m REAL NOT NULL,
  kaynak TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (model, gecerli_gun)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS llm_ayar (
  anahtar TEXT PRIMARY KEY,
  deger TEXT NOT NULL,
  updated_at INTEGER NOT NULL
) WITHOUT ROWID;
INSERT OR IGNORE INTO llm_ayar (anahtar, deger, updated_at) VALUES ('gunluk_usd_tavan', '10', CAST(strftime('%s', 'now') AS INTEGER) * 1000);

CREATE TABLE IF NOT EXISTS llm_ayar_log (
  id INTEGER PRIMARY KEY,
  ts INTEGER NOT NULL,
  admin_id INTEGER,
  alan TEXT NOT NULL,
  eski TEXT,
  yeni TEXT
);
CREATE INDEX IF NOT EXISTS llm_ayar_log_ts ON llm_ayar_log (ts);
