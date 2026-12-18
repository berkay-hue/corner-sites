-- F13-2 AI Video puandan öğrenme: temel veri (F13-2a; plan ~/smc-ai-video/F13-2-PLAN.md §4).
-- 0041_aivideo_puan.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Göçten önce yeni kod çökmez: puan yazımı ip_iz sütunu yoksa eski 16 sütunlu yazıma düşer (iz yazılmaz); bayraklar
-- (llm_ayar puan_*) okunamazsa kapalı sayılır; temizlik, hesap silme ve dışa aktarma tablo/sütun yoksa atlar.
-- YALNIZ EKLEME: bir sütun + beş yeni tablo; var olan satırlara ve sütunlara dokunulmaz. sqlite_sequence'e yazılmaz
-- (AUTOINCREMENT yok; aivideo_kural_aday.id düz INTEGER PRIMARY KEY). Tek seferlik: wrangler uygulanan göçleri takip eder.
--
-- Bayraklar (llm_ayar, varsayılan hepsi 0 = hiçbir otomatik yol puanları okumaz): puan_kutuphane / puan_ornek / puan_agirlik
-- 0 kapalı, 1 gölge, 2 yalnız yönetim, 3 herkes; puan_rapor 0/1; puan_kontrol_pay 0..50 (varsayılan 20, kontrol kolu yüzdesi).
-- Serbest not (aivideo_puan.not_metin) hiçbir yeni tabloya, örneğe ya da LLM istemine girmez; yalnız yönetim panelinde görünür.

-- Puan verenin IP öneki izi: IPv4 /24, IPv6 /48 → SHA-256(env.GEN_SALT + '|puan-ip-iz-v1|' + önek), ilk 12 hane (yeni secret yok).
-- Ham IP hiçbir yerde saklanmaz; 92 gün sonra saatlik cron NULL yapar. 0042 öncesi satırlarda NULL (eşiğe girmez).
ALTER TABLE aivideo_puan ADD COLUMN ip_iz TEXT;

-- Haftalık özet (F13-2b cron yazar; istek yolu yalnız okur). tur: kart | teknik | sekil_aile | kutuphane | kod.
CREATE TABLE IF NOT EXISTS aivideo_puan_ozet (
  tur TEXT NOT NULL CHECK (tur IN ('kart','teknik','sekil_aile','kutuphane','kod')),
  deger TEXT NOT NULL,                     -- birim değeri (kart kodu, teknik adı, aile adı, kütüphane/sahne kod id'si)
  aile TEXT NOT NULL DEFAULT '',           -- k3 | k5 | klip ('' = ailesiz birim)
  art INTEGER NOT NULL DEFAULT 0,          -- olumlu oy (tekilleştirilmiş)
  eks INTEGER NOT NULL DEFAULT 0,          -- olumsuz oy (tekilleştirilmiş)
  kaynak_art INTEGER NOT NULL DEFAULT 0,   -- olumlu bağımsız uygun kaynak sayısı
  kaynak_eks INTEGER NOT NULL DEFAULT 0,   -- olumsuz bağımsız uygun kaynak sayısı
  yon_art INTEGER NOT NULL DEFAULT 0,      -- yönetim olumlu (0/1)
  yon_eks INTEGER NOT NULL DEFAULT 0,      -- yönetim olumsuz (0/1)
  carpan REAL NOT NULL DEFAULT 1,          -- [0.7, 1.3]
  carpan_eski REAL NOT NULL DEFAULT 1,     -- önceki haftanın çarpanı (yumuşatma)
  onayli INTEGER NOT NULL DEFAULT 0,       -- 1 = yönetim yolu ya da çoklu yol onayı
  kara INTEGER NOT NULL DEFAULT 0,         -- 1 = kara liste (yönetim reddi)
  hafta TEXT NOT NULL,                     -- ISO hafta (2026-W51)
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tur, deger, aile)
) WITHOUT ROWID;

-- Örnek havuzu (en çok 24 aktif satır; F13-2b cron yazar). kod_kisa maskelenmiş, ≤1200 B; dizgi değişmezi içermez.
CREATE TABLE IF NOT EXISTS aivideo_puan_ornek (
  kod_id INTEGER PRIMARY KEY,              -- aivideo_sahne_kod.id
  aile TEXT NOT NULL,                      -- k3 | k5 | klip
  kart TEXT,
  sekil_aile TEXT,
  teknik TEXT,
  damga TEXT,                              -- SAHNE_YAR_SURUM damgası
  kabuk TEXT,                              -- k3 | k5
  kod_kisa TEXT NOT NULL,
  boyut INTEGER NOT NULL DEFAULT 0,        -- kod_kisa bayt
  kaynak TEXT,                             -- yonetim | coklu
  skor REAL NOT NULL DEFAULT 0,
  durum TEXT NOT NULL DEFAULT 'aktif' CHECK (durum IN ('aktif','gizli')),
  kullanim INTEGER NOT NULL DEFAULT 0,
  son_kullanim_at INTEGER,
  eklendi INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS aivideo_puan_ornek_durum ON aivideo_puan_ornek (durum, aile);

-- Örnekli üretim izi (90 gün saklama). kip golge = seçildi ama mesaja girmedi.
CREATE TABLE IF NOT EXISTS aivideo_ornek_iz (
  kod_id INTEGER PRIMARY KEY,              -- örnekle üretilen aivideo_sahne_kod.id
  user_id INTEGER NOT NULL,
  ornek_kod_id INTEGER NOT NULL,
  kip TEXT NOT NULL CHECK (kip IN ('golge','acik')),
  jaccard REAL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS aivideo_ornek_iz_user ON aivideo_ornek_iz (user_id, created_at);

-- Haftalık rapor JSON'u (bitmiş rapor ≤16 KB; ara adım kayıtları daha büyük olabilir). adim: cron turunun kaldığı yer
-- (1 kaynak+çeşitlilik, 2 oy paketi, 3 özet, 4 örnek, 5 rapor).
CREATE TABLE IF NOT EXISTS aivideo_puan_rapor (
  hafta TEXT PRIMARY KEY,
  veri TEXT,
  adim INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
) WITHOUT ROWID;

-- Kural adayları (yönetim onayı ister; metin tablodan gelir, LLM yazmaz).
CREATE TABLE IF NOT EXISTS aivideo_kural_aday (
  id INTEGER PRIMARY KEY,
  hafta TEXT NOT NULL,
  etiket TEXT NOT NULL,
  yon TEXT NOT NULL,                       -- art | eks
  hedef TEXT,
  aile TEXT,
  kanit TEXT,                              -- JSON sayılar (not_metin İÇERMEZ)
  oneri_kod TEXT,
  durum TEXT NOT NULL DEFAULT 'bekliyor' CHECK (durum IN ('bekliyor','onaylandi','reddedildi','yayinda')),
  yeni_surum TEXT,
  karar_user INTEGER,
  karar_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS aivideo_kural_aday_hafta ON aivideo_kural_aday (hafta, durum);

-- Temizlik dizini: ip_iz 92 gün NULL ve 365 gün silme taramaları created_at/updated_at üzerinden.
CREATE INDEX IF NOT EXISTS aivideo_puan_guncel ON aivideo_puan (updated_at);
