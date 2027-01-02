// AI Video F11 — model kodunun durağan denetimi (sunucu). Asıl sınır istemcideki sandbox'tır (apps/smc-sahne, A şeridi);
// bu denetim açık kaçışları erken reddeder ve kütüphane adaylığını (müşteri metni içermeyen kod) belirler.
// CPU: 12 KB üstü kod baştan reddedilir; tüm taramalar doğrusal düzenli ifadelerdir (ücretsiz plan 10 ms).

import { ikonCoz, IKON_TAKMA_K6 } from "./aivideo-ikon-esle.js";
import { K7_AD } from "./aivideo-k7.js";

export const OZEL_KOD_MAX = 12288;
export const YASAK = [
  "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon", "import", "require", "eval", "Function", "constructor",
  "__proto__", "prototype", "parent", "top", "opener", "window", "self", "globalThis", "document", "cookie", "localStorage",
  "sessionStorage", "indexedDB", "postMessage", "Worker", "setTimeout", "setInterval", "requestAnimationFrame", "location",
  "navigator", "open", "Image", "while", "do", "with", "debugger", "async", "await", "class", "this", "arguments", "callee",
  "caller", "importScripts", "WebAssembly", "Reflect", "Proxy", "SharedWorker", "BroadcastChannel", "MessageChannel",
  "RTCPeerConnection", "Notification", "defineProperty", "getPrototypeOf", "setPrototypeOf",
  // kabuk (apps/smc-sahne/public/k1.html YASAK_SOZ) ile eş: olay hedefi / yığın izi yolları, WebRTC, FontFace
  "frames", "addEventListener", "currentTarget", "srcElement", "target", "ownerDocument", "defaultView", "prepareStackTrace",
  "captureStackTrace", "getThis", "getFunction", "webkitRTCPeerConnection", "FontFace", "fetchLater",
  // belgeden bağımsız yaratılan DOM düğümleri gerçek belgeyi verir; HTML'den kurulan <a> tıklanınca çerçeve gezinir
  "Option", "Audio", "Text", "Comment", "DocumentFragment", "Range", "StaticRange", "Document", "XMLDocument", "DOMParser",
  "innerHTML", "outerHTML", "insertAdjacentHTML", "createContextualFragment", "click", "clientInformation",
  // F12-3: k3 ikon tablosuna erişim/kirletme yolları (test/kotu/ikon-*.js); kabuk zaten korur, sunucu erken reddeder. Object.create
  // eklenmedi: `create` adı çok geniş (meşru değişken/alan adı), kabuk ayrıca dondurulmuş tablo kullanır.
  "__defineGetter__", "__defineSetter__", "__lookupGetter__", "__lookupSetter__", "getOwnPropertyDescriptor", "getOwnPropertyDescriptors",
];
// \b JS tanımlayıcısı için yetmez ($ ve _ kelime içi sayılmalı): elle sınır
const YASAK_RE = new RegExp(`(?<![A-Za-z0-9_$])(${YASAK.join("|")})(?![A-Za-z0-9_$])`);
const BICIM_RE = /^\s*sahne\(\s*function\s*\([\s\S]*\)\s*;?\s*$/;
const BAS_RE = /^\s*sahne\(\s*function\s*\(/;
const KACIS_RE = /\\u|\\x/;
// F12-4b: köşeli parantezle dizgi ERİŞİMİ (a["x"], f()["x"], a[0]['x']) reddedilir; dizi değişmezi (["kahve","ekmek"], f(["a"]), return ["a"])
// serbesttir (kabuk k1–k3 YASAK_BICIM ile aynı ilke; F12-3 ikon önerisiyle model ad dizisi yazınca 7 sahneden 6'sı reddediliyordu).
// Kabuktan sıkı: Unicode harf/rakam, } ' " . sonrası da erişim sayılır; anahtar kelime istisnası nokta sonrası (x.return["a"]) geçmez.
const KOSELI_DIZGI_RE = /[\p{L}\p{N}_$)\]}'".](?<!(?<![\p{L}\p{N}_$.])(?:return|typeof|in|of|case|void|else|yield))\s*\[\s*['"`]/u;
const DIZGI_RE = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g;
const YORUM_RE = /\/\/[^\n]*|\/\*[\s\S]*?\*\//g;
const RAKAM4_RE = /\d{4,}/;
const KELIME_RE = /[\p{L}]{5,}/gu;
export const DIZGI_TEK = 24, DIZGI_TOPLAM = 400;

export const utf8Boy = s => new TextEncoder().encode(s).length;
// F12-3: kodda dizgi sabitiyle çağrılan y.ikon adlarından k3 kabuğunun çözemeyeceği olanlar (kabuk leke çizer). Yalnız günlük içindir;
// kod REDDEDİLMEZ. Çözüm k3 adCoz'un birebir eşi (ikonCoz: büyük/küçük, Türkçe ek, eş anlam) + F12-7f k6 takma adları; en çok 8 benzersiz ad.
// İnceleme: ters tırnaklı ad da sayılır (`${` içeren şablon sayılmaz: ad sınıfında $ yok). Kod ters tırnakla zaten reddedilir; ölçüm içindir.
const IKON_CAGRI_RE = /\by\.ikon\(\s*[A-Za-z_$][\w$]*\s*,\s*(['"`])([^'"`\n$]{1,60})\1/g;
export function ikonBilinmeyen(kod) {
  if (typeof kod !== "string" || kod.length > OZEL_KOD_MAX) return [];
  const l = new Set();
  for (const m of kod.matchAll(IKON_CAGRI_RE)) { if (!ikonCoz(m[2], IKON_TAKMA_K6)) l.add(m[2]); if (l.size >= 8) break; }
  return [...l];
}
// F12-3 inceleme: k3'e özgü yardımcı (y.ikon, y.sekil, y.egri, y.gradyan, y.golge, y.hacim, y.doku) özellik erişimiyle (.ad, ['ad'])
// ya da { … ad … } = yıkımıyla geçiyorsa kod k3 sayılır; düz değişken adı (const doku=…) sayılmaz. Damga (istem_surum) ya da kütüphane
// kaynağı kaybolduğunda (hesap silme kaynak_kod_id'yi NULL yapar) yedek kapıdır: k2 kabukta bu yardımcılar yok. Yanlış pozitif yalnız k2
// istemcinin o kodu almamasıdır (güvenli yön).
const K3_AD = "(?:ikon|sekil|egri|gradyan|golge|hacim|doku)";
const K3_YARDIM_RE = new RegExp(`(?:\\.\\s*|\\[\\s*['"])${K3_AD}\\b|\\{[^{}]*\\b${K3_AD}\\b[^{}]*\\}\\s*=(?!=)`);
export const k3Kod = kod => typeof kod === "string" && K3_YARDIM_RE.test(kod);
const kucuk = s => s.toLocaleLowerCase("tr-TR");
// kelime izi: FNV-1a 32 bit, base36 (müşteri kelimesi düz metin olarak saklanmaz)
export function izKod(k) {
  let h = 0x811c9dc5;
  for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

// Brif/plan metninden ≥5 harfli kelimelerin izleri (küçük harf → izKod). Kodun dizgi/yorumlarında bunlardan biri varsa kod müşteri metni taşıyor
// sayılır ve kütüphaneye aday olmaz. En çok 400 kelime (CPU).
export function izCikar(...metinler) {
  const iz = new Set();
  for (const m of metinler) {
    if (typeof m !== "string" || !m) continue;
    for (const k of kucuk(m.slice(0, 8000)).matchAll(KELIME_RE)) {
      iz.add(izKod(k[0]));
      if (iz.size >= 400) return iz;
    }
  }
  return iz;
}

// → { ok, hata?, ayrinti?, boyut, aday }; hata: boyut | bicim | yasak:<kelime> | kacis | metin
// ayrinti (yalnız bicim): bas | son | satir | dizgi | yorum | erken:<yüzde> | denge (tanı için; istemci kuralı değişmez)
export function denetle(kod, iz = new Set()) {
  if (typeof kod !== "string") return { ok: false, hata: "bicim", boyut: 0, aday: false };
  const boyut = utf8Boy(kod);
  if (boyut < 1 || boyut > OZEL_KOD_MAX) return { ok: false, hata: "boyut", boyut, aday: false };
  if (!BICIM_RE.test(kod)) return { ok: false, hata: "bicim", ayrinti: BAS_RE.test(kod) ? sonEki(kod) : "bas", boyut, aday: false };
  const neden = tekCagri(kod);
  if (neden) return { ok: false, hata: "bicim", ayrinti: neden, boyut, aday: false };
  if (kod.includes("`")) return { ok: false, hata: "yasak:`", boyut, aday: false };
  if (KACIS_RE.test(kod)) return { ok: false, hata: "kacis", boyut, aday: false };
  if (KOSELI_DIZGI_RE.test(kod)) return { ok: false, hata: "yasak:[", boyut, aday: false };
  const y = YASAK_RE.exec(kod);
  if (y) return { ok: false, hata: `yasak:${y[1]}`, boyut, aday: false };
  return { ok: true, boyut, aday: adayMi(kod, iz) };
}

// sahne( ile açılan parantez yalnız son ")" ile kapanmalı: "sahne(function(){});başka()" gibi çağrı dışı kod biçim hatasıdır.
// Dizgi ve yorum içi parantezler sayılmaz; düzenli ifade değişmezindeki dengesiz parantez reddedilir (güvenli yön). Doğrusal tarama.
function tekCagri(kod) {
  const bas = kod.indexOf("("), son = kod.lastIndexOf(")");
  let d = 0;
  for (let i = bas; i <= son; i++) {
    const ch = kod[i];
    if (ch === '"' || ch === "'") {
      for (i++; i <= son && kod[i] !== ch; i++) { if (kod[i] === "\\") i++; else if (kod[i] === "\n") return "satir"; }
      if (i > son) return "dizgi";
      continue;
    }
    if (ch === "/" && kod[i + 1] === "/") { const j = kod.indexOf("\n", i); if (j < 0 || j > son) return "yorum"; i = j; continue; }
    if (ch === "/" && kod[i + 1] === "*") { const j = kod.indexOf("*/", i + 2); if (j < 0 || j > son) return "yorum"; i = j + 1; continue; }
    if (ch === "(") d++;
    else if (ch === ")" && --d === 0 && i !== son) return `erken:${Math.round((100 * i) / kod.length)}`;
    if (d < 0) return "denge";
  }
  return d === 0 ? "" : "denge";
}

// Ölçülü onarım (yalnız denetim "satir" verdiyse çağrılır): model kodu JSON dizgisine yazarken JS'teki "\\n" kaçışını tek kaçışla yazınca
// dizgi değişmezinin içine çıplak satır sonu düşer (JS'te sözdizimi hatası). Dizgi içindeki satır sonu "\\n" kaçışına çevrilir; anlam aynı kalır.
// Dizgi dışı ve yorum içi hiçbir şey değişmez. Sonuç yine denetle'den geçmek zorunda (çağıran denetler). Doğrusal tarama.
export function onar(kod) {
  if (typeof kod !== "string" || kod.length > OZEL_KOD_MAX) return kod;
  let out = "", q = "";
  for (let i = 0; i < kod.length; i++) {
    const ch = kod[i];
    if (q) {
      if (ch === "\\") { out += ch + (kod[i + 1] ?? ""); i++; continue; }
      if (ch === "\r") { if (kod[i + 1] !== "\n") out += "\\n"; continue; }
      if (ch === "\n") { out += "\\n"; continue; }
      if (ch === q) q = "";
      out += ch;
      continue;
    }
    if (ch === "/" && kod[i + 1] === "/") { const j = kod.indexOf("\n", i); const e = j < 0 ? kod.length : j; out += kod.slice(i, e); i = e - 1; continue; }
    if (ch === "/" && kod[i + 1] === "*") { const j = kod.indexOf("*/", i + 2); const e = j < 0 ? kod.length : j + 2; out += kod.slice(i, e); i = e - 1; continue; }
    if (ch === '"' || ch === "'") q = ch;
    out += ch;
  }
  return out;
}

// F12-7d 2b: dizgi ve yorum içi aynı uzunlukta boşlukla örtülür (satır sonu kalır); kalan kod yalnız tanımlayıcı/parantez taraması içindir.
// Kapanmamış dizgi/yorum sonuna dek örtülür. Doğrusal tarama.
export function maskele(kod) {
  if (typeof kod !== "string") return "";
  let out = "";
  for (let i = 0; i < kod.length; i++) {
    const ch = kod[i];
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      for (; j < kod.length && kod[j] !== ch && kod[j] !== "\n"; j++) if (kod[j] === "\\") j++;
      const e = Math.min(kod.length, j + 1);
      out += ch + " ".repeat(Math.max(0, e - i - 2)) + (e - i >= 2 ? kod[e - 1] : "");
      i = e - 1;
      continue;
    }
    if (ch === "/" && (kod[i + 1] === "/" || kod[i + 1] === "*")) {
      const j = kod[i + 1] === "/" ? kod.indexOf("\n", i) : kod.indexOf("*/", i + 2);
      const e = j < 0 ? kod.length : kod[i + 1] === "/" ? j : j + 2;
      out += kod.slice(i, e).replace(/[^\n]/g, " ");
      i = e - 1;
      continue;
    }
    out += ch;
  }
  return out;
}

// F12-7d 2b: çıplak yardımcı onarımı. İstem listesi y. öneksiz yazıldığında model golge(c,{…}) yazdı ve kabukta ReferenceError oldu
// (kosu-26/27). k5 YARDIM anahtarlarından biri önünde '.' ya da harf/rakam/_/$ olmadan ve ardından '(' ile (ease/efekt nesnesinde '.' ile)
// geçiyorsa başına y. eklenir. Kodun herhangi bir yerinde yerel tanımlı ad (function ad, const/let/var ad, {…}/[…] yıkımı, parametre,
// ad = atama) hiç dokunulmaz (güvenli yön). Dizgi/yorum içi değişmez. Belirlenimci, LLM yok, ret yok: { kod, n } (n eklenen önek sayısı).
export const CIPLAK_AD = Object.freeze(["ease", "aralik", "vurus", "metin", "kinetik", "daire", "kutu", "ok", "cizgi", "cubuk", "halka", "parcacik",
  "izgara", "gurultu", "sayac", "efekt", "ikon", "sekil", "egri", "gradyan", "golge", "hacim", "doku"]);
const CIPLAK_RE = new RegExp(`(?<![\\p{L}\\p{N}_$.])(?:(${CIPLAK_AD.join("|")})(?=\\s*\\()|(ease|efekt)(?=\\s*\\.))`, "gu");
// video3 F6: k7 yardımcıları yalnız k7 istemiyle üretilen kodda onarılır (k6 kabuğunda yoklar); eski yollar CIPLAK_RE ile aynı kalır
const CIPLAK7_RE = new RegExp(CIPLAK_RE.source.replace("halka|", `halka|${K7_AD.join("|")}|`), "gu");
const AD_RE = /[\p{L}_$][\p{L}\p{N}_$]*/gu;
function yerelAdlar(m) {
  const s = new Set(), ekle = t => { for (const a of t.matchAll(AD_RE)) s.add(a[0]); };
  for (const x of m.matchAll(/\b(?:const|let|var)\s+([\p{L}_$][\p{L}\p{N}_$]*)/gu)) s.add(x[1]);
  for (const x of m.matchAll(/\b(?:const|let|var)\s*([{[][^=;]*?[}\]])\s*=/gu)) ekle(x[1]);
  for (const x of m.matchAll(/\bfunction\b\s*([\p{L}_$][\p{L}\p{N}_$]*)?\s*\(([^)]*)\)/gu)) { if (x[1]) s.add(x[1]); ekle(x[2]); }
  for (const x of m.matchAll(/\(([^()]*)\)\s*=>/gu)) ekle(x[1]);
  for (const x of m.matchAll(/([\p{L}_$][\p{L}\p{N}_$]*)\s*=>/gu)) s.add(x[1]);
  for (const x of m.matchAll(/(?<![\p{L}\p{N}_$.])([\p{L}_$][\p{L}\p{N}_$]*)\s*=(?![=>])/gu)) s.add(x[1]);
  for (const x of m.matchAll(/\bcatch\s*\(([^)]*)\)/gu)) ekle(x[1]);
  return s;
}
// İnceleme W1: ad(…) ardından '{' geliyorsa bu bir çağrı değil, nesne/sınıf metot kısayoludur ({ daire(c){…} }, get/set/async/*);
// önüne y. eklemek SyntaxError olur. Kapanış maskeli metinde parantez dengesiyle bulunur; dengesizse de dokunulmaz (güvenli yön).
// (CF Workers'ta new Function yasak, bu yüzden ayrıştırma denetimi yerine yapısal bakılır.)
function metotMu(m, i) {
  let j = m.indexOf("(", i);
  if (j < 0) return true;
  for (let d = 0; j < m.length; j++) {
    if (m[j] === "(") d++;
    else if (m[j] === ")" && --d === 0) break;
  }
  if (j >= m.length) return true;
  for (j++; j < m.length && /\s/.test(m[j]); j++);
  return m[j] === "{";
}
export function ciplakOnar(kod, re = CIPLAK_RE) {
  if (typeof kod !== "string" || !kod || kod.length > OZEL_KOD_MAX) return { kod, n: 0 };
  const m = maskele(kod), yerel = yerelAdlar(m), yer = [];
  for (const x of m.matchAll(re)) if (!yerel.has(x[1] || x[2]) && !(x[1] && metotMu(m, x.index))) yer.push(x.index);
  if (!yer.length) return { kod, n: 0 };
  let out = "", i = 0;
  for (const j of yer) { out += kod.slice(i, j) + "y."; i = j; }
  return { kod: out + kod.slice(i), n: yer.length };
}

// denetle + gerekirse onarım: { ...denetim, kod } (kod onarıldıysa yeni hali, onarim:true)
// "son:<ek>": kod doğru başlıyor ama ")" ya da ");" ile bitmiyor; ek son 3 dolu karakterdir, noktalama dışı "x" olur (tanı içindir,
// kullanıcı metni taşımaz).
// ":<n>" son "})" sonrasındaki karakter sayısı (yoksa -1): kuyruk metni mi, yarıda kesilme mi ayırt edilir.
function sonEki(kod) {
  const k = kod.trimEnd(), t = k.slice(-3), j = k.lastIndexOf("})");
  return "son:" + t.replace(/[^(){}[\];,.'"/*`]/g, "x") + ":" + (j < 0 ? -1 : k.length - j - 2);
}

// Kuyruk kesme: sondan geriye en çok KUYRUK_DENEME ")" noktasında kesip ";" eklenir; tam denetimden geçen ilk (en uzun) aday döner.
const KUYRUK_DENEME = 8;
function kuyrukKes(kod, iz) {
  let j = kod.length;
  for (let n = 0; n < KUYRUK_DENEME; n++) {
    j = kod.lastIndexOf(")", j - 1);
    if (j < 0) return null;
    const k = kod.slice(0, j + 1) + ";", d = denetle(k, iz);
    if (d.ok) return { d, k };
  }
  return null;
}

// Ölçülü son onarımı (yalnız denetim "son" verdiyse): sondaki yorum ve fazla ";"/"," atılır, kapanmamış çağrıya ")" eklenir.
// Gövdeye dokunmaz; sonuç yine denetle'den geçmek zorunda (tek çağrı + denge burada da aranır).
export function onarSon(kod) {
  if (typeof kod !== "string" || kod.length > OZEL_KOD_MAX) return kod;
  let t = kod.trimEnd();
  for (let tur = 0; tur < 4; tur++) {
    const once = t;
    if (t.endsWith("*/")) { const j = t.lastIndexOf("/*"); if (j > 0) t = t.slice(0, j).trimEnd(); }
    const sat = t.lastIndexOf("\n");
    if (sat >= 0 && /^\s*\/\//.test(t.slice(sat + 1))) t = t.slice(0, sat).trimEnd();
    t = t.replace(/[;,]+$/, "").trimEnd();
    if (t === once) break;
  }
  if (t.endsWith("}")) t += ")";
  return t + ";";
}

// Biçim reddinde yalnız iki ölçülü onarım denenir: "satir" (onar) ve "son" (onarSon; ardından gerekirse onar). Geçemezse ilk ret döner.
// onarim: uygulanan onarım(lar)ın adı.
// F12-7d 2b: önce çıplak yardımcı onarımı denenir; onarılan kod denetimden geçerse o döner (ciplak: n, onarim adına "ciplak" eklenir),
// geçmezse (ör. önek 12 KB'ı aştırdı) özgün kodla eski yol aynen çalışır.
export function denetleOnar(kod, iz = new Set(), { k7 = false } = {}) {
  const c = ciplakOnar(kod, k7 ? CIPLAK7_RE : CIPLAK_RE);
  if (c.n) {
    const r = denetleOnarBicim(c.kod, iz);
    if (r.ok) return { ...r, ciplak: c.n, onarim: r.onarim ? `${r.onarim}+ciplak` : "ciplak" };
  }
  return denetleOnarBicim(kod, iz);
}
function denetleOnarBicim(kod, iz) {
  const d = denetle(kod, iz);
  if (d.ok || d.hata !== "bicim" || typeof kod !== "string") return { ...d, kod };
  let k2, ad;
  if (d.ayrinti === "satir") { k2 = onar(kod); ad = "satir"; }
  else if (typeof d.ayrinti === "string" && d.ayrinti.startsWith("son")) { k2 = onarSon(kod); ad = "son"; }
  else return { ...d, kod };
  let d2 = denetle(k2, iz);
  if (!d2.ok && d2.ayrinti === "satir") { k2 = onar(k2); d2 = denetle(k2, iz); ad += "+satir"; }
  if (!d2.ok && ad.startsWith("son")) {
    const r = kuyrukKes(kod, iz) || kuyrukKes(onar(kod), iz);
    if (r) { d2 = r.d; k2 = r.k; ad = "kuyruk"; }
  }
  return d2.ok ? { ...d2, kod: k2, onarim: ad } : { ...d, kod };
}

function adayMi(kod, iz) {
  if (RAKAM4_RE.test(kod)) return false;
  let toplam = 0;
  const parca = [];
  for (const m of kod.matchAll(DIZGI_RE)) {
    const ic = m[0].length - 2;
    if (ic > DIZGI_TEK) return false;
    toplam += ic;
    if (toplam > DIZGI_TOPLAM) return false;
    parca.push(m[0]);
  }
  for (const m of kod.matchAll(YORUM_RE)) parca.push(m[0]);
  if (!iz.size || !parca.length) return true;
  for (const k of kucuk(parca.join(" ")).matchAll(KELIME_RE)) if (iz.has(izKod(k[0]))) return false;
  return true;
}

// F14-3 klip sahnesi (k5 (b) seçeneği): atamadaki klip kaydı geçerli mi (aivideo-klip.js de bunu kullanır; döngüsel içe aktarma olmasın diye burada).
export const klipGecerli = o => !!o && typeof o === "object" && Number.isFinite(o.id) && typeof o.url === "string" && /^https:\/\/videos\.pexels\.com\//.test(o.url);
// K5: kütüphane kaynaklı sahne zemini {kaynak:"varlik", id, tur} (plan süzgecinden geçmiş kullanıcı varlığı; adres saklanmaz, istemci
// GET /app/varlik/:id/imza ile alır). Pexels kaydı değildir (klipGecerli false): Klibi değiştir/klipListe ona dokunmaz.
export const varlikKlipGecerli = o => !!o && typeof o === "object" && o.kaynak === "varlik" && Number.isSafeInteger(o.id) && o.id > 0 && ["gorsel", "logo", "video"].includes(o.tur);

// Klip sahnesi kodunun belirlenimci denetimi (denetle()'den SONRA, yalnız klip sahnesinde). "" geçer; yoksa ret nedeni:
// "klip:zemin" tam kare dolgu ya da doku (klibi örter), "klip:kart" bir metin çağrısından (y.metin, y.kinetik, fillText/strokeText) önce
// (bir önceki metinden beri) geçerli kart yok, "klip:rakam" insanlı klipte sayı/sayac (Ö7: insan üstüne rakam/iddia yazılmaz).
// F14-5c (R1/R2, k5 uyumu): kart YALNIZ y.kutu'dur (k5 G4b grupsuz ham fillRect/roundRect'i atlayabilir); dolgusuz yalnız cizgi'li
// kutu kart değildir; statik çözülen globalAlpha < 1 ya da dolgu dizgisinde α < 0.9 (rgba/hsla, #RGBA/#RRGGBBAA, transparent) kart
// sayılmaz. Çözülemeyen değer (ifade, değişken, palet) eski davranışta kalır: kart sayılır. Dizgi ve yorumlar taranmadan önce atılır.
const KLIP_TAM_RE = /(?:\.(?:fillRect|rect|roundRect)\(|(?<![A-Za-z0-9_$])y\.kutu\(\s*[A-Za-z_$][\w$]*\s*,)\s*(?:0|-[\w.$]+)\s*,\s*(?:0|-[\w.$]+)\s*,\s*(?:y\.w|c\.canvas\.width|[wW])(?![\w$.])[^,;)]*,\s*(?:y\.h|c\.canvas\.height|[hH])(?![\w$.])/;
const KLIP_DOKU_RE = /(?<![A-Za-z0-9_$])y\.doku\(/;
const KLIP_SIRA_RE = /(?<![A-Za-z0-9_$])y\.(metin|kinetik|kutu)\(|\.(?:fillText|strokeText)\(|\.globalAlpha\s*([*\/+-]?)=(?!=)\s*([^;,)}\n]*)|\.(save|restore)\(\s*\)/g;
const KLIP_RAKAM_RE = /(?<![A-Za-z0-9_$])sayilar(?![A-Za-z0-9_$])|\.sayac\(/;
const KLIP_SAYI_RE = /^\+?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const KLIP_ACIK = { "(": ")", "[": "]", "{": "}" };
// Tek doğrusal geçiş: her açılan parantez için kapanış konumu ve üst düzey virgülleri (iç içe çağrıda ikinci dereceye düşmez).
function klipParantez(k) {
  const harita = new Map(), yigin = [];
  for (let i = 0; i < k.length; i++) {
    const ch = k[i];
    if (KLIP_ACIK[ch]) yigin.push({ i, ch, v: [] });
    else if (ch === ",") { if (yigin.length) yigin[yigin.length - 1].v.push(i); }
    else if (ch === ")" || ch === "]" || ch === "}") {
      const u = yigin.pop();
      if (u && KLIP_ACIK[u.ch] === ch) harita.set(u.i, { son: i, v: u.v });
      else if (u) yigin.push(u);
    }
  }
  return harita;
}
// Dolgu dizgisinin statik α'sı (bilinmiyorsa 1): hex alfa, rgba/hsla (virgül ya da "/" sözdizimi, yüzde), transparent.
function klipAlfa(r) {
  const s = r.trim().toLowerCase();
  if (s === "transparent") return 0;
  let m = /^#([0-9a-f]{4}|[0-9a-f]{8})$/.exec(s);
  if (m) return m[1].length === 4 ? parseInt(m[1][3] + m[1][3], 16) / 255 : parseInt(m[1].slice(6), 16) / 255;
  m = /^(?:rgb|hsl)a?\(([^)]*)\)$/.exec(s);
  if (!m) return 1;
  const p = m[1].includes("/") ? m[1].split("/")[1] : m[1].split(",")[3];
  if (p === undefined) return 1;
  const a = p.trim(), n = parseFloat(a);
  if (!/^[+]?(?:\d+\.?\d*|\.\d+)%?$/.test(a) || !Number.isFinite(n)) return 1;
  return a.endsWith("%") ? n / 100 : n;
}
// y.kutu çağrısı kart mı: seçeneksiz / dolgulu / çözülemeyen seçenek → evet; yalnız cizgi (dolgu yok ya da null/undefined/'') → hayır;
// dolgu tek dizgi değişmeziyse α < 0.9 → hayır.
function klipKutuKart(k, ac, harita, dizgi) {
  const a = harita.get(ac);
  if (!a || a.v.length < 5) return true;
  const o = k.slice(a.v[4] + 1, a.v[5] ?? a.son), bas = o.search(/\S/);
  if (bas < 0 || o[bas] !== "{") return true;
  const ob = a.v[4] + 1 + bas, oh = harita.get(ob);
  if (!oh || k.slice(oh.son + 1, a.v[5] ?? a.son).trim()) return true;
  let dolgu, cizgi = false, belirsiz = false;
  for (let j = 0, i0 = ob + 1; j <= oh.v.length; j++) {
    const i1 = j < oh.v.length ? oh.v[j] : oh.son, g = k.slice(i0, i1);
    i0 = i1 + 1;
    const m = /^\s*([A-Za-z_$][\w$]*)\s*(:?)/.exec(g);
    if (!m) { if (g.trim()) belirsiz = true; continue; }
    if (!m[2]) { if (m[1] === "dolgu") dolgu = null; else if (m[1] === "cizgi") cizgi = true; continue; }
    if (m[1] === "cizgi") cizgi = true;
    if (m[1] !== "dolgu") continue;
    const d = g.slice(m[0].length).trim(), i = i1 - g.length + g.indexOf(d, m[0].length);
    if (d === "null" || d === "undefined" || d === "void 0") dolgu = "";
    else if (d === "''") dolgu = dizgi.has(i) ? dizgi.get(i) : null;
    else dolgu = null;
  }
  if (dolgu === undefined || dolgu === "") return belirsiz || !cizgi;
  return dolgu === null || klipAlfa(dolgu) >= 0.9;
}
export function klipDenetle(kod, { kisi = false } = {}) {
  if (typeof kod !== "string") return "klip:zemin";
  const k0 = kod.replace(YORUM_RE, " "), dizgi = new Map();
  let k = "", son = 0;
  for (const m of k0.matchAll(DIZGI_RE)) { k += k0.slice(son, m.index); dizgi.set(k.length, m[0].slice(1, -1)); k += "''"; son = m.index + m[0].length; }
  k += k0.slice(son);
  if (KLIP_TAM_RE.test(k) || KLIP_DOKU_RE.test(k)) return "klip:zemin";
  let kart = false, alfa = 1, harita = null;
  const yigin = [];
  for (const m of k.matchAll(KLIP_SIRA_RE)) {
    if (m[4]) { if (m[4] === "save") yigin.push(alfa); else if (yigin.length) alfa = yigin.pop(); continue; }
    if (m[3] !== undefined) {
      const v = m[3].trim(), n = KLIP_SAYI_RE.test(v) ? Number(v) : NaN;
      alfa = !Number.isFinite(n) ? null : !m[2] ? n : m[2] === "*" && alfa !== null ? alfa * n : null;
      continue;
    }
    if (m[1] === "kutu") {
      if (alfa !== null && alfa < 1) continue;
      harita ??= klipParantez(k);
      if (klipKutuKart(k, m.index + m[0].length - 1, harita, dizgi)) kart = true;
      continue;
    }
    if (!kart) return "klip:kart";
    kart = false;
  }
  if (kisi && KLIP_RAKAM_RE.test(k)) return "klip:rakam";
  return "";
}
