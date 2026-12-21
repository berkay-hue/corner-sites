-- Kütüphane dosyalarının şifrelenmesi (src/varlik-depo.js): sifre = 1 → R2 nesnesi (dosya + küçük resim) hesaba özgü
-- anahtarla SSE-C şifreli yazıldı; okuma aynı anahtarı ister (anahtar saklanmaz, VARLIK_ANAHTAR secret'ından türetilir).
-- 0 → bu göçten önce yüklenmiş düz nesne (anahtarsız okunur). Yeni satırlar uygulamada sifre = 1 ile açılır.
-- Sıra: önce bu göç, sonra VARLIK_ANAHTAR secret'ı, sonra deploy (göçsüz deploy'da yükleme açılışı 503 not_ready döner).
ALTER TABLE marka_varlik ADD COLUMN sifre INTEGER NOT NULL DEFAULT 0;
