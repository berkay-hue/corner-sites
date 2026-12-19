// AI Video F12-3 — plan `nesneler` → smc-sahne k3 y.ikon adları (sunucu). Çizim verisi yalnız k3.html'de; ad listesi üretilmiş
// aivideo-ikon-adlari.js'ten. ikonCoz, k3.html adCoz'un birebir kopyasıdır (katla + ek/yumuşama + çok parçalı ad); kabuk ne çizerse
// sunucu da onu "bilinen" sayar (aivideo-sahne-kontrol ikonBilinmeyen). ikonEsle buna EN sözlüğünü ekler (yalnız istem önerisi için).
// Güvenlik: çıktı yalnız sabit kanonik ad kümesinden gelir; kullanıcı metni isteme hiçbir zaman geçmez, bilinmeyen öğe sessizce düşer.

import { IKON_ADLARI } from "./aivideo-ikon-adlari.js";

export const IKON_AD_SET = new Set(IKON_ADLARI.map(x => x.ad));
const ESANLAM = new Map();
for (const x of IKON_ADLARI) for (const e of x.esanlam) if (!IKON_AD_SET.has(e) && !ESANLAM.has(e)) ESANLAM.set(e, x.ad);

const KATLA_HARF = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u", "é": "e", "è": "e", "ê": "e" };
const EKLER = ["leri", "lari", "ler", "lar", "si", "su", "in", "un", "yi", "yu", "i", "u"];
const YUMUSA = { b: "p", d: "t", g: "k" };

export function katla(s) {
  s = s.replace(/İ/g, "i").toLowerCase().replace(/[çğıöşüâîûéèê]/g, h => KATLA_HARF[h] || "");
  return s.replace(/[\s-]+/g, "_").replace(/[^a-z0-9_]/g, "").replace(/_+/g, "_").replace(/^_|_$/g, "");
}
// F12-7f: k6 kabuğu (K6_TAKMA) canlıda görülen iki bilinmeyen adı (kosu-17 "kanepe", kosu-27 "rozet") eşler. Yalnız ikonBilinmeyen
// günlüğü kullanır (t = IKON_TAKMA_K6); ikonEsle/istem baytı değişmez, k3/k5 adCoz eşliği (t yok) aynen kalır.
export const IKON_TAKMA_K6 = Object.freeze({ kanepe: "koltuk", rozet: "sertifika" });
const bul = (k, t) => (!k ? "" : IKON_AD_SET.has(k) ? k : ESANLAM.get(k) || (t && Object.hasOwn(t, k) ? t[k] : ""));
function kokBul(k, t) {
  let r = bul(k, t);
  if (r) return r;
  for (const e of EKLER) {
    if (k.length - e.length < 3 || k.slice(-e.length) !== e) continue;
    const kok = k.slice(0, -e.length), son = Object.hasOwn(YUMUSA, kok.charAt(kok.length - 1)) ? YUMUSA[kok.charAt(kok.length - 1)] : "";
    r = bul(kok, t) || bul(kok + "i", t) || bul(kok + "u", t) || (son ? bul(kok.slice(0, -1) + son, t) : "");
    if (r) return r;
  }
  return "";
}
// k3 adCoz: 1..60 karakter; çözülemezse "" (kabuk tohumlu leke çizer)
export function ikonCoz(ad, t) {
  if (typeof ad !== "string" || !ad.length || ad.length > 60) return "";
  const k = katla(ad);
  if (!k) return "";
  let r = kokBul(k, t);
  if (!r) { const p = k.split("_"); if (p.length > 1) r = kokBul(p[p.length - 1], t) || kokBul(p[0], t); }
  return r;
}

// EN → kanonik (plan dili EN olabilir). Hedeflerin hepsi IKON_AD_SET'te (test denetler).
export const IKON_EN = Object.freeze({
  person: "insan", people: "grup", team: "ekip", customer: "musteri", client: "musteri", man: "erkek", woman: "kadin", like: "begeni",
  heart: "kalp", love: "kalp", party: "konfeti", bag: "canta", briefcase: "canta", building: "bina", office: "bina", company: "bina",
  store: "magaza", shop: "magaza", factory: "fabrika", handshake: "el_sikisma", deal: "el_sikisma", partnership: "el_sikisma",
  goal: "hedef", presentation: "sunum", meeting: "sunum", report: "rapor", calendar: "takvim", clock: "saat", time: "saat",
  hourglass: "kum_saati", idea: "ampul", bulb: "ampul", rocket: "roket", launch: "roket", check: "onay", approve: "onay", cancel: "iptal",
  warning: "uyari", lock: "kilit", security: "kalkan", shield: "kalkan", settings: "ayarlar", puzzle: "bulmaca", trophy: "kupa",
  award: "kupa", diamond: "elmas", gift: "hediye", tag: "etiket", discount: "indirim", sale: "indirim", phone: "telefon",
  smartphone: "akilli_telefon", mobile: "akilli_telefon", email: "eposta", mail: "eposta", message: "mesaj", chat: "mesaj",
  notification: "bildirim", megaphone: "megafon", announcement: "megafon", microphone: "mikrofon", podcast: "mikrofon", camera: "kamera",
  video: "kamera", photo: "fotograf", share: "paylas", link: "baglanti", world: "dunya", global: "dunya", location: "konum", map: "konum",
  send: "gonder", music: "muzik", play: "oynat", support: "destek", growth: "grafik_artis", decline: "grafik_dusus", chart: "sutun_grafik",
  pie: "pasta_grafik", funnel: "huni", percent: "yuzde", gauge: "gosterge", search: "buyutec", star: "yildiz", sparkle: "parilti",
  lightning: "simsek", fire: "ates", money: "para", cash: "para", dollar: "dolar", wallet: "cuzdan", card: "kredi_karti", bank: "banka",
  savings: "kumbara", invoice: "fatura", basket: "sepet", cart: "alisveris_arabasi", package: "paket", box: "paket", shipping: "kargo",
  delivery: "kargo", qr: "karekod", stock: "borsa", laptop: "dizustu", computer: "masaustu", desktop: "masaustu", cloud: "bulut",
  database: "veritabani", code: "kod", battery: "pil", browser: "tarayici", app: "uygulama", cursor: "imlec", fingerprint: "parmak_izi",
  ai: "yapay_zeka", health: "saglik", doctor: "stetoskop", medicine: "ilac", vaccine: "asi", hospital: "hastane", ambulance: "ambulans",
  tooth: "dis", apple: "elma", leaf: "yaprak", water: "su_damlasi", book: "kitap", notebook: "defter", graduation: "kep", pen: "kalem",
  certificate: "sertifika", microscope: "mikroskop", list: "liste", board: "pano", coffee: "kahve_fincani", restaurant: "catal_bicak",
  food: "catal_bicak", icecream: "dondurma", ice_cream: "dondurma", cake: "pasta", chef: "sef_sapkasi", bread: "ekmek", fish: "balik",
  glass: "bardak", tea: "cay_bardagi", breakfast: "kahvalti_tabagi", house: "ev", home: "ev", apartment: "apartman", sofa: "koltuk",
  bed: "yatak", hammer: "cekic", paint: "boya", car: "araba", motorcycle: "motosiklet", bus: "otobus", truck: "kamyon", fuel: "benzin",
  bike: "bisiklet", bicycle: "bisiklet", plane: "ucak", flight: "ucak", ship: "gemi", scissors: "makas", brush: "firca", perfume: "parfum",
  flower: "cicek", massage: "masaj", gym: "halter", fitness: "halter", running: "kosu", football: "futbol", soccer: "futbol",
  basketball: "basketbol", swimming: "yuzme", luggage: "bavul", ticket: "bilet", sun: "gunes", moon: "ay", mountain: "dag", tent: "cadir",
  beach: "plaj", balloon: "sicak_hava_balonu", tulip: "lale", mosque: "kubbe",
});
function enBul(k) {
  const al = x => (x && Object.hasOwn(IKON_EN, x) ? IKON_EN[x] : "");
  const r = al(k) || (k.endsWith("ies") ? al(k.slice(0, -3) + "y") : "") || (k.endsWith("es") ? al(k.slice(0, -2)) : "") || (k.endsWith("s") ? al(k.slice(0, -1)) : "");
  if (r) return r;
  const p = k.split("_");
  return p.length > 1 ? enBul1(p[p.length - 1]) || enBul1(p[0]) : "";
}
const enBul1 = k => (Object.hasOwn(IKON_EN, k) ? IKON_EN[k] : k.endsWith("s") && Object.hasOwn(IKON_EN, k.slice(0, -1)) ? IKON_EN[k.slice(0, -1)] : "");

// nesneler (plan, ≤3 × ≤24) → ≤3 tekil kanonik ad; yüz ikonları önerilmez (yaratıcı k16: gülen yüz çizme). Bilinmeyen öğe düşer.
export const IKON_ONERI_MAX = 3;
export function ikonEsle(nesneler) {
  if (!Array.isArray(nesneler)) return [];
  const out = [];
  for (const x of nesneler.slice(0, IKON_ONERI_MAX)) {
    if (typeof x !== "string" || !x || x.length > 24) continue;
    const ad = ikonCoz(x) || enBul(katla(x));
    if (ad && !ad.startsWith("yuz_") && !out.includes(ad)) out.push(ad);
  }
  return out;
}
// atama/istem tarafı: yalnız kanonik ad kümesindeki, yüz dışı, tekil ≤3 ad geçer (elle bozulmuş atama istem metnine sızmaz)
export const ikonSuz = a => (Array.isArray(a) ? [...new Set(a.filter(x => typeof x === "string" && IKON_AD_SET.has(x) && !x.startsWith("yuz_")))].slice(0, IKON_ONERI_MAX) : []);
