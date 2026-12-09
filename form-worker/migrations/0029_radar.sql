-- Faz 13 Rakip Radarı (app.socialmediacorner.co): kullanıcının takip ettiği rakip firmalar, blog/RSS/site haritası taraması
-- ve elle eklenen Instagram/LinkedIn gönderi kayıtları. LinkedIn ve Instagram sunucudan kazınmaz; ücretli servis yok.
-- 0028_social_site.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yeni kodla deploy'dan ÖNCE uygulanmalı; uygulanmazsa radar uçları 503 not_ready döner, saatlik radarTick sessizce atlar
-- (öbür uçlar ve cron etkilenmez). Eski kod bu göçle sorunsuz çalışır (yalnız yeni tablolar).
-- Yalnız CREATE; sqlite_sequence'e yazılmaz; FK yok (firma silmede radar_kayit/radar_blog/radar_durum/radar_firma tek batch'te
-- elle silinir; hesap silme purgeUser aynı dört tabloyu user_id üzerinden siler).
-- radar_firma: site = kullanıcının sitesi (users.site, #712 ortak hesap), web = rakibin sitesi, feed = verilen RSS/Atom/harita adresi.
-- radar_durum: firma başına tek satır; sonraki = cron'un bir sonraki tarama anı (ms), kilit = tarama kilidinin bitişi (ms).
-- radar_blog: firma başına en çok 50 içerik (tarama sonrası budanır); ilk_tur = 1 → ilk taramada gelen (yeni sayılmaz).
-- radar_kayit: elle eklenen gönderi bağlantıları (firma başına en çok 50; beğenilmeyen en eski silinir).
CREATE TABLE IF NOT EXISTS radar_firma (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
  site TEXT NOT NULL, ad TEXT NOT NULL, web TEXT NOT NULL, feed TEXT NOT NULL DEFAULT '',
  ig TEXT NOT NULL DEFAULT '', li TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS radar_firma_sahip ON radar_firma(user_id, site);
CREATE TABLE IF NOT EXISTS radar_durum (firma_id INTEGER PRIMARY KEY, son_tarama INTEGER NOT NULL DEFAULT 0,
  sonraki INTEGER NOT NULL DEFAULT 0, son_hata TEXT NOT NULL DEFAULT '', hata_say INTEGER NOT NULL DEFAULT 0,
  feed_url TEXT NOT NULL DEFAULT '', kaynak TEXT NOT NULL DEFAULT '', kilit INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS radar_durum_sonraki ON radar_durum(sonraki);
CREATE TABLE IF NOT EXISTS radar_blog (id INTEGER PRIMARY KEY AUTOINCREMENT, firma_id INTEGER NOT NULL,
  link TEXT NOT NULL, baslik TEXT NOT NULL DEFAULT '', tarih TEXT NOT NULL DEFAULT '',
  ilk_gorulme INTEGER NOT NULL, ilk_tur INTEGER NOT NULL DEFAULT 0, UNIQUE(firma_id, link));
CREATE INDEX IF NOT EXISTS radar_blog_firma ON radar_blog(firma_id, ilk_gorulme);
CREATE TABLE IF NOT EXISTS radar_kayit (id INTEGER PRIMARY KEY AUTOINCREMENT, firma_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL, kanal TEXT NOT NULL CHECK (kanal IN ('instagram','linkedin')), link TEXT NOT NULL,
  metin TEXT NOT NULL DEFAULT '' CHECK (length(metin) <= 2000), tarih TEXT NOT NULL,
  begeni INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS radar_kayit_firma ON radar_kayit(firma_id, created_at);
