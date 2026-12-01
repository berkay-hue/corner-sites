-- Yayın kuyruğunda video (Instagram Reels) desteği (src/publish.js, src/publish-providers.js). 0025_user_disable.sql'den sonra.
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yeni kodla deploy'dan ÖNCE uygulanmalı: kod publish_jobs.media_type sütununa yazar (uygulanmadan iş açma/düzenleme 500).
-- Var olan işler 'image' sayılır; görsel işlerin body_hash'i değişmez (onaylar düşmez).
-- ALTER TABLE tekrar çalıştırılamaz; wrangler uygulanan migration'ları takip eder, elle ikinci kez çalıştırmayın.
ALTER TABLE publish_jobs ADD COLUMN media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video'));
