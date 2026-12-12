-- app.socialmediacorner.co site sohbet widget'ı: ziyaretçi X'e basınca açılan "Sohbet kayıtlı kalsın mı?" ekranında sohbeti
-- 1–5 yıldızla puanlar (src/chatbot.js botWPuan, POST /bot/w/:key/puan). 0034_chatbot_gelen.sql'den sonra uygulanır
-- (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yayın sırası: bu göç → main'den wrangler deploy → app sitesi (panel + w/sohbet.js). Göçten önce yeni kod çökmez:
-- puan ucu 503 not_ready döner (widget seçimi sessizce geri alır), liste/ayrıntı puan'ı null gösterir, istatistik ve bot listesi
-- özetinde puan alanları boş (puan null, puanlanan 0) gelir.
-- 1) bot_conversations.puan: ziyaretçinin son verdiği puan (1–5; puanlanmadıysa NULL). Aynı konuşmada yeniden puanlanınca üzerine
--    yazılır; geçmiş tutulmaz.
-- 2) bot_conversations.puan_at: son puanlama zamanı (UTC, datetime('now')). updated_at'e dokunulmaz: puanlama konuşmayı Gelen
--    kutusunda öne çekmez, "son hareket" (7 gün temizliği, sıralama) değişmez.
-- Yalnız sütun ekleme; veri değişmez, tablo yeniden kurulmaz, sqlite_sequence'e dokunulmaz. Tek seferlik: wrangler uygulanan göçleri takip eder.
ALTER TABLE bot_conversations ADD COLUMN puan INTEGER CHECK (puan IS NULL OR puan BETWEEN 1 AND 5);
ALTER TABLE bot_conversations ADD COLUMN puan_at TEXT;
