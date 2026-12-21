-- K4 Marka kiti (varlik.js GET/PUT /app/marka-kit, POST /app/marka-kit/sil): kullanıcı + site başına tek satır.
-- logo_id / logo_koyu_id marka_varlik.id'ye işaret eder (yabancı anahtar yok: D1'de varlık silinince varlik.js sil() iki alanı
-- NULL yapar, GET ayrıca sahip + hazır + logo/görsel olmayan id'yi null döner). renkler JSON dizi ("#RRGGBB", 0 ya da 2–5).
-- font_baslik / font_govde: "sans" | "serif" (stüdyo motorunun yazı tipi listesi) ya da NULL.
-- brand_voice'a sütun eklenmedi: brand_voice uçları değişmeden kalır. Hesap silme + dışa aktarma platform.js'te.
CREATE TABLE IF NOT EXISTS marka_kit (
  user_id INTEGER NOT NULL,
  site TEXT NOT NULL,
  logo_id INTEGER,
  logo_koyu_id INTEGER,
  renkler TEXT NOT NULL DEFAULT '[]',
  font_baslik TEXT,
  font_govde TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, site)
);
