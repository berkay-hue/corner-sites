-- E4 Editör: sürüm geçmişi (editor_surum) + AI geri bildirimi (editor_geri). Var olan tablolara dokunmaz; AUTOINCREMENT yok.
-- editor_surum: her başarılı PUT /app/editor/:id, ESKİ belgeyi (json, surum, o sürümün kaydedildiği an = eski updated_at) aynı D1
--   batch'inde buraya yazar (son satır 60 sn'den yeniyse yazmaz: otomatik kayıtta dakikada en çok bir anlık görüntü) ve projenin en yeni
--   10 satırı dışındakileri siler (editor.js yaz). Proje JSON'una gömülmez.
--   Proje silinince (POST /app/editor/:id/sil) geçmişi ve geri bildirimi aynı batch'te silinir; hesap silme + dışa aktarma platform.js'te.
--   boyut: json'un UTF-8 bayt sayısı. Okuma: GET /app/editor/:id/gecmis (json'suz liste), POST /app/editor/:id/gecmis { surum } (tek sürüm).
-- editor_geri: AI kurgu / AI düzelt sonucu için beğendim/beğenmedim (puan 1|-1) + isteğe bağlı not (≤ 500 karakter, editor-gecmis.js denetler).
--   istem_surum: o kipin istem sürümü (editor-ai.js EDITOR_AI_ISTEM_SURUM). Kullanıcı + proje + gün başı en çok 20 satır.
--   aivideo_puan (hedef CHECK istem/film/sahne, 1–5 yıldız, hedef başı tek satır upsert) ve aivideo_pro_geri (iş başı tek satır,
--   1–5) şemaya uymadığından ayrı tablo.
CREATE TABLE IF NOT EXISTS editor_surum (
  id INTEGER PRIMARY KEY,
  proje_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  surum INTEGER NOT NULL,
  json TEXT NOT NULL,
  boyut INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS editor_surum_proje_surum ON editor_surum (proje_id, surum);
CREATE INDEX IF NOT EXISTS editor_surum_user ON editor_surum (user_id);

CREATE TABLE IF NOT EXISTS editor_geri (
  id INTEGER PRIMARY KEY,
  proje_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  kip TEXT NOT NULL CHECK (kip IN ('kurgu', 'revize')),
  puan INTEGER NOT NULL CHECK (puan IN (-1, 1)),
  notu TEXT NOT NULL DEFAULT '',
  istem_surum INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS editor_geri_user_proje_gun ON editor_geri (user_id, proje_id, created_at);
