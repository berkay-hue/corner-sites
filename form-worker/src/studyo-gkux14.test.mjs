// node --test src/studyo-gkux14.test.mjs — 26.12 Görsel ve karusel gkux14 [kabuk + ortak: K + MD] (gkux YOL §1 gkux14; GR-A4-2, DG-A4-5,
// AK-A5-3 "üç Planla", Y4). Kayıt bilgisi tek yerde: başlığın altındaki bilgi satırı (#son-not) "Geçmiş’e kaydedildi · 29 Aralık 14:05’e kadar
// duruyor · Geçmişi aç" (igux9 dili, O10); eski yeşil şerit (#kayit-not) gizli; geri yüklemede an k.ts + 3 gün (gün sayısı yok); kayıt hatasında
// aynı satır kit ck-uyari--uyari (+ medya kaydında "Tekrar dene"); Görsel/Video cfg kayitPlanla:false; satır içi bağlantı ≥ --hedef;
// karusel kipinde "slayt" (Video'da "sahne"). Kabuk fonksiyonları kaynaktan kesilip küçük sahte DOM'da çalışır (studyo-l14.test.mjs deseni).
process.env.TZ = "Europe/Istanbul";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KABUK = oku("assets/studyo-kabuk.js");
const MD = oku("assets/studyo-medya.js");
const SC = oku("assets/studyo.css");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- sahte DOM (studyo-l14 domOge + firstChild + dinleyici çağırma) ---- */
function domOge(tag, id) {
  const o = {
    tagName: tag.toUpperCase(), id: id || "", hidden: false, children: [], attrs: {}, _t: "", parentNode: null, type: "", dinle: {}, jc: "", href: "",
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }, get className() { return [...this.classList._s].join(" "); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, tikla() { (this.dinle.click || []).forEach((f) => f()); },
    appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c, ref) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    /* li2ux10: kayitSimge kutunun simgesini böyle arar */
    querySelector(s) { const c = s.slice(1); return this.children.find((x) => x.classList.contains(c) || (x.attrs.class || "").split(" ").includes(c)) || null; },
    removeChild(c) { this.children.splice(this.children.indexOf(c), 1); c.parentNode = null; return c; },
    get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; },
    get firstChild() { return this.children[0] || null; },
    contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._t = String(v); this.children = []; },
  };
  return o;
}
/* görünen metin: gizli parçalar sayılmaz */
const gorunen = (e) => (e.hidden ? "" : e._t + e.children.map(gorunen).join(""));

const KOD = ["function sonNotKaldir(", "var NS=", "function noktaIkon(", "function sonBas(", "function sonMenu(", "function sonMenuGoster(", "var satirSinif=", "function sonSatir(", "function sonNot(",
  "function kayitNot(", "function kayitNot0(", "function kayitBilgiMetin(", "var SAAT_YON_BIR=", "function saatYon(", "function silinmeAn(", "function kayitBekleniyor(", "function kayitHataMetin(", "var SAYI_EK=", "function sayiEk(", "function kesikMetin(", "function kesikOzet(", "function kayitHataEk(",
  "function uyariSimge(", "function kayitSimge(", "function kayitHataYaz(", "var hasOwn=", "function medyaHata(", "function medyaTamam(", "function kayitTekrar(", "function medyaGonder(", "function medyaYerelYaz("];

/* yer: grup (Görsel/LinkedIn/IG/Reels: iki uca yaslı başlık satırı), video (kayıt notu başlık şeridinde), blog (sarmalı satır) */
function sahne({ yer = "grup", en = false, jeton = "tok", ornek = false, cfg = { kind: "carousel", sonVer() {}, taslakId: (ids) => ids[0], kayitPlanla: false }, fetchFn = null } = {}) {
  const kok = domOge("div", "d-sonuc"), ust = domOge("div"), h = domOge("h2", "sonuc-baslik"), yt = domOge("button", "yeni-taslak"), kn = domOge("p", "kayit-not");
  ust.className = "st-sonuc-ust"; ust.jc = yer === "blog" ? "normal" : "space-between"; kn.className = "not not-ok"; kn.hidden = true;
  h.textContent = "Karusel taslağın"; ust.appendChild(h); ust.appendChild(yt);
  kok.appendChild(ust); (yer === "video" ? ust : kok).appendChild(kn);
  const bul = (sec) => { const [a, b] = sec.split(" "); const gez = (x, id) => { for (const c of x.children) { if (c.id === id) return c; const r = gez(c, id); if (r) return r; } return null; };
    const e = gez(kok, a.slice(1)); if (!b) return e; if (!e) return null; const ara = (x) => { for (const c of x.children) { if (c.tagName === b.toUpperCase()) return c; const r = ara(c); if (r) return r; } return null; }; return ara(e); };
  const k = { durum: [], planla: [], avpt: [], hakem: 0, sina: 0, fetch: [], ls: new Map() };
  const belge = { activeElement: null, createElementNS: (ns, t) => domOge(t), createTextNode: (t) => { const n = domOge("#text"); n._t = String(t); return n; } };
  const ctx = {
    d: belge, EN: en, T: (tr, e) => (en ? e : tr), $: bul, String, Number, isFinite, Object, JSON, Array, Date: SahteDate, cfg, D: { plan: "pro" },
    el: (t, c, i) => { const e = domOge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    getComputedStyle: (u) => ({ justifyContent: u.jc }), window: { ck: { baslat() {} } }, sonTemizle() {},
    koruK: (x, f) => f(), oturumSina() { k.sina++; }, hesapYol: (kayit) => (en ? "/en/hesap/login" : "/hesap/giris") + (kayit ? "#kayit" : "?r=/gorsel"), hakemGizle() { k.hakem++; }, planlaYaz: (id) => k.planla.push(id), avptYaz: (id) => k.avpt.push(id), durum: (m) => k.durum.push(m),
    ORNEK_KIP: ornek, oturumJeton: () => jeton, sonAcik: () => !!(cfg && cfg.sonVer), SON_GUN: 3 * 864e5,
    medyaS: {}, medyaB: {}, medyaT: {}, API: "https://api.example", clearTimeout() {}, setTimeout() { return 1; },
    depo: (a, v) => { if (v == null) k.ls.delete(a); else k.ls.set(a, v); }, localStorage: { setItem: (a, v) => k.ls.set(a, v) },
    fetch: (u, o) => { k.fetch.push({ u, body: o.body, keepalive: o.keepalive }); return fetchFn ? fetchFn(u, o) : Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) }); },
  };
  ctx.window.fetch = ctx.fetch;
  vm.createContext(ctx);
  vm.runInContext(KOD.map((b) => kes(KABUK, b)).join("\n") + "\nthis.f={sonNot:sonNot,sonNotKaldir:sonNotKaldir,kayitNot:kayitNot,silinmeAn:silinmeAn,kayitHataEk:kayitHataEk,medyaGonder:medyaGonder,kayitTekrar:kayitTekrar};", ctx);
  return { f: ctx.f, ctx, kok, ust, h, yt, kn, bul, k, belge };
}
const b0p = (s) => s.bul("#kayit-hata").children[1];
const bekleMikro = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const TS = Date.parse("2026-12-26T11:05:00Z"); // İstanbul 26 Aralık 14:05 → silinme 29 Aralık 14:05
/* Testin saati: sahnedeki kod gerçek takvimi değil bunu okur (29 Aralık 14:05'ten sonra da aynı sonuç) */
let SAAT = TS;
class SahteDate extends Date { constructor(...a) { super(...(a.length ? a : [SAAT])); } static now() { return SAAT; } }
const saatte = (ms, is) => { const once = SAAT; SAAT = ms; try { return is(); } finally { SAAT = once; } };

/* ---- O10: kesin silinme anı ---- */
test("O10 silinmeAn: kayıt anı + 3 gün, '29 Aralık 14:05’e' (EN '29 December, 14:05'), yerel saat; an geçmişse boş", () => {
  const tr = sahne().f.silinmeAn, en = sahne({ en: true }).f.silinmeAn;
  assert.equal(tr(TS, TS), "29 Aralık 14:05’e");
  assert.equal(en(TS, TS), "29 December, 14:05");
  // 2. gün (30 saat sonra) aynı an: gün sayısı değil kesin an
  assert.equal(tr(TS, TS + 30 * 3600e3), "29 Aralık 14:05’e");
  assert.equal(tr(TS, TS + 3 * 864e5), "", "süre dolunca boş");
  assert.equal(tr(NaN, TS), "");
  assert.equal(tr("bozuk", TS), "");
});

test("O10 saatYon: TR yönelme eki saatin okunuşundan (dakika, dakika 00 ise saat)", () => {
  const tr = sahne().f.silinmeAn;
  const an = (s) => { const d = new Date(`2026-12-26T${s}:00+03:00`); return tr(d.getTime() - 3 * 864e5, d.getTime() - 3 * 864e5); };
  const beklenen = { "14:05": "e", "09:40": "a", "12:00": "ye", "16:30": "a", "00:00": "a", "10:00": "a", "11:00": "e", "13:00": "e", "16:00": "ya", "19:00": "a", "20:00": "ye", "07:49": "a",
    "07:50": "ye", "07:52": "ye", "07:53": "e", "07:56": "ya", "08:57": "ye", "08:58": "e", "08:10": "a", "08:20": "ye", "08:01": "e", "08:03": "e", "08:04": "e" };
  for (const [s, ek] of Object.entries(beklenen)) assert.equal(an(s), "26 Aralık " + s + "’" + ek, s);
});

/* ---- O10 / GR-A4-2: kayıt bilgisi başlığın altındaki satırda ---- */
test("GR-A4-2 yeni üretim: bilgi başlığın altında (.son-bas > p.ck-meta.son-not), metin igux9 dilinde, #kayit-not boş ve gizli, Planla yok", () => {
  const s = sahne();
  s.kn.hidden = false; s.kn.textContent = "eski";
  saatte(TS, () => s.f.kayitNot({ drafts: [{}], draft_ids: [555] }));
  const p = s.bul("#son-not");
  assert.ok(p, "satır kuruldu");
  assert.equal(p.className, "ck-meta son-not");
  assert.equal(p.parentNode, s.h.parentNode, "başlıkla aynı blokta");
  assert.ok(p.parentNode.classList.contains("son-bas"));
  assert.equal(p.parentNode.children.indexOf(p), 1, "başlığın hemen altında");
  assert.equal(gorunen(p), "Geçmiş’e kaydedildi\u00a0· 29 Aralık 14:05’e kadar duruyor\u00a0· Geçmişi aç");
  assert.equal(s.bul("#kayit-bilgi a").href, "/hesap/gecmis");
  assert.equal(s.kn.hidden, true, "eski yeşil şerit gizli");
  assert.equal(s.kn.textContent, "", "eski şerit boş");
  assert.equal(s.bul("#kayit-planla"), null, "kayitPlanla:false: Planla kurulmaz");
  assert.deepEqual(s.k.avpt, [], "taslakId veren sayfada Videoya çevir planlaYaz'dan");
  assert.deepEqual(s.k.planla, [555]);
  assert.equal(s.ctx.D.kayitHata, null);
  assert.deepEqual(s.ctx.D.kayitIds, ["555"]);
});

test("O10 geri yükleme: an k.ts + 3 gün; byux10: yazılma günü kayıt bilgisiyle tek cümle ('Dün yazıldı · Geçmiş’te … kadar duruyor'); 2. gün aynı an; EN", () => {
  const s = sahne();
  saatte(TS + 30 * 3600e3, () => { s.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS); s.f.sonNot("dün"); });
  const p = s.bul("#son-not");
  assert.deepEqual(p.children.map((c) => c.id), ["kayit-bilgi"], "byux10: ayrı 'Son taslağın …' parçası yok");
  assert.equal(gorunen(p), "Dün yazıldı\u00a0· Geçmiş’te 29 Aralık 14:05’e kadar duruyor\u00a0· Geçmişi aç");
  // ikinci kez: aynı satır, tek parça
  s.f.sonNot("dün"); s.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
  assert.deepEqual(s.bul("#son-not").children.map((c) => c.id), ["kayit-bilgi"]);
  assert.equal(gorunen(s.bul("#son-not")), "Dün yazıldı\u00a0· Geçmiş’te 29 Aralık 14:05’e kadar duruyor\u00a0· Geçmişi aç");
  const e = sahne({ en: true });
  e.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
  assert.equal(gorunen(e.bul("#son-not")), "Saved to History\u00a0· Kept until 29 December, 14:05\u00a0· Open History");
  assert.equal(e.bul("#kayit-bilgi a").href, "/en/hesap/history");
  // sonUygula kayıt anını geçirir; sonNot satırı silmez (kayitNot önce çalışır)
  assert.ok(kes(KABUK, "function sonUygula(").includes("kayitNot(r,false,k.ts)"));
  assert.ok(!kes(KABUK, "function sonNot(").includes("sonNotKaldir()"));
});

test("Ortak kabuk: Video'da satır başlık şeridinde (kayıt notunun önü, 'not son-not'); Blog'da satırın altında; sonNotKaldir satırı ve hatayı siler", () => {
  const v = sahne({ yer: "video" });
  v.f.kayitNot({ drafts: [{}], draft_ids: [9] }, false, TS);
  assert.equal(v.bul("#son-not").nextSibling, v.kn);
  assert.equal(v.bul("#son-not").className, "not son-not");
  const b = sahne({ yer: "blog" });
  b.f.kayitNot({ drafts: [{}], draft_ids: [9] }, false, TS);
  assert.equal(b.ust.nextSibling, b.bul("#son-not"));
  b.ctx.D.kayitHata = { tur: "medya" };
  b.f.sonNotKaldir();
  assert.equal(b.bul("#son-not"), null);
  assert.equal(b.ctx.D.kayitHata, null);
  assert.equal(b.ctx.D.kayitIds, null);
  // Planla'yı koruyan sayfa (kayitPlanla yok): ayraç + Planla kapta, gizli başlar (C5-2)
  const p = sahne({ cfg: { kind: "x", sonVer() {}, taslakId: (ids) => ids[0] } });
  p.f.kayitNot({ drafts: [{}], draft_ids: [9] }, false, TS);
  assert.equal(p.bul("#kayit-planla-k").hidden, true);
  assert.equal(p.bul("#kayit-planla").textContent, "Planla");
});

test("Anonim (draft_ids yok, jeton yok) ve örnek kipte satır kurulmaz; yalnız 'Son taslağın…' varken satır kalır", () => {
  const a = sahne({ jeton: "" });
  a.f.kayitNot({ drafts: [{}] });
  assert.equal(a.bul("#son-not"), null);
  const o = sahne({ ornek: true });
  o.f.kayitNot({ drafts: [{}] });
  assert.equal(o.bul("#son-not"), null);
  const g = sahne({ jeton: "" });
  g.f.sonNot("bugün"); g.f.kayitNot({ drafts: [{}] }, false, TS);
  assert.equal(gorunen(g.bul("#son-not")), "Son taslağın bugün yazıldı.");
});

/* ---- kayıt hatası ---- */
test("Kayıt hatası (girişli üretim, draft_ids yok): aynı satır ck-uyari--uyari, eylemsiz; üretim duyurusuna eklenir; geri yüklemede yok", () => {
  const s = sahne();
  s.f.kayitNot({ drafts: [{}] });
  const p = s.bul("#son-not");
  assert.equal(p.className, "son-not ck-uyari ck-uyari--uyari");
  const kh = s.bul("#kayit-hata");
  assert.equal(kh.className, "ck-uyari__govde");
  assert.equal(gorunen(p), "Bu taslak Geçmiş’e kaydedilemedi; bu tarayıcıda duruyor.");
  assert.equal(s.bul("#kayit-tekrar"), null, "yeniden kayıt ucu yok: Yeniden dene yok");
  assert.equal(s.f.kayitHataEk(), " Bu taslak Geçmiş’e kaydedilemedi; bu tarayıcıda duruyor.");
  assert.ok(/durum\(\(cfg\.hazirMetin\?[^\n]*\)\+kayitHataEk\(\)\);/.test(kes(KABUK, "function yukle(")), "tek duyuru: hazır + hata");
  // sonra başarılı kayıt: uyarı kalkar, satır olağan sınıfa döner
  s.f.kayitNot({ drafts: [{}], draft_ids: [7] }, false, TS);
  assert.equal(s.bul("#son-not").className, "ck-meta son-not");
  assert.equal(s.bul("#kayit-hata"), null);
  assert.equal(s.f.kayitHataEk(), "");
  // geri yükleme (ts var) ve eski yerel kayıt: hata sayılmaz
  const g = sahne(); g.f.kayitNot({ drafts: [{}] }, false, TS);
  assert.equal(g.bul("#son-not"), null);
  // kv2ux9: Video başlık şeridinde de aynı kit kutusu (simgesiz .not-uyari kalktı)
  const v = sahne({ yer: "video" }); v.f.kayitNot({ drafts: [{}] });
  assert.equal(v.bul("#son-not").className, "son-not ck-uyari ck-uyari--uyari");
  // EN + son kaydı olmayan sayfa
  const e = sahne({ en: true, cfg: { kind: "x", taslakId: (ids) => ids[0] } }); e.f.kayitNot({ drafts: [{}] });
  assert.equal(gorunen(e.bul("#son-not")), "This draft couldn’t be saved to History.");
});

test("İnceleme 1: üç taslaklı sayfalarda (LinkedIn, IG, Reels) kayıt hatası çoğul (TR + EN); tek taslakta tekil", () => {
  const s = sahne({ cfg: { kind: "linkedin", sonVer() {}, taslakId: (ids) => ids[0] } });
  s.f.kayitNot({ drafts: [{}, {}, {}] });
  assert.equal(gorunen(s.bul("#son-not")), "Bu taslaklar Geçmiş’e kaydedilemedi; bu tarayıcıda duruyorlar.");
  assert.equal(s.f.kayitHataEk(), " Bu taslaklar Geçmiş’e kaydedilemedi; bu tarayıcıda duruyorlar.");
  const e = sahne({ en: true, cfg: { kind: "linkedin", sonVer() {}, taslakId: (ids) => ids[0] } });
  e.f.kayitNot({ drafts: [{}, {}, {}] });
  assert.equal(e.f.kayitHataEk(), " These drafts couldn’t be saved to History; they’re kept in this browser.");
  const n = sahne({ en: true, cfg: { kind: "x", taslakId: (ids) => ids[0] } }); n.f.kayitNot({ drafts: [{}, {}] });
  assert.equal(gorunen(n.bul("#son-not")), "These drafts couldn’t be saved to History.");
  const t = sahne(); t.f.kayitNot({ drafts: [{}] });
  assert.equal(t.f.kayitHataEk(), " Bu taslak Geçmiş’e kaydedilemedi; bu tarayıcıda duruyor.");
});

test("İnceleme 6: ayraçlardan önce bölünmez boşluk (satır '· Geçmişi aç' ile başlamaz); Planla ve Videoya çevir ayraçları da", () => {
  const b = kes(KABUK, "function kayitNot0(") + kes(KABUK, "function kayitBilgiMetin(");
  assert.ok(!b.includes("' · '") && !b.includes("kaydedildi · ") && !b.includes("duruyor · "), "düz boşluklu ayraç kalmadı");
  // kayitNot0: Planla + Videoya çevir (2); kayitBilgiMetin (byux10): yeni kayıt 2 + 2, geri gelen 1 + 2 + 2
  assert.equal((b.match(/\\u00a0· /g) || []).length, 11);
});

test("Medya kaydı hatası: ağ → uyarı + kod + 'Yeniden dene' (btn-cizgi), tek duyuru; Yeniden dene aynı kaydı yollar, düğme yeniden çizilmez; başarı satırı geri getirir", async () => {
  let cevap = () => Promise.reject(new Error("ag"));
  const s = sahne({ fetchFn: (u, o) => cevap(u, o) });
  s.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
  s.f.sonNot("bugün");
  s.ctx.medyaB["555"] = { scenes: [1] };
  s.f.medyaGonder("555", false); await bekleMikro();
  const p = s.bul("#son-not");
  assert.equal(p.className, "son-not ck-uyari ck-uyari--uyari");
  assert.equal(s.bul("#kayit-bilgi").hidden, true);
  assert.equal(s.bul("#son-not-m"), null, "byux10: yazılma günü bilgi parçasında (o da gizli); uyarıda yalnız hata");
  assert.equal(gorunen(p), "Son düzenlemen Geçmiş’e kaydedilemedi; bu tarayıcıda duruyor.Kod: networkGeçmişi açYeniden dene");
  // inceleme 4: bilgi parçası gizliyken Geçmişi aç uyarının ikinci satırında, kodun yanında kalır (taslak Geçmiş'te duruyor)
  assert.equal(s.bul("#kayit-hata a").href, "/hesap/gecmis");
  assert.equal(s.bul("#kayit-hata a").parentNode, b0p(s));
  const b = s.bul("#kayit-tekrar");
  assert.equal(b.className, "btn btn-cizgi btn-kucuk");
  assert.equal(b.type, "button");
  assert.equal(b.parentNode.className, "ck-uyari__eylem");
  assert.equal(b0p(s).className, "son-not__alt"); assert.equal(b0p(s).children[0].className, "ck-durum__kod");
  assert.deepEqual(s.k.durum, ["Son düzenlemen Geçmiş’e kaydedilemedi; bu tarayıcıda duruyor."]);
  assert.equal(s.k.ls.get("studyo-medya-555"), JSON.stringify({ scenes: [1] }), "yerel kopya duruyor");
  // otomatik ikinci hata yeniden duyurulmaz
  s.ctx.medyaB["555"] = { scenes: [2] }; s.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(s.k.durum.length, 1);
  // Yeniden dene (hâlâ hata): düğme aynı, meşgul; sonuç bir kez duyurulur
  const b2 = s.bul("#kayit-tekrar"), n0 = s.k.fetch.length;
  b2.tikla(); b2.tikla();
  assert.equal(s.k.fetch.length, n0 + 1, "meşgulken ikinci tık yeni istek açmaz");
  assert.equal(b2.getAttribute("aria-busy"), "true");
  assert.equal(b2.getAttribute("aria-disabled"), "true");
  assert.equal(s.bul("#kayit-tekrar"), b2, "tıklayınca düğme yeniden çizilmez (odak kalır)");
  assert.equal(s.k.fetch.at(-1).body, JSON.stringify({ media: { scenes: [2] } }), "son başarısız kayıt yeniden gider");
  await bekleMikro();
  assert.equal(s.k.durum.length, 2);
  // başarı: satır geri gelir, duyuru, yerel kopya silinir
  cevap = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) });
  s.bul("#kayit-tekrar").tikla(); await bekleMikro();
  assert.equal(s.bul("#son-not").className, "ck-meta son-not");
  assert.equal(s.bul("#kayit-hata"), null);
  assert.equal(s.bul("#kayit-bilgi").hidden, false);
  assert.match(gorunen(s.bul("#son-not")), /^Bugün yazıldı\u00a0· Geçmiş’(te|e) .*Geçmişi aç$/, "byux10: tek cümle geri gelir");
  assert.equal(s.k.durum.at(-1), "Geçmiş’e kaydedildi.");
  assert.equal(s.k.ls.has("studyo-medya-555"), false);
});

test("Medya kaydı: 5xx/408/429 yeniden denenebilir, 404/413 ve ok:false eylemsiz; kalıcı (sayfadan çıkış) ve satırda olmayan taslak sessiz; eski istek yeni sonucu ezmez", async () => {
  const yanit = (status) => () => Promise.resolve({ ok: status < 300, status, json: () => Promise.resolve({ ok: true }) });
  for (const [st, tekrar] of [[503, true], [500, true], [408, true], [429, true], [404, false], [413, false], [401, false]]) {
    const s = sahne({ fetchFn: yanit(st) });
    s.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
    s.ctx.medyaB["555"] = { a: 1 }; s.f.medyaGonder("555", false); await bekleMikro();
    assert.equal(s.ctx.D.kayitHata.kod, String(st));
    assert.equal(!!s.bul("#kayit-tekrar"), tekrar, String(st));
    // inceleme 3/4: 401 → oturum metni + Giriş yap (oturumSina); 404 → Geçmiş'te yok, bağlantı yok; diğerleri Geçmişi aç
    const a = s.bul("#kayit-hata a"), m = gorunen(s.bul("#kayit-hata"));
    if (st === 401) {
      assert.ok(m.startsWith("Oturumun kapanmış; son düzenlemeni Geçmiş’e kaydetmek için yeniden giriş yap. Şimdilik bu tarayıcıda duruyor."), m);
      assert.equal(a.textContent, "Giriş yap"); assert.equal(a.href, "/hesap/giris?r=/gorsel"); assert.equal(s.k.sina, 1);
      assert.deepEqual(s.k.durum, ["Oturumun kapanmış; son düzenlemeni Geçmiş’e kaydetmek için yeniden giriş yap. Şimdilik bu tarayıcıda duruyor."]);
    } else if (st === 404) {
      assert.ok(m.startsWith("Bu taslak artık Geçmiş’te yok, saklama süresi dolmuş olabilir. Son düzenlemen bu tarayıcıda duruyor."), m);
      assert.equal(a, null); assert.equal(s.k.sina, 0);
    } else { assert.equal(a.textContent, "Geçmişi aç"); assert.equal(s.k.sina, 0); }
  }
  const e4 = sahne({ en: true, fetchFn: yanit(401) });
  e4.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS); e4.ctx.medyaB["555"] = {}; e4.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(gorunen(e4.bul("#kayit-hata")), "Your session has ended; sign in again to save your latest edit to History. For now it’s kept in this browser.Code: 401Sign in");
  assert.equal(e4.bul("#kayit-hata a").href, "/en/hesap/login?r=/gorsel");
  const e5 = sahne({ en: true, fetchFn: yanit(404) });
  e5.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS); e5.ctx.medyaB["555"] = {}; e5.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(gorunen(e5.bul("#kayit-hata")), "This draft is no longer in History; its storage time may have ended. Your latest edit is kept in this browser.Code: 404");
  const f = sahne({ fetchFn: () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: false }) }) });
  f.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS); f.ctx.medyaB["555"] = {}; f.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(f.ctx.D.kayitHata.kod, "format"); assert.equal(f.bul("#kayit-tekrar"), null);
  const k = sahne({ fetchFn: () => Promise.reject(new Error("x")) });
  k.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS); k.ctx.medyaB["555"] = {}; k.f.medyaGonder("555", true); await bekleMikro();
  assert.equal(k.ctx.D.kayitHata, null, "pagehide/keepalive: çizim yok");
  assert.equal(k.k.fetch[0].keepalive, true);
  const b = sahne({ fetchFn: () => Promise.reject(new Error("x")) });
  b.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS); b.ctx.medyaB["777"] = {}; b.f.medyaGonder("777", false); await bekleMikro();
  assert.equal(b.ctx.D.kayitHata, null, "başka taslağın kaydı satırı değiştirmez");
  // eski istek geç döner: yalnız en son istek sayılır
  let coz = []; const e = sahne({ fetchFn: () => new Promise((ok, red) => coz.push({ ok, red })) });
  e.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
  e.ctx.medyaB["555"] = { v: 1 }; e.f.medyaGonder("555", false);
  e.ctx.medyaB["555"] = { v: 2 }; e.f.medyaGonder("555", false);
  coz[1].ok({ ok: true, status: 200, json: () => Promise.resolve({ ok: true }) }); await bekleMikro();
  coz[0].red(new Error("geç")); await bekleMikro();
  assert.equal(e.ctx.D.kayitHata, null);
});

test("Kaynak: yeni bloklarda satır içi stil / HTML dizgesi yok; satır canlı bölge değil (role yok); #kayit-not role'ü HTML'de aynen", () => {
  const blok = ["function kayitNot0(", "function kayitHataYaz(", "function sonSatir(", "function sonNot(", "function medyaHata(", "function medyaTamam(", "function kayitTekrar("].map((b) => kes(KABUK, b)).join("\n");
  assert.ok(!/\.style\b|innerHTML|insertAdjacentHTML|cssText/.test(blok));
  assert.ok(!/setAttribute\('role'/.test(blok), "satır canlı bölge değil (tek duyuru durum() ile)");
  for (const f of ["gorsel.html", "en/visual.html", "video.html", "index.html", "blog.html"]) assert.ok(oku(f).includes('id="kayit-not" role="status" hidden'), f + " H değişmez");
});

/* ---- tek Planla + terim (MD) ---- */
test("AK-A5-3 tek Planla + Y4 terim: MD cfg kayitPlanla:false; karusel kipinde 'slayt' (Video 'sahne' kalır)", () => {
  assert.ok(MD.includes("kayitPlanla:false,"));
  for (const s of ["T(t.scenes.length+' slayt',t.scenes.length+(t.scenes.length===1?' slide':' slides'))", "T('Slaytlar','Slides')", "T('Slayt ','Slide ')",
    "T('Slayt metinleri kopyalandı.','Slide text copied.')", "'Slayt sırası planlanıyor…','Planning the slide order…'", "'Slayt metinleri yazılıyor…','Writing the slide text…'",
    "T('Sahne metinleri kopyalandı.','Scene text copied.')", "T('Sahne ','Scene ')", "T('Sahneler','Scenes')"]) assert.ok(MD.includes(s), s);
  assert.ok(!/\bKart|\bkart\b|\bcards?\b|\bCards?\b/.test(MD.replace(/\/\*[\s\S]*?\*\//g, "")), "kodda kart/card kalmadı");
});

/* ---- O8 hedefler + başlık düzeni (SC) ---- */
test("O8: satır içi bağlantı en az --hedef (--hedef-pay kalıbı); başlık bloğu kalan genişliği alır, ≤600 bilgi satırı tam genişlik", () => {
  assert.ok(SC.includes(".son-not a,.son-not .son-temizle{display:inline-block;padding-block:max(0px,calc(0px - var(--hedef-pay,0px)));margin-block:min(0px,var(--hedef-pay,0px))}"));
  assert.ok(SC.includes(".st-sonuc-ust>.son-bas{flex:1 1 0;min-width:0}"));
  /* kv2ux9: Video şeridinde de kit kutusu; kodun rengi kitten, .not-uyari istisnası kalktı */
  assert.ok(!SC.includes(".son-not.not-uyari"));
  assert.ok(SC.includes(".son-not .ck-uyari__eylem a{display:inline-flex;align-items:center;min-block-size:var(--hedef,24px);margin-block:0;padding-block:0}"), "bağlantılar satırla hizalı, hedef ≥ --hedef");
  assert.ok(SC.includes("@media (max-width:600px){#d-sonuc .st-sonuc-ust:has(>.son-bas){flex-wrap:wrap;row-gap:var(--s1)}.st-sonuc-ust>.son-bas{display:contents}.st-sonuc-ust>.son-bas>:not(.son-not){flex:1 1 0;min-width:0;overflow-wrap:break-word}.st-sonuc-ust>.son-bas>.son-not{order:1;flex:1 1 100%}}"), "inceleme 5: başlık sarar, Yeni taslak + ⋯ alta düşmez");
});

/* ---- ?v ---- */
function htmller() {
  const kok = new URL("./", S), out = [];
  const gez = (u, rel) => { for (const ad of readdirSync(u)) { const v = new URL(ad, u); const st = statSync(v); if (st.isDirectory()) { if (!/^(assets|kit|node_modules)$/.test(ad)) gez(new URL(ad + "/", u), rel + ad + "/"); } else if (ad.endsWith(".html")) out.push(rel + ad); } };
  gez(kok, ""); return out;
}
test("?v: studyo-kabuk.js f46 (20 sayfa), studyo-medya.js ap17 (4 sayfa), studyo.css f42 (53+ sayfa; gbux12); eski değer kalmadı", () => {
  const say = { k: 0, m: 0, c: 0 };
  for (const p of htmller()) {
    const h = oku(p);
    for (const x of h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kabuk.js?v=f78", p); say.k++; }
    for (const x of h.match(/\/assets\/studyo-medya\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-medya.js?v=ap29", p); say.m++; }
    for (const x of h.match(/\/assets\/studyo\.css\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo.css?v=f60", p); say.c++; }
  }
  assert.equal(say.k, 20); assert.equal(say.m, 4); assert.ok(say.c >= 53, JSON.stringify(say));
});
