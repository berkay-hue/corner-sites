/* dalga3b — Kısa video: dar tam ekran yedeği, orta genişlikte oynatıcı boyu, tuval odak halkası, çok sahneli film şeridi, tek ses duyurusu. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), "utf8");
const HAM = oku("assets/studyo-video.css"), VC = HAM.replace(/\/\*[\s\S]*?\*\//g, "");
/* tas1: yeni kuruluşun kuralları ortak sahne katmanında */
const TS = oku("assets/tasarim-sahne.css").replace(/\/\*[\s\S]*?\*\//g, "");
const KSU = oku("assets/kurgu-ses-ui.js"), KSK = oku("assets/studyo-kurgu-ses.js"), KU = oku("assets/studyo-kurgu.js");
const V = 'body[data-studyo="video"]', SK = `${V} #icerik .st-onizle .kr-sahne-k`;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
/* "bas" ile başlayan @ bloğunun gövdeleri (süslü ayraç sayarak) */
function bloklar(css, bas) {
  const c = [];
  for (let i = css.indexOf(bas); i >= 0; i = css.indexOf(bas, i + 1)) {
    let j = css.indexOf("{", i) + 1, n = 1; const b = j;
    while (n && j < css.length) { if (css[j] === "{") n++; else if (css[j] === "}") n--; j++; }
    c.push(css.slice(b, j - 1));
  }
  return c;
}
const sade = (s) => s.replace(/\s+/g, " ");

test("madde 1: ≤389 denetim düzeni body altındaki tam ekran diyaloğunda da geçerli (#icerik'e bağlı değil)", () => {
  const g = sade(bloklar(VC, "@media (max-width:389px)").join("\n"));
  for (const ek of ["", ">*", ">.kr-kaydir", ">.kr-saat"]) assert.ok(g.includes(`${V} .kr-oyn-sar.kr-tam .kr-kontrol${ek}, ${V} #icerik .kr-kontrol${ek}{`), ek || "kap");
  assert.ok(KU.includes("kr-buyut-dlg"), "yedek diyalog duruyor");
});

test("madde 2: <1024 tek sütunda oynatıcı ekran yüksekliğine göre küçülür; tas1: ≥1024'te çerçeve sahnenin kalan boyuna sığar", () => {
  /* tas4: <1024'te tek formül; boy ekranda kalan yerden (100svh eksi üst çubuk, özet, kayıt satırı, yapışık çubuk) gelir */
  const b = bloklar(VC, "@media (max-width:1023px)").filter((x) => x.includes("--vd-yer:"));
  assert.equal(b.length, 2); assert.ok(b[1].includes("#d-yuk{--vd-yer:"), "tas8: ikinci blok yalnız bekleme çerçevesi");
  assert.match(b[0], /--vd-boy:100svh[^]*--vd-yer:calc\(var\(--vd-boy\) - var\(--st-ust\) - var\(--brif-h,49px\)/);
  assert.ok(b[0].includes(".kr-oyn-sar:not(.kr-tam) .kr-cerceve{width:min(100%,max(130px,"), "140 px taban (tas10: çerez bandıyla da çubuğun üstünde kalır), tam ekran hariç");
  assert.ok(TS.includes(".kr-oyn-sar:not(.kr-tam)>.kr-cerceve{width:min(100cqw,(100cqh - 60px)*var(--kr-oran,.5625));"), "kumanda satırı düşülür");
});

test("madde 3: tuval klavye odağında halka çerçeve gölgesinin altında kalmaz; forced-colors'ta outline", () => {
  const taban = VC.indexOf(`${SK} .kr-cerceve{border-radius`), halka = VC.indexOf(`${SK} .kr-cerceve:has(.kr-tuval:focus-visible){box-shadow:var(--odak-halka)`);
  assert.ok(taban >= 0 && halka > taban);
  assert.ok(TS.includes(".kr-oyn-sar:not(.kr-tam)>.kr-cerceve:has(.kr-tuval:focus-visible){box-shadow:var(--odak-halka)}"), "≥1024: gölgesiz çerçevede de halka");
  assert.ok(bloklar(VC, "@media (forced-colors:active)").some((b) => b.includes(`${V} .kr-cerceve:has(.kr-tuval:focus-visible){outline:var(--odak-kalin) solid Highlight`)));
});

test("madde 4 (tas1): şerit solda tek sütun; sahne arttıkça kare küçülür, 8'den sonra sütun kendi içinde kayar", () => {
  const i = TS.indexOf(".kr-sahne-k>.kr-serit{"), k = TS.slice(i, TS.indexOf("}", i));
  assert.ok(i > 0); assert.match(k, /flex-flow:column nowrap/); assert.match(k, /overflow:hidden auto/);
  assert.ok(TS.includes("height:min(153px,(100dvh - 300px)/var(--ts-n,7))"));
  for (const n of [5, 6, 7, 8]) assert.ok(TS.includes(`#d-sonuc .kr-serit:has(>li:nth-child(${n})){--ts-n:${n}}`), String(n));
  assert.ok(!VC.includes("--kr-sutun"), "sarmalı ızgara kalktı");
});

/* ---------- madde 5: ses bitince tek duyuru ---------- */
/* küçük sahte DOM: gerçek KS (sesNot, sesYaz) + gerçek KSU; canlı bölgeye yazılan her metin K.duy'a düşer */
class E {
  constructor(tag, cls, K) { this.tagName = String(tag).toUpperCase(); this.className = cls || ""; this.K = K; this.cocuk = []; this.parentNode = null; this.oz = {}; this._t = ""; this._g = false; this.style = { setProperty() {} }; }
  get classList() { const e = this, l = () => e.className.split(/\s+/).filter(Boolean); return { contains: (x) => l().includes(x), add(...x) { e.className = [...new Set([...l(), ...x])].join(" "); }, remove(...x) { e.className = l().filter((y) => !x.includes(y)).join(" "); }, toggle(x, v) { (v ?? !l().includes(x)) ? this.add(x) : this.remove(x); } }; }
  canli() { for (let e = this; e; e = e.parentNode) { const a = e.oz["aria-live"] || (e.oz.role === "status" ? "polite" : ""); if (a) return a !== "off" ? e : null; } return null; }
  gizliMi() { for (let e = this; e; e = e.parentNode) if (e._g || (e.tagName === "DETAILS" && !e.open)) return true; return false; }
  closest(s) { for (let e = this; e; e = e.parentNode) if (e.tagName === s.toUpperCase()) return e; return null; }
  duyur(m) { const c = this.canli(); if (m && c && this.K.kur && !this.gizliMi()) this.K.duy.push(m); }
  get hidden() { return this._g; } set hidden(v) { const once = this._g; this._g = !!v; if (once && !v && this.oz.role === "status") this.duyur(this.textContent); }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this.cocuk = []; const m = String(v); if (m !== this._t) { this._t = m; this.duyur(m); } }
  appendChild(c) { c.parentNode = this; this.cocuk.push(c); if (c.textContent) this.duyur(c.textContent); return c; }
  insertBefore(c) { return this.appendChild(c); }
  setAttribute(k, v) { this.oz[k] = String(v); } getAttribute(k) { return k in this.oz ? this.oz[k] : null; } removeAttribute(k) { delete this.oz[k]; } hasAttribute(k) { return k in this.oz; }
  addEventListener() {} removeEventListener() {} focus() {} contains(x) { return x === this || this.cocuk.some((c) => c.contains(x)); }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelector(s) { return this.hepsi().find((e) => (s[0] === "." ? e.classList.contains(s.slice(1)) : e.tagName === s.toUpperCase())) || null; }
  querySelectorAll() { return []; }
}
async function sesTuru({ en = false, hata = null, tasma = 1, hedef = 0, kart = true } = {}) {
  const K = { duy: [], toast: [], durum: [], kur: false }, el = (t, c, m) => { const e = new E(t, c, K); if (m != null) e.textContent = m; return e; };
  const T = en ? (a, b) => b : (a) => a, body = el("body");
  const d = { body, activeElement: null, createElement: (t) => el(t), createTextNode: (m) => el("#text", "", m), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
  const st = { hedef, mesgul: false, iptal: null, oynat: null, ses: { acik: true, id: en ? "en-US-Kadin" : "tr-TR-Kadin", rid: "", ridSon: 0 }, sahneler: [{ text: "a", secs: 3 }, { text: "b", secs: 3 }] }, R = {};
  const durum = (m) => { K.durum.push(m); K.duy.push(m); };
  const window = { Studyo: {} };
  const dugme = (c, ik, m) => el("button", c, m);
  const ctx = { EN: en, DOGRULA: en ? "Verify your email." : "E-postanı doğrula.", MOD: "video", VID: true, T, d, el, dugme, ikon: () => el("svg"), pasif() {}, pasifMi: () => false, dby() {}, nedenP: () => null, ipucuVer() {}, bul: (l, id) => l.find((x) => x.id === id) || null,
    grup: (ad, b, ic) => { const g = el("details"); g.open = kart; g.appendChild(el("summary", null, b)); g.appendChild(ic); return g; }, dk: String, sn: String, tekil: (i) => i + 1 + ". sahne", girisYol: () => "/giris", hesapYolu: () => "/hesap",
    guncelle: () => ks.sesYaz(), oynatYaz() {}, vidSureBak() {}, sesSureUzat() {}, zamanda() {}, ozetYaz() {}, kayitZamanla() {}, sesOlustur() {},
    S: { durum, toast: (m) => { K.toast.push(m); K.duy.push(m); }, azHareket: () => true, hak: () => ({ plan: "basic" }), oturumJeton: () => "tok", mesgulAyar() {} },
    M: { videoFormat: () => ({ ext: "mp4" }), audioContext: () => ({ state: "running", decodeAudioData: (ab, ok) => ok({ duration: tasma, length: 1, sampleRate: 1, numberOfChannels: 1 }) }) }, get st() { return st; }, get R() { return R; } };
  const zam = (f, ms) => { const t = setTimeout(f, ms); if (t.unref) t.unref(); return t; };
  vm.runInNewContext(KSK, { window, Promise, setTimeout: zam, clearTimeout, Date, Array, Object, JSON, String, Math });
  const ks = window.Studyo.kurguSes(ctx); ctx.KS = ks; ks.SES.durum = "acik";
  body.appendChild(ks.sesKartKur()).hidden = false; ks.sesYaz();
  let durdur = null;
  const yanit = hata && hata !== "iptal"
    ? { ok: false, status: hata.s || 403, headers: { get: () => "application/json" }, json: () => Promise.resolve(hata) }
    : { ok: true, status: 200, headers: { get: (h) => (h === "content-type" ? "audio/mpeg" : h === "x-ses-rid" ? "abcdefgh." + "A".repeat(22) : null) }, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) };
  const fetch = (u, o) => (hata === "iptal" ? new Promise((ok, red) => { durdur = () => ks.SES.iptal.abort(); o.signal.addEventListener("abort", () => red(new Error("abort"))); }) : Promise.resolve(yanit));
  vm.runInNewContext(KSU, { window, Promise, AbortController, setTimeout: zam, clearTimeout, fetch, Math, Float32Array, AudioBuffer: undefined, JSON, String, Date });
  window.ckModul["kurgu-ses-ui"].kur(ctx).sesOlustur();
  K.duy.length = K.durum.length = 0; K.kur = true; /* başlangıç duyurusu eşzamanlı; buradan sonrası tur sonudur */
  await bekle(2); if (durdur) durdur();
  await bekle(25);
  return { K, R, ks, not: R.sesNot.textContent };
}

test("madde 5: başarıda tek duyuru (bildirim); not satırı metni görünür ama okunmaz", async () => {
  for (const en of [false, true]) {
    const o = await sesTuru({ en });
    assert.equal(o.K.duy.length, 1, JSON.stringify(o.K.duy));
    assert.deepEqual(o.K.toast, [en ? "Voiced preview is ready." : "Sesli önizleme hazır."]);
    assert.equal(o.not, en ? "Voiced preview is ready. Your downloaded video has sound too." : "Sesli önizleme hazır. İndirdiğin video da sesli olur.");
    assert.equal(o.ks.SES.sus, false, "tur bitince susma kalkar");
  }
});

test("madde 5: 15 sn uyarısı, iptal, kapalı servis, hak bitti ve genel hata birer kez okunur", async () => {
  const u = await sesTuru({ tasma: 16 });
  assert.equal(u.K.duy.length, 1, JSON.stringify(u.K.duy)); assert.ok(u.not.includes("15 sn’yi aşıyor")); assert.ok(u.R.sesNot.classList.contains("not-uyari"));
  const i = await sesTuru({ hata: "iptal" });
  assert.deepEqual(i.K.duy, ["Seslendirme iptal edildi."]); assert.ok(i.not.startsWith("Seslendirmek için düğmeye bas"));
  for (const k of ["tts_kapali", "ses_hak_yok", "sunucu"]) {
    const o = await sesTuru({ hata: { error: k, s: k === "sunucu" ? 500 : 403 } });
    assert.equal(o.K.duy.length, 1, k + " " + JSON.stringify(o.K.duy));
    assert.equal(o.ks.SES.sus, false, k);
  }
});

test("madde 5: Ses kartı kapalıyken (not satırı çizilmez) uyarılar #durum'dan tam bir kez okunur", async () => {
  for (const en of [false, true]) for (const [ad, sec] of [["giriş", { hata: { error: "login_required", s: 401 } }], ["doğrulama", { hata: { error: "email_unverified" } }], ["kapalı servis", { hata: { error: "tts_kapali" } }], ["15 sn", { tasma: 16 }], ["taşma", { tasma: 8, hedef: 6 }]]) {
    const o = await sesTuru({ en, kart: false, ...sec });
    assert.equal(o.K.durum.length, 1, ad + " " + JSON.stringify(o.K.durum));
    assert.deepEqual(o.K.duy, o.K.durum, ad); assert.ok(o.K.durum[0], ad);
    const a = await sesTuru({ en, ...sec });
    assert.equal(a.K.durum.length, 0, ad + ": kart açıkken not satırı okur"); assert.ok(a.K.duy.length >= 1, ad);
  }
  const b = await sesTuru({ kart: false });
  assert.deepEqual(b.K.duy, ["Sesli önizleme hazır."]);
});

test("madde 5: sonraki değişiklikte ipucu yine okunur (canlı bölge kapalı kalmaz)", async () => {
  const o = await sesTuru(); o.K.duy.length = 0;
  o.ks.sesNot("deneme"); assert.equal(o.R.sesNot.getAttribute("aria-live"), "polite"); assert.deepEqual(o.K.duy, ["deneme"]);
});

test("?v: dalga3b dosyaları TR ve EN sayfalarda yeni sürümde", () => {
  for (const p of ["video.html", "en/video.html"]) { const h = oku(p); assert.ok(h.includes("studyo-video.css?v=f64"), p); assert.ok(!h.includes("studyo-video.css?v=f54"), p); }
  for (const p of ["video.html", "en/video.html", "gorsel.html", "en/visual.html"]) { const h = oku(p); assert.ok(h.includes("studyo-kurgu.js?v=f107") && h.includes("studyo-kurgu-ses.js?v=f21"), p); assert.ok(!/studyo-kurgu\.js\?v=f9[23]|studyo-kurgu-ses\.js\?v=f(19|20)/.test(h), p); }
  assert.ok(KU.includes("'kurgu-ses-ui.js':'f7'"));
});
