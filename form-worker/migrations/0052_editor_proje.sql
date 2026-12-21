-- E1a Editör projeleri (editor.js GET/POST /app/editor, GET/PUT /app/editor/:id, POST /app/editor/:id/sil).
-- json: proje belgesi ({surum:1, oran, klipler:[{kaynak:"varlik:<id>", bas, bit, …}]}), UTF-8 en çok 64 KB (editor.js denetler).
-- surum: iyimser kilit; her başarılı PUT bir artırır, uyuşmayan surum 409. Kullanıcı başı en çok 50 proje (editor.js).
-- AUTOINCREMENT yok (marka_varlik gibi). Hesap silme + dışa aktarma platform.js'te.
CREATE TABLE IF NOT EXISTS editor_proje (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  site TEXT NOT NULL,
  ad TEXT NOT NULL,
  json TEXT NOT NULL,
  surum INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS editor_proje_user_site_updated ON editor_proje (user_id, site, updated_at);
