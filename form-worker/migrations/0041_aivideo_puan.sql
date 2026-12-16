-- F13-1 AI Video puanlama (src/aivideo-puan.js, POST /gen/aivideo mod puan/puanlar; yönetim özeti GET /app/admin/puan).
-- 0040_aivideo_turev.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Göçten önce yeni kod çökmez: puan ve puanlar 503 migration_pending döner (günlük sayaç harcanmaz), yönetim özeti 503
-- migration_pending; öteki AI Video uçları bu tabloyu okumaz. Hesap silme tablo yoksa atlar, export boş dizi döner.
-- Tek yeni tablo, var olan tablolara dokunulmaz. sqlite_sequence'e yazılmaz (WITHOUT ROWID, AUTOINCREMENT yok).
-- Tek seferlik: wrangler uygulanan göçleri takip eder.
--
-- F13-1 yalnız toplama + yönetim özetidir: puanları hiçbir otomatik yol (istem, kütüphane sıralaması) okumaz. Serbest not (not_metin)
-- hiçbir zaman LLM istemine girmez. F13-2 kuralı (Berkay 16.12): yönetim hesabının puanı asıl sinyal (yonetim = 1); öteki hesapların
-- puanı ancak birden çok bağımsız uygun hesap (uygun = 1) aynı yönde olunca sayılır.

-- Kullanıcı × proje × hedef × sahne başına tek puan; yeniden puanlamak satırı günceller (upsert), yildiz 0 satırı siler.
CREATE TABLE IF NOT EXISTS aivideo_puan (
  user_id INTEGER NOT NULL,
  proje_id TEXT NOT NULL,
  hedef TEXT NOT NULL CHECK (hedef IN ('istem','film','sahne')),
  sahne_i INTEGER NOT NULL DEFAULT -1,     -- sahne sırası (0..63); hedef istem/film ise -1
  yildiz INTEGER NOT NULL CHECK (yildiz BETWEEN 1 AND 5),  -- sahnede yalnız 1 ya da 5 (beğenmedim/beğendim; uç doğrular)
  etiketler TEXT,                          -- JSON dizi, ≤6 kod (src/aivideo-puan-etiket.js); boşsa '[]'
  not_metin TEXT,                          -- ≤280 kod noktası, kontrol karakteri temizlenmiş; yalnız istem/film; LLM'e GİRMEZ
  kip TEXT,                                -- aivideo_gorsel.kip (standart | yaratici)
  gorsel_dil TEXT,                         -- aivideo_gorsel.gorsel_dil (kart kodu)
  kod_id INTEGER,                          -- hedef sahne: aivideo_sahne_kod.id (varsa; yoksa NULL)
  surum TEXT,                              -- puan anındaki istem sürümleri JSON {ISTEM_SURUM, ISTEM_FIKIR_SURUM, YAR_SURUM, SAHNE_YAR_SURUM, GELISTIR_SURUM}
  yonetim INTEGER NOT NULL DEFAULT 0,      -- 1 = yönetim hesabı (user_perms admin)
  uygun INTEGER NOT NULL DEFAULT 0,        -- 1 = ücretli plan ya da ≥7 günlük hesap (aivideo-turev.js uygun)
  day TEXT NOT NULL,                       -- Europe/Istanbul günü (son yazım)
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, proje_id, hedef, sahne_i)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS aivideo_puan_yonetim ON aivideo_puan (yonetim, created_at);
CREATE INDEX IF NOT EXISTS aivideo_puan_gun ON aivideo_puan (day, user_id);
