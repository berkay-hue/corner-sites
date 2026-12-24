-- RR2 Rakip Radarı (24.12): rakibin LinkedIn ŞİRKET sayfası gönderileri otomatik okunabilir (src/radar.js rdLiTara). Bayrak
-- RADAR_LI (wrangler [vars]; yoksa/"" kapalı → linkedin.com'a hiç istek atılmaz, davranış RR1 ile aynı). Instagram otomatik
-- okunmaz (oturumsuz yol yok); IG gönderileri RR1 "Gönderi ekle" ile elle eklenmeye devam eder.
--   radar_blog.kanal   'blog' (site/RSS/harita taraması; mevcut satırlar) | 'linkedin' (şirket sayfasından okunan gönderi).
--                      LinkedIn satırında baslik = gönderi metninin ilk 280 karakteri, link = gönderi adresi, tarih = yayın günü.
--                      KİŞİSEL VERİ YOK: yazar/yorum/tepki/fotoğraf saklanmaz; kişi yazarlı (Person) gönderi alınmaz.
--                      Budama kanal başına RD_TUT (50).
--   radar_durum.li_son  son LinkedIn okuma denemesi (ms; 0 = hiç)
--   radar_durum.li_hata son denemenin hatası ('' = başarılı; engel|oran|authwall|bos|zaman|baglanti|http_NNN|…)
--   radar_durum.li_bul  rakibin sitesinde bulunan linkedin.com/company/… adresi (kullanıcı LinkedIn alanını boş bıraktıysa)
-- Eklemeli, varsayılanlı; mevcut satırlar etkilenmez, eski kod bu sütunları okumaz/yazmaz (eski kodun eklediği blog satırı
-- varsayılanla 'blog' olur). Sıra: ÖNCE bu göç, SONRA worker (göçsüz yeni worker'da radar uçları 503 not_ready, cron sessiz).
-- Uygula (form-worker/ klasöründen): npx wrangler d1 migrations apply corner-forms --remote
-- Geri alma: ALTER TABLE radar_durum DROP COLUMN li_bul; ALTER TABLE radar_durum DROP COLUMN li_hata;
--   ALTER TABLE radar_durum DROP COLUMN li_son; DELETE FROM radar_blog WHERE kanal <> 'blog'; ALTER TABLE radar_blog DROP COLUMN kanal;
ALTER TABLE radar_blog ADD COLUMN kanal TEXT NOT NULL DEFAULT 'blog';
ALTER TABLE radar_durum ADD COLUMN li_son INTEGER NOT NULL DEFAULT 0;
ALTER TABLE radar_durum ADD COLUMN li_hata TEXT NOT NULL DEFAULT '';
ALTER TABLE radar_durum ADD COLUMN li_bul TEXT NOT NULL DEFAULT '';
