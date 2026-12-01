-- app.socialmediacorner.co yönetimi: IP yasakları ve doğrulama e-postası gönderim kaydı (src/platform.js smcAdminIpBan/
-- smcAdminIpUnban/smcIpBanned, verifyIssue mail_log, smcAdminVerifyResend; src/index.js yasak kapısı).
-- 0023_email_verify.sql'den sonra uygulanır.
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Uygulanmadan: kod çökmez; yasak kapısı kimseyi durdurmaz (tablo yok = yasak yok), IP yasaklama uçları 503 not_ready,
-- e-posta gönderimi kaydedilmeden yapılır (panelde "son e-posta" boş). Öbür siteler (brandcorner.co) etkilenmez.

-- IP yasakları: ip normIp biçiminde (IPv6 tam açık). Kapı tam IP'yi eşler. user_id yasaklanırken seçilen kullanıcı (hesap
-- silinse de satır kalır), actor_id yasaklayan yönetici.
CREATE TABLE IF NOT EXISTS ip_bans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL UNIQUE,
  reason TEXT,
  actor_id INTEGER,
  user_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Gönderilen e-postaların sonucu (şimdilik yalnız kind 'verify'). Adres yazılmaz; error SMTP yanıtının e-posta adresi
-- gizlenmiş ilk 300 karakteri. Hesap silinince satırları da silinir (deleteAccount).
CREATE TABLE IF NOT EXISTS mail_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  ok INTEGER NOT NULL,
  error TEXT,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS mail_log_user ON mail_log (user_id, id);
