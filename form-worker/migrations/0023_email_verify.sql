-- app.socialmediacorner.co e-posta doğrulaması (src/platform.js verifyEmail/verifyResend/updateProfile, src/index.js ücretli uç kapısı).
-- 0022_chatbot.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Uygulanmadan: kod çökmez; email_verified sütunu yoksa herkes doğrulanmış sayılır (ücretli uç kapısı kimseyi durdurmaz),
-- kayıt eski INSERT'e düşer ve doğrulama e-postası gitmez; /auth/verify ve /auth/verify/resend 503 not_ready, e-posta değişikliği
-- 503 not_ready döner (adres değişmez). Öbür siteler (brandcorner.co) etkilenmez.
-- ALTER TABLE tekrar çalıştırılamaz; wrangler uygulanan migration'ları takip eder, elle ikinci kez çalıştırmayın.

-- Doğrulandı mı: 0 = bekliyor, 1 = doğrulandı. Var olan bütün hesaplar (her site) doğrulanmış sayılır; bundan sonra yalnız
-- app.socialmediacorner.co kaydı 0 yazar, öbür siteler 1 yazar (akışları değişmez).
ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;
UPDATE users SET email_verified = 1;

-- Doğrulama bağlantıları: jetonun yalnız SHA-256 özeti (password_resets gibi), 24 saat, tek kullanımlık. email = doğrulanacak adres
-- (kayıtta hesabın adresi, e-posta değişikliğinde yeni adres; users.email ancak doğrulanınca değişir). Kullanıcının bir jetonu
-- kullanılınca hepsi silinir; süresi dolanları saatlik cron (platform.js cleanup) siler; hesap silinince deleteAccount siler.
CREATE TABLE IF NOT EXISTS email_verifications (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_verifications_user ON email_verifications (user_id);
