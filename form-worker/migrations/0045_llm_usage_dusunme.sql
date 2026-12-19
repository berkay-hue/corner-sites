-- F19-2 Viral Pro: düşünme token ölçümü. llm_usage.tok_think = API'nin usage.output_tokens_details.thinking_tokens değeri (yalnız
-- bildirildiğinde; tahmin yazılmaz). tok_out'un ALT KÜMESİDİR (düşünme çıktı fiyatıyla faturalanır): maliyet hesabı değişmez, tok_out'tan
-- yapılmaya devam eder; tok_think yalnız effort/düşünme payı ölçümü içindir (F19 planı §2.2 f, §4).
-- Numara: origin/main son göç 0043_aivideo_kaynak; 0044 F18-8'e ayrıldı (DURUM). PR açılırken yeniden doğrula, çakışırsa sıradaki boş numaraya taşı.
-- Uygula (form-worker/ klasöründen çalıştır): npx wrangler d1 migrations apply corner-forms --remote
-- Yayın sırası: bu göç → main'den wrangler deploy. Göçten önce yeni kod çökmez: kaydet "no such column" görürse eski deyime düşer
-- (token yine yazılır, yalnız düşünme kırılımı kaybolur). Var olan satırlar 0 alır. sqlite_sequence'e yazılmaz.
-- Bilinen sınır: hesap silmede satırlar user_id = 0'a taşınırken (platform.js) tok_think kopyalanmaz (0 olur); maliyet etkilenmez.
ALTER TABLE llm_usage ADD COLUMN tok_think INTEGER NOT NULL DEFAULT 0;
