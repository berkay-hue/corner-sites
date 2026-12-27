-- byux15 (Berkay B2 27.12): siteye gerçek meta açıklama. cms_posts.meta: yazının SEO meta açıklaması (≤ 160 kod noktası, tek satır;
-- generate.js draftDesc süzgecinden geçer). Stüdyo'dan gönderimde (POST /app/cms/:id/push) istemcinin "Meta açıklama" alanı, Otomatik blog
-- üretiminde modelin meta'sı yazılır. Gönderimde sağlayıcıya özet olarak gider: excerpt = meta || excerptOf(markdown). Eski satırlar NULL:
-- onlar bugünkü gibi markdown'ın ilk paragrafından özetlenir.
-- Yalnız sütun ekler (NULL varsayılan): eski worker kodu etkilenmez. Sıra: önce bu göç, sonra site, sonra worker
-- (yeni worker INSERT/UPDATE'te meta sütununu yazar; göç uygulanmadan yüklenirse gönderim ve üretim "no such column" ile düşer).
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
ALTER TABLE cms_posts ADD COLUMN meta TEXT;
