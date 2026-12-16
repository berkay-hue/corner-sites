-- F11b AI Video: görsel dil çeşitliliği (yön kartı), Geliştir, Benzerini yap, Beğen (src/aivideo-gorsel-dil.js, src/aivideo-turev.js,
-- POST /gen/aivideo mod gelistir/benzer/begen/begeniler). 0039_aivideo_sahne.sql'den sonra uygulanır (numara PR açılırken o anki
-- origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Göçten önce yeni kod çökmez: F11b uçları (gelistir, benzer, begen, begeniler) 503 migration_pending döner; plan yolu bozulmaz
-- (aivideo_gorsel yazımı ve yeni sütun okumaları semaEksik ile sarılır, görsel dil yalnız istemci geçmişiyle seçilir; kodKaydet
-- kod_hash/gorsel_dil olmadan F11 INSERT'üne düşer; kütüphane sorgusu F11 biçimine düşer).
-- Dört yeni tablo + var olan F11 tablolarına dört sütun (ADD COLUMN; eski satırlar varsayılanı alır). sqlite_sequence'e yazılmaz.
-- Tek seferlik: wrangler uygulanan göçleri takip eder.

-- 1) Proje başına görsel dil ve imza: sunucu tarafı tekrar engeli ve sahiplik kanıtı.
--    Bayrak açık kullanıcının her planı (standart dahil), benzer ve gelistir 1 satır yazar.
CREATE TABLE IF NOT EXISTS aivideo_gorsel (
  user_id INTEGER NOT NULL,
  proje_id TEXT NOT NULL,
  gorsel_dil TEXT,                         -- kart kodu (2 harf); sunucu seçer, NULL yalnız şema/eski satırda
  kip TEXT NOT NULL CHECK (kip IN ('standart','yaratici')),
  tohum INTEGER,                           -- plan gövdesindeki tohum (tohumAl); gelistir çocuğu ebeveyninkini alır
  imza TEXT,                               -- IMZA_RE'den geçen son imza (begen ve benzer bunu okur)
  konu_iz TEXT,                            -- sha256(normalize(konu)) ilk 16 hane; metin saklanmaz
  ebeveyn_id TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, proje_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS aivideo_gorsel_son ON aivideo_gorsel (user_id, created_at);

-- 2) Türev işler (Geliştir / Benzerini yap): kredi, iade, idempotent yanıt
CREATE TABLE IF NOT EXISTS aivideo_turev (
  user_id INTEGER NOT NULL,
  proje_id TEXT NOT NULL,                  -- çocuk proje; SUNUCU türetir (2.2-0), istemci vermez
  ebeveyn_id TEXT NOT NULL,
  tur TEXT NOT NULL CHECK (tur IN ('gelistir','benzer')),
  day TEXT NOT NULL,
  vg INTEGER NOT NULL DEFAULT 0,
  iade INTEGER NOT NULL DEFAULT 0,
  durum TEXT NOT NULL DEFAULT 'bekliyor' CHECK (durum IN ('bekliyor','tamam','hata')),
  sahneler TEXT,                           -- gelistir: seçili sahne sıraları "1,3"
  istek_boy INTEGER,                       -- serbest metin SAKLANMAZ, yalnız uzunluğu
  sonuc TEXT,                              -- yanıt JSON'u (≤8 KB); aşarsa NULL
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, proje_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS aivideo_turev_ebeveyn ON aivideo_turev (user_id, ebeveyn_id);

-- 3) Beğeniler
CREATE TABLE IF NOT EXISTS aivideo_begeni (
  user_id INTEGER NOT NULL,
  proje_id TEXT NOT NULL,
  gorsel_dil TEXT,
  imza TEXT,
  tarz TEXT,
  teknikler TEXT,                          -- "par,dot" (≤3)
  kod_idler TEXT,                          -- JSON [kod_id] ≤6, yalnız bu kullanıcının durum='cizildi' kodları
  kutuphane_idler TEXT,                    -- JSON [kutuphane_id] ≤6 (4.4 eşlemesi); ranking sinyali buradan silinir
  sektor TEXT NOT NULL DEFAULT '',
  baslik TEXT,                             -- ≤80, kullanıcının kendi listesinde gösterim için
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, proje_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS aivideo_begeni_son ON aivideo_begeni (user_id, created_at);

-- 4) Kütüphane sıralama sinyali: kod başına TEKİL beğenen hesap (sayaç değil).
--    Yalnız uygun hesap yazar (4.4: ücretli plan ya da ≥7 günlük hesap).
CREATE TABLE IF NOT EXISTS aivideo_kutuphane_begenen (
  kutuphane_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  sektor TEXT NOT NULL DEFAULT '',
  ucretli INTEGER NOT NULL DEFAULT 0,      -- yönetim kırılımı için (ücretli / deneme-ücretsiz)
  created_at INTEGER NOT NULL,
  PRIMARY KEY (kutuphane_id, user_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS aivideo_kutuphane_begenen_sektor ON aivideo_kutuphane_begenen (sektor, kutuphane_id);
CREATE INDEX IF NOT EXISTS aivideo_kutuphane_begenen_user ON aivideo_kutuphane_begenen (user_id);

-- 5) Var olan F11 tablolarına sütun (ADD COLUMN; eski satırlar varsayılanı alır)
ALTER TABLE aivideo_yaratici ADD COLUMN tur TEXT NOT NULL DEFAULT 'plan';   -- plan | gelistir | benzer (iade tabanı/tavanı buna göre)
ALTER TABLE aivideo_sahne_kod ADD COLUMN gorsel_dil TEXT;
ALTER TABLE aivideo_sahne_kod ADD COLUMN kod_hash TEXT;                     -- sha256(kod) hex; 0039'da YOK (denetim bulgusu H3)
CREATE INDEX IF NOT EXISTS aivideo_sahne_kod_hash ON aivideo_sahne_kod (user_id, proje_id, kod_hash);
ALTER TABLE aivideo_kutuphane ADD COLUMN gorsel_dil TEXT;
