-- app.socialmediacorner.co chatbot "Gelen" kutusu: panelden insan cevabı, konuşma durumu, cevap bekleyen filtresi
-- (src/chatbot.js botKonusmaCevap/botKonusmaDurum/botWYeni). 0033_publish_youtube.sql'den sonra uygulanır
-- (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yayın sırası: bu göç → main'den wrangler deploy → app sitesi (panel + w/sohbet.js). Göçten önce yeni kod çökmez:
-- cevap ucu 503 not_ready döner (rol CHECK'i 'insan'ı reddeder), durum ucu 503, liste/ayrıntı yeni sütunları
-- yoksa varsayılanla (durum 'acik', son_rol null) gösterir, widget yoklaması boş liste döner.
-- 1) bot_messages.rol CHECK'ine 'insan' (panelden sahibin yazdığı cevap), kaynak CHECK'ine 'devralindi' (ekip ilk cevabıyla
--    konuşmayı devraldı; ziyaretçinin "insanla konuş" isteği olan devir_acildi'den ayrı, devir istatistiğine sayılmaz) eklenir. SQLite CHECK'i ALTER ile
--    değiştiremez: tablo yeniden kurulur (aynı sütunlar, aynı kimlikler, aynı FK ON DELETE CASCADE, aynı 4 indeks).
--    bot_messages'a başka tablo bağlı değil, tetikleyici yok. AUTOINCREMENT sayacını SQLite kendisi yürütür
--    (INSERT yeni tablonun sayacını en büyük kimliğe çeker, RENAME adını taşır, DROP eskisini siler);
--    sqlite_sequence'e elle yazılmaz.
-- 2) bot_conversations.durum ('acik' | 'cozuldu'; varsayılan 'acik'): sahip konuşmayı çözüldü işaretler; ziyaretçi
--    yeniden yazınca kod 'acik'e döndürür.
-- 3) bot_conversations.son_rol (son kullanıcı/bot/insan mesajının rolü; sistem mesajları sayılmaz): "Cevap bekleyen"
--    filtresi tek indeksli sorguyla çalışsın diye. Var olan konuşmalar son mesajlarından doldurulur.
-- 4) 7 günden eski (son hareketi) konuşmalar 'cozuldu' başlar: eski devir/cevapsız konuşmalar ilk gün "Cevap bekleyen"i
--    doldurmasın. Veri değişmez; ziyaretçi yeniden yazınca kod 'acik'e döndürür, sahip panelden açabilir.
-- Yalnız ekleme ve aynı veriyle yeniden kurma; veri silinmez. Tek seferlik: wrangler uygulanan göçleri takip eder.
PRAGMA defer_foreign_keys = true;

CREATE TABLE bot_messages_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  konusma_id INTEGER NOT NULL REFERENCES bot_conversations(id) ON DELETE CASCADE,
  bot_id INTEGER NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('kullanici', 'bot', 'sistem', 'insan')),
  metin TEXT NOT NULL,
  kaynak TEXT CHECK (kaynak IS NULL OR kaynak IN ('eslesmedi', 'hazir', 'ai', 'geri', 'kota', 'devir', 'lead', 'karsilama', 'menu',
                                                  'devir_acildi', 'devir_kapandi', 'lead_alindi', 'devralindi')),
  niyet TEXT,
  puan REAL,
  butonlar TEXT,
  dis_mid TEXT,
  hata TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO bot_messages_new (id, konusma_id, bot_id, rol, metin, kaynak, niyet, puan, butonlar, dis_mid, hata, created_at)
  SELECT id, konusma_id, bot_id, rol, metin, kaynak, niyet, puan, butonlar, dis_mid, hata, created_at FROM bot_messages;

DROP TABLE bot_messages;
ALTER TABLE bot_messages_new RENAME TO bot_messages;

CREATE INDEX IF NOT EXISTS bot_msg_konusma ON bot_messages (konusma_id, id);
CREATE INDEX IF NOT EXISTS bot_msg_istat ON bot_messages (bot_id, created_at);
CREATE INDEX IF NOT EXISTS bot_msg_eski ON bot_messages (created_at);
CREATE UNIQUE INDEX IF NOT EXISTS bot_msg_mid ON bot_messages (dis_mid) WHERE dis_mid IS NOT NULL;

ALTER TABLE bot_conversations ADD COLUMN durum TEXT NOT NULL DEFAULT 'acik' CHECK (durum IN ('acik', 'cozuldu'));
ALTER TABLE bot_conversations ADD COLUMN son_rol TEXT CHECK (son_rol IS NULL OR son_rol IN ('kullanici', 'bot', 'insan'));

UPDATE bot_conversations SET son_rol = (
  SELECT m.rol FROM bot_messages m WHERE m.konusma_id = bot_conversations.id AND m.rol != 'sistem' ORDER BY m.id DESC LIMIT 1
);

UPDATE bot_conversations SET durum = 'cozuldu' WHERE updated_at < datetime('now', '-7 days');
