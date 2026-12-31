// node --test src/smc-hesap-hsux3.test.mjs — hsux3: açık hesap sayfaları (giriş, kayıt, şifre unuttum/yenile; TR + EN), yalnız istemci.
// 1) Form ilk karede: ana bölüm HTML'de görünür. GÜVENLİK: form method="post", gönder düğmesi disabled başlar; J (girisKur) ve JG (kayitKur,
//    sifreKur, yeniKur) submit işleyicisini bağladıktan SONRA açar. acikBasla: ekran hemen 'ana'; /auth/me arkada, yalnız 'kapali' ekranı
//    değiştirir; 'hata' formu bırakır; jeton yoksa Turnstile hemen, jeton varsa bugünkü yönlendirme.
// 2) "Kapalı" yalnız sunucu söylerse: yokla() _s 0'da kök yanıt verdiyse timeout, vermediyse network (hep hata); /auth/me 8 sn, kök 4 sn.
// 3) Turnstile: kutu data-bekle ile yer ayırır, widget jeton/hata verince kalkar; betik yüklenemezse var olan "Yeniden dene" (yenilemesiz, &r=n).
// 4) hsux1 sonraki iş: adres dolu (409) kartı uyarı tonu (au-durum-uyari).
// İnceleme: 3) J modBasla bekletme işleyicisini bağlayınca kayıt/şifre düğmesini açar; 1) ÖRNEK kayıtta tsBasla; 2) geç "kapalı"da odak başlığa;
//    4) Turnstile ikinci kez yüklenemezse odak yeni Yeniden dene'ye; 5) hata metni kendi span'ında (aria-describedby).
// ?v: smc-hesap.js f103 (33 HTML; hsux7 artırdı), studyo-auth.css f18 (16 HTML; hsux8); MV hesap-giris f8 (hsux8).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const J = oku("assets/smc-hesap.js"), JG = oku("assets/hesap-giris.js"), SA = oku("assets/studyo-auth.css");
function dilim(src, bas, son) { const i = src.indexOf(bas); assert.ok(i >= 0, bas); const j = src.indexOf(son, i); assert.ok(j > i, son); return src.slice(i, j + son.length); }

/* ================= 1) HTML: form ilk karede + güvenlik ön koşulu ================= */
const SAYFA = [["hesap/giris.html", "f-giris", "h-giris"], ["en/hesap/login.html", "f-giris", "h-giris"], ["hesap/kayit.html", "f-kayit", "h-kayit"], ["en/hesap/register.html", "f-kayit", "h-kayit"],
  ["hesap/sifre-unuttum.html", "f-sifre", "h-sifre"], ["en/hesap/forgot-password.html", "f-sifre", "h-sifre"], ["hesap/sifre-yenile.html", "f-sifre-yeni", "h-sifre-yeni"], ["en/hesap/reset-password.html", "f-sifre-yeni", "h-sifre-yeni"]];

test("1a) dört form TR + EN: ana bölüm görünür, main aria-busy değil; kapalı/hata bölümleri gizli", () => {
  for (const [p, , h] of SAYFA) {
    const x = oku(p);
    assert.ok(x.includes(`<main id="icerik" class="au-ana" tabindex="-1" aria-labelledby="${h}">`), p + ": main");
    assert.match(x, new RegExp(`<section (class="auth" )?data-ekran="ana" aria-labelledby="${h}">`), p + ": ana görünür");
    for (const e of ["kapali", "hata"]) assert.match(x, new RegExp(`<section data-ekran="${e}" aria-labelledby="h-${e}" hidden>`), p + ": " + e);
  }
  // e-posta doğrulama değişmez: kendi "doğruluyoruz" ekranı JS ile açılır
  for (const p of ["hesap/eposta-dogrula.html", "en/hesap/verify-email.html"]) {
    const x = oku(p);
    assert.ok(x.includes('aria-busy="true" aria-labelledby="h-dogrula"'), p);
    assert.match(x, /<section data-ekran="ana" aria-labelledby="h-dogrula" hidden>/, p);
  }
});

test("1b) GÜVENLİK: form method=\"post\" (action yok); tek gönder düğmesi disabled başlar; formda başka gönderebilen öğe yok", () => {
  for (const [p, f] of SAYFA) {
    const x = oku(p), i = x.indexOf(`id="${f}"`), bas = x.lastIndexOf("<form", i), form = x.slice(bas, x.indexOf("</form>", i));
    assert.ok(bas > 0, p);
    const ac = form.slice(0, form.indexOf(">") + 1);
    assert.match(ac, /^<form data-sk-noform class="form au-form" id="[a-z-]+" method="post" novalidate aria-labelledby="h-[a-z-]+">$/, p + ": " + ac);
    assert.ok(!/\baction=/.test(ac), p + ": action yok");
    const sub = form.match(/<button type="submit"[^>]*>/g) || [];
    assert.equal(sub.length, 1, p);
    assert.match(sub[0], /^<button type="submit" class="btn btn-ana btn-tam"( data-birincil)? disabled>$/, p);
    // örtük gönderimin varsayılan düğmesi bu disabled düğme: type'sız button ya da input[type=submit|image] yok
    const dugmeler = form.match(/<button\b[^>]*>/g) || [];
    assert.ok(dugmeler.every((b) => /type="(button|submit)"/.test(b)), p);
    assert.ok(!/<input[^>]*type="(submit|image)"/.test(form), p);
  }
  // kayıt: Turnstile kutusu HTML'de yer ayırır (CLS 0)
  for (const p of ["hesap/kayit.html", "en/hesap/register.html"])
    assert.ok(oku(p).includes('<div class="au-ts-kutu" id="k-turnstile" data-action="register" data-bekle tabindex="-1" aria-describedby="k-turnstile-hata"></div>'), p);
});

/* ---- sahte öğe (yalnız kullanılan yüzey) ---- */
class E {
  constructor(ad, log) { this.ad = ad; this.log = log; this.attrs = {}; this.dinle = {}; this.cocuk = []; this.parentNode = null; this.hidden = false; this.value = ""; this.checked = true; this._t = ""; this._dis = true;
    const me = this; this.cl = new Set(); this.classList = { add: (c) => me.cl.add(c), remove: (c) => me.cl.delete(c), contains: (c) => me.cl.has(c), toggle: (c, v) => { if (v) me.cl.add(c); else me.cl.delete(c); } }; }
  get disabled() { return this._dis; } set disabled(v) { this._dis = !!v; if (this.log) this.log.push(this.ad + (v ? ":kapandi" : ":acildi")); }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); } set textContent(v) { this._t = String(v); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); if (this.log) this.log.push(this.ad + ":" + t + "-bagli"); }
  tetik(t, e = {}) { for (const f of this.dinle[t] || []) f.call(this, { preventDefault() {}, ...e }); }
  appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; } removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); c.parentNode = null; return c; }
  focus() { if (this.log) this.log.push(this.ad + ":odak"); }
  closest() { return null; }
}
const metin = (s) => ({ nodeType: 3, textContent: s });

/* ================= 1) J: girisKur düğmeyi işleyiciden SONRA açar ================= */
test("1c) J girisKur: submit işleyicisi bağlanır, sonra düğme açılır (sıra); form yoksa iş yok", () => {
  const log = [], f = new E("form", log), b = new E("dugme", log);
  const w = { $: (q, k) => (q === "#f-giris" ? f : q === "[type=submit]" && k === f ? b : null), perf() {}, log };
  vm.runInNewContext(dilim(J, "function girisKur(){", "if(gb)gb.disabled=false;\n}") + "\ngirisKur();", w);
  assert.deepEqual(log, ["form:submit-bagli", "dugme:acildi"]);
  assert.equal(b.disabled, false);
  const w2 = { $: () => null, perf() {} };
  vm.runInNewContext(dilim(J, "function girisKur(){", "if(gb)gb.disabled=false;\n}") + "\ngirisKur();", w2);
});

/* ================= JG kurulumu (sahte DOM) ================= */
function jgKur({ dil = "tr", ornek = false, ts = "0xSAHTE", hash = "#t=" + "y".repeat(30), sayfa = "kayit" } = {}) {
  const log = [], el = {};
  const yap = (q) => (el[q] = el[q] || new E(q, log));
  const varolan = sayfa === "kayit" ? ["#f-kayit", "#k-kvkk", "#k-ai", "#k-ad", "#k-eposta", "#k-sifre", "#k-hp", "#k-turnstile", "#k-turnstile-hata"] : sayfa === "unuttum" ? ["#f-sifre", "#s-eposta", "#sifre-tekrar"] : ["#f-sifre-yeni", "#y-sifre", "#y-sifre2"];
  for (const q of varolan) yap(q);
  const dugme = {}; for (const f of ["#f-kayit", "#f-sifre", "#f-sifre-yeni"]) if (el[f]) { dugme[f] = new E(f.slice(1) + "-dugme", log); }
  if (el["#k-turnstile"]) el["#k-turnstile"].attrs["data-bekle"] = "";
  const head = new E("head", log), EN = { "Yeniden dene": "Try again" };
  const t = (k, p) => { let r = dil === "en" && EN[k] ? EN[k] : k; if (p) r = r.replace(/\{(\w+)\}/g, (m, x) => (p[x] != null ? String(p[x]) : m)); return r; };
  const $ = (q, k) => { if (q === "[type=submit]" && k) return dugme[k.ad] || null; return el[q] || null; };
  const C = { $, el: (tag, cls, txt, ozn) => { const e = new E(tag + "." + (cls || ""), log); if (txt != null) e.textContent = txt; if (ozn) for (const a in ozn) e.setAttribute(a, ozn[a]); e.className = cls; return e; },
    t, dil, ORNEK: ornek, T0: 0, perf() {}, hataYaz() {}, epostaBak: () => true, ilkHata: () => true, bildir() {}, bosMu: () => false, mesgul: () => () => {}, zaman: setTimeout,
    notBirak() {}, gitYol() {}, rEk: (x) => x, yol: (k) => k, istek: (y) => { log.push("istek:" + y); return new Promise(() => {}); }, tokenYaz() {}, sahipBak() {}, bolumYok: () => false, uyelikKapali() {}, genelHata() {},
    adresTemizle() {}, ekran: (a, o) => log.push("ekran:" + a + (o ? "+odak" : "")), hataGoster() {}, tekrar() {}, tokenAl: () => null, en: (o) => Object.assign(EN, o) };
  const d = { querySelector: (q) => (q === 'meta[name="turnstile-sitekey"]' ? (ts ? { getAttribute: () => ts } : null) : null), createElement: (tag) => new E(tag, log), createTextNode: metin, head };
  const w = { document: d, location: { hash }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, Date, setTimeout, Promise };
  w.window = w;
  vm.runInNewContext(JG, w);
  const m = w.ckModul["hesap-giris"].kur(C);
  return { m, el, dugme, log, head, w, EN };
}

test("1d) JG: kayıt, şifre sıfırlama ve yeni şifre düğmesi submit işleyicisinden SONRA açılır", () => {
  for (const [sayfa, f] of [["kayit", "f-kayit"], ["unuttum", "f-sifre"], ["yenile", "f-sifre-yeni"]]) {
    const { log, dugme } = jgKur({ sayfa });
    const i = log.indexOf("#" + f + ":submit-bagli"), j = log.indexOf(f + "-dugme:acildi");
    assert.ok(i >= 0 && j > i, sayfa + ": " + log.join(","));
    assert.equal(dugme["#" + f].disabled, false, sayfa);
  }
  // yeni şifre: biletsiz açılışta "geçersiz" ekranı açılır (hsux8: kendi au-durum ekranı; form ana ekranla birlikte gizlenir)
  const b = jgKur({ sayfa: "yenile", hash: "" });
  assert.ok(b.log.includes("ekran:gecersiz"), b.log.join(","));
});

/* ================= 1) J modBasla: bekletme işleyicisi bağlanınca düğme açılır (inceleme 3) ================= */
function modKur({ sayfa = "kayit", gizli = false } = {}) {
  const log = [], f = new E("form", log), b = new E("dugme", log); let coz;
  f.closest = (q) => (q === "[hidden]" && gizli ? {} : null);
  f.requestSubmit = () => log.push("requestSubmit");
  const w = { SAYFA: sayfa, MODS: {}, MV: {}, log, window: { addEventListener() {} },
    $: (q, k) => (q === "[type=submit]" && k === f ? b : ["#f-kayit", "#f-sifre", "#f-sifre-yeni"].includes(q) ? f : null),
    modul: (ad) => { log.push("modul:" + ad); return new Promise((r) => { coz = r; }); }, modHata() {}, modKap() {} };
  vm.runInNewContext(dilim(J, "var GIRIS_FORM=", ";\n") + "\n" + dilim(J, "function modBasla(){", "\n}\n") + "\nmodBasla();", w);
  return { log, f, b, w, coz: async () => { w.MODS["hesap-giris.js"] = {}; coz({}); await new Promise((x) => setTimeout(x, 0)); } };
}

test("1d2) J modBasla: kayıt/şifre formlarında düğme bekletme işleyicisi (preventDefault) bağlandıktan SONRA açılır; modül gelince bekleyen gönderim bir kez gider", async () => {
  for (const sayfa of ["kayit", "sifre-unuttum", "sifre-yenile"]) {
    const m = modKur({ sayfa });
    const i = m.log.indexOf("form:submit-bagli"), j = m.log.indexOf("dugme:acildi");
    assert.ok(i >= 0 && j > i, sayfa + ": " + m.log.join(","));
    let onlendi = false; m.f.tetik("submit", { preventDefault() { onlendi = true; } });
    assert.ok(onlendi, sayfa + ": modül yokken gönderim yerel isteğe düşmez");
    await m.coz();
    assert.equal(m.log.filter((x) => x === "requestSubmit").length, 1, sayfa);
  }
  // form o arada gizlendiyse (kapalı ekranı, geçersiz bağlantı) bekleyen gönderim gitmez
  const g = modKur({ gizli: true }); g.f.tetik("submit"); await g.coz();
  assert.ok(!g.log.includes("requestSubmit"));
  // giriş ve doğrulama sayfasında bu işleyici yok (giriş düğmesini girisKur açar)
  for (const sayfa of ["giris", "eposta-dogrula"]) { const x = modKur({ sayfa }); assert.ok(!x.log.includes("form:submit-bagli") && !x.log.includes("dugme:acildi"), sayfa); }
});

/* ================= 1) acikBasla ================= */
function acik({ sayfa = "giris", tok = false, ornek = false, odak = "body", hash = "#t=" + "y".repeat(30) } = {}) {
  const log = []; let coz;
  const ana = { contains: (x) => x === "alan" }, d = { activeElement: odak === "form" ? "alan" : "body" };
  const w = { SAYFA: sayfa, ORNEK: ornek, log, d, $: (q) => (q === '[data-ekran="ana"]' ? ana : null), tokenAl: () => (tok ? "T" : null), ekran: (a, o) => log.push("ekran:" + a + (o ? "+odak" : "")), tsBasla: () => log.push("ts"),
    uyelikDurum: (s) => log.push("uyelik:" + s), tokenSil: () => log.push("tokenSil"), hedefYol: () => "/genel-bakis", dogrulaYukle: () => log.push("dogrula"),
    hataGoster: () => log.push("HATA-EKRANI"), location: { hash, replace: (u) => log.push("git:" + u) },
    yokla: () => { log.push("yokla"); return new Promise((r) => { coz = r; }); } };
  vm.runInNewContext(dilim(J, "var YENI_BILET=", ";\n") + dilim(J, "function acikBasla(){", "\n}\n") + "\nacikBasla();", w);
  return { log, coz: async (r) => { coz(r); await new Promise((x) => setTimeout(x, 0)); } };
}

test("1e) acikBasla jetonsuz: form hemen (ekran ana, aria-busy kalkar), Turnstile /auth/me beklenmez; yalnız 'kapali' ekranı değiştirir", async () => {
  const k = acik({ sayfa: "kayit" });
  assert.deepEqual(k.log, ["ekran:ana", "ts", "yokla"], "ilk kare");
  await k.coz({ d: "hata", kod: "timeout" });
  assert.deepEqual(k.log, ["ekran:ana", "ts", "yokla"], "hata: form kalır, hata ekranı yok");
  for (const s of ["giris", "unuttum", "yenile"].map((x) => ({ unuttum: "sifre-unuttum", yenile: "sifre-yenile" })[x] || x)) {
    const a = acik({ sayfa: s });
    assert.deepEqual(a.log, ["ekran:ana", "yokla"], s);
    await a.coz({ d: "hata", kod: "500", s: 500 });
    assert.deepEqual(a.log, ["ekran:ana", "yokla"], s + ": 5xx'te form kalır");
    const b = acik({ sayfa: s }); await b.coz({ d: "kapali" });
    assert.deepEqual(b.log, ["ekran:ana", "yokla", "uyelik:kapali", "ekran:kapali"], s + ": kapalı");
    const c = acik({ sayfa: s }); await c.coz({ d: "acik" });
    assert.deepEqual(c.log, ["ekran:ana", "yokla", "uyelik:acik"], s + ": açık");
  }
  assert.ok(!dilim(J, "function acikBasla(){", "\n}\n").includes("hataGoster"), "açık sayfa hata ekranına geçmez");
});

test("1e2) inceleme 2: 'kapalı' geç gelir ve odak formdaysa başlığa taşınır (odak body'ye düşmez); odak dışarıdaysa çalınmaz", async () => {
  for (const s of ["giris", "kayit", "sifre-unuttum", "sifre-yenile"]) {
    const a = acik({ sayfa: s, odak: "form" }); await a.coz({ d: "kapali" });
    assert.equal(a.log.at(-1), "ekran:kapali+odak", s);
    const b = acik({ sayfa: s }); await b.coz({ d: "kapali" });
    assert.equal(b.log.at(-1), "ekran:kapali", s + ": odak formda değil");
  }
});

test("1f) acikBasla jetonlu: bugünkü yönlendirme aynı; Turnstile sonuçtan sonra; açık sonuçta jeton silinir", async () => {
  const a = acik({ sayfa: "giris", tok: true });
  assert.deepEqual(a.log, ["ekran:ana", "yokla"]);
  await a.coz({ d: "oturum", user: {} });
  assert.deepEqual(a.log, ["ekran:ana", "yokla", "git:/genel-bakis"]);
  const b = acik({ sayfa: "kayit", tok: true }); await b.coz({ d: "oturum", user: {} });
  assert.deepEqual(b.log, ["ekran:ana", "yokla", "git:/genel-bakis"], "kayıtta oturum → hedef, Turnstile yok");
  const c = acik({ sayfa: "kayit", tok: true }); await c.coz({ d: "acik" });
  assert.deepEqual(c.log, ["ekran:ana", "yokla", "uyelik:acik", "tokenSil", "ts"]);
  const e = acik({ sayfa: "kayit", tok: true }); await e.coz({ d: "hata", kod: "network" });
  assert.deepEqual(e.log, ["ekran:ana", "yokla", "ts"], "hata: form kalır, Turnstile yine başlar");
  const f = acik({ sayfa: "sifre-unuttum", tok: true }); await f.coz({ d: "oturum", user: {} });
  assert.deepEqual(f.log, ["ekran:ana", "yokla"], "şifre sayfasında yönlendirme yok (bugünkü gibi)");
  // e-posta doğrulama ve ÖRNEK kipi değişmedi
  assert.deepEqual(acik({ sayfa: "eposta-dogrula" }).log, ["dogrula"]);
  // inceleme 1: ÖRNEK kipinde kayıtta da tsBasla çağrılır (modül ayrılan 65 px yeri kaldırır); öteki sayfalarda yok
  assert.deepEqual(acik({ ornek: true, sayfa: "kayit" }).log, ["uyelik:acik", "ekran:ana", "ts"]);
  assert.deepEqual(acik({ ornek: true, sayfa: "giris" }).log, ["uyelik:acik", "ekran:ana"]);
});

/* ================= 2) yokla / ulasilir ================= */
function yoklaKur({ yanit, kok = "ok" }) {
  const cagri = [], zam = [], fetchler = [];
  class AC { constructor() { this.signal = { abortedBy: this }; } abort() { this.iptal = true; if (this.red) this.red(new Error("AbortError")); } }
  const w = { API: "https://api.x", cagri, zam, fetchler, AbortController: AC,
    zaman: (f, ms) => { zam.push(ms); return { f, ms }; }, clearTimeout: (z) => { if (z) z.temiz = true; },
    istek: (...a) => { cagri.push(a); return Promise.resolve({ ...yanit }); }, sahipBak() {},
    fetch: (u, o) => { fetchler.push([u, o]); if (kok === "ok") return Promise.resolve({}); if (kok === "hata") return Promise.reject(new Error("x"));
      return new Promise((r, red) => { o.signal.abortedBy.red = red; }); } };
  vm.runInNewContext(dilim(J, "function ulasilir(){", "return v})}") + "\n" + dilim(J, "function yokla(ilk){", "\n  });\n}") + "\nthis.yokla=yokla;this.ulasilir=ulasilir;", w);
  w.yoklaJ = async () => JSON.parse(JSON.stringify(await w.yokla()));
  return w;
}

test("2a) yokla: _s 0'da 'kapalı' yok — kök yanıt verdiyse timeout, vermediyse network (hata + Yeniden dene)", async () => {
  assert.deepEqual(await yoklaKur({ yanit: { _s: 0, error: "network" }, kok: "ok" }).yoklaJ(), { d: "hata", kod: "timeout" });
  assert.deepEqual(await yoklaKur({ yanit: { _s: 0, error: "network" }, kok: "hata" }).yoklaJ(), { d: "hata", kod: "network" });
  assert.ok(!/\{d:'kapali'\}:\{d:'hata'/.test(J), "eski kök → kapalı dalı kalktı");
});

test("2b) yokla: 'kapalı' yalnız sunucu yanıtıyla (403 origin, 404, 503 not_ready); öteki kodlar hata; 401 açık; 200 oturum", async () => {
  const d = async (y) => yoklaKur({ yanit: y }).yoklaJ();
  assert.deepEqual(await d({ _s: 403, error: "origin" }), { d: "kapali" });
  assert.deepEqual(await d({ _s: 404, error: "not_found" }), { d: "kapali" });
  assert.deepEqual(await d({ _s: 503, error: "not_ready" }), { d: "kapali" });
  assert.deepEqual(await d({ _s: 503, error: "busy" }), { d: "hata", kod: "busy", s: 503 });
  assert.deepEqual(await d({ _s: 500, error: "server" }), { d: "hata", kod: "server", s: 500 });
  assert.deepEqual(await d({ _s: 403, error: "forbidden" }), { d: "hata", kod: "forbidden", s: 403 });
  assert.deepEqual(await d({ _s: 401, error: "auth" }), { d: "acik" });
  const o = await d({ _s: 200, user: { id: 1 } });
  assert.equal(o.d, "oturum");
});

test("2c) süreler: /auth/me 8 sn (istek sec.sure), kök 4 sn AbortController; asılı kök false döner, zamanlayıcı temizlenir", async () => {
  const w = yoklaKur({ yanit: { _s: 0 }, kok: "ok" });
  await w.yokla();
  assert.equal(w.cagri[0][0], "/auth/me"); assert.equal(w.cagri[0][1], "GET"); assert.equal(w.cagri[0][2], undefined); assert.deepEqual({ ...w.cagri[0][3] }, { sure: 8000 });
  // hsux4: ilk 4000 /auth/me 4 sn'de yanıt vermezse kökü erken yoklayan zamanlayıcı (stub'da ateşlenmez), ikincisi kökün kendi 4 sn sınırı
  assert.deepEqual(w.zam, [4000, 4000]);
  assert.equal(w.fetchler[0][0], "https://api.x/");
  assert.equal(w.fetchler[0][1].mode, "no-cors"); assert.equal(w.fetchler[0][1].credentials, "omit"); assert.ok(w.fetchler[0][1].signal);
  // asılı kök: zamanlayıcı ateşlenince iptal → false
  const a = yoklaKur({ yanit: { _s: 0 }, kok: "aski" });
  const p = a.ulasilir();
  a.fetchler[0][1].signal.abortedBy.abort();
  assert.equal(await p, false);
  // istek() imzası ve error:'network' değeri değişmedi (başka sayfalar kullanıyor)
  assert.match(J, /function istek\(yolu,yontem,govde,sec\)\{/);
  assert.match(J, /\.catch\(function\(\)\{return \{error:'network',_s:0\}\}\)/);
});

/* ================= 3) Turnstile ================= */
test("3a) Turnstile: tsYukle kutuya data-bekle verir, betiği ekler; jeton ya da widget hatası gelince data-bekle kalkar", () => {
  const k = jgKur();
  const kutu = k.el["#k-turnstile"];
  k.m.tsYukle();
  assert.ok(kutu.hasAttribute("data-bekle"));
  assert.equal(k.head.cocuk.length, 1);
  assert.equal(k.head.cocuk[0].src, "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=smcKayitTs");
  let sec = null; k.w.turnstile = { render: (el, o) => { sec = o; return "w1"; }, reset() {} };
  k.w.smcKayitTs();
  assert.ok(kutu.hasAttribute("data-bekle"), "çizim sürerken yer ayrılı kalır");
  sec.callback("jeton");
  assert.ok(!kutu.hasAttribute("data-bekle"));
  const k2 = jgKur(); k2.m.tsYukle(); let s2 = null; k2.w.turnstile = { render: (el, o) => { s2 = o; return "w"; } }; k2.w.smcKayitTs();
  s2["error-callback"]();
  assert.ok(!k2.el["#k-turnstile"].hasAttribute("data-bekle"));
  assert.equal(k2.el["#k-turnstile-hata"].textContent, "Güvenlik doğrulaması tamamlanamadı. Biraz bekleyip yeniden dene.");
  // ÖRNEK kipi ya da site anahtarı yoksa betik eklenmez, ayrılan yer kalkar
  for (const o of [{ ornek: true }, { ts: "" }]) { const x = jgKur(o); x.m.tsYukle(); assert.ok(!x.el["#k-turnstile"].hasAttribute("data-bekle"), JSON.stringify(o)); assert.equal(x.head.cocuk.length, 0); }
});

test("3b) betik yüklenemedi: kısa metin + var olan \"Yeniden dene\"; tıklayınca sayfa yenilenmeden betik &r=2 ile yeniden eklenir, yazılanlar durur", () => {
  for (const dil of ["tr", "en"]) {
    const k = jgKur({ dil });
    k.el["#k-sifre"].value = "GizliSifre-123";
    k.m.tsYukle();
    const s1 = k.head.cocuk[0];
    s1.onerror();
    const h = k.el["#k-turnstile-hata"], kutu = k.el["#k-turnstile"];
    assert.ok(!kutu.hasAttribute("data-bekle"));
    const dg = (x) => x.cocuk.find((c) => c instanceof E && c.className === "btn btn-cizgi btn-kucuk");
    const b = dg(h);
    assert.ok(b, dil + ": düğme var");
    // inceleme 5: metin kendi span'ında; kutunun aria-describedby'ı yalnız ona bağlı (düğme metni okunmaz)
    const m = h.cocuk[0];
    assert.equal(kutu.getAttribute("aria-describedby"), "k-turnstile-hata-m", dil + ": açıklama yalnız metin");
    assert.equal(m.getAttribute("id"), "k-turnstile-hata-m"); assert.equal(m.textContent, dil === "en" ? "The security check couldn’t load." : "Güvenlik doğrulaması yüklenemedi.");
    assert.equal(b.textContent, dil === "en" ? "Try again" : "Yeniden dene");
    assert.equal(b.getAttribute("type"), "button");
    assert.equal(b.className, "btn btn-cizgi btn-kucuk");
    assert.equal(h.textContent, dil === "en" ? "The security check couldn’t load. Try again" : "Güvenlik doğrulaması yüklenemedi. Yeniden dene");
    b.tetik("click");
    assert.equal(k.head.cocuk.length, 1, "eski betik kaldırıldı");
    assert.notEqual(k.head.cocuk[0], s1);
    assert.equal(k.head.cocuk[0].src, "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=smcKayitTs&r=2");
    assert.ok(kutu.hasAttribute("data-bekle"));
    assert.equal(h.textContent, "");
    assert.equal(kutu.getAttribute("aria-describedby"), "k-turnstile-hata", "metin yokken HTML'deki boş satıra döner");
    assert.ok(k.log.includes("#k-turnstile:odak"), "odak kutuya (düğme kalktı)");
    assert.equal(k.el["#k-sifre"].value, "GizliSifre-123");
    // ikinci başarısızlık (odak kutuda): yine Yeniden dene ve odak ona geçer (inceleme 4); sonraki deneme &r=3
    k.w.document.activeElement = kutu;
    k.head.cocuk[0].onerror();
    assert.equal(k.log.at(-1), "button.btn btn-cizgi btn-kucuk:odak", dil + ": odak yeni Yeniden dene'de");
    dg(h).tetik("click");
    assert.match(k.head.cocuk[0].src, /&r=3$/);
    // odak başka yerdeyse çalınmaz
    k.w.document.activeElement = null; const n = k.log.length; k.head.cocuk[0].onerror();
    assert.ok(!k.log.slice(n).some((x) => x.endsWith(":odak")), dil + ": odak çalınmaz");
  }
  assert.ok(!/Sayfayı yenileyip yeniden dene\.":"The security check couldn’t load|Güvenlik doğrulaması yüklenemedi\. Sayfayı/.test(JG), "eski \"Sayfayı yenileyip\" metni kalktı");
  assert.match(JG, /"Güvenlik doğrulaması yüklenemedi\.":"The security check couldn’t load\.",/);
  assert.match(J, /"Yeniden dene":"Try again"/);
});

test("3c) gönderimde betik yoksa: hata metni + Yeniden dene, odak hata satırına; istek gitmez", () => {
  const k = jgKur();
  k.m.tsYukle(); k.head.cocuk[0].onerror();
  for (const q of ["#k-ad", "#k-eposta", "#k-sifre"]) k.el[q].value = q === "#k-eposta" ? "d@o.co" : "Deniz Kaya 123";
  k.el["#f-kayit"].tetik("submit");
  const h = k.el["#k-turnstile-hata"];
  assert.equal(h.textContent, "Güvenlik doğrulaması yüklenemedi. Yeniden dene");
  assert.ok(k.log.includes("#k-turnstile-hata:odak"));
  assert.ok(!k.log.some((x) => x.startsWith("istek:")), "kayıt isteği gitmez");
});

test("3d) CSS: data-bekle 65 px yer ayırır (boş kutu gizleme kuralını ezer); düğmeli hata satırı; dar ekranda 44 px", () => {
  assert.ok(SA.includes(".au-ts:has(>.au-ts-kutu:empty:not([data-bekle])):has(>.alan-hata:empty){display:none}"));
  const i = SA.indexOf(".au-ts-kutu:empty{display:none}"), j = SA.indexOf(".au-ts-kutu[data-bekle]{display:block;min-height:calc(var(--s10) + 1px)}");
  assert.ok(i > 0 && j > i, "data-bekle kuralı :empty'den sonra (eşit özgüllük)");
  assert.ok(SA.includes(".au-ts>.alan-hata:has(>.btn){display:flex;flex-wrap:wrap;align-items:center;gap:var(--s1) var(--s2)}"));
  const m = dilim(SA, "@media (max-width:768px){", "\n}");
  assert.ok(m.includes(".au-govde .au-ts>.alan-hata>.btn{min-height:var(--dokunma)}"));
  assert.ok(!/style=|innerHTML|insertAdjacentHTML/.test(JG));
});

/* ================= 4) adres dolu uyarı tonu ================= */
test("4) adres dolu (409) kartı au-durum-uyari alır, geçersizde kalkar; SA'da uyarı rengi", () => {
  assert.match(JG, /k\.classList\.toggle\('au-durum-hata',!dolu\);k\.classList\.toggle\('au-durum-uyari',!!dolu\);k\.setAttribute\('role',dolu\?'status':'alert'\)/);
  assert.ok(SA.includes(".au-durum-uyari .ust-etiket{color:var(--warn)}"));
});

/* ================= ?v ================= */
test("?v: smc-hesap.js f103 (33; hsux7), studyo-auth.css f18 (16; hsux8) TR + EN; eski sürüm yok; MV hesap-giris f8", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { j: 0, sa: 0 };
  for (const p of html) {
    const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length;
    say.sa += (h.match(/<link rel="stylesheet" href="\/assets\/studyo-auth\.css\?v=f18">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f(8[5-9]|9[0-3])"|studyo-auth\.css\?v=f1[4-7]"/.test(h), p);
  }
  assert.deepEqual(say, { j: 35, sa: 16 });
  assert.match(J, /var MV=\{'hesap-giris\.js':'f10','hesap-ayar\.js':'f18','hesap-kurulum\.js':'f7'\}/);
});
