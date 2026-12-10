-- app.socialmediacorner.co iyzico aboneliği (src/odeme.js; uçlar /odeme/*, saatlik cron odemeCron). Faz 1: wrangler.toml
-- ODEME_ENABLED = "0" iken uçlar 503 odeme_kapali döner; tablo boş kalır. Secret'lar: IYZICO_API_KEY, IYZICO_SECRET,
-- IYZICO_MERCHANT_ID, IYZICO_PLANLAR (scripts/iyzico-kurulum.mjs yazar).
-- 0030_radar_takip.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yayın sırası: PR merge → main'den wrangler deploy → bu göç (--remote) → (iyzico hazırsa) secret'lar + ODEME_ENABLED = "1" + deploy.
-- Göçten önce yeni kod: /odeme/* uçları tablo yoksa 503 odeme_kapali (bayrak açık olsa bile), /auth/me abonelik alanı yok,
-- saatlik odemeCron sessizce atlar, hesap silme ve yönetimde plan değişikliği eskisi gibi. Yalnız ekleme: mevcut satırlar korunur.
-- sqlite_sequence'e elle yazılmaz.
--
-- abonelik: kullanıcı başına GEÇMİŞ (user_id UNIQUE değil; iptal/bitti satırları mali kayıt olarak kalır, hesap silmede de silinmez).
--   plan basic|pro, donem aylik|yillik, para TRY|USD, durum bekliyor|aktif|odenmedi|iptal|bitti.
--   iyz_abonelik_ref: iyzico subscriptionReferenceCode (ödeme dönüşünde yazılır; bekleyen satırda NULL, UNIQUE yalnız NULL olmayanlarda).
--   token_hash: checkout form token'ının SHA-256 hex'i (dönüşte bekleyen satırla eşleşme; 3 saat).
--   fatura_json: {ad, soyad, eposta, gsm, tckn, vkn, firma, vergi_dairesi, adres, sehir, ulke, dil} (e-Arşiv fatura elle kesilir).
--   donem_bitis / iptal_zaman / created_at / updated_at: SQLite datetime metni (UTC, 'YYYY-MM-DD HH:MM:SS').
CREATE TABLE IF NOT EXISTS abonelik (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  plan TEXT NOT NULL,
  donem TEXT NOT NULL,
  para TEXT NOT NULL DEFAULT 'TRY',
  durum TEXT NOT NULL DEFAULT 'bekliyor',
  iyz_abonelik_ref TEXT UNIQUE,
  iyz_musteri_ref TEXT,
  iyz_plan_ref TEXT,
  token_hash TEXT,
  fatura_json TEXT NOT NULL DEFAULT '{}',
  donem_bitis TEXT,
  iptal_zaman TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS abonelik_user ON abonelik(user_id);
CREATE INDEX IF NOT EXISTS abonelik_durum ON abonelik(durum);
CREATE INDEX IF NOT EXISTS abonelik_token ON abonelik(token_hash);

-- odeme_olay: iyzico webhook idempotency (aynı olay tekrar gelirse INSERT OR IGNORE değişiklik yapmaz → yok sayılır).
CREATE TABLE IF NOT EXISTS odeme_olay (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tur TEXT NOT NULL,
  abonelik_ref TEXT NOT NULL,
  order_ref TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tur, abonelik_ref, order_ref)
);
