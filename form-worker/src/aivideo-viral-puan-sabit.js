// F18-4 Viral puanı (deneysel) — TEK SABİT DOSYASI (~/smc-ai-video/F18-VIRAL-PLAN.md §1.2, A4, §3.2 F18-4).
// Bütün ağırlık ve eşikler iç varsayımdır (kaynak yok); başlangıç değeridir. Biri değişince VIRAL_SURUM artırılır
// (worker önbellek anahtarına girer). İstemci (sites/app.socialmediacorner.co/assets/aivideo-viral-puan.js) aynı tabloları
// aynalar; eşlik testi aivideo-f18-4-viralpuan.test.mjs › "sunucu ve istemci sabitleri eşit". Yaprak modül: içe aktarım yok.
export const VIRAL_SURUM = "vp1";
// viral = K_ORAN × K + L_ORAN × L (ikisi de 0–100). L ölçülemezse (hakem düştü/kapalı) puan yalnız K'dan.
export const K_ORAN = 0.55, L_ORAN = 0.45;
// Sinyal ağırlıkları (ağırlıklı ortalama; "ölçülemedi" sinyal hem paydan hem paydadan düşer)
export const AGIRLIK_K = Object.freeze({ K1: 2, K2: 1, K3: 1, K4: 1, K5: 1, K6: 1, K7: 1, K8: 1, K9: 1, K10: 1, K11: 1, K12: 1 });
export const AGIRLIK_L = Object.freeze({ L1: 2, L2: 1, L3: 2, L4: 1, L5: 1, L6: 1, L7: 1 });
// Eşikler: kanca_sn K1 (ilk sahne), kesme K3 ortalama aralığı + tek sahne üst sınırı, jaccard K5 (ekran metni ~ konuşma),
// kelime_sn K6, logo_sn K8 (logoSonAralik), kanca_benzer K10 (son 10 kanca), gecmis_min K10 en az geçmiş, uyari yayın uyarısı (<50).
export const ESIK = Object.freeze({
  kanca_sn: 3, kesme_min: 1.5, kesme_max: 3, kesme_tek: 4, jaccard: 0.6, kelime_sn: 3, logo_sn: 1,
  kanca_benzer: 0.7, gecmis: 10, gecmis_min: 3, uyari: 50, en_dusuk: 3,
});
// K7 platform süre bandı (saniye; plan §1.2 K7). aivideo-platform.js TABLO.sure_hedef ile aynı (test denetler).
export const SURE_BANDI = Object.freeze({ instagram: [15, 30], tiktok: [15, 30], youtube: [15, 35], linkedin: [20, 45] });
