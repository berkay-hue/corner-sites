// node --test src/smc-cms-obux4.test.mjs — Otomatik blog obux4: sıradaki yazı tek kaynak ve kapalı eylemler (obux YOL §obux4, §2 O1/O4/O9/O12).
// assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api, sahte zamanlayıcı; ağ yok) yüklenir; gerçek fonksiyonlar çağrılır.
// 1) A4.1 / E1.4 / G3.1: slotlar(s, adet, posts) = sitenin hazir/uretiliyor yazılarının publish_at'ı ∪ planlı slotlar (tekrarsız, sıralı);
//    siradaki(s) = en erken publish_at ile next_run_at'ın küçüğü. "Hazırlık penceresi" (next_run_at T+7g, hazır T+1g) ve "günde 1"
//    (next_run_at T+2g, hazır T+1g) senaryolarında kart ve 1. çip T+1g "Hazır". Aynı sonuç TZ=Europe/Istanbul, UTC, America/New_York'ta.
// 2) E1.5: aylık blog hakkı 0 → "Şimdi bir yazı yaz" aria-disabled, birincil değil (data-birincil-yedek yok), neden aria-describedby ile
//    Sıradaki yazılar'daki var olan hataMetni('quota') uyarısına bağlı; tık istek atmaz.
// 3) E5.2: 429 daily_limit {reset_at} → düğme reset_at'a kadar pasif, neden kartta (var olan HATA.daily_limit), yeniden yüklemede de
//    (sessionStorage) pasif; ikinci tık istek atmaz; reset_at yok/bozuksa İstanbul gece yarısı.
// 4) N3: site "hata" + SITE_FATAL (auth/forbidden) → "Şimdi paylaş" çizilmez (kit aria-disabled tıkını durdurur, .rw-a pasif görünümü siler),
//    yerinde neden "Şimdi paylaşmak için önce bağlantıyı düzelt."; istek ve onay yolu yok. Onay ek metni duraklatılmış ile hatalı siteyi ayırır.
// 5) A4.7: unknown_result satırında "Yeniden gönder" kit onayı açar (iptal "Vazgeç", odak kitte Vazgeç'te); Vazgeç → POST yok, onay → tek POST.
//    Öteki başarısızlarda onay yok. Kit yoksa satır içi onay (ilk tık göndermez).
// 6) E5.1: "Şimdi bir yazı yaz" sonuç notu kipe göre; "Hazırlanan ve gönderilen yazılar listesinde görünür" yok.
// 7) Değişmeyenler: hak/kota dizeleri (HATA.quota, daily_limit), PRO_CAGRI; B3 dizeleri eklenmedi; ?v pinleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/cms.js");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));

/* ---- sabit zaman: 25 Aralık 2026 Cuma 14:00 İstanbul (11:00 UTC) ---- */
const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
const SA = 36e5, GUN = 864e5;
const sql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const ist10 = (y, m, g) => Date.UTC(y, m, g, 7, 0, 0); /* İstanbul 10:00 */
const T1 = ist10(2026, 11, 26); /* yarın 10:00 (Cumartesi) */
function sahteDate(t0) { const D = class extends Date { static now() { return t0; } }; return D; }

/* ---- küçük sahte DOM ---- */
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  tikla() { for (const f of this.dinle.click || []) f({ preventDefault() {}, target: this }); }
  focus() { this.odak = true; }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), toggle() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
  /* yalnız ".sinif" ve '[ad="değer"]' seçicileri (yenidenGonder: li.querySelector('.bildirim'); tekrarGit: [data-yazi="…"], [data-eylem="tekrar"]) */
  querySelector(sec) { const m = /^\.([\w-]+)$/.exec(sec); if (m) return this.sinifli(m[1])[0] || null;
    const a = /^\[([\w-]+)="([^"]*)"\]$/.exec(sec); return a ? this.tumu((e) => e.getAttribute(a[1]) === a[2])[0] || null : null; }
  dugme(re) { return this.tumu((e) => e.tagName === "BUTTON" && re.test(e.textContent))[0] || null; }
}
const DURUM = new Dugum("p"); /* #cms-durum (sayfanın kalıcı durum satırı) */
function yukle({ en = false, t0 = T0, oturum = null, onay = null, kit = true } = {}) {
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => new Dugum(t), createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null,
    querySelector: (s) => (s === "#cms-durum" ? DURUM : null) };
  const zaman = [];
  const depo = oturum || new Map();
  const window = { sessionStorage: { getItem: (k) => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, String(v)) } };
  window.crypto = globalThis.crypto;
  const ctx = { document, window, crypto: globalThis.crypto, Intl, Date: sahteDate(t0), URL, Math, JSON, Promise, console, setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: () => {} };
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};", ctx);
  ctx.istekler = []; ctx.yanit = () => ({ _s: 200, ok: true });
  ctx.api = { istek: (yol, yontem, govde) => { ctx.istekler.push(yontem + " " + yol); return Promise.resolve(ctx.yanit(yol, yontem, govde)); }, bosMu: (b) => b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true", mesgul: () => () => {}, genelHata() {} };
  ctx.onaylar = [];
  if (kit) { window.ck = { onayla() {} }; window.ckOdak = { onayDialog: (o) => { ctx.onaylar.push(o); return Promise.resolve(onay ? onay(o) : false); } }; }
  ctx.zaman = zaman; ctx.depo = depo;
  return ctx;
}
const bosalt = () => new Promise((r) => setImmediate(r));
const site = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", hint: "x7Qa", state: "aktif", last_error: null, auto_publish: 0, per_week: 2, days: [2, 4], hour: 10, lang: "tr", length: "medium", tone: "samimi", next_run_at: sql(ist10(2026, 11, 29)), ...o });
const yazi = (o = {}) => ({ id: 1, cms_site_id: 1, title: "Başlık", state: "hazir", mode: "draft", remote_url: null, last_error: null, created_at: sql(T0 - SA), slot: null, publish_at: null, has_content: true, send_now: 0, content_deleted: false, ...o });
function hazirla(ctx, siteler, yazilar, kota = {}) {
  ctx.kur({ providers: [{ id: "wordpress", name: "WordPress" }], sites: siteler.slice(), posts: yazilar.slice(), limits: { sites: 1, used: 1, per_week_max: 7, kilit: false, sinirsiz: false }, quota: { lb_used: 2, lb_limit: 20, lb_ek: 0, sinirsiz: false, ...kota } });
}
const saat = (o) => Array.from(o, (x) => [x.t, x.p ? x.p.id : null]);

/* ---- 1) sıradaki yazı: tek kaynak ---- */
/* obux12: kartın "Sonraki yazı" satırı yalnız birden çok etkin sitede; ikinci etkin site (planı uzak, listeyi etkilemez) */
const IKINCI = site({ id: 9, label: "Güney Blog", base_url: "https://blog.guney.com", next_run_at: sql(ist10(2027, 0, 12)) });
const PENCERE = { s: site({ per_week: 1, days: [5], hour: 10, next_run_at: sql(ist10(2027, 0, 1)) }), p: [yazi({ id: 70, slot: sql(T1), publish_at: sql(T1) })] };
const GUNDE1 = { s: site({ per_week: 7, days: [1, 2, 3, 4, 5, 6, 7], hour: 10, next_run_at: sql(ist10(2026, 11, 27)) }), p: [yazi({ id: 71, slot: sql(T1), publish_at: sql(T1) })] };

test("1a slotlar/siradaki: hazırlık penceresi ve günde 1 → ilk öğe T+1g hazır yazı (next_run_at değil), sonra planlı slotlar", () => {
  const c = yukle();
  hazirla(c, [PENCERE.s], PENCERE.p);
  assert.deepEqual(saat(c.slotlar(PENCERE.s, 5, PENCERE.p)), [[T1, 70], [ist10(2027, 0, 1), null], [ist10(2027, 0, 8), null], [ist10(2027, 0, 15), null], [ist10(2027, 0, 22), null]]);
  assert.deepEqual(saat([c.siradaki(PENCERE.s)]), [[T1, 70]], "siradaki varsayılan olarak veri.posts'tan");
  assert.deepEqual(saat(c.slotlar(GUNDE1.s, 5, GUNDE1.p)), [[T1, 71], [ist10(2026, 11, 27), null], [ist10(2026, 11, 28), null], [ist10(2026, 11, 29), null], [ist10(2026, 11, 30), null]]);
  /* yazı yokken: eski davranış (next_run_at'tan planlı slotlar) */
  assert.deepEqual(saat(c.slotlar(GUNDE1.s, 3, [])), [[ist10(2026, 11, 27), null], [ist10(2026, 11, 28), null], [ist10(2026, 11, 29), null]]);
  assert.equal(c.siradaki(site({ next_run_at: null }), []), null);
  assert.equal(c.slotlar(null, 5, []).length, 0);
});

test("1b slotlar: tekrarsız (yazının slot'u ya da publish_at'ı planlı slotla aynıysa yazı kalır), sıralı, süzgeç (site, durum, publish_at)", () => {
  const c = yukle();
  const s = site({ per_week: 7, days: [1, 2, 3, 4, 5, 6, 7], next_run_at: sql(ist10(2026, 11, 27)) });
  const P = [
    yazi({ id: 1, state: "uretiliyor", title: null, slot: sql(ist10(2026, 11, 28)), publish_at: sql(ist10(2026, 11, 28)) }), /* planlı slotla aynı an */
    yazi({ id: 2, state: "hazir", slot: sql(ist10(2026, 11, 27)), publish_at: sql(ist10(2027, 0, 3)) }), /* ertelendi: eski slotu planlıdan düşer */
    yazi({ id: 3, state: "hazir", cms_site_id: 2, publish_at: sql(T1) }), /* başka site */
    yazi({ id: 4, state: "gonderildi", publish_at: sql(T1) }),
    yazi({ id: 5, state: "uretiliyor", title: null, send_now: 1, publish_at: null }), /* elle: publish_at yok */
    yazi({ id: 6, state: "hazir", last_error: "timeout", publish_at: sql(T0 + 30 * 60e3) }), /* yeniden denenecek */
  ];
  assert.deepEqual(saat(c.slotlar(s, 6, P)), [[T0 + 30 * 60e3, 6], [ist10(2026, 11, 28), 1], [ist10(2026, 11, 29), null], [ist10(2026, 11, 30), null], [ist10(2026, 11, 31), null], [ist10(2027, 0, 1), null]]);
  const t = Array.from(c.slotlar(s, 9, P), (x) => x.t);
  assert.deepEqual(t, [...t].sort((a, b) => a - b), "sıralı");
  assert.equal(new Set(t).size, t.length, "tekrarsız");
});

/* alt süreçte (gerçek TZ) saf fonksiyonların çıktısı: zaman + metin (çip ve kart) */
const ALT = `
import { readFileSync } from "node:fs"; import vm from "node:vm";
const JS = readFileSync(process.argv[1], "utf8"), A = "(function(){\\n'use strict';";
const G = JS.slice(JS.indexOf(A) + A.length, JS.lastIndexOf("})();"));
const [T0, sen] = JSON.parse(process.argv[2]);
const out = {};
for (const en of [false, true]) {
  const D = class extends Date { static now() { return T0; } };
  const ctx = { document: { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) } }, window: {}, Intl, Date: D, URL, Math, JSON, Promise, setTimeout() {}, clearTimeout() {} };
  vm.runInNewContext(G + ";this.kur=function(v){veri=v;hataYardim={}};", ctx);
  for (const [ad, s, p] of sen) {
    ctx.kur({ providers: [], sites: [s], posts: p, limits: {}, quota: {} });
    const l = ctx.slotlar(s, 5, p), r = ctx.siradaki(s);
    out[ad + (en ? "-en" : "")] = { t: l.map((x) => x.t), cip: l.map((x) => ctx.siraMetni(x, s, false)), kart: r ? ctx.siraMetni(r, s, true) : null, ofs: new Date(T0).getTimezoneOffset() };
  }
}
process.stdout.write(JSON.stringify(out));`;
test("1c siradaki/slotlar TZ'den bağımsız: Europe/Istanbul, UTC, America/New_York aynı sonuç (kart + 1. çip T+1g Hazır)", () => {
  const gec = yazi({ id: 9, publish_at: sql(T0 - 10 * 60e3), send_now: 1 });
  const sen = [["pencere", PENCERE.s, PENCERE.p], ["gunde1", GUNDE1.s, GUNDE1.p], ["gec", GUNDE1.s, [gec]]];
  const sonuc = {};
  for (const tz of ["Europe/Istanbul", "UTC", "America/New_York"]) {
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", ALT, fileURLToPath(new URL("assets/cms.js", S)), JSON.stringify([T0, sen])], { env: { ...process.env, TZ: tz }, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    sonuc[tz] = JSON.parse(r.stdout);
  }
  /* TZ gerçekten değişti */
  assert.deepEqual(Object.values(sonuc).map((x) => x.pencere.ofs), [-180, 0, 300]);
  const temiz = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ...v, ofs: 0 }]));
  assert.deepEqual(temiz(sonuc.UTC), temiz(sonuc["Europe/Istanbul"]));
  assert.deepEqual(temiz(sonuc["America/New_York"]), temiz(sonuc["Europe/Istanbul"]));
  const I = sonuc["Europe/Istanbul"];
  assert.equal(I.pencere.kart, "26 Aralık 10:00 (İstanbul) · Hazır");
  assert.deepEqual(I.pencere.cip, ["26 Aralık 10:00 · Hazır", "1 Ocak 10:00 · Planlı", "8 Ocak 10:00 · Planlı", "15 Ocak 10:00 · Planlı", "22 Ocak 10:00 · Planlı"]);
  assert.equal(I.gunde1.kart, "26 Aralık 10:00 (İstanbul) · Hazır");
  assert.deepEqual(I.gunde1.cip.slice(0, 3), ["26 Aralık 10:00 · Hazır", "27 Aralık 10:00 · Planlı", "28 Aralık 10:00 · Planlı"]);
  assert.match(I["gunde1-en"].kart, /^26 December (at )?10:00 \(Istanbul\) · Ready$/);
  assert.match(I["gunde1-en"].cip[1], /^27 December (at )?10:00 · Scheduled$/);
  /* saati geçmiş (elle, sırada) yazı: geçmiş tarih yazılmaz */
  assert.equal(I.gec.kart, "birkaç dakika içinde · Hazır");
  assert.equal(I.gec.cip[0], "Birkaç dakika içinde · Hazır");
  assert.equal(I["gec-en"].cip[0], "Within a few minutes · Ready");
});

test("1d çizim: site kartı 'Sonraki yazı' ve Sıradaki yazılar listesi aynı kaynaktan (obux6: çipler satır oldu); Hazır / Yazılıyor / Yeniden denenecek / planlı slot", () => {
  const c = yukle();
  const s = site({ per_week: 7, days: [1, 2, 3, 4, 5, 6, 7], next_run_at: sql(ist10(2026, 11, 29)) });
  const P = [yazi({ id: 1, publish_at: sql(T1), slot: sql(T1) }), yazi({ id: 2, state: "uretiliyor", title: null, publish_at: sql(ist10(2026, 11, 27)), slot: sql(ist10(2026, 11, 27)) }), yazi({ id: 3, last_error: "server", publish_at: sql(ist10(2026, 11, 28)) })];
  hazirla(c, [s], P);
  c.K = { sira: new Dugum("div") };
  c.siraCiz0();
  const sat = c.K.sira.sinifli("cms-yazi");
  assert.deepEqual(sat.map((x) => x.getAttribute("data-yazi")), ["1", "2", "3", null, null]);
  assert.deepEqual(sat.slice(0, 3).map((x) => x.sinifli("rozet")[0].textContent), ["Hazır", "Yazılıyor", "Yeniden denenecek"]);
  assert.deepEqual(sat.slice(3).map((x) => x.sinifli("rw-b")[0].textContent), ["29 Aralık 10:00Planlandı · bir gün önce hazırlanır", "30 Aralık 10:00Planlandı · bir gün önce hazırlanır"]);
  /* obux12 (obux7 #12): tek etkin sitede kartta "Sonraki yazı" yok (şeridin tekrarıydı); satır birden çok etkin sitede, aynı kaynaktan */
  assert.equal(c.siteKart(s).sinifli("bag-kim").length, 0, "tek etkin site: kart satırı yok");
  hazirla(c, [s, IKINCI], P);
  const k = c.siteKart(s);
  assert.equal(k.sinifli("bag-kim")[0].textContent, "Sonraki yazı: 26 Aralık 10:00 (İstanbul) · Hazır");
  /* hazırlık penceresi: kartta next_run_at (1 Ocak) değil, hazır yazı */
  hazirla(c, [PENCERE.s, IKINCI], PENCERE.p);
  assert.equal(c.siteKart(PENCERE.s).sinifli("bag-kim")[0].textContent, "Sonraki yazı: 26 Aralık 10:00 (İstanbul) · Hazır");
  hazirla(c, [PENCERE.s], PENCERE.p);
  c.K.sira = new Dugum("div"); c.siraCiz0();
  assert.equal(c.K.sira.sinifli("cms-yazi")[0].getAttribute("data-yazi"), "70");
  assert.match(c.K.sira.sinifli("cms-yakin-zaman")[0].textContent, /^Yarın saat 10:00 sitene taslak olarak gönderilecek$/);
  /* zaman yoksa eski metin */
  hazirla(c, [site({ next_run_at: null }), IKINCI], []);
  assert.equal(c.siteKart(site({ next_run_at: null })).sinifli("bag-kim")[0].textContent, "Sonraki yazı zamanı hesaplanıyor.");
  /* EN */
  const e = yukle({ en: true });
  hazirla(e, [PENCERE.s, IKINCI], PENCERE.p);
  assert.match(e.siteKart(PENCERE.s).sinifli("bag-kim")[0].textContent, /^Next post: 26 December (at )?10:00 \(Istanbul\) · Ready$/);
});

/* ---- 2) E1.5 kota 0 ---- */
const yazDugme = (k) => k.dugme(/^(Şimdi bir yazı yaz|Write a post now)$/);
test("2 E1.5: aylık hak 0 → 'Şimdi bir yazı yaz' aria-disabled, birincil değil, neden = var olan kota uyarısı; tık istek atmaz", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en });
    hazirla(c, [site()], [], { lb_used: 20, lb_limit: 20, lb_ek: 0 });
    const k = c.siteKart(site()), b = yazDugme(k);
    assert.equal(b.getAttribute("aria-disabled"), "true");
    assert.equal(b.hasAttribute("data-birincil-yedek"), false, "birincil adayı değil (data-birincil sayısı 0)");
    assert.equal(k.tumu((x) => x.hasAttribute("data-birincil") || x.hasAttribute("data-birincil-yedek")).length, 0);
    assert.equal(b.getAttribute("aria-describedby"), "cms-kota-neden");
    c.K = { sira: new Dugum("div") }; c.siraCiz0();
    const n = c.K.sira.tumu((x) => x.getAttribute("id") === "cms-kota-neden");
    assert.equal(n.length, 1, "neden öğesi tek");
    assert.equal(n[0].textContent, (en ? "You’ve used this month’s blog posts. Your allowance renews next month." : "Bu ayki blog yazısı hakkın bitti. Hakkın gelecek ay yenilenir.") + " " + (en ? "See plans" : "Planları gör"));
    assert.equal(k.sinifli("ipucu").filter((x) => /hakkın bitti|used this month/.test(x.textContent)).length, 0, "kota cümlesi kartta tekrar edilmez");
    b.tikla(); await bosalt();
    assert.deepEqual(c.istekler, [], "pasif düğme istek atmaz");
  }
  /* ek bakiye varsa ya da sınırsızsa açık */
  const c = yukle();
  hazirla(c, [site()], [], { lb_used: 20, lb_limit: 20, lb_ek: 2 });
  let b = yazDugme(c.siteKart(site()));
  assert.equal(b.getAttribute("aria-disabled"), null);
  /* obux5 A4.4 (O4): hak harcayan elle yazı hiçbir durumda birincil adayı değil */
  assert.equal(b.hasAttribute("data-birincil-yedek"), false);
  hazirla(c, [site()], [], { lb_used: 9, lb_limit: 0, sinirsiz: true });
  b = yazDugme(c.siteKart(site()));
  assert.equal(b.getAttribute("aria-disabled"), null);
  /* son hak bu yazıyla bitince kart pasif düğmeyle yeniden çizilir (K.siteler yokken çizim atlanır, hata yok) */
  hazirla(c, [site()], [], { lb_used: 19, lb_limit: 20 });
  c.K = { ozet: new Dugum("div"), sira: new Dugum("div"), yazilar: new Dugum("div"), not: new Dugum("div") };
  c.yanit = () => ({ _s: 200, ok: true, post: yazi({ id: 99, state: "uretiliyor", title: null, mode: "draft" }) });
  c.simdiYaz(site(), new Dugum("button")); await bosalt();
  assert.equal(c.kotaBitti(), true);
  assert.equal(c.K.sira.tumu((x) => x.getAttribute("id") === "cms-kota-neden").length, 1);
});

/* ---- 3) E5.2 günlük elle sınır ---- */
test("3 E5.2: daily_limit → düğme reset_at'a kadar pasif, neden kartta (HATA.daily_limit), yeniden yüklemede de; ikinci tık istek atmaz", async () => {
  const oturum = new Map();
  const c = yukle({ oturum });
  hazirla(c, [site()], []);
  c.K = { not: new Dugum("div") };
  const reset = Date.UTC(2026, 11, 25, 21, 0, 0); /* İstanbul gece yarısı */
  c.yanit = () => ({ _s: 429, ok: false, error: "daily_limit", reset_at: new Date(reset).toISOString() });
  c.simdiYaz(site(), new Dugum("button")); await bosalt();
  assert.deepEqual(c.istekler, ["POST /app/cms/1/run"]);
  assert.equal(c.elleBitis(1), reset);
  assert.equal(c.kartNot["1"], undefined, "neden kart notunda tekrar edilmez");
  /* ekran okuyucu duyurusu: sayfanın kalıcı durum satırı */
  for (const z of c.zaman.filter((x) => x.ms <= 50)) z.f();
  assert.equal(DURUM.textContent, "Bu site için bugünkü elle yazı hakkını kullandın (günde 1). Yarın yeniden deneyebilirsin; planlı yazılar takvimine göre sürer.");
  const k = c.siteKart(site()), b = yazDugme(k), id = b.getAttribute("aria-describedby");
  assert.equal(b.getAttribute("aria-disabled"), "true");
  assert.equal(b.hasAttribute("data-birincil-yedek"), false);
  const n = k.tumu((x) => x.getAttribute("id") === id);
  assert.equal(n.length, 1);
  assert.equal(n[0].className, "ipucu");
  assert.equal(n[0].textContent, c.hataMetni("daily_limit"));
  /* bitişte kartı açan zamanlayıcı reset_at'a göre */
  const zm = c.zaman.filter((x) => x.ms > 50).pop();
  assert.equal(zm.ms, reset - T0 + 1000);
  b.tikla(); await bosalt();
  assert.deepEqual(c.istekler, ["POST /app/cms/1/run"], "pasif düğme istek atmaz");
  /* başka site etkilenmez */
  assert.equal(yazDugme(c.siteKart(site({ id: 2 }))).getAttribute("aria-disabled"), null);
  /* yeniden yükleme (aynı sekme): sessionStorage'dan pasif */
  const c2 = yukle({ oturum });
  hazirla(c2, [site()], []);
  assert.equal(yazDugme(c2.siteKart(site())).getAttribute("aria-disabled"), "true");
  /* reset_at geçtiyse açık */
  const c3 = yukle({ oturum, t0: reset + 1 });
  hazirla(c3, [site()], []);
  assert.equal(yazDugme(c3.siteKart(site())).getAttribute("aria-disabled"), null);
  /* reset_at yok / bozuk / geçmiş → sıradaki İstanbul gece yarısı; çok uzak → gece yarısı */
  for (const v of [undefined, "x", new Date(T0 - SA).toISOString(), new Date(T0 + 5 * GUN).toISOString()]) assert.equal(c.gunSonu(v), reset, String(v));
  /* odak kartta pasif düğmeye döndüyse aynı cümle sayfa duyurusuyla ikinci kez okunmaz; odak kart dışındaysa duyurulur */
  for (const [odakta, bek] of [[true, ""], [false, "Bu site için bugünkü elle yazı hakkını kullandın (günde 1). Yarın yeniden deneyebilirsin; planlı yazılar takvimine göre sürer."]]) {
    const o4 = yukle({ oturum: new Map() });
    hazirla(o4, [site()], []);
    o4.K = { not: new Dugum("div") };
    const kart = o4.siteKart(site()), pb = yazDugme(kart); pb.setAttribute("aria-disabled", "true");
    o4.kartBul = () => kart; o4.document.activeElement = odakta ? pb : null;
    o4.yanit = c.yanit; DURUM.textContent = "";
    o4.simdiYaz(site(), new Dugum("button")); await bosalt();
    for (const z of o4.zaman.filter((x) => x.ms <= 50)) z.f();
    assert.equal(DURUM.textContent, bek, "odakta=" + odakta);
  }
  /* EN */
  const e = yukle({ en: true, oturum: new Map(oturum) });
  hazirla(e, [site()], []);
  const ke = e.siteKart(site()), be = yazDugme(ke);
  assert.equal(ke.tumu((x) => x.getAttribute("id") === be.getAttribute("aria-describedby"))[0].textContent, "You’ve used today’s on-demand post for this site (1 a day). Try again tomorrow; scheduled posts continue as planned.");
});

/* ---- 4) N3 ---- */
const paylas = (li) => li.dugme(/^(Şimdi paylaş|Publish now)$/);
test("4 N3: hatalı (auth/forbidden) sitede 'Şimdi paylaş' çizilmez, yerinde neden 'önce bağlantıyı düzelt'; istek/onay yolu yok; onay ek metni durumu ayırır", async () => {
  for (const kod of ["auth", "forbidden"]) for (const en of [false, true]) {
    const c = yukle({ en, onay: () => true });
    const s = site({ state: "hata", last_error: kod }), p = yazi({ id: 72, publish_at: sql(T1) });
    hazirla(c, [s], [p]);
    const li = c.siraOge(p);
    assert.equal(paylas(li), null, kod + ": tepki vermeyen düğme (Diğer menüsünde öğe) çizilmez");
    const n = li.sinifli("ipucu");
    assert.deepEqual(n.map((x) => x.textContent), [en ? "Fix the connection first to publish now." : "Şimdi paylaşmak için önce bağlantıyı düzelt."]);
    /* öteki eylemler (Önizle; Diğer menüsünde Düzenle, Ertele, Atla) açık ve tıklanır */
    for (const re of [/^(Önizle|Preview)$/, /^(Düzenle|Edit)$/, /^(Ertele|Reschedule)$/, /^(Atla|Skip)$/]) assert.equal(li.dugme(re).getAttribute("aria-disabled"), null, String(re));
    assert.deepEqual([c.onaylar.length, c.istekler], [0, []]);
  }
  /* etkin, duraklatılmış ve geçici hatalı sitede açık; onay ek metni ayrı */
  const c = yukle({ onay: () => false });
  for (const [s, ek] of [[site(), ""], [site({ state: "duraklatildi" }), /^Site duraklatılmış olsa da yalnız bu yazı gönderilir/], [site({ state: "hata", last_error: "timeout" }), /^Bağlantıda sorun olduğu için gönderim başarısız olabilir/]]) {
    const p = yazi({ id: 73, publish_at: sql(T1) });
    hazirla(c, [s], [p]);
    const b = paylas(c.siraOge(p));
    assert.equal(b.getAttribute("aria-disabled"), null, s.state);
    const o = c.yakinSimdiOnay(p, s);
    if (ek) assert.match(o.ek, ek); else assert.equal(o.ek, "");
    c.onaylar.length = 0; b.tikla(); await bosalt();
    assert.equal(c.onaylar.length, 1, "onay açılır");
  }
  assert.doesNotMatch(c.yakinSimdiOnay(yazi(), site({ state: "hata", last_error: "timeout" })).ek, /duraklatılmış/);
  const e = yukle({ en: true });
  assert.match(e.yakinSimdiOnay(yazi(), site({ state: "hata", last_error: "timeout" })).ek, /^Because of a connection problem, sending may fail/);
});

/* ---- 5) A4.7 ---- */
function gecmis(c, P) { c.K = { yazilar: new Dugum("div") }; c.yazilarCiz0(); return c.K.yazilar.sinifli("cms-yazi"); }
test("5 A4.7: unknown_result → 'Tekrar gönder' (obux6 O5 adı) kit onayı (Vazgeç; POST yok / onay; tek POST); öteki başarısızlarda onay yok; kit yoksa satır içi onay", async () => {
  let cevap = false;
  const c = yukle({ onay: () => cevap });
  const P = [yazi({ id: 68, state: "basarisiz", title: "Belirsiz", last_error: "unknown_result" }), yazi({ id: 5, state: "basarisiz", title: "Zaman aşımı", last_error: "timeout" })];
  hazirla(c, [site()], P);
  c.yanit = (yol) => ({ _s: 200, ok: true, post: { ...P.find((p) => yol.includes("/" + p.id + "/")), state: "hazir", send_now: 1 } });
  const [s68, s5] = gecmis(c, P);
  const b = s68.dugme(/^Tekrar gönder$/);
  assert.equal(b.getAttribute("aria-haspopup"), "dialog");
  b.tikla(); await bosalt();
  assert.equal(c.onaylar.length, 1);
  const o = c.onaylar[0];
  assert.deepEqual([o.baslik, o.metin, o.tamam, o.iptal, !!o.tehlike, o.donus === b], ["Yazı yeniden gönderilsin mi?", "Sitende bu yazı yoksa yeniden gönder. Varsa çift yazı oluşur.", "Sitede kontrol ettim, gönder", "Vazgeç", false, true]);
  assert.deepEqual(c.istekler, [], "Vazgeç → POST yok");
  cevap = true; b.tikla(); await bosalt(); await bosalt();
  assert.deepEqual(c.istekler, ["POST /app/cmsposts/68/retry"], "onay → tek POST");
  /* öteki başarısız: onaysız, eski davranış */
  c.istekler.length = 0; c.onaylar.length = 0;
  const b5 = s5.dugme(/^Tekrar gönder$/);
  assert.equal(b5.getAttribute("aria-haspopup"), null);
  b5.tikla(); await bosalt();
  assert.deepEqual([c.onaylar.length, c.istekler], [0, ["POST /app/cmsposts/5/retry"]]);
  /* EN */
  const e = yukle({ en: true });
  hazirla(e, [site()], [P[0]]);
  gecmis(e)[0].dugme(/^Send again$/).tikla(); await bosalt();
  assert.deepEqual([e.onaylar[0].baslik, e.onaylar[0].tamam, e.onaylar[0].iptal, e.istekler.length], ["Send this post again?", "I checked my site, send it", "Cancel", 0]);
  /* kit yoksa: ilk tık göndermez, satır içi onay düğmesi gönderir */
  const y = yukle({ kit: false });
  hazirla(y, [site()], [P[0]]);
  y.yanit = c.yanit;
  const sat = gecmis(y)[0];
  sat.dugme(/^Tekrar gönder$/).tikla(); await bosalt();
  assert.deepEqual(y.istekler, []);
  assert.match(sat.sinifli("bildirim")[0].textContent, /^Sitende bu yazı yoksa yeniden gönder\. Varsa çift yazı oluşur\./);
  const yb = sat.dugme(/^Tekrar gönder$/); yb.odak = false;
  sat.dugme(/^Sitede kontrol ettim, gönder$/).tikla(); await bosalt();
  assert.deepEqual(y.istekler, ["POST /app/cmsposts/68/retry"]);
  assert.equal(yb.odak, true, "onay düğmesi silinmeden önce odak Tekrar gönder'e döner");
  /* onay açıkken liste yeniden çizilirse gönderim yeni satırdaki aynı düğmeyle yapılır (sessizce düşmez) */
  let yeniB = null;
  const r = yukle({ onay: () => { eski.isConnected = false; r.yazilarCiz0(); yeniB = r.K.yazilar.sinifli("cms-yazi")[0].dugme(/^Tekrar gönder$/); return true; } });
  hazirla(r, [site()], [P[0]]);
  r.yanit = c.yanit;
  const eski = gecmis(r)[0].dugme(/^Tekrar gönder$/);
  eski.tikla(); await bosalt(); await bosalt();
  assert.ok(yeniB && yeniB !== eski);
  assert.equal(yeniB.getAttribute("data-eylem"), "tekrar");
  /* obux6: gönderim sırasına alınan yazı (hazir) Gönderilenler'den çıkar, Sıradaki yazılar'a geçer (aynı yazı tek listede) */
  assert.equal(r.K.yazilar.tumu((x) => x.getAttribute("data-yazi") === "68").length, 0);
  assert.deepEqual(r.istekler, ["POST /app/cmsposts/68/retry"], "yeni düğmeyle tek POST");
  /* yazının durumu değiştiyse (tekrar gönder yok) ya da yazı yoksa gönderilmez, var olan liste notu yazılır */
  for (const [yeni, bek] of [[[{ ...P[0], state: "gonderildi", last_error: null }], "Yazının durumu değişti; liste yenilendi."], [[], null]]) {
    const q = yukle({ onay: () => { eskiQ.isConnected = false; hazirla(q, [site()], yeni); q.yazilarCiz0(); return true; } });
    hazirla(q, [site()], [P[0]]);
    q.yanit = c.yanit; DURUM.textContent = "";
    const eskiQ = gecmis(q)[0].dugme(/^Tekrar gönder$/);
    eskiQ.tikla(); await bosalt(); await bosalt();
    for (const z of q.zaman.filter((x) => x.ms <= 50)) z.f();
    assert.deepEqual(q.istekler, [], "gönderim yok");
    if (bek) assert.equal(q.K.yazilar.sinifli("cms-yazi")[0].sinifli("bildirim")[0].textContent, bek);
    else assert.equal(DURUM.textContent, "Bu yazı artık yok; liste yenilendi.");
  }
});

/* ---- 6) E5.1 ---- */
test("6 E5.1: 'Şimdi bir yazı yaz' sonuç notu kipe göre (taslak / doğrudan); obux6: liste adı yeni ad (Sıradaki yazılar / Up next)", async () => {
  for (const [en, mode, oto, bek] of [
    [false, "draft", 0, "Yazılıyor. Hazır olunca sitene taslak olarak gönderilir; durumunu Sıradaki yazılar listesinde görebilirsin."],
    [false, "publish", 1, "Yazılıyor. Hazır olunca sitende yayınlanır; durumunu Sıradaki yazılar listesinde görebilirsin."],
    [false, undefined, 1, "Yazılıyor. Hazır olunca sitende yayınlanır; durumunu Sıradaki yazılar listesinde görebilirsin."],
    [true, "draft", 0, "Being written. Once it’s ready, it goes to your site as a draft; you can follow it under Up next."],
    [true, "publish", 1, "Being written. Once it’s ready, it’s published on your site; you can follow it under Up next."],
  ]) {
    const c = yukle({ en });
    hazirla(c, [site({ auto_publish: oto })], []);
    c.K = { ozet: new Dugum("div"), sira: new Dugum("div"), yazilar: new Dugum("div"), not: new Dugum("div") };
    c.yanit = () => ({ _s: 200, ok: true, post: yazi({ id: 99, state: "uretiliyor", title: null, mode }) });
    c.simdiYaz(site({ auto_publish: oto }), new Dugum("button")); await bosalt();
    assert.equal(c.kartNot["1"].m, bek);
    assert.equal(c.kartNot["1"].tur, "ok");
  }
  /* kota satırı dönerse var olan kota metni */
  const c = yukle();
  hazirla(c, [site()], []);
  c.K = { ozet: new Dugum("div"), sira: new Dugum("div"), yazilar: new Dugum("div"), not: new Dugum("div") };
  c.yanit = () => ({ _s: 200, ok: true, post: yazi({ id: 98, state: "kota", title: null }) });
  c.simdiYaz(site(), new Dugum("button")); await bosalt();
  assert.deepEqual([c.kartNot["1"].m, c.kartNot["1"].tur], [c.hataMetni("quota"), "uyari"]);
  assert.doesNotMatch(JS, /Sıraya alındı; birkaç dakika içinde aşağıdaki/);
});

/* ---- 7) değişmeyenler ---- */
test("7 değişmeyenler: hak/kota dizeleri ve PRO_CAGRI aynen; B3 dizeleri eklenmedi; satır içi stil ve innerHTML yok", () => {
  for (const s of [
    "quota:['Bu ayki blog yazısı hakkın bitti. Hakkın gelecek ay yenilenir.','You’ve used this month’s blog posts. Your allowance renews next month.']",
    "daily_limit:['Bu site için bugünkü elle yazı hakkını kullandın (günde 1). Yarın yeniden deneyebilirsin; planlı yazılar takvimine göre sürer.','You’ve used today’s on-demand post for this site (1 a day). Try again tomorrow; scheduled posts continue as planned.']",
    "var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');",
    "if(q.lb_limit>0&&lbKalan(q)===0){",
  ]) assert.ok(JS.includes(s), s.slice(0, 50));
  assert.doesNotMatch(JS, /Hak yenilenene kadar|hakkın iade edildi|Bu ayki blog hakkından 1 yazı düşer|hakkı geri verilmez/, "B3 dizeleri bu turda yok");
  assert.match(JS, /var SITE_FATAL=\{auth:1,forbidden:1\};/);
  assert.match(readFileSync(new URL("./cms.js", import.meta.url), "utf8"), /const SITE_FATAL = new Set\(\["auth", "forbidden"\]\);/, "W ile aynı küme");
  assert.doesNotMatch(JS, /\.innerHTML\s*=|\.style\./);
});

test("?v: cms.js f35 TR + EN sayfada, eski f19…f27 hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let say = 0;
  for (const p of html) { const h = oku(p); assert.doesNotMatch(h, /\/assets\/cms\.js\?v=f(19|20|21|22|23|24|25|26|27)"/, p); say += (h.match(/\/assets\/cms\.js\?v=f39"/g) || []).length; }
  assert.equal(say, 2);
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<script src="/assets/cms.js?v=f39" defer></script>'), p);
});
