-- F19-5 (plan ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.4, §3): AI Video Pro iş durumu, idempotent adımlar, sahne kodları, iade kaydı.
-- AUTOINCREMENT yok, sqlite_sequence'e yazılmaz. Uygulama: cd form-worker && npx wrangler d1 migrations apply corner-forms --remote

-- İş: is_id rastgele 32 onaltılık. usd = µUSD (yeniden deneme, zaman aşımı ve yarıda kalan akış dahil; sayaç tavanı geçince iş durur).
-- durum: yonetmen | sahne | tur | bitti | taslak | ariza. tur_no = son tamamlanan eleştiri turu (0 = henüz tur yok).
-- son_hash = son kabul edilen temas sayfasının SHA-256'sı. girdi = {istem,bicim,dil,sure_sn} JSON (ücretsiz deneme aynı istemle açılır).
-- deneme_hak: 0 yok, 1 kalite kapısı geçilmedi → 1 ücretsiz deneme hakkı, 2 kullanıldı. kaynak_is: ücretsiz denemenin kaynağı.
-- yazim: son başarılı tur yazımının istek başına rastgele işareti; sahne/yama yazımları yalnız bu istekte ana UPDATE uygulandıysa geçer.
-- iade: 0 yok, 1 iade (sunucu doğrulamalı arıza, ayda ≤2), 2 yönetim incelemesi (aylık sınır aşıldı). hata_say: geçici LLM arızası sayısı.
CREATE TABLE IF NOT EXISTS aivideo_pro_is (
  is_id TEXT PRIMARY KEY,
  kullanici INTEGER NOT NULL,
  durum TEXT NOT NULL DEFAULT 'yonetmen',
  tur_no INTEGER NOT NULL DEFAULT 0,
  usd INTEGER NOT NULL DEFAULT 0,
  son_hash TEXT,
  olusturma INTEGER NOT NULL,
  bitis INTEGER,
  girdi TEXT NOT NULL,
  tohum INTEGER NOT NULL,
  proje TEXT,
  ariza TEXT,
  hata_say INTEGER NOT NULL DEFAULT 0,
  iade INTEGER NOT NULL DEFAULT 0,
  deneme_hak INTEGER NOT NULL DEFAULT 0,
  kaynak_is TEXT,
  yazim TEXT
);
CREATE INDEX IF NOT EXISTS idx_aivideo_pro_is_kul ON aivideo_pro_is(kullanici, olusturma);

-- Sahne kodları (iş başına ≤ 24 satır). kod NULL + yedek 1 = kütüphane hazır sahnesine düşüldü. deneme = yazım sayısı (1 + en çok 2 yeniden yazım).
CREATE TABLE IF NOT EXISTS aivideo_pro_sahne (
  is_id TEXT NOT NULL,
  sahne TEXT NOT NULL,
  kod TEXT,
  deneme INTEGER NOT NULL DEFAULT 0,
  yedek INTEGER NOT NULL DEFAULT 0,
  guncelleme INTEGER NOT NULL,
  PRIMARY KEY (is_id, sahne)
);

-- Idempotent LLM adımı: (is_id, tur_no, adim). sonuc NULL = sürüyor (zaman sahiplik kilidi); dolu = kayıtlı sonuç, ikinci istek bunu alır.
CREATE TABLE IF NOT EXISTS aivideo_pro_adim (
  is_id TEXT NOT NULL,
  tur_no INTEGER NOT NULL,
  adim TEXT NOT NULL,
  sonuc TEXT,
  musd INTEGER NOT NULL DEFAULT 0,
  zaman INTEGER NOT NULL,
  PRIMARY KEY (is_id, tur_no, adim)
);

-- İade kaydı (ONAY #39): ay = TR takvim ayı (YYYY-MM). durum 1 iade, 2 inceleme.
CREATE TABLE IF NOT EXISTS aivideo_pro_iade (
  is_id TEXT PRIMARY KEY,
  kullanici INTEGER NOT NULL,
  ay TEXT NOT NULL,
  neden TEXT NOT NULL,
  durum INTEGER NOT NULL,
  zaman INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_aivideo_pro_iade_kul ON aivideo_pro_iade(kullanici, ay);

-- Günlük havuz rezervi: adım rezervleri (sahne/eleştiri) iş başı günlük adede ve tek açık iş kilidine sayılmaz.
ALTER TABLE aivideo_pro_rezerv ADD COLUMN adim INTEGER NOT NULL DEFAULT 0;
