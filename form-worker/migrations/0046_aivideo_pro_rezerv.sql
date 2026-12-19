-- F19-3 Viral Pro: yönetmen çağrısı öncesi harcama rezervi + kullanıcı başı tek iş kilidi + günlük adet (aivideo-pro.js).
-- Her POST /gen/aivideo/pro/yonet çağrıdan ÖNCE tek bir koşullu INSERT ile satır açar (azami maliyet tahmini musd, µUSD). Koşullar aynı
-- deyimde (D1 yazıları sıralı → atomik): kullanıcının süresi dolmamış açık işi yok, bugünkü adet < pro.gunluk, günlük avpro llm_usage
-- harcaması + bugünkü rezervler + bu rezerv ≤ pro.tavan_usd. Çağrı bitince satır kapanır (bitti=1) ve musd gerçek ölçüm llm_usage'a
-- yazıldıktan sonra kalan paya iner: tam ölçülen çağrıda 0, zaman aşımı/kesilmede (kısmi usage) tahmin − kaydedilen. Worker çağrı
-- ortasında öldürülürse (istemci bağlantıyı kesti, waitUntil süresi doldu) satır açık kalır ve gün boyu tam tahminle sayılır (temkinli);
-- kilit yalnız 300 sn sürer. Tablo F19-5'teki aivideo_pro_is gelince ona katlanabilir.
-- Numara: origin/main son göç 0044_aivideo_bakiye, 0045 bu PR'ın llm_usage_dusunme göçü. PR anında yeniden doğrula, çakışırsa kaydır.
-- Uygula (form-worker/ klasöründen): npx wrangler d1 migrations apply corner-forms --remote. Göçten önce uç 503 migration_pending verir.
-- AUTOINCREMENT yok (sqlite_sequence'e yazılmaz).
CREATE TABLE IF NOT EXISTS aivideo_pro_rezerv (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  bas INTEGER NOT NULL,
  musd INTEGER NOT NULL DEFAULT 0,
  bitti INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS aivideo_pro_rezerv_gun ON aivideo_pro_rezerv (day, user_id);
CREATE INDEX IF NOT EXISTS aivideo_pro_rezerv_acik ON aivideo_pro_rezerv (user_id, bitti, bas);
