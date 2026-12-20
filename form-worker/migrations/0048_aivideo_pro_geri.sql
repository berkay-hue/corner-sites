-- F19-8 (Viral Pro sonuç ekranı): taslak nedeni + kullanıcı geri bildirimi. AUTOINCREMENT yok, sqlite_sequence'e yazılmaz.
-- Uygulama: cd form-worker && npx wrangler d1 migrations apply corner-forms --remote

-- taslak_neden: iş taslakta kapandıysa neden: 'tavan' (iş başı bütçe tavanı) | 'tur' (tur sınırı) | 'esik' (eşik altı / iyileşme durdu)
-- | 'denetim' (yönetmen projesi denetimden geçmedi). NULL = taslak değil ya da 0048 öncesi iş (istemci genel metni gösterir).
ALTER TABLE aivideo_pro_is ADD COLUMN taslak_neden TEXT;

-- Kullanıcı geri bildirimi (iş başına tek satır; yeniden gönderim günceller). puan 1–5 ya da NULL; notu ≤ 500 kod noktası ya da NULL.
-- llm_usage'e yazılmaz; yalnız ürün kalitesi için okunur.
CREATE TABLE IF NOT EXISTS aivideo_pro_geri (
  is_id TEXT PRIMARY KEY,
  kullanici INTEGER NOT NULL,
  puan INTEGER,
  notu TEXT,
  zaman INTEGER NOT NULL,
  guncelleme INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_aivideo_pro_geri_kul ON aivideo_pro_geri(kullanici, zaman);
