-- Aynı sosyal hesap (Instagram, TikTok, YouTube, LinkedIn) farklı sitelerdeki Corner hesaplarına aynı anda bağlanabilir:
-- örneğin bir işletme hem Brand Corner'da (brandcorner.co) hem Social Media Corner'da (app.socialmediacorner.co) aynı
-- TikTok hesabını kullanır; birine bağlamak için öbüründen koparmak gerekmez. Aynı site içinde kural değişmez: bir platform
-- hesabı o sitede tek kullanıcıya bağlanır ("taken"; pazaryerinde çift sahiplik olmasın).
-- 0027_publish_tiktok.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yeni kodla deploy'dan ÖNCE uygulanmalı: yeni kod bağlarken social_accounts.site yazar ve "taken" kontrolünde okur;
-- sütun yoksa bağlama 502 provider döner (mevcut bağlar, senkron ve yayın etkilenmez). Eski kod bu göçle sorunsuz çalışır
-- (site varsayılanı '' ve tekil indeks eski kuralı daraltmaz, gevşetir).
-- 1) social_accounts.site: hesabın sahibinin sitesi (users.site); var olan satırlar users'tan doldurulur.
--    Kullanıcının sitesi değişmez; satır yalnız finishOAuth'ta yazılır.
-- 2) Tekil indeks (platform, external_id) → (platform, external_id, site). Bağ koparılınca external_id NULL olur
--    (NULL'lar birbirine eşit sayılmaz). Yeni indeks (platform, external_id) aramalarını da karşılar (sol önek).
-- Tablo yeniden kurulmaz (ADD COLUMN + UPDATE + indeks), sqlite_sequence'e yazılmaz.
-- Tek seferlik: wrangler uygulanan migration'ları takip eder, elle ikinci kez çalıştırmayın.
ALTER TABLE social_accounts ADD COLUMN site TEXT NOT NULL DEFAULT '';

UPDATE social_accounts SET site = COALESCE((SELECT u.site FROM users u WHERE u.id = social_accounts.user_id), '');

DROP INDEX IF EXISTS social_accounts_external;
CREATE UNIQUE INDEX IF NOT EXISTS social_accounts_external_site ON social_accounts (platform, external_id, site);
