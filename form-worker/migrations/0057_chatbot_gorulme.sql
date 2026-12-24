-- Chatbot C20 (A-21/7) kurulum doğrulama (src/chatbot.js): widget'ın GET /bot/w/:anahtar/config isteği, Origin botun izinli alan
-- adlarından biriyse (botOriginIzinli) ve son yazımdan en az 10 dakika geçtiyse tek UPDATE ile bu iki sütunu doldurur:
--   web_son_gorulme  UTC 'YYYY-MM-DD HH:MM:SS' — widget'ın sitede en son görüldüğü an (10 dk kısma: D1 yazım sınırı)
--   web_son_alan     Origin'in yalnız hostname'i (yol/sorgu yok; kişisel veri değil, alan adı)
-- localhost/127.0.0.1, IP adresi, panelin kendi alanı (app.socialmediacorner.co) ve izinsiz Origin yazmaz. Panel GET bot yanıtında
-- salt okunur web_son_gorulme + web_son_alan döner; NULL = henüz görülmedi (panel bugünkü "son ziyaretçi konuşması" satırını gösterir).
-- Eklemeli, varsayılan NULL; mevcut satırlar etkilenmez, eski kod sütunları okumaz. Sıra: önce bu göç, sonra worker (göçsüz worker
-- sütun yokken yazmayı atlar, panel alanı göndermez).
-- Geri alma: ALTER TABLE chatbots DROP COLUMN web_son_alan; ALTER TABLE chatbots DROP COLUMN web_son_gorulme;
ALTER TABLE chatbots ADD COLUMN web_son_gorulme TEXT;
ALTER TABLE chatbots ADD COLUMN web_son_alan TEXT;
