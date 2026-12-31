// node --test src/smc-hesap-hsux12.test.mjs — hsux12: Bağlantılar kartındaki "Son eşitleme" yalnız biten senkron turunun anı (istemci yanı).
// Gerçek fonksiyonlar (smc-hesap.js dilimleri) vm'de, sahte DOM (hsux10 düzeni); ağ yok, gerçek OAuth/senkron yok.
// 1) sonEsitleme/bagDurum: sunucu last_sync_at gönderiyorsa (0061) "Son eşitleme" ondan; null ise satır yok (hiç eşitlenmedi, ya da
//    başka hesap bağlandıktan sonra henüz tur bitmedi); alan hiç yoksa (eski sunucu / göç uygulanmamış) bugünkü gibi updated_at.
// 2) Koptu kartı ("Koptu: {t}") updated_at'ten kalır (kopma anı); sync (esit) kartında tazelik yine yok; hsux6/hsux10 düzeni aynı.
// 3) Liste akışı (baglarGetir): /app/connections yanıtındaki last_sync_at karta geçer; updated_at "az önce" olsa da kart onu söylemez.
// 4) Yeni metin yok (var olan "Son eşitleme: {t}" / "Last sync: {t}"); sunucu sözleşmesi (oauth.js) — last_sync_at yalnız bitir'de.
// ?v: smc-hesap.js f103 (33 HTML) — hsux10 f99 üstüne; smc-hesap.css değişmedi (f72).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), "utf8");
const J = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css");
const kes = (bas, son) => { const i = J.indexOf(bas), j = J.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return J.slice(i, j); };
const EN_SRC = kes("var EN={", "\"};\n") + "\"};";
const BAG = kes("/* hsux6 (UX-22): \"Yakında\"", "/* hsux6 (HI-5): kart çizimde yoksa");
const BAG2 = kes("/* hsux6 (HI-5): kart çizimde yoksa", "/* OAuth dönüşü (?oauth=");
const YUK = kes("var DONUS;", "\n/* ---- geçmiş ---- */");
const YARDIM = kes("function bagKoptu(B){", "function gbBagCiz(){");
const TARIH = kes("function LOC(){", "\n") + kes("function tarihNesne(s){", "function yol(k){");

function sahteDom() {
  const S = { odak: null };
  const yeni = (tag) => {
    const e = { tagName: String(tag).toUpperCase(), cocuk: [], parentNode: null, ozn: {}, _metin: "", olay: {}, open: false,
      classList: { s: new Set(), contains(c) { return this.s.has(c); }, add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); } },
      get className() { return [...this.classList.s].join(" "); }, set className(v) { this.classList.s = new Set(String(v).split(" ").filter(Boolean)); },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.ozn[k] = String(v); if (k === "open") this.open = true; },
      getAttribute(k) { return k === "class" ? this.className : (this.ozn[k] ?? null); },
      hasAttribute(k) { return k in this.ozn; }, removeAttribute(k) { delete this.ozn[k]; },
      appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; },
      get textContent() { return this._metin + this.cocuk.map((c) => c.textContent).join(""); },
      set textContent(v) { for (const c of this.cocuk) c.parentNode = null; this.cocuk = []; this._metin = v == null ? "" : String(v); },
      addEventListener(t, f) { (this.olay[t] = this.olay[t] || []).push(f); },
      click() { for (const f of this.olay.click || []) f.call(this, {}); },
      focus() { S.odak = this; }, close() { this.open = false; },
      closest(sec) { for (let x = this; x; x = x.parentNode) if (uy(x, sec)) return x; return null; },
      querySelector(sec) { return hepsi(this).find((x) => uy(x, sec)) || null; },
      querySelectorAll(sec) { return hepsi(this).filter((x) => uy(x, sec)); } };
    return e;
  };
  const uy = (e, sec) => sec.split(",").some((s) => { s = s.trim();
    const a = /^\[([\w-]+)\]$/.exec(s); if (a) return e.hasAttribute(a[1]);
    const m = /^([a-z0-9]*)((?:[#.][\w-]+)*)$/i.exec(s); if (!m) return false;
    if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
    return (m[2].match(/[#.][\w-]+/g) || []).every((p) => p[0] === "#" ? e.ozn.id === p.slice(1) : e.classList.contains(p.slice(1))); });
  const hepsi = (k) => k.cocuk.flatMap((c) => [c, ...hepsi(c)]);
  const govde = yeni("body");
  const ekle = (tag, id) => { const e = govde.appendChild(yeni(tag)); e.setAttribute("id", id); return e; };
  const h1 = ekle("h1", "h-bag"), baglar = ekle("div", "baglar"), dlg = ekle("dialog", "dlg-kopar");
  ekle("h2", "dlg-kopar-b"); ekle("p", "dlg-kopar-a"); const evet = ekle("button", "kopar-evet");
  const document = { createElement: yeni, createElementNS: (_, t) => yeni(t), querySelector: (s) => govde.querySelector(s) };
  const bagli = (e) => { for (let x = e; x; x = x.parentNode) if (x === govde) return true; return false; };
  return Object.assign(S, { document, govde, baglar, h1, dlg, evet, hepsi, bagli });
}

function kur(dil = "tr", { bagP = ["linkedin", "instagram"], istek } = {}) {
  const S = sahteDom(), olay = { bildir: [], istek: [], genelHata: [], ekran: [] };
  const ctx = { d: S.document, dil, ORNEK: false, Object, String, Array, Intl, Date, Promise, URL, isNaN, Math, console, window: {}, ON: { bag: null },
    olay, location: { assign() {}, search: "", hash: "" },
    istek: (u, m, g) => { olay.istek.push([u, m || "GET", g ? JSON.parse(JSON.stringify(g)) : null]); return istek ? istek(u, m, g) : Promise.resolve({ _s: 200, connections: [] }); },
    bildir: (m, tur, p) => olay.bildir.push([m, tur || null, p ? { ...p } : null, S.odak ? S.odak.getAttribute("id") : null]),
    genelHata: (j) => olay.genelHata.push(j), ekran: (e) => olay.ekran.push(e), mesgul: () => () => {}, mesgulDuyur: () => {}, bosMu: () => false,
    dlgAc: (x) => { x.open = true; }, zaman: () => 0, bolumYok: () => false, oturumBitti: () => {}, hataGoster: () => {}, adresTemizle: () => {}, TEKRAR: null };
  vm.createContext(ctx);
  vm.runInContext(`${EN_SRC}
    function t(s,p){var r=(dil==='en'&&Object.prototype.hasOwnProperty.call(EN,s))?EN[s]:s;if(p)r=r.replace(/\\{(\\w+)\\}/g,function(m,k){return p[k]!=null?String(p[k]):m});return r}
    function $(s,k){return (k||d).querySelector(s)}
    function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
    ${TARIH}
    function btn(cls,tr,p,f){var b=el('button','btn '+cls,t(tr,p),{type:'button'});if(f)b.addEventListener('click',function(){f(b)});return b}
    ${BAG}
    ${BAG2}
    ${YUK}
    ${YARDIM}
    baglarKur();`, ctx);
  ctx.bagP = bagP;
  return Object.assign(S, { ctx, olay });
}
const metin = (e) => e ? e.textContent.replace(/\s+/g, " ").trim() : null;
const kartlar = (S) => S.baglar.cocuk.filter((x) => x.tagName === "ARTICLE");
const kart = (S, p) => kartlar(S).find((x) => x.ozn["aria-labelledby"] === "bk-" + p);
const birincil = (S) => S.hepsi(S.baglar).filter((x) => x.hasAttribute("data-birincil"));
const ciz = (S, bag) => { Object.keys(S.ctx.bag).forEach((k) => delete S.ctx.bag[k]); Object.assign(S.ctx.bag, bag); S.ctx.bagCiz(); };
const tik = () => new Promise((r) => setImmediate(r));


const hesapli = (k) => k.cocuk.filter((x) => !(x.classList.contains("ck-gizli")));
const gorunurMetin = (k) => hesapli(k).map(metin).join(" | ");
const SAAT = 36e5;
const iso = (ms) => new Date(Date.now() - ms).toISOString();
const sq = (ms) => iso(ms).slice(0, 19).replace("T", " ");

const tazeler = (S) => S.hepsi(S.baglar).filter((x) => x.classList && x.classList.contains("bag-taze"));
const tazeMetin = (S, p) => { const z = kart(S, p) && kart(S, p).querySelector(".bag-taze"), t = z && z.querySelector("time"); return t ? metin(t) : null; };

/* ================= 1) sonEsitleme / bagDurum ================= */
test("1a) bağlı satır: last_sync_at varsa es ondan (updated_at 'az önce' olsa da); null ise es null; alan yoksa updated_at (geri uyum)", () => {
  const { ctx } = kur("tr");
  const taban = { platform: "linkedin", status: "connected", handle: "Ö", connected_at: "2026-12-01 10:00:00", updated_at: sq(60 * 1000) };
  assert.equal(ctx.bagDurum("linkedin", { ...taban, last_sync_at: sq(5 * SAAT) }).es, sq(5 * SAAT));
  assert.equal(ctx.bagDurum("linkedin", { ...taban, last_sync_at: null }).es, null);
  assert.equal(ctx.bagDurum("linkedin", taban).es, sq(60 * 1000), "eski sunucu: alan yok → updated_at");
  assert.equal(ctx.bagDurum("linkedin", { platform: "linkedin", status: "connected", handle: "Ö" }).es, null, "ikisi de yok");
  assert.equal(ctx.sonEsitleme({ last_sync_at: "" , updated_at: sq(SAAT) }), null, "boş dize = hiç eşitlenmedi");
  // tarih (Bağlanma tarihi) değişmez
  assert.equal(ctx.bagDurum("linkedin", { ...taban, last_sync_at: sq(5 * SAAT) }).tarih, "2026-12-01 10:00:00");
});
test("1b) koptu (reauth_required, account_changed) ve eski 'yenile': es updated_at'ten (kopma anı) — last_sync_at kullanılmaz", () => {
  const { ctx } = kur("tr");
  for (const reason of ["reauth_required", "account_changed", undefined]) {
    const B = ctx.bagDurum("tiktok", { platform: "tiktok", status: "error", reason, handle: "@t", updated_at: sq(3 * 24 * SAAT), last_sync_at: sq(9 * 24 * SAAT) });
    assert.equal(B.s, "yenile", String(reason));
    assert.equal(B.es, sq(3 * 24 * SAAT), String(reason));
  }
});
test("1c) sync (esit): es last_sync_at'ten (hata anı değil); kart yine tazelik satırı göstermez, soluk 'Son eşitleme olmadı…' kalır", () => {
  const S = kur("tr", { bagP: ["linkedin", "youtube"] });
  const B = S.ctx.bagDurum("youtube", { platform: "youtube", status: "error", reason: "sync", handle: "@k", connected_at: "2026-12-11 09:30:00", updated_at: sq(60 * 1000), last_sync_at: sq(26 * SAAT) });
  assert.deepEqual([B.s, B.esit, B.es], ["bagli", true, sq(26 * SAAT)]);
  ciz(S, { linkedin: { s: "yok" }, youtube: B });
  assert.equal(tazeler(S).length, 0);
  assert.deepEqual(hesapli(kart(S, "youtube")).slice(1, 3).map((x) => x.className), ["bag-kim-sira", "ince bag-esit"]);
});

/* ================= 2) Çizim ================= */
for (const [dil, SON, KOP] of [["tr", "Son eşitleme: ", "Koptu: "], ["en", "Last sync: ", "Connection lost: "]]) {
  test(`2a) ${dil}: "${SON}" last_sync_at'in göreli zamanı (<time datetime> + title); updated_at 'az önce' kartta görünmez; koptu kartı updated_at`, () => {
    const S = kur(dil, { bagP: ["linkedin", "instagram", "tiktok"] });
    const B = S.ctx.bagDurum("linkedin", { platform: "linkedin", status: "connected", handle: "Ö", connected_at: "2026-12-01 10:00:00", updated_at: sq(60 * 1000), last_sync_at: sq(5 * SAAT) });
    const K = S.ctx.bagDurum("tiktok", { platform: "tiktok", status: "error", reason: "reauth_required", handle: "@t", connected_at: "2026-11-20 10:00:00", updated_at: sq(3 * 24 * SAAT), last_sync_at: null });
    ciz(S, { linkedin: B, instagram: { s: "izin" }, tiktok: K });
    const g = S.ctx.goreTarih(sq(5 * SAAT)), az = S.ctx.goreTarih(sq(60 * 1000));
    const tm = kart(S, "linkedin").querySelector(".bag-taze").querySelector("time");
    assert.equal(metin(tm), SON + g.metin);
    assert.notEqual(metin(tm), SON + az.metin, "updated_at'in 'az önce'si yok");
    assert.equal(tm.getAttribute("datetime"), g.iso); assert.equal(tm.getAttribute("title"), g.tam);
    assert.equal(hesapli(kart(S, "linkedin"))[2].className, "ince bag-taze", "yer aynı: hesap satırının hemen altı");
    assert.equal(tazeMetin(S, "tiktok"), KOP + S.ctx.goreTarih(sq(3 * 24 * SAAT)).metin);
  });
  test(`2b) ${dil}: hiç eşitlenmemiş bağlı kart (last_sync_at null) — tazelik satırı yok, hesap satırı ve düzen aynı (boş satır yok)`, () => {
    const S = kur(dil, { bagP: ["linkedin", "instagram"] });
    ciz(S, { linkedin: S.ctx.bagDurum("linkedin", { platform: "linkedin", status: "connected", handle: "Ö", connected_at: sq(2 * 60 * 1000), updated_at: sq(2 * 60 * 1000), last_sync_at: null }), instagram: { s: "izin" } });
    assert.equal(tazeler(S).length, 0);
    const g = hesapli(kart(S, "linkedin"));
    assert.equal(g[1].className, "bag-kim-sira");
    assert.notEqual(g[2].className, "ince bag-taze");
    assert.ok(!S.hepsi(S.baglar).some((x) => x.tagName === "P" && x.cocuk.length === 0 && !x._metin), "boş paragraf yok");
  });
}
test("2c) eski sunucu (alan yok): bugünkü davranış — 'Son eşitleme' updated_at'ten", () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram"] });
  ciz(S, { linkedin: S.ctx.bagDurum("linkedin", { platform: "linkedin", status: "connected", handle: "Ö", updated_at: sq(2 * SAAT) }), instagram: { s: "izin" } });
  assert.equal(tazeMetin(S, "linkedin"), "Son eşitleme: " + S.ctx.goreTarih(sq(2 * SAAT)).metin);
});
test("2d) bekliyor (bağlı karttan izin isteği) last_sync_at'li tazeliği korur; hiç eşitlenmemiş kartta bekliyor da satırsız", () => {
  for (const [ls, beklenen] of [[sq(5 * SAAT), true], [null, false]]) {
    const S = kur("tr", { bagP: ["linkedin", "instagram", "youtube"], istek: () => new Promise(() => {}) });
    const B = S.ctx.bagDurum("youtube", { platform: "youtube", status: "connected", handle: "@y", connected_at: "2026-12-01 10:00:00", updated_at: sq(60 * 1000), last_sync_at: ls, izin: { yayin: { acik: true, verildi: false } } });
    ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, youtube: B });
    kart(S, "youtube").querySelectorAll("button").find((x) => metin(x) === "Paylaşım izni ver").click();
    assert.equal(S.ctx.bag.youtube.s, "bekliyor");
    assert.equal(tazeMetin(S, "youtube"), beklenen ? "Son eşitleme: " + S.ctx.goreTarih(ls).metin : null, String(ls));
  }
});

/* ================= 3) Liste akışı ================= */
test("3a) baglarGetir: yanıttaki last_sync_at karta geçer; null satırda tazelik yok; alan yoksa updated_at (karışık yanıt)", async () => {
  const yanit = { _s: 200, connectable: ["instagram", "tiktok", "youtube", "linkedin"], connections: [
    { platform: "linkedin", status: "connected", configured: true, handle: "Ö", updated_at: sq(60 * 1000), last_sync_at: sq(7 * SAAT), connected_at: "2026-12-01 10:00:00" },
    { platform: "instagram", status: "not_configured", configured: false, handle: null, updated_at: null, last_sync_at: null, connected_at: null },
    { platform: "tiktok", status: "connected", configured: true, handle: "@t", updated_at: sq(60 * 1000), last_sync_at: null, connected_at: sq(60 * 1000) },
    { platform: "youtube", status: "connected", configured: true, handle: "@y", updated_at: sq(3 * SAAT), connected_at: "2026-12-11 09:30:00" },
  ] };
  const S = kur("tr", { istek: () => Promise.resolve(yanit) });
  await S.ctx.baglarGetir();
  await tik();
  assert.equal(S.ctx.bag.linkedin.es, sq(7 * SAAT));
  assert.equal(S.ctx.bag.tiktok.es, null);
  assert.equal(S.ctx.bag.youtube.es, sq(3 * SAAT));
  assert.equal(tazeMetin(S, "linkedin"), "Son eşitleme: " + S.ctx.goreTarih(sq(7 * SAAT)).metin);
  assert.equal(tazeMetin(S, "tiktok"), null);
  assert.equal(tazeMetin(S, "youtube"), "Son eşitleme: " + S.ctx.goreTarih(sq(3 * SAAT)).metin);
});

/* ================= 4) Kurallar + sunucu sözleşmesi ================= */
test("4a) yeni metin yok: EN sözlüğünde 'Son eşitleme: {t}' aynı; dilimde HTML dizesi ve satır içi stil yok", () => {
  const { ctx } = kur("en");
  assert.equal(ctx.EN["Son eşitleme: {t}"], "Last sync: {t}");
  const f = kes("function sonEsitleme(r){", "function bagDurum(");
  assert.equal(f, "function sonEsitleme(r){return 'last_sync_at' in r?r.last_sync_at||null:r.updated_at||null}\n");
  assert.doesNotMatch(BAG, /innerHTML|insertAdjacentHTML|\.style\.|style=/);
  // dizeler: yalnız var olan ikisi (tazelik + sync satırı); yeni t('…') yok
  assert.deepEqual([...new Set((BAG.match(/'Son eşitleme[^']*'/g) || []))].sort(), ["'Son eşitleme olmadı; kendiliğinden yeniden deneniyor.'", "'Son eşitleme: {t}'"]);
});
test("4b) sunucu sözleşmesi: last_sync_at'i yalnız syncDue bitir şimdiye çeker; bağlama yalnız aynı hesapta korur; liste alanı döner; 0061 yalnız ADD COLUMN", () => {
  const W = readFileSync(new URL("./oauth.js", import.meta.url), "utf8");
  const yazan = W.split("\n").filter((l) => /last_sync_at = datetime\('now'\)/.test(l));
  assert.equal(yazan.length, 1);
  assert.match(yazan[0], /\bbitir\b[^\n]*UPDATE social_accounts SET/);
  // finishOAuth upsert'ü: aynı external_id → eski değer, değilse NULL (inceleme 1); listede connected_at süzgeci yok
  assert.match(W, /last_sync_at = CASE WHEN social_accounts\.external_id = excluded\.external_id THEN social_accounts\.last_sync_at END/);
  assert.doesNotMatch(W, /last_sync_at >= COALESCE\(connected_at/);
  assert.match(W, /\.\.\.\(MISSING\.last_sync_at \? \{\} : \{ last_sync_at: r\?\.last_sync_at \?\? null \}\)/);
  assert.match(W, /updated_at: r\?\.updated_at \?\? null/, "updated_at yanıtta kalır");
  const G = readFileSync(new URL("../migrations/0061_social_last_sync.sql", import.meta.url), "utf8");
  assert.deepEqual(G.split("\n").filter((l) => l.trim() && !l.startsWith("--")), ["ALTER TABLE social_accounts ADD COLUMN last_sync_at TEXT;"]);
});
test("?v: smc-hesap.js f103 (33 HTML) TR + EN; eski sürüm hiçbir HTML'de yok; V tablolarında f103 başta", () => {
  const sayfalar = [];
  const gez = (u, onek = "") => { for (const f of readdirSync(u)) { const s = statSync(new URL(f, u)); if (s.isDirectory()) { if (!["assets", "kit", "demo"].includes(f)) gez(new URL(f + "/", u), onek + f + "/"); } else if (f.endsWith(".html")) sayfalar.push(onek + f); } };
  gez(KOK);
  const say = { j: 0, en: 0 };
  for (const p of sayfalar) { const h = oku(p);
    const n = (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length;
    say.j += n; if (p.startsWith("en/")) say.en += n;
    assert.ok(!/smc-hesap\.js\?v=(?!f122")/.test(h), p); }
  assert.deepEqual(say, { j: 35, en: 17 });
  for (const f of ["hak-yonetici-istemci.test.mjs", "smc-aivideo-ax19.test.mjs"])
    assert.ok(readFileSync(new URL("./" + f, import.meta.url), "utf8").includes('"smc-hesap.js": ["f122", "f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", "f112", "f111", "f110", "f109", "f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f98",'), f);
});
