-- Faz 14 Rakip Radarı v2 (app.socialmediacorner.co): Sales "firma → rakipler" yapısı. Kullanıcı bir FİRMA takibi açar
-- (kendi firması ya da müşterisi; radar_takip), takibin altında 1–6 RAKİP durur (radar_firma artık "rakip" satırı, takip_id ile
-- bağlı). Plan sınırı (plans.js rakip_radar) takip sayısını sayar; tarama, içerik ve elle kayıtlar rakip (radar_firma) başına kalır.
-- 0029_radar.sql'den sonra uygulanır (numara PR açılırken o anki origin/main'e göre doğrulanmalı).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yayın sırası (pencere kısa tutulur): PR merge → main'den hemen wrangler deploy → hemen bu göç (--remote) → denetim sorguları.
-- Göçten önce yeni kod: radar uçları 503 not_ready, saatlik radarTick sessizce atlar (öbür uçlar ve cron etkilenmez).
-- Göçten sonra eski kod (Faz 13) da çalışır (yeni tablo, NULL'lanabilir sütun, dizin), ama o arada eklediği rakip takip_id =
-- NULL "yetim" kalır ve eski kodun sildiği son rakip boş takip bırakır. Yeni kod yetimi hiçbir takibe saymaz/göstermez (id
-- çakışmaz), plan sayımında takip sayar; GET radar ve saatlik radarTick onu kendi adıyla YENİ takibe bağlar (radar.js onarStm).
-- Denetim (ikisi de 0 satır beklenir; ilki cron/ilk GET'te kendiliğinden onarılır, ikincisi elle silinebilir):
--   SELECT id, user_id FROM radar_firma WHERE takip_id IS NULL;
--   SELECT t.id, t.user_id FROM radar_takip t WHERE NOT EXISTS (SELECT 1 FROM radar_firma f WHERE f.takip_id = t.id);
-- Yalnız ekleme: mevcut satırlar korunur. Her mevcut radar_firma satırı aynı id ile tek rakipli bir takibe taşınır
-- (firma = rakibin adı), sonra takip_id = id. Açık id'li INSERT sqlite_sequence'i SQLite'ın kendisi günceller; elle yazılmaz.
-- FK yok (takip silmede radar_kayit/radar_blog/radar_durum/radar_firma/radar_takip tek batch'te elle silinir; hesap silme
-- purgeUser radar_takip'i de user_id ile siler).
-- radar_takip: site = kullanıcının sitesi (users.site), firma = takip edilen firmanın adı (≤80).
CREATE TABLE IF NOT EXISTS radar_takip (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
  site TEXT NOT NULL, firma TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS radar_takip_sahip ON radar_takip(user_id, site);
ALTER TABLE radar_firma ADD COLUMN takip_id INTEGER;
INSERT INTO radar_takip (id, user_id, site, firma, created_at)
  SELECT id, user_id, site, ad, created_at FROM radar_firma WHERE takip_id IS NULL;
UPDATE radar_firma SET takip_id = id WHERE takip_id IS NULL;
CREATE INDEX IF NOT EXISTS radar_firma_takip ON radar_firma(takip_id);
