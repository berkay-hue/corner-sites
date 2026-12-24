-- vpux34 (vpux3/YOL.md §1 vpux34-1): Viral Pro arka plan hazırlığı. Yeni kişisel alan yok; vpux22 saklaması (generate.js PRO_SAKLAMA)
-- değişmez. Uygulama (merge sonrası, worker'dan ÖNCE): cd form-worker && npx wrangler d1 migrations apply corner-forms --remote
-- temas: istemcinin bu işe son teması (ms; /pro/is, /pro/sahne, /pro/sayfa en sık 30 sn'de bir yazar). Eski satırlarda NULL.
-- arka: kuyrukta yürütülen adım sayısı (teşhis; vpux35a). gorulmedi: iş izlenebilir hâle gelip sahibi henüz açmadı (ms; /pro/is NULL yapar).
ALTER TABLE aivideo_pro_is ADD COLUMN temas INTEGER;
ALTER TABLE aivideo_pro_is ADD COLUMN arka INTEGER NOT NULL DEFAULT 0;
ALTER TABLE aivideo_pro_is ADD COLUMN gorulmedi INTEGER;
-- Süren işler (Projeler listesi + bayat yönetmen denetimi); kısmi dizin yalnız açık durumları tutar
CREATE INDEX IF NOT EXISTS idx_aivideo_pro_is_acik ON aivideo_pro_is (kullanici, durum) WHERE durum IN ('yonetmen', 'sahne', 'tur');
