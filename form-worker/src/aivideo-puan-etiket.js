// F13-1 AI Video puanlama etiketleri: TEK KAYNAK (sunucu doğrulaması ve yönetim özeti bunu okur).
// İstemci kopyası sites/app.socialmediacorner.co/assets/aivideo-puan-etiket.js (aynı kod/hedef/yön + TR/EN ad); eşlik testi
// aivideo-puan.test.mjs › "worker ve istemci etiket listeleri eşit". Kodlar ASCII ve kalıcıdır: kaydedilmiş puanlar bu kodları
// taşır, bir kodu silmek ya da anlamını değiştirmek eski satırları bozar (yalnız yeni kod eklenir).
// yon: "arti" (olumlu) | "eksi" (olumsuz). hedef: hangi puan hedefinde seçilebilir (istem | film | sahne).

export const PUAN_HEDEF = Object.freeze(["istem", "film", "sahne"]);

const e = (kod, hedef, yon) => Object.freeze({ kod, hedef: Object.freeze(hedef), yon });
const FS = ["film", "sahne"];

export const PUAN_ETIKET = Object.freeze([
  // film + sahne, olumlu
  e("renk_guzel", FS, "arti"),
  e("hareket_iyi", FS, "arti"),
  e("metin_net", FS, "arti"),
  e("sekil_guzel", FS, "arti"),
  e("fikir_yaratici", FS, "arti"),
  e("mesaj_guclu", FS, "arti"),
  // film + sahne, olumsuz
  e("metin_binmis", FS, "eksi"),
  e("metin_kucuk", FS, "eksi"),
  e("sekil_kaba", FS, "eksi"),
  e("bos_kare", FS, "eksi"),
  e("renk_kotu", FS, "eksi"),
  e("hareket_kotu", FS, "eksi"),
  e("mesaj_eksik", FS, "eksi"),
  e("konu_disi", FS, "eksi"),
  e("tekrar_eden", FS, "eksi"),
  // yalnız film
  e("sure_uyumsuz", ["film"], "eksi"),
  // istem (İstemi geliştir sonucu)
  e("brif_iyi", ["istem"], "arti"),
  e("kitle_dogru", ["istem"], "arti"),
  e("kitle_yanlis", ["istem"], "eksi"),
  e("eksik_bilgi", ["istem"], "eksi"),
  e("gereksiz_ekleme", ["istem"], "eksi"),
  e("ton_yanlis", ["istem"], "eksi"),
]);

const IDX = new Map(PUAN_ETIKET.map(x => [x.kod, x]));
export const PUAN_ETIKET_KOD = Object.freeze(PUAN_ETIKET.map(x => x.kod));
// etiket(kod) → kayıt | null
export const etiketBul = kod => (typeof kod === "string" && IDX.get(kod)) || null;
// Bu hedefte seçilebilir mi
export const etiketUyar = (kod, hedef) => Boolean(etiketBul(kod)?.hedef.includes(hedef));
// Yön (bilinmeyen kod null): yönetim özeti olumsuzları önce sıralar
export const etiketYon = kod => etiketBul(kod)?.yon ?? null;
