-- F18-14 Viral ödeme (21 Ara 2026): panelden iyzico ile Viral / Viral Pro paket (tek seferlik) + aylık Viral ek paketi (abonelik).
-- 1) abonelik.tur: 'plan' (Basic/Pro ana plan, mevcut satırlar) | 'viral' (aylık Viral ek paketi; users.plan'a dokunmaz,
--    her başarılı dönemde aivideo_bakiye'ye 5 vr yazılır, son_kullanma = dönem bitişi).
-- 2) paket_siparis: tek seferlik paket siparişleri (iyzico Checkout Form, paymentGroup PRODUCT). Ödenince aivideo_bakiye satırı
--    (kaynak 'odeme', odeme_ref "pk:<paymentId>") aynı batch'te yazılır. token yalnız sha256 (token_hash); ödeme sonrası da tutulur (ikinci dönüş "tamam" görür), yeniden kullanımı durum='bekliyor' koşulu engeller.
--    Fiyat kodda (plans.js PAKET_KATALOG); tutar kuruş/cent. Hesap silmede satır kalır (muhasebe; user_id artık eşleşmez).
--    iyz_odeme_ref + odenen (iyzico'nun bildirdiği ödenen tutar, kuruş/cent): ödeme bu siparişe ait olduğu doğrulanınca 'hata' ya da
--    fraud incelemesindeki 'bekliyor' satıra da yazılır; izli satır cron'da silinmez (iade takibi), 30 güne kadar yoklanır.
-- Uygula (form-worker/ klasöründen): npx wrangler d1 migrations apply corner-forms --remote — DEPLOY'DAN ÖNCE. Eski kod yeni
-- sütunla sorunsuz çalışır (DEFAULT 'plan'; paket_siparis'i okumaz). Yeni kod göçsüz çalışırsa abonelik sorguları
-- 'no such column' ile kapalı/boş sayılır (odeme.js noTable), ödeme uçları 503 döner.
-- YALNIZ EKLEME: bir sütun + bir tablo + dört indeks; AUTOINCREMENT yok, sqlite_sequence'e yazılmaz.
ALTER TABLE abonelik ADD COLUMN tur TEXT NOT NULL DEFAULT 'plan' CHECK (tur IN ('plan', 'viral'));
CREATE INDEX IF NOT EXISTS idx_abonelik_user_tur ON abonelik (user_id, tur, durum);

CREATE TABLE IF NOT EXISTS paket_siparis (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  paket TEXT NOT NULL CHECK (paket IN ('vr_tekli', 'vr_besli', 'vp_tekli', 'vp_uclu', 'vr_test')),
  tur TEXT NOT NULL CHECK (tur IN ('vr', 'vp')),
  adet INTEGER NOT NULL CHECK (adet >= 1),
  tutar INTEGER NOT NULL CHECK (tutar > 0),
  para TEXT NOT NULL CHECK (para IN ('TRY', 'USD')),
  durum TEXT NOT NULL DEFAULT 'bekliyor' CHECK (durum IN ('bekliyor', 'odendi', 'hata', 'iade')),
  token_hash TEXT,
  conv_id TEXT NOT NULL UNIQUE,
  iyz_odeme_ref TEXT UNIQUE,
  odenen INTEGER CHECK (odenen IS NULL OR odenen >= 0),
  test INTEGER NOT NULL DEFAULT 0 CHECK (test IN (0, 1)),
  hata_kod TEXT,
  fatura_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_paket_siparis_token ON paket_siparis (token_hash);
CREATE INDEX IF NOT EXISTS idx_paket_siparis_user ON paket_siparis (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_paket_siparis_durum ON paket_siparis (durum, created_at);
