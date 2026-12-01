-- app.socialmediacorner.co yönetimi: hesap kapatma (src/platform.js smcAdminDisable/smcAdminEnable). 0024_ipban_maillog.sql'den sonra.
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- disabled_at doluysa hesap kapalı: oturum çözülmez (sessionUser), giriş 403 disabled, şifremi unuttum e-postası gitmez, sıfırlama
-- bağlantısı geçersiz. Veriler silinmez; "Hesabı aç" sütunu NULL yapar. Uygulanmadan: kod çökmez, kapatma/açma uçları 503 not_ready.
ALTER TABLE users ADD COLUMN disabled_at TEXT;
