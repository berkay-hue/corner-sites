-- app.socialmediacorner.co chatbot e-posta bildirimi (src/chatbot.js botBildirim). 0031_abonelik.sql'den sonra uygulanır
-- (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yayın sırası: PR merge → main'den wrangler deploy → bu göç (--remote). Sıra tersine de güvenli.
-- bildirim_eposta: boş = kapalı; doluysa yeni iletişim talebinde (lead) ve "insanla konuş" devrinde bu adrese tek e-posta
-- gider (bot başına günde en çok BOT_HIZ.BILDIRIM_GUN). Göçten önce yeni kod: panel alanı göstermez (botPanel alanı vermez),
-- kayıt sütuna yazmaz, bildirim gitmez; kod çökmez. Yalnız ekleme: mevcut botlar '' (kapalı) ile korunur.
ALTER TABLE chatbots ADD COLUMN bildirim_eposta TEXT NOT NULL DEFAULT '';
