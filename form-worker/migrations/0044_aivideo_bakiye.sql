-- F18-8 Viral / Viral Pro paket bakiyesi (plan ~/smc-ai-video/F18-VIRAL-PLAN.md, karar 24–27).
-- 0042_aivideo_puan_ogren.sql'den sonra uygulanır. NOT: F18-2 (smc-f18-2) de 0043 kullanıyor (0043_aivideo_kaynak.sql); hangisi
-- önce birleşirse öteki PR açılırken o anki origin/main'e göre bir sonraki numaraya taşınmalı.
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Göçten önce yeni kod çökmez: bakiye okuması tablo yoksa 0 sayar, hak düşümü yalnız plana dahil hakka bakar, yönetimin
-- "Viral hakkı ver" ucu 503 not_ready döner; hesap silme tablo yoksa atlar.
-- YALNIZ EKLEME: bir yeni tablo + bir indeks; var olan tablolara dokunulmaz. sqlite_sequence'e yazılmaz (AUTOINCREMENT yok;
-- id düz INTEGER PRIMARY KEY). Tek seferlik: wrangler uygulanan göçleri takip eder.
--
-- Satır = bir paket (satın alma ya da elle verilen hak). tur: vr = Viral, vp = Viral Pro, av = (ileride) AI Video ek hakkı.
-- kaynak: odeme (ödeme akışı; odeme_ref ödeme kimliği, tekrar yazımı UNIQUE engeller) | elle (yönetim) | iade.
-- kalan: kullanılmamış hak (0 ≤ kalan ≤ adet). Düşüm önce plana dahil aylık hak, sonra en erken bitecek paketten (aivideo-viral-kota.js).
-- Zamanlar ms (Date.now()); son_kullanma = paketin kullanılamadığı ilk an (İstanbul'a göre son günün ertesi 00:00). Süresi geçmiş
-- satır silinmez, düşümde atlanır (kayıt/denetim için kalır).
CREATE TABLE IF NOT EXISTS aivideo_bakiye (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  tur TEXT NOT NULL CHECK (tur IN ('vr','vp','av')),
  adet INTEGER NOT NULL CHECK (adet >= 1),
  kalan INTEGER NOT NULL CHECK (kalan >= 0 AND kalan <= adet),
  kaynak TEXT NOT NULL CHECK (kaynak IN ('odeme','elle','iade')),
  odeme_ref TEXT UNIQUE,
  tutar INTEGER,                           -- kuruş/sent (KDV dahil); elle verilen hakta NULL
  para TEXT CHECK (para IS NULL OR para IN ('TRY','USD')),
  created_at INTEGER NOT NULL,
  son_kullanma INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS aivideo_bakiye_kullanici ON aivideo_bakiye (user_id, tur, son_kullanma);
