// vpux32c (vpux3/YOL.md §1 vpux32c, §6 D1 + D2; vpux32c/KAPSAM.md) — Viral Pro rakam ve uyarı notu kuralları. Saf modül: D1, ağ, LLM yok;
// içe aktarma yok (aivideo-pro-sema.js bunu içe aktarır; döngü olmasın).
//   metinSayilari(s)        → metindeki sayılar [{ d: [yorumlar], oran }] (saat, 7/24, harfe bitişik "B2B/Q4" sayı değil)
//   sayiKumesi(...metinler) → izinli küme (her sayının bütün yorumları; "10.000" hem 10000 hem 10)
//   rakamDenetle(h, obj, r) → konu biçiminde görünür metindeki kaynaksız oran/rakam: uydurma_oran / uydurma_rakam
//   uyariNotu(istem, dil)   → finans / sağlık / hukuk işaretinde kapanış ve açıklama notu ("Yatırım tavsiyesi değildir.") ya da null
//   aciklamaNotEkle(a, not) → paylaşım açıklamasının sonuna not (ACIKLAMA_MAX içinde; yer yoksa açıklama kısalır)
//   kaynakKur(proje, olgular) → projede sayısı geçen araştırma olguları (proje.kaynaklar; istemci 32d'de gösterir)
// Berkay 25.12 D1: rakam ve oran yasak değil, ama yalnız kaynağı olan: istem (ve revize notu), sunucunun web aramasıyla bulduğu olgular
// (aivideo-pro-arastir.js) ya da yapısal sayılar (sıra numarası / madde sayısı 1…n, hedef ve gerçek süre sn). Yalın yıl (1900–2099, oran
// değilse) serbest: istatistik değil. Kural yalnız konu biçiminde ve yalnız opt.rakam verildiğinde (yönetmen denetimi, /pro/is, ücretsiz
// tekrar); metin düzeltme (vpux216, kullanıcının kendi metni) ve eski çağrılar kural almaz. Denetlenen alanlar başlık, sahne metinleri ve
// kapanış (YOL §5-14). Sıra numarası (1…madde) yalnız sıra bağlamında serbest: "3. adım" geçer, "3 yıl" geçmez (YOL ölçütü). CPU: alan başına tek doğrusal tarama; proje ≤ 16 KB.

const MAX_ACIKLAMA = 2200;   // PRO_SINIR.ACIKLAMA_MAX ile eş (test)
const cp = s => [...s].length;

// ---- sayılar ----
// Sayı belirteci: önünde harf/rakam/ayraç yok ("B2B", "Q4", "H1" sayı değil); binlik ya da ondalık ayraçlı gruplar tek belirteç.
// Saat (09:29, 9:05), 7/24 · 24/7 ve sabit terimler (1:1, 80/20, 1-on-1) önce boşluğa çevrilir. Ardındaki harf serbest ("15dk", "10x" sayıdır).
// Noktalı saat (Türkçe "10.00", "09.30") yalnız saat bağlamında: ardında ek ("10.00'da", "09.30 da") ya da am/pm, önünde saat kelimesi
// ("saat 09.30", "sabah 8.45", "at 9.30") ya da saat aralığı ("09.00–18.00"); saat 0–23, dakika 00–59. Bağlamsız "4.50" sayıdır.
const SAAT_RE = /(?<![\p{L}\d])\d{1,2}:\d{2}(?!\d)/gu;
const YEDI24_RE = /(?<![\p{L}\d])(?:7\/24|24\/7|1:1|80\/20|1[- ]on[- ]1)(?![\d\p{L}])/giu;
const NOKTA_SAAT_RE = /(?<![\p{L}\d.,%])(\d{1,2})\.(\d{2})(?![\d.,])/gu;
const SAAT_ON_RE = /(?:\b(?:saat|sabah|öğle|ogle|öğleden sonra|akşam|aksam|gece|at|by|until|from)\s*|\d{1,2}[.:]\d{2}\s*[-–—]\s*)$/iu;
const SAAT_ARD_RE = /^(?:['’](?:d[ae]|t[ae]|d[ae]n|t[ae]n|y?[ae]|e kadar|a kadar)(?!\p{L})|\s+(?:d[ae]|t[ae])(?!\p{L})|\s*(?:am|pm|a\.m\.|p\.m\.)(?!\p{L})|\s*[-–—]\s*\d{1,2}[.:]\d{2}(?!\d))/iu;
function noktaSaat(t) {
  if (!t.includes(".")) return t;
  return t.replace(NOKTA_SAAT_RE, (m, sa, dk, i) => (Number(sa) <= 23 && Number(dk) <= 59
    && (SAAT_ON_RE.test(t.slice(Math.max(0, i - 24), i)) || SAAT_ARD_RE.test(t.slice(i + m.length, i + m.length + 12))) ? " ".repeat(m.length) : m));
}
const SAYI_RE = /(?<![\p{L}\d.,])\d+(?:[.,]\d+)*/gu;
const ORAN_ON_RE = /(?:%|\b[yY][üu]zde|\bYÜZDE)\s*$/u;
const ORAN_ARD_RE = /^\s*(?:%|percent\b|per cent\b|pct\b)/iu;
// Sıra numarası bağlamı: "1." · "2)" · "3/5" · "4'üncü" · "1st" · "#2" · "Adım 3" · "Step 3" · "No. 1" ya da metnin kendisi yalnız sayı ("3" rozeti)
const SIRA_ON_RE = /(?:#|\b(?:ad[ıi]m|madde|step|tip|no\.?))\s*$/iu;
const SIRA_ARD_RE = /^(?:[.)](?!\d)|\/\d|['’]?(?:inci|[ıi]nc[ıi]|uncu|üncü|nc[ıiuü]|st|nd|rd|th)(?!\p{L}))/iu;
// Yalın yıl (1900–2099) yalnız ardında para / çarpan / sayım birimi yoksa ve önünde para işareti yoksa: "2026 planı" yıl, "1999 TL",
// "$1999", "2000 müşteriye" yıl değil (kaynak ister).
const YIL_DEGIL_ARD_RE = /^\s*(?:TL|₺|USD|EUR|GBP|\$|€|£|lira|dolar|euro|bin(?!\p{L})|milyon|milyar|k(?!\p{L})|x(?!\p{L})|adet|kişi|kisi|müşteri|musteri|firma|şirket|sirket|çalışan|calisan|kullanıcı|kullanici|takipçi|takipci|lead|people|users?(?!\p{L})|customers?|clients?|companies|firms|employees|followers|leads?(?!\p{L})|dk(?!\p{L})|dakika|saniye|sn(?!\p{L})|gün|gun(?!\p{L})|hafta|ay(?!\p{L})|minutes?|hours?|days?|weeks?|months?|seconds?|km|kg)/iu;
const YIL_DEGIL_ON_RE = /(?:[$€£₺]|\b(?:TL|USD|EUR))\s*$/u;
const ANAHTAR = n => (Number.isFinite(n) ? String(Math.round(n * 1e6) / 1e6) : "");
// "10.000" → [10000, 10]; "4,5" → [4.5]; "1.234.567" → [1234567]; "12" → [12]
function yorumlar(t) {
  const ay = t.match(/[.,]/g);
  if (!ay) return [Number(t)];
  const d = [];
  const grup = t.split(/[.,]/);
  if (grup[0].length <= 3 && grup.slice(1).every(g => g.length === 3)) d.push(Number(grup.join("")));
  if (ay.length === 1) d.push(Number(t.replace(",", ".")));
  return d.filter(Number.isFinite);
}
export function metinSayilari(s) {
  if (typeof s !== "string" || !/\d/.test(s)) return [];
  const t = noktaSaat(s.replace(SAAT_RE, " ").replace(YEDI24_RE, " "));
  const l = [];
  for (const m of t.matchAll(SAYI_RE)) {
    const d = yorumlar(m[0]);
    if (!d.length) continue;
    const on = t.slice(Math.max(0, m.index - 8), m.index), ard = t.slice(m.index + m[0].length, m.index + m[0].length + 12);
    const oran = ORAN_ON_RE.test(on) || ORAN_ARD_RE.test(ard);
    l.push({ d, oran, ham: m[0], sira: SIRA_ON_RE.test(on) || SIRA_ARD_RE.test(ard) || t.trim() === m[0],
      yil: !oran && d.length === 1 && /^(?:19|20)\d\d$/.test(m[0]) && !YIL_DEGIL_ARD_RE.test(ard) && !YIL_DEGIL_ON_RE.test(on) });
    if (l.length >= 64) break;
  }
  return l;
}
// Metinlerdeki ve verilen sayıların bütün yorumları → Set (anahtar ANAHTAR)
export function sayiKumesi(...kaynak) {
  const k = new Set();
  for (const x of kaynak) {
    if (typeof x === "number") { if (Number.isFinite(x)) k.add(ANAHTAR(x)); continue; }
    if (Array.isArray(x)) { for (const y of x) for (const v of sayiKumesi(y)) k.add(v); continue; }
    for (const s of metinSayilari(x)) for (const v of s.d) k.add(ANAHTAR(v));
  }
  return k;
}
const icinde = (s, k) => s.d.some(v => k.has(ANAHTAR(v)));
const yilMi = s => s.yil === true;
// madde sayısı: kapak ve kapanış dışındaki değer sahneleri — "madde" ve (vpux41) anlatı yapılarının "an" sahnesi ("5 an" yapısal sayıdır)
const maddeSayisi = sahneler => sahneler.filter((s, i) => s && (s.duzen === "madde" || s.duzen === "an") && i > 0 && i < sahneler.length - 1).length;
// Kullanıcı mesajı satırı için istemdeki sayılar (ilk yorum, artan, tekrarsız, en çok 12)
export function istemSayilari(...metinler) {
  const l = [];
  for (const m of metinler) for (const s of metinSayilari(m)) { const v = s.d[0]; if (!l.includes(v)) l.push(v); }
  return l.sort((a, b) => a - b).slice(0, 12);
}

// r: { istem, not?, olgular?: [{ sayi, metin }], sure_sn? }. obj.bicim konu değilse ya da r yoksa kural yok. Hata: { yol, kod, n } (n = metindeki
// sayının ilk yorumu; onarım satırına "bulunan" olarak gider, kullanıcı metni gitmez). Kod başına alan başına bir hata.
export function rakamDenetle(h, obj, r) {
  if (!r || typeof r !== "object" || obj?.bicim !== "konu" || !Array.isArray(obj.sahneler)) return;
  const sahneler = obj.sahneler;
  const madde = maddeSayisi(sahneler);
  const olgu = Array.isArray(r.olgular) ? r.olgular.filter(o => o && typeof o === "object").slice(0, 8) : [];
  const kaynak = sayiKumesi(r.istem, r.not);
  for (const o of olgu) if (Number.isFinite(o.sayi)) for (const k of olguSayilari(o)) kaynak.add(k);
  // yapısal sayılar: madde sayısı ("4 alışkanlık"), süre (hedef + gerçek sn) her yerde; 1…madde yalnız sıra bağlamında ("3. adım"; "3 yıl" değil)
  const yapi = new Set(kaynak);
  yapi.add(ANAHTAR(madde));
  if (Number.isFinite(r.sure_sn)) yapi.add(ANAHTAR(r.sure_sn));
  if (Number.isInteger(obj.sure_ms)) yapi.add(ANAHTAR(Math.round(obj.sure_ms / 1000)));
  const sira = s => s.sira && s.d.length === 1 && Number.isInteger(s.d[0]) && s.d[0] >= 1 && s.d[0] <= Math.max(madde, 1);
  const bak = (yol, v) => {
    const kodlar = new Set();
    for (const s of metinSayilari(v)) {
      if (s.oran) { if (!icinde(s, kaynak) && !kodlar.has("uydurma_oran")) { kodlar.add("uydurma_oran"); h.push({ yol, kod: "uydurma_oran", n: s.d[0] }); } }
      else if (!yilMi(s) && !sira(s) && !icinde(s, yapi) && !kodlar.has("uydurma_rakam")) { kodlar.add("uydurma_rakam"); h.push({ yol, kod: "uydurma_rakam", n: s.d[0] }); }
    }
  };
  bak("baslik", obj.baslik);
  bak("kapanis", obj.kapanis);
  sahneler.slice(0, 24).forEach((s, i) => {
    if (!s || !Array.isArray(s.metinler)) return;
    s.metinler.slice(0, 16).forEach((m, j) => { if (m && typeof m === "object") bak(`sahneler.${i}.metinler.${j}.metin`, m.metin); });
  });
}

// ---- D2: finans / sağlık / hukuk notu ----
// Deterministik işaret listesi katlanmış istemde (Türkçe harf → ASCII, küçük harf). Dar desenler: "hisse" "hissetmek"i, "invest" "investigate"i,
// "dava" "davet"i, "diyet" yalnız kelime olarak yakalanır. Birden çok alan eşleşirse sıra finans → sağlık → hukuk (tek not).
// İş dili tuzakları not almaz: "stock photo/image/footage", "in/out of stock" (finans değil); "pipeline/customer/account/brand health",
// "health score/check" ve "sağlıklı büyüme" (sağlık değil; "sağlıklı beslenme/atıştırmalık/yaşam" sağlıktır); "hukuk bürosu / law firm /
// avukatlar için" pazarlama konusu (hukuk değil; "hukuki süreç", "dava", "KVKK" hukuktur).
const TR_KATLA = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u" };
export const katlaTr = s => String(s ?? "").slice(0, 4000).replace(/[çğıİöşüâîûÇĞÖŞÜ]/g, c => TR_KATLA[c]).toLowerCase();
export const UYARI = Object.freeze([
  Object.freeze({ alan: "finans", tr: "Yatırım tavsiyesi değildir.", en: "Not financial advice.",
    re: /\b(?:day ?trader|trader|trading|borsa|hisse(?!t)|kripto|crypto|bitcoin|forex|yatirim|invest(?:ing|or|ors|ment|ments)?\b|(?<!\b(?:in|of) )stocks?\b(?! ?(?:photos?|images?|footage|videos?|music|imagery|foto|gorsel|muzik))|temettu|dividend|portfoy|portfolio|kaldirac|leverage)/ }),
  Object.freeze({ alan: "saglik", tr: "Tıbbi tavsiye değildir.", en: "Not medical advice.",
    re: /\b(?:saglik(?!li\b|li (?!beslen|atistirma|yasam|yemek|tarif|uyku|kilo|diyet))|saglikli(?= (?:beslen|atistirma|yasam|yemek|tarif|uyku|kilo|diyet))|diyet\b|ilac|hastalik|tedavi|takviye|kilo ver|(?<!\b(?:pipeline|customer|client|account|brand|business|company|team|financial|seo|site|website|server|system|data|deal|portfolio|channel) )health\b(?! ?(?:score|scores|check|checks|metric|metrics|scorecard))|diet\b|medication|medicine|supplements?\b|treatment|disease)/ }),
  Object.freeze({ alan: "hukuk", tr: "Hukuki tavsiye değildir.", en: "Not legal advice.",
    re: /\b(?:hukuk(?! (?:burosu|burolari|firmasi|firmalari|ofisi|ofisleri))|avukat(?!(?:lar|lara)? (?:icin|ofisi|burosu))|dava(?:si|lar|yi|ya)?\b|mahkeme|kvkk|legal\b(?! ?(?:firm|firms|marketing|tech))|lawyers?\b(?! ?(?:marketing|on linkedin))|attorneys?\b|lawsuits?\b|court\b)/ }),
]);
// → { alan, metin } | null
export function uyariNotu(istem, dil) {
  const t = katlaTr(istem);
  const u = UYARI.find(x => x.re.test(t));
  return u ? { alan: u.alan, metin: dil === "en" ? u.en : u.tr } : null;
}
// Açıklamanın sonuna not; zaten varsa (katlanmış) aynen. Sığmazsa açıklama kod noktasıyla kısalır, not her zaman tam kalır.
export function aciklamaNotEkle(aciklama, not, max = MAX_ACIKLAMA) {
  const a = typeof aciklama === "string" ? aciklama : "";
  if (typeof not !== "string" || !not) return a;
  if (katlaTr(a).includes(katlaTr(not))) return a;
  let govde = a.trimEnd();
  const ayrac = govde ? "\n\n" : "";
  const yer = max - cp(not) - cp(ayrac);
  if (yer <= 0) return [...not].slice(0, max).join("");
  if (cp(govde) > yer) govde = [...govde].slice(0, Math.max(0, yer - 1)).join("").trimEnd() + "…";
  return govde + ayrac + not;
}

// ---- kaynaklar ----
// Bir olgunun "kullanıldı" sayılan sayıları: asıl sayı + metnindeki öteki sayılar (yıl ve ≤ 10 küçük sayılar hariç: yapısal sayılarla
// karışmasın). rakamDenetle olgunun metnindeki bütün sayılara izin verir; burada aynı sayılar kaynakta kalır ki /pro/is'teki yeniden
// denetim (kaynakOlgu) yönetmen denetimiyle aynı sonucu versin.
function olguSayilari(o) {
  const k = [ANAHTAR(o.sayi)];
  for (const s of metinSayilari(typeof o.metin === "string" ? o.metin : "")) if (!yilMi(s) && s.d[0] > 10) for (const v of s.d) k.push(ANAHTAR(v));
  return k;
}
// Projenin görünür metninde (başlık, sahne metinleri, kapanış, seslendirme) sayısı geçen olgular → [{ metin, sayi, kaynak_url, kaynak_ad }]
// (kullanılmayan olgu saklanmaz; sayi /pro/is'te rakam kuralını yeniden kurmak için). Hiç yoksa [].
// Sıra bağlamındaki küçük sayı ("3. adım", 1…madde) kaynağa bağlanmaz: rakamDenetle onu zaten yapısal sayar (kullanılmamış kaynak görünmesin).
export function kaynakKur(proje, olgular) {
  if (!Array.isArray(olgular) || !olgular.length || !proje || typeof proje !== "object") return [];
  const sahneler = Array.isArray(proje.sahneler) ? proje.sahneler : [];
  const ust = Math.max(maddeSayisi(sahneler), 1);
  const metin = [proje.baslik, proje.kapanis];
  for (const s of sahneler.slice(0, 24)) {
    if (!s || typeof s !== "object") continue;
    metin.push(s.seslendirme);
    for (const m of Array.isArray(s.metinler) ? s.metinler.slice(0, 16) : []) if (m && typeof m === "object") metin.push(m.metin);
  }
  const gecen = new Set();
  for (const x of metin) {
    if (typeof x !== "string") continue;
    for (const s of metinSayilari(x)) {
      if (s.sira && s.d.length === 1 && Number.isInteger(s.d[0]) && s.d[0] >= 1 && s.d[0] <= ust) continue;
      for (const v of s.d) gecen.add(ANAHTAR(v));
    }
  }
  return olgular.filter(o => o && Number.isFinite(o.sayi) && olguSayilari(o).some(k => gecen.has(k)))
    .map(o => ({ metin: o.metin, sayi: o.sayi, kaynak_url: o.kaynak_url, kaynak_ad: o.kaynak_ad }));
}
// Revize: önceki projenin kaynakları (sunucunun yazdığı alan) yeni araştırma olgularıyla birlikte veri ve kaynak olarak kalır (araştırma
// gelmese de önceki metindeki kaynaklı "%72" uydurma sayılmaz). → [{ metin, sayi, kaynak_url, kaynak_ad }] (biçim dışı öğe düşer, ≤ 8)
export const kaynakOlguTam = proje => (Array.isArray(proje?.kaynaklar) ? proje.kaynaklar : [])
  .filter(o => o && typeof o === "object" && Number.isFinite(o.sayi) && typeof o.metin === "string" && typeof o.kaynak_url === "string")
  .slice(0, 8).map(o => ({ metin: o.metin, sayi: o.sayi, kaynak_url: o.kaynak_url, kaynak_ad: typeof o.kaynak_ad === "string" ? o.kaynak_ad : "" }));
// iki olgu listesi → tekrarsız (kaynak_url + metin), önce a, en çok 8
export function olguBirlestir(a, b) {
  const l = [], g = new Set();
  for (const o of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
    if (!o || typeof o !== "object") continue;
    const k = `${o.kaynak_url}|${o.metin}`;
    if (g.has(k)) continue;
    g.add(k); l.push(o);
    if (l.length >= 8) break;
  }
  return l;
}
// proje.kaynaklar → rakamDenetle olgu listesi (yalnız sunucunun yazdığı alan; biçim dışı öğe düşer)
export const kaynakOlgu = proje => (Array.isArray(proje?.kaynaklar) ? proje.kaynaklar : [])
  .filter(o => o && typeof o === "object" && Number.isFinite(o.sayi)).slice(0, 8).map(o => ({ sayi: o.sayi, metin: typeof o.metin === "string" ? o.metin : "" }));
