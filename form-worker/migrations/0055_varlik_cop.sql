-- Kütüphane çöp kutusu (src/varlik.js): POST /app/varlik/:id/sil artık satırı silmez, silindi_at'i doldurur (UTC
-- 'YYYY-MM-DD HH:MM:SS'); R2 nesnesi ve marka_kit başvurusu kalır, geri alma (POST …/geri) silindi_at'i NULL yapar.
-- NULL = canlı dosya. Liste, kota, imzalı /v/ okuma ve üretim/editör/yayın çözümleyicileri yalnız silindi_at IS NULL satırları görür.
-- Çöpteki satırlar kotaya sayılmaz; 30 gün sonra saatlik temizlik (varlikCleanup) nesneyi + küçük resmi + satırı siler, kiti NULL'lar.
-- Eklemeli: eski kod sütunu okumaz (davranışı aynı). Sıra: önce bu göç, sonra deploy (göçsüz deploy'da kütüphane uçları 503 not_ready).
ALTER TABLE marka_varlik ADD COLUMN silindi_at TEXT;
CREATE INDEX IF NOT EXISTS marka_varlik_cop ON marka_varlik (user_id, silindi_at);
