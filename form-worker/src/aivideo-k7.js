// AI Video k7 (video3 F6): gövdeli karakter, veri araçları ve gerçek yatay kadraj. Bütün davranış AIVIDEO_F18.k7 ayarının arkasında
// (Workers Free 64 değişken sınırı dolu, yeni var açılmaz). Öteki F18 anahtarlarından farklı: yok/"" HERKESE kapalı (varsayılan), "yonetim" yalnız yöneticiler, "acik" herkes; bilinmeyen değer kapalıdır. Kapalıyken istem, damga, palet ve kart
// seçimi bayt bayt eskisiyle aynı (aivideo-k7.test.mjs referansı). k7 yalnız istemci `kabuk: 7` gönderince çalışır; 3 gönderen açık sekme
// eski istemi alır. Kabuk sözleşmesi: apps/smc-sahne/README.md. Bu dosya saf yardımcı + istem metnidir; LLM çağırmaz.

export const K7_KABUK = 7;
export const k7Kip = env => {
  let v = "";
  try { v = String(JSON.parse(String(env?.AIVIDEO_F18 ?? "") || "{}")?.k7 ?? "").trim(); } catch { /* bozuk JSON: kapalı */ }
  return v === "yonetim" || v === "acik" ? v : "";
};
// yonetimMi: aivideo.js'in var olan yönetici tanımı (çağıran verir; bu dosya içe aktarma yapmaz, döngü olmaz)
export async function k7Acik(c, uid, yonetimMi) {
  const k = k7Kip(c.env);
  return k === "acik" || (k === "yonetim" && Boolean(await yonetimMi(c, uid)));
}

// Sürüm damgaları (yalnız k7 istemiyle üretilen iş alır). "-yk" klip ayrımı için şart (aivideo-puan-rapor.js LIKE '%-yk%').
export const K7_YAR_SURUM = "av1.3-y9", K7_GELISTIR_SURUM = "av-gel3", K7_FIKIR_SURUM = "avf5", K7_VIRAL_YAR_SURUM = "avv1-y3";
export const K7_SAHNE_SURUM = "av-sahne16-y", K7_KLIP_SURUM = "av-sahne11-yk";
export const k7Damga = s => s === K7_SAHNE_SURUM || s === K7_KLIP_SURUM;

export const ANLATI = Object.freeze(["beklenti_gercek", "once_sonra", "sorun_cozum", "itiraz_cevap", "perde_arkasi", "veri_soku", "hikaye"]);
export const KADRAJ = Object.freeze(["genis", "orta", "yakin", "ustten", "yandan"]);
export const POZ = Object.freeze(["ayakta", "yuruyor", "kosuyor", "oturuyor", "yaziyor", "tasiyor", "isaret", "omuzsilk", "cokmus", "seviniyor"]);
export const IFADE = Object.freeze(["notr", "mutlu", "gulen", "uzgun", "saskin", "kizgin", "dusunceli", "utangac"]);
export const KARAKTER_MAX = 2;

// ---- istek tanıma ----------------------------------------------------------------------------------------------------------------
// Türkçe harfler ASCII'ye katlanır; boşluk tekilleşir. Uzunluk korunmaz, yalnız eşleşme için.
export const katla = s => String(s ?? "").normalize("NFC").replace(/[İI]/g, "i").toLowerCase().replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[’`´]/g, "'").replace(/\s+/g, " ").trim();
const CIZGI = "(?:karikatur|cartoon|caricature|cizgi film|cizgi karakter|cizgi roman|comic strip)";
const CIZGI_RE = new RegExp(`\\b${CIZGI}(?!ist|cu|siz|suz)[a-z']*`, "g");
// konu karikatürün kendisiyse (kurs, sergi, dergi) ya da olumsuzsa biçim isteği değildir
const CIZGI_KONU = /^\s*(?:kurs|atolye|sergi|muze|dergi|kitab|kitap|yarisma|okul|egitim|kanal|magaza(?!m)|class|course|exhibition|museum|magazine|network|channel|store|shop)/;
const CIZGI_YOK = /^[^.!?;]{0,24}?\b(?:istemi|isteme|olmasin|olmadan|kullanma|koyma|yapma|cizme|degil|yok\b|gerek yok|haric)/;
// satılan ürünün kendisi çizgi desenliyse ("karikatürlü kupa satıyoruz") anlatım isteği değildir; aynı tümcede video sözü varsa istektir
const CIZGI_URUN = /\b(?:sat(?:iyor|an|ar|isi)|uret|magaza|dukkan|sell|shop\b|store\b)/;
const CIZGI_BICIM = /\b(?:video|reels|film(?!\s+karakter)|anlat|tarz|gibi|stil|bicim|olsun|olarak|goster|reklam|tanit|anim|ist(?:iyor|er)|style|make|show|about|as an?\b|ad\b)/;
const CIZGI_YOK_ONCE = /\b(?:no|not|without|avoid|don't|do not|dont|never)\b[^.!?;,]{0,24}$/;
export function karikaturIstegi(metin) {
  const m = katla(metin);
  for (const e of m.matchAll(CIZGI_RE)) {
    const son = m.slice(e.index + e[0].length, e.index + e[0].length + 60), once = m.slice(Math.max(0, e.index - 40), e.index);
    if (!CIZGI_KONU.test(son) && !CIZGI_YOK.test(son) && !CIZGI_YOK_ONCE.test(once)) {
      const sol = m.slice(0, e.index).split(/[.!?;,]/).pop(), sag = m.slice(e.index + e[0].length).split(/[.!?;,]/)[0];
      if (!CIZGI_URUN.test(`${sol} ${sag}`) || CIZGI_BICIM.test(sol) || CIZGI_BICIM.test(sag)) return true;
    }
  }
  return false;
}
const GERCEK = "(?:gercek(?:i|ler|leri|lik|ligi|lesen)?|gercegi|olan|gelen|reality|what they get|the reality)";
const GERCEK_SON = "(?=\\s*(?:$|[.,;:!?)\"'&]|(?:arasi|fark|video|karsilas|goster|anlat|olsun|hali|nasil|ile|ve|icin|karikat|konu|hakk|seri|temali|reels|for|of|in|as|about|cartoon)))";
const BEKLENTI_RE = [
  new RegExp(`\\bbeklenti[a-z]*\\s*(?:ve|ile|vs\\.?|ya da|[,/&:-])\\s*${GERCEK}${GERCEK_SON}`),
  new RegExp(`\\b(?:beklenen|beklenilen|hayal edilen|hayaldeki|hayalindeki|siparis edilen|beklediginiz|bekledigi)[a-z]*(?:\\s+[a-z]+){0,2}\\s*(?:ve|ile|vs\\.?|[,/&-])\\s*(?:(?:aslinda|gercekte)\\s+)?(?:gelen(?:in|i)?\\b|${GERCEK}${GERCEK_SON}|buldugu|karsilastigi|aldigi)`),
  /\bne bekl[a-z]*\b[^.!]{0,40}\bne (?:bul|al|gor|gel|yas|karsil)/,
  /\bgercek(?:ler)?\s*(?:ve|ile|vs\.?)\s*beklenti(?:ler|si|leri)?(?=\s*(?:$|[.,;:!?]|video|karsilas|fark))/,
  /\bbeklenti[a-z]*\s*(?:ve|ile)\s*gerceg[a-z]*\s*(?:fark|arasi|karsilas)/,
  /\bexpect(?:ations?|ed)\b\s*(?:vs\.?|versus|and|&|\/|-)\s*(?:the\s+)?(?:reality|actual)/,
  /\bwhat [a-z ]{0,30}expect[a-z]*\b[^.!]{0,30}\bwhat [a-z ]{0,20}(?:get|find|see|receive)/,
];
// Dönüş: { abarti: kullanıcı karikatür/çizgi biçimi istedi, anlati?: "beklenti_gercek" }. Kart ve görsel dil bundan etkilenmez.
export function karakterIstegi(metin) {
  const m = katla(metin), abarti = karikaturIstegi(metin);
  const bg = BEKLENTI_RE.some(r => r.test(m)) || (abarti && /\bbeklenti|\bexpectation/.test(m));
  return { abarti, ...(bg ? { anlati: "beklenti_gercek" } : {}) };
}

// ---- konu: palet ve kart ağırlığı ------------------------------------------------------------------------------------------------
export const KONU_PALET = Object.freeze(["smc-amber", "gece", "kagit", "okyanus", "orman", "mono"]); // "marka" yalnız kullanıcı seçimi
const KONU = Object.freeze([
  // sıra önemlidir: ilk eşleşen alan kazanır
  ["saglik", /\b(?:disci|dis (?:hek|klin|poli|tel|beyaz|sagl)|goz (?:hek|dokt|klin|merk|sagl)|gozluk|klini[kg]|clinic|dental|dentist|sagli[kg]|health|doktor|hastane|eczane|pharmac|ilac(?!la)|psikolog|terapi|fizyo|veteriner)/, "okyanus", { ic: 3, gb: 2, im: 2, kk: 2 }],
  ["doga", /\b(?:organik|tarim|ciftlik|ciftci|bahce|bitki|cicek|peyzaj|dogal(?!gaz)|surdurulebilir|geri donusum|zeytin|bal\b|bali\b|balci|arici|ekoloj|organic|farm(?!a)|garden|plant|sustainab|eco-?friendly|ecolog)/, "orman", { kk: 3, ec: 3, rg: 2 }],
  ["guzellik", /\b(?:kuafor|berber|guzellik|sac bakim|makyaj|kozmetik|cilt bakim|manikur|gece krem|hair|beauty|barber|makeup|cosmetic)/, "kagit", { fm: 3, kl: 2, gb: 2 }],
  ["deniz", /\b(?:deniz(?!li)|tekne|yat |plaj|havuz|balik|temizli[kg]|su aritma|lojistik|kargo|nakliy|turizm|otel|tatil|seyahat|hotel|travel|cleaning|shipping|logistic|pool)/, "okyanus", { im: 3, kk: 2, rg: 2 }],
  ["teknoloji", /\b(?:yazilim|uygulama|teknoloji|siber|sunucu|bulut|yapay zeka|robot|otomasyon|oyun(?!cak)|software|saas|apps?\b|cyber|cloud|automation|gaming|tech\b|technolog)/, "gece", { im: 3, ng: 3, ub: 2, vr: 2 }],
  ["gece", /\b(?:konser|gece|bar|kulup|etkinlik|muzik|sinema|club|night|concert|event|music)\b/, "gece", { ng: 3, hy: 2, kl: 2 }],
  ["sade", /\b(?:moda(?!l)|butik|mimar|ic mimar|tasarim|kuyum|taki(?:lar|si)?\b|luks|fotograf|galeri|fashion|architect|jewel|luxury|design|interior)/, "mono", { fm: 3, kl: 2, gb: 2 }],
  ["kagit", /\b(?:kitap|yayinevi|kirtasiye|egitim|kurs|okul|ogretmen|hukuk|avukat|muhasebe|danisman|sigorta|noter|kahve|kafe|firin|pasta|ekmek|mobilya|emlak|tercume|ceviri|book(?!ing|let)|school|course|tutor|translat|law\b|lawyer|accounting|consult|insurance|coffee|bakery|furniture)/, "kagit", { ec: 3, kk: 2, rg: 2, ic: 2 }],
  ["enerji", /\b(?:spor|fitness|kampanya|indirim|firsat|lansman|restoran|burger|pizza|oto\b|otomobil|otomotiv|arac(?!ili)|insaat|balkon|pencere|tesisat|cephe|boya|tamir|oyuncak|gym|sales?\b|launch|restaurant|auto\b|automotive|construction|repair)/, "smc-amber", { hy: 3, gb: 3, ub: 2, rg: 2 }],
]);
const konuBul = konu => { const m = katla(konu); return KONU.find(k => k[1].test(m)) || null; };
// model paleti yazmazsa ya da geçersiz yazarsa: konu alanı; alan yoksa konudan belirlenimci seçim (rastgele yok, hep amber yok)
export function konuPaleti(konu) {
  const k = konuBul(konu);
  if (k) return k[2];
  let h = 2166136261;
  for (const ch of katla(konu)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  return KONU_PALET[h % KONU_PALET.length];
}
export const k7Palet = (model, konu) => (KONU_PALET.includes(model) ? model : konuPaleti(konu));
// gorselSec agirlik: yalnız konuya uyan kartlar 2–3 kat; konu tanınmazsa undefined (seçim eskisiyle aynı). Karikatür sözü kartı etkilemez.
export const konuAgirlik = konu => konuBul(konu)?.[3];

// ---- plan: alan temizliği --------------------------------------------------------------------------------------------------------
const secili = (x, L) => (typeof x === "string" && L.includes(x.trim().toLowerCase()) ? x.trim().toLowerCase() : undefined);
const adTemiz = x => Array.from(String(typeof x === "string" ? x : "").normalize("NFC").replace(/[\u0000-\u001f\u007f<>{}"'`\\]+/g, " ").replace(/\s+/g, " ").trim()).slice(0, 24).join("").trim();
export const anlatiTemiz = x => secili(x, ANLATI);
// Sahneye yalnız geçerli alanları ekler (s yerinde değişir). Klipli sahnede karakter yok: klip yalnız yazı şeridi + tek vurgu taşır.
export function sahneK7Temizle(x, s) {
  const k = secili(x?.kadraj, KADRAJ), kr = [], gor = new Set();
  if (k) s.kadraj = k;
  for (const o of Array.isArray(x?.karakterler) ? x.karakterler.slice(0, 6) : []) {
    const ad = o && typeof o === "object" ? adTemiz(o.ad) : "", a = katla(ad);
    if (!a || gor.has(a)) continue;
    gor.add(a);
    kr.push({ ad, poz: secili(o.poz, POZ) || "ayakta", ifade: secili(o.ifade, IFADE) || "notr" });
    if (kr.length >= KARAKTER_MAX) break;
  }
  // kuş bakışında ayakta duran kişi çizilemez: kişili sahne orta kadraja döner
  if (kr.length) { s.karakterler = kr; delete s.klip; if (s.kadraj === "ustten") s.kadraj = "orta"; }
  return s;
}
// Otomatik eklenen kişinin iki duruşu (önce → sonra); konudan seçilir ki her karikatür filmi aynı açılışla başlamasın
const DURUS = Object.freeze([
  [["isaret", "dusunceli"], ["omuzsilk", "saskin"]], [["seviniyor", "gulen"], ["cokmus", "uzgun"]], [["ayakta", "mutlu"], ["omuzsilk", "kizgin"]],
  [["yuruyor", "mutlu"], ["cokmus", "saskin"]], [["yaziyor", "dusunceli"], ["omuzsilk", "saskin"]],
]);
const karma = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
// Film düzeyi: en çok 2 farklı kişi (aynı ad her sahnede aynı kişi ve aynı yazımla), ardışık kadraj farklı, karikatür isteğinde en az iki
// sahnede karakter. sahneler yerinde değişir; dönüş uyarı kodları.
export function filmK7Duzelt(sahneler, { abarti = false, dil = "tr", tohum = "" } = {}) {
  const ad = new Map(), uyari = [];
  sahneler.forEach(s => {
    if (!s.karakterler) return;
    s.karakterler = s.karakterler.filter(k => {
      const a = katla(k.ad);
      if (!ad.has(a)) { if (ad.size >= KARAKTER_MAX) return false; ad.set(a, k.ad); }
      k.ad = ad.get(a);
      return true;
    });
    if (!s.karakterler.length) delete s.karakterler;
  });
  if (abarti && !ad.size) {
    const kisi = dil === "en" ? "Customer" : "Müşteri", durus = DURUS[karma(katla(tohum)) % DURUS.length];
    const uygun = sahneler.filter((s, i) => i < sahneler.length - 1 && !s.grafik && !s.veri?.grafik);
    uygun.slice(0, 2).forEach((s, i) => { s.karakterler = [{ ad: kisi, poz: durus[i][0], ifade: durus[i][1] }]; delete s.klip; if (s.kadraj === "ustten") s.kadraj = "orta"; });
    if (uygun.length) uyari.push("karakter_eklendi");
  }
  sahneler.forEach((s, i) => {
    const once = i ? sahneler[i - 1].kadraj : null;
    if (s.kadraj && s.kadraj !== once) return;
    const sonra = sahneler[i + 1]?.kadraj, varsayilan = s.karakterler ? ["orta", "genis", "yakin"] : ["genis", "orta", "yakin", "yandan"];
    s.kadraj = varsayilan.find(k => k !== once && k !== sonra) || varsayilan.find(k => k !== once);
  });
  return uyari;
}
// Temizlenmiş plan yanıtına film düzeyi düzeltmeler (aivideo.js plan); v.k7 yoksa dokunmaz
export function k7Son(v, t) {
  if (v.k7 && t.ok) for (const kod of filmK7Duzelt(t.film.sahneler, { abarti: v.k7.abarti, dil: v.dil, tohum: v.konu })) t.uyarilar.push({ kod });
  return t;
}
// İç not sızıntısı (F8): model kaynaklı rakam bulamayınca bunu ekrana yazıyordu ("Kaynaklı rakam verilmedi"). Plan temizlenmeden önce
// böyle sahneler ve açıklama cümleleri çıkar; en az 2 sahne kalır. Aynı söz kullanıcının kendi metninde varsa dokunulmaz. Girdi değişmez.
const IC_NOT = [
  /\b(?:kaynakli|dogrulanmis)\b[^.!?]{0,40}\b(?:rakam|sayi|veri|istatistik)[a-z]*[^.!?]{0,40}\b(?:yok(?:tur)?|verilmedi|verilmemis|bulunm(?:uyor|adi)|bulunamadi|paylasilmadi|belirtilmedi|eklenmedi)\b/,
  /\b(?:rakam|sayi|veri|istatistik)[a-z]* uydurm(?:uyoruz|uyorum|adik|adim|ayiz|ayacagiz)\b/,
  /\bbrif(?:te|de|inde)?\b[^.!?]{0,40}\b(?:yok(?:tur)?|verilmedi|belirtilmedi|bulunmuyor)\b/,
  /\b(?:sourced|verified|cited)\b[^.!?]{0,30}\b(?:numbers?|figures?|data|stats|statistics)\b[^.!?]{0,30}\b(?:not (?:provided|available|included|in this video)|(?:weren't|wasn't|were never) provided|missing|unavailable)\b/,
  /\b(?:no|without) (?:sourced|verified|cited) (?:numbers?|figures?|data|stats|statistics)\b/,
  /\b(?:we|i)(?: do not| don't| will not| won't| did not| didn't|'re not|'m not| are not| am not) (?:invent|mak(?:e|ing) up|fabricat)[a-z]*[^.!?]{0,20}\b(?:numbers?|figures?|data|stats|statistics)\b/,
];
export const icNot = m => { const s = katla(m); return IC_NOT.some(r => r.test(s)); };
export const k7KulMetin = v => [v.konu, v.kaynakli_rakam, ...(v.zorunlu_ifadeler || []), ...(v.ana_mesajlar || [])].filter(x => typeof x === "string").join(". ");
export function icNotSil(obj, kullanici, uyarilar) {
  if (!obj || typeof obj !== "object" || !Array.isArray(obj.sahneler) || icNot(kullanici)) return obj;
  const notlu = s => Array.isArray(s?.satirlar) && icNot(s.satirlar.filter(x => typeof x === "string").join(" "));
  let yer = Math.max(0, obj.sahneler.length - 2), n = 0;
  const sahneler = obj.sahneler.filter(s => !(yer > 0 && notlu(s) && (yer--, ++n)));
  const c = typeof obj.aciklama === "string" && icNot(obj.aciklama) ? obj.aciklama.split(/(?<=[.!?…])\s+/).filter(x => !icNot(x)).join(" ") : null;
  if (!n && c === null) return obj;
  uyarilar.push({ kod: "ic_not_silindi", sahne: n });
  return { ...obj, sahneler, ...(c === null ? {} : { aciklama: c }) };
}
// revize: istemcinin gönderdiği kadraj tek başına yetmez; kayıtlı ataması k7 taşımayan eski proje eski istemle düzelir. Kayıt yoksa (başka
// gün, silinmiş satır) sahnedeki kadraja güvenilir: k7 yalnız görsel istemdir, hak ya da kredi değiştirmez.
export async function k7Kayit(db, uid, proje, v) {
  let a = null;
  try { a = JSON.parse((await db.prepare("SELECT atama FROM aivideo_yaratici WHERE user_id = ? AND proje_id = ? ORDER BY day DESC LIMIT 1").bind(uid, proje).first())?.atama || "null"); } catch {}
  if (!a || !Array.isArray(a.s) || a.k7?.v === 1) return v;
  for (const x of v.sahneler) { delete x.sahne.kadraj; delete x.sahne.karakterler; }
  const { k7, ...eski } = v;
  return eski;
}
// Filmdeki kişiler (≤2, ilk geçiş sırasıyla)
export function kisiler(sahneler) {
  const ad = [];
  for (const s of sahneler || []) for (const k of s?.karakterler || []) { const a = katla(k.ad); if (a && !ad.some(x => katla(x) === a) && ad.length < KARAKTER_MAX) ad.push(k.ad); }
  return ad;
}

// Kişinin koddaki adı. Kabuk (apps/smc-sahne) ten, saç ve aksesuarı bu ADDAN türetir; ad sabit olsaydı (k1, k2) her müşterinin her
// videosunda aynı kişi çıkardı. Ad projeye ve kişiye göre kabuğun 16 hazır kimliğinden seçilir, müşteri metni taşımaz, atamada saklanır.
// Kişi adı cinsiyeti açıkça söylüyorsa yalnız ona uyan kimlikler aday olur.
const KIMLIK_K = ["ada", "beren", "ece", "lale", "nil", "selin", "yaren", "zeynep"], KIMLIK_E = ["arda", "can", "emre", "kaan", "mert", "ozan", "tuna"];
export const KIMLIK = Object.freeze([...KIMLIK_K, ...KIMLIK_E, "deniz"]);
const KADIN_RE = /\b(?:kadin|kiz|anne|teyze|hala|abla|hanim|gelin|nine|babaanne|anneanne|woman|women|girl|mother|mom|aunt|sister|lady|bride|grandma|waitress)(?:s|si|i|m|lar|ler)?\b/;
const ERKEK_RE = /\b(?:erkek|baba|amca|dayi|abi|agabey|bey|damat|dede|man|men|boy|father|dad|uncle|brother|groom|grandpa|waiter)(?:s|si|i|m|lar|ler)?\b/;
export function kisiKod(ad, tohum, dolu = []) {
  const a = katla(ad), k = KADIN_RE.test(a), e = ERKEK_RE.test(a), aday = (k === e ? KIMLIK : k ? KIMLIK_K : KIMLIK_E).filter(x => !dolu.includes(x));
  let h = 2166136261;
  for (const ch of `${tohum}|${a}`) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return aday[((h ^ (h >>> 13)) >>> 0) % aday.length];
}
export const kisiKodlari = (kr, tohum) => kr.reduce((o, ad) => [...o, kisiKod(ad, tohum, o)], []);
// Geliştir: kalan kişi kod adını korur; yeni kişi yeni yüz alır (ebeveynin bütün kodları dolu sayılır)
export function kodKalit(eb, kr, tohum) {
  const ek = Array.isArray(eb?.kr) ? eb.kr : [], kk = Array.isArray(eb?.kk) ? eb.kk : [], o = [];
  for (const ad of kr) { const j = ek.findIndex(x => katla(x) === katla(ad)); o.push((j >= 0 && kk[j]) || kisiKod(ad, tohum, [...kk, ...o])); }
  return o;
}

// Geliştir çocuğunun kişi sırası: ebeveynde yeri olan kişi yerinde ve aynı kod adında kalır (seçilmeyen sahnelerin kodu o adı çizer);
// artık hiçbir sahnede geçmeyen kişinin yeri yeni kişiye geçer; yer yoksa yeni kişi düşer (≤2).
export function kisiKalit(ebKr, sahneler) {
  const var_ = [];
  for (const s of sahneler || []) for (const k of s?.kr || []) if (!var_.some(x => katla(x) === katla(k.ad))) var_.push(k.ad);
  const yer = (Array.isArray(ebKr) ? ebKr : []).slice(0, KARAKTER_MAX), ayni = x => y => katla(x) === katla(y);
  for (const ad of var_) {
    if (yer.some(ayni(ad))) continue;
    const bos = yer.findIndex(y => !var_.some(ayni(y)));
    if (bos >= 0) yer[bos] = ad; else if (yer.length < KARAKTER_MAX) yer.push(ad);
  }
  return yer;
}

// ---- şemalar -----------------------------------------------------------------------------------------------------------------------
// Eski yaratıcı şemalara kadraj (zorunlu), karakterler (isteğe bağlı; ≤2 sınırı temizleyicide) ve film.anlati eklenir; eski nesneler
// değişmez. aivideo.js çağırır (bu modül hiçbir şey içe aktarmaz).
const D = { type: "string" }, EN = l => ({ type: "string", enum: l }), L = items => ({ type: "array", items });
const N = (properties, required) => ({ type: "object", properties, required, additionalProperties: false });
const sahneSema7 = f => N({ ...f.properties, kadraj: EN(KADRAJ), karakterler: L(N({ ad: D, poz: EN(POZ), ifade: EN(IFADE) }, ["ad", "poz", "ifade"])) },
  [...f.required, "kadraj"]);
const filmSema7 = f => N({ ...f.properties, sahneler: L(sahneSema7(f.properties.sahneler.items)), anlati: EN(ANLATI) }, [...f.required, "anlati"]);
export function k7Semalar(s) {
  const o = s.REVIZE_SEMA_YAR.properties.sahneler.items;
  return { FILM_SEMA_YAR7: filmSema7(s.FILM_SEMA_YAR), FILM_SEMA_YARK7: filmSema7(s.FILM_SEMA_YARK),
    FILM_SEMA_YAR7_VIRAL: filmSema7(s.FILM_SEMA_YAR_VIRAL), FILM_SEMA_YARK7_VIRAL: filmSema7(s.FILM_SEMA_YARK_VIRAL),
    REVIZE_SEMA_YAR7: N({ sahneler: L(N({ ...o.properties, sahne: sahneSema7(o.properties.sahne) }, o.required)) }, ["sahneler"]) };
}

// Kod k7'ye özgü bir yardımcı çağırıyor mu (k6 kabukta yok: kabuk 3 istemciye verilmez, kütüphane adayı olmaz)
export const K7_AD = Object.freeze(["karakter", "balon", "kareler", "etki", "kamera", "grup", "buyukSayi", "yuzluk", "yaris", "olcek", "seri", "kaynak"]);
const K7_KOD_RE = new RegExp(`(?<![A-Za-z0-9_$])y\\s*(?:\\.\\s*|\\[\\s*['"])(?:${K7_AD.join("|")})\\b|\\{[^{}]*\\b(?:${K7_AD.join("|")})\\b[^{}]*\\}\\s*=\\s*y\\b`);
export const k7Kod = kod => typeof kod === "string" && K7_KOD_RE.test(kod);

// ---- veri.k7 işareti (README sözleşmesi) -------------------------------------------------------------------------------------------
// Yalnız sahnenin kendi grafik değerleri; değer uydurulmaz. Kaynaksız rakamda kaynak adı "örnek veri"dir (kabuk ad yoksa "firma verisi" yazar). Kimlik sırası y.veri.sayilar[i] ile aynı: d1 = sayilar[0].
export function k7Veriler(sh, dil) {
  const g = sh?.grafik;
  return (g?.noktalar || []).slice(0, 8).filter(p => Number.isFinite(p?.d)).map((p, i) => ({
    id: `d${i + 1}`, kaynak: "istem", deger: p.d, birim: String(g.birim || "").slice(0, 24), etiket: String(p.e || "").slice(0, 90),
    donem: "", ...(g.kaynakli === true ? {} : { kaynakAd: dil === "en" ? "sample data" : "örnek veri" }),
  }));
}
export const k7Isaret = ({ kart, dil, veriler }) => ({ v: 1, kart: kart || "vr", dil: dil === "en" ? "en" : "tr", veriler: Array.isArray(veriler) ? veriler : [] });

// ---- plan istemi -------------------------------------------------------------------------------------------------------------------
export const PLAN_K7_KURAL = `- kadraj: genis | orta | yakin | ustten | yandan. Ardışık iki sahne aynı kadrajı ve aynı kare düzenini kullanmaz; kapak en çok merak uyandıran kadrajdır.
- karakterler: yalnız sahne bir insanın tepkisini ya da işini gösteriyorsa, en çok 2 kişi; ad kısa rol adıdır ("müşteri", "usta"; gerçek kişi, ünlü yok), aynı kişi her sahnede aynı adla geçer, saçı, yüzü, bedeni değişmez; fark poz, ifade, eşya ve mekândadır. Filmde en çok 2 farklı kişi. Kişili sahnede ustten yok. Espri gözle görülen bir eşyayla anlatılır. Veri ya da nesne sahnesinde alan yazılmaz. Mizah durumdan doğar; kimse mesleği, görünüşü ya da kimliği yüzünden küçük düşürülmez.
- anlati: filmin kurgusu. Kullanıcıya sorulmaz, konudan sen seçersin.
- Kaynaklı rakam yoksa bunu izleyiciye söyleme: satirlar, baslik ve aciklama'da sayının yokluğu, bu kurallar ya da brifin eksiği geçmez ("rakam verilmedi", "sayı uydurmuyoruz" yazılmaz); konuyu sayısız, somut bir durumla anlat.`;
export const ANLATI_TARIF = Object.freeze({
  beklenti_gercek: "beklenti_gercek: önce beklenen, sonra gerçekte olan; aynı kişi iki tarafta farklı poz ve ifadeyle; son sahne işletmenin farkı nasıl kapattığını gösterir",
});
const ORAN_PLAN = Object.freeze({
  "16:9": "Yatay kare: gorsel özneyi bir yanda, yazıyı öbür yanda düşünür; mekân genişliği kullanılır.",
  "1:1": "Kare: özne ortada ya da altta, yazı üst bantta; tek güçlü nesne.",
  "9:16": "Dikey kare: yazı üstte, özne ve mekân alt üçte ikide.",
});
export const PALET_TARIF = "PALET SEÇİMİ: kullanıcı palet seçmedi; film.palet'e konuya uyanı yaz. okyanus: sağlık, temizlik, su, seyahat; orman: doğa, gıda, tarım; kagit: eğitim, danışmanlık, kafe, ev; gece: teknoloji, müzik, etkinlik; mono: moda, mimari, tasarım; smc-amber: enerji, spor, kampanya. marka yazma.";
export function planK7Ek(b) {
  const r = b.k7 && typeof b.k7 === "object" ? b.k7 : {};
  return [
    ORAN_PLAN[b.oran] || "",
    "Her sahnenin gorsel'i üç şeyi somut adıyla söyler: ana özne, mekân, bir ikincil öğe; 3 saniyeden uzun sahnede ikinci bir olay da yazılır.",
    r.abarti ? "KARAKTER İSTEĞİ: kullanıcı karikatür anlatımı istedi; en az iki sahnede karakterler yaz, duruş ve ifade belirgin abartılı olsun." : "",
    r.anlati && ANLATI_TARIF[r.anlati] ? `ANLATI İSTEĞİ: ${ANLATI_TARIF[r.anlati]}.` : "",
    b.paletSec === true ? PALET_TARIF : "",
  ].filter(Boolean).map(x => `\n${x}`).join("");
}

// ---- sahne istemi ------------------------------------------------------------------------------------------------------------------
export const K7_MESAJ_KURAL = `KARE KURALLARI (her sahne): 1) Ana özne + mekân + bir ikincil öğe: özne en büyük; mekân iki-üç büyük şekille kurulur (zemin çizgisi, duvar, tezgâh, raf, pencere, masa), düz boş zemin bırakılmaz; ikincil öğe olayı açıklar. 2) Kadraj SAHNE parçasındaki KADRAJ satırına uyar; komşu sahnenin düzeni ve duruşu tekrarlanmaz. 3) İKİNCİ OLAY satırı varsa o saniyede sahnede gözle görülen yeni bir şey olur (biri tepki verir, kutu açılır, kaynak değişir); yalnız yazı girişi olay sayılmaz. 4) Mekân özneyi ve yazıyı kesmez; rengi p.ikincil ya da globalAlpha 0.15–0.3'tür. p.soluk yazı rengidir, büyük yüzeyde kullanma.
KADRAJ: genis = mekânın tamamı görünür, özne karenin yarısı; orta = özne karenin üçte ikisi; yakin = tek ayrıntı ya da yüz kareyi doldurur; ustten = masa/tezgâha kuş bakışı, eşyalar üstten; yandan = yan görünüş, önde ve arkada iki katman.`;
export const ORAN_SAHNE = Object.freeze({
  "16:9": "ORAN DÜZENİ 16:9: özne bir yanda (x ≈ y.w*0.72), yazı öbür yanda (x y.w*0.06–0.48) sola yaslı: y.metin ve y.kinetik'e hiza:'sol' ver (yazılmazsa x yazının ortasıdır, sol kenardan taşar); sahneden sahneye yan değişebilir. Yazı ve özne aynı yarıda üst üste binmez; kare boydan boya kullanılır, dikey sütun yapma. En küçük yazı y.h/24.",
  "1:1": "ORAN DÜZENİ 1:1: yazı üst y.h*0.30'da, özne ve mekân alt y.h*0.65'te; ya da yazı ve özne yan yana.",
  "9:16": "ORAN DÜZENİ 9:16: yazı üst y.h*0.32'de, özne ve mekân y.h*0.36–0.90 arasında; alt y.h*0.10 boş kalır.",
});

// Ek belgeler: yalnız o aracı kullanan sahnenin (önbelleksiz) iletisinde.
export const KARAKTER_BELGE_MAX = 2816, VERI_BELGE_MAX = 2304;
export const KARAKTER_BELGE = `KARAKTER ARACI (bu sahnede odak öğe karakterdir; ana öğe alanı ve şekil kuralı onunla karşılanır. İnsanı başka yolla çizme):
var a=y.karakter('k1',{x,y,h,poz,ifade,tut,yon,abarti,t}) — x gövde ortası, y AYAK ALTI, h boy. 9:16'da h: genis y.h*0.38–0.42, orta 0.5–0.56, iki kişi 0.4; 1:1'de y.h*0.48–0.56; 16:9'da y.h*0.62–0.7; kol açıklığı ≈ h*0.7, kenara en az bu kadar yer bırak. Ayak zemin çizgisine basar.
poz: ayakta yuruyor kosuyor oturuyor yaziyor tasiyor isaret omuzsilk cokmus seviniyor. ifade: notr mutlu gulen uzgun saskin kizgin dusunceli utangac.
tasiyor her zaman KUTU çizer; başka eşya taşıyan kişi ayakta ya da yuruyor + tut.
Geçiş: poz:['ayakta','omuzsilk'], ifade:['mutlu','saskin'], gec:y.aralik(t,1.6,2.1).
tut: kutu telefon dosya kahve (fincan) tablet tabela buyutec canta kupa (ödül). giysi: tisort gomlek ceket kazak onluk hirka; iki kişide farklı ver, onluk yalnız çalışana. Kişinin yüzü addan gelir: KARAKTERLER satırındaki adı aynen yaz. yon:-1 sola, 1 sağa bakar. abarti 0–1.
y.balon(yazi,a,{bas:1.2,tur:'dusunce'|'bagirma'}): kişinin baş üstüne konuşma balonu; yazı y.veri.metinler'den, balondaki metni y.metin ile yeniden yazma. Balona başın üstünde ≥ y.h*0.2 yer bırak.
y.etki('ter'|'hiz'|'toz'|'unlem',a): karede en çok 2; yalnız başı yazı bandının dışında kalan kişide.
c.save();y.kamera({yakin:2,x,y});…mekân, kişi, balon…;c.restore(): içinde çizilenleri x,y çevresinde yakınlaştırır (1.8–2.2), sahnede tek kez; yakin kadrajda yüz için x,y = baş, baş kadrajda kalır. y.metin c.restore()'dan SONRA yazılır, yoksa taşar.
y.grup(function(c){…}): kişi ile eşya ya da mekân üst üste gelecekse birlikte çizilsin diye grup içine al.
İki tarafı göstermek için (beklenti/gerçek, önce/sonra) kareler (P=[poz1,poz2], I=[ifade1,ifade2] bu sahneye göre senin seçimin; farkı eşya da gösterir: kişinin yanındaki nesne bir karede düzenli, öbüründe dağınık ya da eksik; m=y.veri.metinler; başlık yalnız ≤3 sözcüklü metindir, yoksa baslik verme):
y.kareler(2,{baslik:[m[0],m[1]],yon:y.h>y.w*1.2?'dikey':'yatay',sira:[0,0.9]},function(k,i){
y.kutu(c,k.x-20,k.zemin-20,k.w+40,y.h,{r:0,dolgu:i?y.palet.ikincil:y.palet.vurgu});
var a=y.karakter('k1',{x:k.cx,y:k.zemin,h:k.boy*(y.h>y.w*1.2?0.9:0.66),poz:P[i],ifade:I[i]});
if(i)y.etki('ter',a);});
Kare içinde yalnız k.x k.y k.w k.h k.cx k.zemin k.boy kullan; kare başlığı verdiysen aynı metni yeniden yazma.`;
export const VERI_BELGE = `VERİ ARACI (bu sahnede sayıyı bu araçlar çizer; y.sayac ya da elle çubuk yerine). Kod değer değil KİMLİK yazar; yazı, birim ve binlik ayırıcı kabuktan gelir. Ortak seçenek {x,y,w,h,bas,sure,zemin}; x,y SOL-ÜST köşe; zemin altındaki yüzeyin rengi (y.palet.<ad>).
y.buyukSayi('d1',{…}) tek çarpıcı sayı.
y.yuzluk('d1',{adet:100|10,sekil:'kisi'|'daire'|'kare'}) yüzdeyi 100 ya da 10 parçada gösterir; yalnız yüzde.
y.halka('d1',{…}) tek yüzde.
y.yaris(['d1','d2'],{one:'d1',tur:'sutun'}) 2–6 değeri karşılaştırır (birim aynı).
y.olcek(['d1','d2'],{sekil:'kare'|'daire'}) iki değeri alan olarak karşılaştırır.
y.seri(['d1','d2','d3'],{…}) zaman içinde 3–12 değer.
Ana öğe kuralı bu araçla karşılanır. Sahnede TEK araç, bas:0. Sahne zemini p.ikincil, ortada p.bg tek büyük kart; başlık, araç ve kaynak kartın İÇİNDE, araçta ve kaynakta zemin:y.palet.bg. yuzluk için w ≈ h. Araç alanın en az yarısını kaplar, başlığı üstünde, hiçbir şeyle çakışmaz. Altında y.h*0.07 boşluk bırak: y.kaynak([kimlikler],{x,y,w,zemin:y.palet.bg}) oraya yazılır. Araç t ile kendisi canlanır; 'bas' başlangıç saniyesidir ve sahne bitmeden tamamlanır. Değeri, yüzdeyi ya da etiketi koda yazma, yeni sayı üretme.`;

const say = n => String(Math.round(n * 10) / 10);
// Sahne iletisi eki. v.k7 = { kadraj?, karakterler?: [{kod,ad,poz,ifade}], abarti?, anlati?, veriler?: [{id,etiket,birim}] }. Alan yoksa satır yazılmaz.
export function sahneK7Ek(v, temiz) {
  const k = v.k7 || {}, kr = Array.isArray(k.karakterler) ? k.karakterler : [], vr = Array.isArray(k.veriler) ? k.veriler : [], sure = Number(v.sure) || 3;
  return [
    KADRAJ.includes(k.kadraj) ? `KADRAJ: ${k.kadraj}.` : "",
    sure > 3 ? `İKİNCİ OLAY: ${say(sure * 0.5)}. saniye dolayında.` : "",
    kr.length ? `KARAKTERLER (koddaki ad sabittir): ${kr.map(x => `'${x.kod}' = «${temiz(x.ad)}» poz ${x.poz}, ifade ${x.ifade}`).join("; ")}.` : "",
    kr.length && k.abarti ? "ABARTI İSTEĞİ: kullanıcı karikatür istedi; abarti:0.8, duruş ve mimik büyük, tepki geçişi belirgin. Görsel dil değişmez; kimse küçük düşürülmez." : "",
    kr.length && k.anlati === "beklenti_gercek" ? "ANLATI: beklenti ve gerçek; bu sahne <sahne_anlam>'da ikisini birden anlatıyorsa y.kareler ile yan yana, yalnız birini anlatıyorsa tek kare." : "",
    vr.length ? `VERİ KİMLİKLERİ: ${vr.map(x => `'${x.id}' = «${temiz(x.etiket)}»${x.birim ? ` (${temiz(x.birim)})` : ""}`).join("; ")}.` : "",
    kr.length ? KARAKTER_BELGE.replaceAll("'k1'", `'${kr[0].kod}'`) : "",
    vr.length ? VERI_BELGE : "",
  ].filter(Boolean);
}
