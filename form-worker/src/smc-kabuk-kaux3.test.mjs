// node --test src/smc-kabuk-kaux3.test.mjs — kaux3 (kaux/YOL.md '### kaux3'; UX-2, HR-2, HR-6, UX-3a, HI-4, UX-15 metinsiz kısmı, HI-7). Ağ yok, sahte DOM.
// 1) Hata ve kapalı ekranında hesap menüsü (J menuAc); kutunun hidden'ı HTML'de kalır (panel.js perde sinyali, N1). Kit [hidden]'ı katmanlı
//    !important ile gizlediğinden yavaş oturumda yer, düğmenin inert + aria-hidden + görünmez kopyasıyla (.st-hesap-yer) tutulur.
// 2) Stüdyo 401 → giriş sayfasına hesap sayfalarındaki oturumBitti notunun aynısı (TR yazılır, giriş sayfasında J sözlüğüyle EN).
// 3) online toparlanması: UH /auth/me (meTazele, kaux2 dönüş yolu), HC smcHak.tazele (kaux2 çekirdeği), J hata ekranı (Yeniden dene yolu).
//    Her biri yalnız hata sonrası, aynı anda tek istek.
// 4) /gen/quota hatasında hap yerini tutar (data-hak-yok → visibility:hidden), üst çubuk kaymaz.
// 5) ckDuyur: bölge yüklemede hazır; kitin .ck-toast-canli / .ck-toast-acil bölgeleri varsa onlar, yoksa DOMContentLoaded'da boş #ck-duyuru*.
// 6) Yeni metin yok; hak/ödeme/yasal dizeler tabanla aynı. 7) ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const UH = oku("assets/ust-hesap.js"), HC = oku("assets/hak-cip.js"), J = oku("assets/smc-hesap.js"), SC = oku("assets/studyo.css"), K = oku("assets/studyo-kabuk.js"), PJ = oku("assets/panel.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM ---------- */
class E {
  constructor(tag = "div", o = {}) { this.tagName = tag.toUpperCase(); this.attrs = {}; this.children = []; this.parentNode = null; this.hidden = false; this.className = ""; this._t = ""; Object.assign(this, o); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); if (k === "class") this.className = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; if (k === "id") this.id = undefined; }
  hasAttribute(k) { return k in this.attrs; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  cloneNode(derin) { const c = new E(this.tagName, { className: this.className, hidden: this.hidden, _t: this._t }); c.attrs = { ...this.attrs }; c.id = this.id; if (derin) this.children.forEach((x) => c.appendChild(x.cloneNode(true))); return c; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v); this.children = []; }
  closest(s) { for (let n = this; n; n = n.parentNode) if (s === "[inert]" && n.hasAttribute && n.hasAttribute("inert")) return n; return null; }
  get siniflar() { return this.className.split(/\s+/).filter(Boolean); }
}
const sinifli = (kok, s) => { const out = []; const gez = (n) => { for (const c of n.children) { if (c.siniflar.includes(s)) out.push(c); gez(c); } }; gez(kok); return out; };

/* ================= 1) hata/kapalı ekranında menü ================= */
function jKor({ r, r2 = { d: "oturum", user: { id: 7 } } } = {}) {
  const L = [], ctx = { L, ORNEK: false, SAYFA: "genel", location: { search: "", replace: (u) => L.push("replace:" + u) }, TEKRAR: null, Promise,
    tokenAl: () => "x", girisYolu: () => "/hesap/giris", oturumBitti: () => L.push("oturumBitti"), ekran: (a) => L.push("ekran:" + a), hataGoster: (k) => L.push("hata:" + k),
    oturumKur: () => L.push("oturumKur"), yukle: () => L.push("yukle"), avpSonra() {}, cmsBiletAl() {}, donusOku() {}, onBasla() {}, onSil() {},
    menuYerTut: () => L.push("yerTut"), menuAc: () => L.push("menuAc"), bosMu: (b) => b.getAttribute("aria-busy") === "true",
    mesgul: (b, m) => { L.push("mesgul:" + m); b.setAttribute("aria-busy", "true"); return () => { L.push("bitir"); b.removeAttribute("aria-busy"); }; } };
  let n = 0; ctx.yokla = () => { n++; L.push("yokla"); return Promise.resolve(n === 1 ? r : r2); };
  const dug = new E("button"); ctx.$ = (s) => (s === "#hata-tekrar" ? dug : null);
  ctx.window = { addEventListener: (t, f) => { if (t === "online") ctx.online = f; } };
  vm.runInNewContext(kes(J, "function korumaliBasla(){", "\n}\n") + kes(J, "var AG_DENE=null;", "})}catch(e){}}"), ctx);
  return { ctx, L, dug, n: () => n };
}

test("1a) J: /auth/me 500, ağ, zaman aşımı ve 503 not_ready → ekran + hesap menüsü açılır (menuAc); 401 → oturumBitti; oturumda menü oturumKur'la", async () => {
  for (const [r, ek] of [[{ d: "hata", kod: "500", s: 500 }, "hata:500"], [{ d: "hata", kod: "network" }, "hata:network"], [{ d: "hata", kod: "timeout" }, "hata:timeout"], [{ d: "kapali" }, "ekran:kapali"]]) {
    const { ctx, L } = jKor({ r }); ctx.korumaliBasla(); await bekle();
    assert.deepEqual(L, ["yerTut", "yokla", ek, "menuAc"], JSON.stringify(r));
  }
  const a = jKor({ r: { d: "acik" } }); a.ctx.korumaliBasla(); await bekle(); assert.deepEqual(a.L, ["yerTut", "yokla", "oturumBitti"]);
  const o = jKor({ r: { d: "oturum", user: { id: 7 } } }); o.ctx.korumaliBasla(); await bekle(); assert.deepEqual(o.L, ["yerTut", "yokla", "oturumKur", "yukle"]);
  const f = kes(J, "function oturumKur(u){", "\n}\n"); assert.ok(f.startsWith("function oturumKur(u){\n  KULLANICI=u||{};\n  menuAc();"));
});

function yerKur({ gizli = true } = {}) {
  const sag = new E("div", { className: "st-ust-sag" }), kutu = new E("div", { className: "st-hesap-k", hidden: gizli }), dug = new E("button", { className: "st-hesap-d ck-kullanici" });
  kutu.setAttribute("data-oturum", ""); dug.setAttribute("id", "hesap-dugme"); dug.setAttribute("aria-expanded", "false"); dug.setAttribute("aria-controls", "hesap-menu"); dug.setAttribute("aria-label", "Hesap menüsü"); dug.setAttribute("type", "button");
  const av = new E("span", { className: "st-av" }), ad = new E("span", { className: "st-hesap-ad", _t: "Hesap" }); dug.appendChild(av); dug.appendChild(ad);
  const menu = new E("div", { className: "st-menu", hidden: true }); menu.setAttribute("id", "hesap-menu");
  kutu.appendChild(dug); kutu.appendChild(menu); sag.appendChild(new E("div", { className: "st-hak-k" })); sag.appendChild(kutu);
  const $ = (s, k) => { if (s === ".st-ust [data-oturum]") return kutu; if (s === ".st-hesap-d") return dug; if (s === ".st-hesap-yer") return sinifli(sag, "st-hesap-yer")[0] || null; return null; };
  const ctx = { $, $$: (s) => (s === "[data-oturum]" ? [kutu] : []), d: { createElement: (t) => new E(t) } };
  vm.runInNewContext(kes(J, "function menuYerTut(){", "\n}\n") + kes(J, "function menuAc(){", "}\n"), ctx);
  return { ctx, sag, kutu, dug };
}

test("1b) J menuYerTut: gizli kutunun yanında düğmenin inert, aria-hidden kopyası (id/aria-* yok, odaklanamaz); menuAc kutuyu açar, kopyayı kaldırır", () => {
  const { ctx, sag, kutu } = yerKur();
  ctx.menuYerTut(); ctx.menuYerTut();
  const yer = sinifli(sag, "st-hesap-yer");
  assert.equal(yer.length, 1, "tek kopya");
  assert.equal(sag.children[2], yer[0], "kutunun hemen ardında (aynı flex sırası)");
  assert.deepEqual(yer[0].siniflar, ["st-hesap-k", "st-hesap-yer"]);
  assert.equal(yer[0].getAttribute("aria-hidden"), "true"); assert.equal(yer[0].getAttribute("inert"), "");
  const c = yer[0].children[0];
  assert.equal(c.tagName, "BUTTON"); assert.equal(c.className, "st-hesap-d ck-kullanici", "aynı sınıflar: aynı genişlik");
  for (const a of ["id", "aria-expanded", "aria-controls", "aria-label"]) assert.equal(c.getAttribute(a), null, a);
  assert.equal(c.getAttribute("tabindex"), "-1"); assert.equal(c.textContent, "Hesap");
  assert.equal(kutu.hidden, true, "kutunun hidden'ı yerinde (panel.js perde sinyali)");
  ctx.menuAc();
  assert.equal(kutu.hidden, false); assert.equal(sinifli(sag, "st-hesap-yer").length, 0);
  /* kutu zaten açıksa kopya yok */
  const b = yerKur({ gizli: false }); b.ctx.menuYerTut(); assert.equal(sinifli(b.sag, "st-hesap-yer").length, 0);
});

test("1c) CSS + HTML: kopya görünmez; boş menü başı çizilmez; [data-oturum] kutuları HTML'de hidden; panel.js perde sinyali aynı (N1)", () => {
  assert.ok(SC.includes(".st-hesap-k{position:relative;flex:none}\n/* kaux3 (UX-2)"));
  assert.ok(SC.includes(".st-hesap-yer{visibility:hidden;pointer-events:none}"));
  assert.ok(SC.includes(".st-menu-bas:has(>.st-menu-av:empty){display:none}"));
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let n = 0;
  for (const p of html) for (const m of oku(p).matchAll(/<div class="st-hesap-k"[^>]*data-oturum[^>]*>/g)) { assert.ok(/ hidden>$/.test(m[0]), p); n++; }
  assert.equal(n, 23);
  assert.ok(PJ.includes("var o=d.body&&d.body.hasAttribute('data-korumali')?d.querySelector('.st-ust [data-oturum]')||d.querySelector('[data-oturum]'):null;"));
  assert.ok(PJ.includes("var bak=function(){if(!o.hidden||(mesgul&&ic.getAttribute('aria-busy')!=='true'))bitir()};"));
  /* çıkış hata ekranında da aynı yol: POST /auth/logout → girişe replace */
  assert.ok(J.includes("istek('/auth/logout','POST',{}).then(function(){bitir();tokenSil();yerelTemizle();notBirak('Çıkış yaptın.','ok');location.replace(yol('giris'))});"));
});

/* ================= 2) Stüdyo 401 notu ================= */
const NOT = "Oturumun sona erdi. Yeniden giriş yap.";
function meKur({ kapi = true, yol = "/gorsel" } = {}) {
  const L = [], ss = new Map();
  const ctx = { L, document: { querySelector: (s) => (kapi && s.startsWith('script[src^="/assets/giris-kapisi.js"]') ? {} : null) }, location: { pathname: yol, replace: (u) => L.push(["replace", u, ss.get("smc-hesap-not")]) },
    sessionStorage: { setItem: (k, v) => ss.set(k, v), getItem: (k) => ss.get(k) ?? null }, JSON, encodeURIComponent,
    tokenSil: () => L.push("tokenSil"), yerelTemizle: () => L.push("yerelTemizle"), yerBirak() {}, ipucuSil() {}, durum: (d, u) => L.push(["durum", d, u]), uyelikYaz: (s) => L.push(["uyelik", s]), sahipBak() {}, meHata: false };
  vm.runInNewContext(kes(UH, "function meIsle(j){", "yerBirak();meHata=true;\n}"), ctx);
  return { ctx, L, ss };
}

test("2a) UH: Stüdyo 401 → giriş sayfasına gitmeden önce smc-hesap-not, oturumBitti'nin yazdığıyla birebir (metin, tür, sıra)", () => {
  const { ctx, L } = meKur();
  ctx.meIsle({ _s: 401 });
  const r = L.find((x) => x[0] === "replace");
  assert.equal(r[1], "/hesap/giris?r=%2Fgorsel");
  assert.deepEqual(JSON.parse(r[2]), [NOT, "uyari", null], "not replace'ten önce yazılır");
  /* J'deki oturumBitti ile aynı dize ve aynı dizi biçimi (notBirak: [tr, tur||'ok', p||null]) */
  assert.ok(J.includes("function oturumBitti(){tokenSil();yerelTemizle();notBirak('" + NOT + "','uyari');location.replace(girisYolu())}"));
  assert.ok(J.includes("function notBirak(tr,tur,p){try{sessionStorage.setItem('smc-hesap-not',JSON.stringify([tr,tur||'ok',p||null]))}catch(e){}}"));
  /* EN: giriş sayfasında J sözlüğü çevirir (yeni metin yok) */
  assert.ok(J.includes('"' + NOT + '":"Your session has ended. Log in again.",'));
  const en = meKur({ yol: "/en/visual" }); en.ctx.meIsle({ _s: 401 });
  const re = en.L.find((x) => x[0] === "replace"); assert.equal(re[1], "/en/hesap/login?r=%2Fen%2Fvisual"); assert.deepEqual(JSON.parse(re[2]), [NOT, "uyari", null]);
});

test("2b) UH: kapısız sayfada (Planlar) 401 → yönlendirme ve not yok, misafir; 200/kapalı eşlemesi aynı", () => {
  const { ctx, L, ss } = meKur({ kapi: false });
  ctx.meIsle({ _s: 401 });
  assert.equal(ss.size, 0); assert.ok(!L.some((x) => x[0] === "replace")); assert.ok(L.some((x) => x[0] === "durum" && x[1] === "misafir"));
  const b = meKur(); b.ctx.meIsle({ _s: 503, error: "not_ready" }); assert.deepEqual(b.L.slice(-2), [["durum", "misafir", undefined], ["uyelik", "kapali"]]); assert.equal(b.ctx.meHata, false);
  assert.equal((UH.match(/smc-hesap-not/g) || []).length, 2, "yalnız çıkış ve 401 notu");
});

/* ================= 3) online toparlanması ================= */
/* 3a) UH: meIsle son dalı + meTazele + online dinleyicisi */
function uhOn({ ust = true, api = "https://api" } = {}) {
  const k = { me: 0, coz: [], durum: [], online: null };
  const ctx = { window: { addEventListener: (t, f) => { if (t === "online") k.online = f; } }, d: { body: {} }, document: { querySelector: () => null }, location: { pathname: "/", reload() {} },
    ust: ust ? {} : null, API: api, ORNEK: false, BILINEN: null, SAHIP: "smc-yerel-sahip", tokenAl: () => "T", depo: () => null, sahipBak() {}, tokenSil() {}, yerelTemizle() {}, yerBirak() {}, ipucuSil() {}, uyelikYaz() {},
    durum: (d, u) => k.durum.push([d, u && u.name]),
    istek: (y) => { assert.equal(y, "/auth/me"); k.me++; return new Promise((r) => k.coz.push(r)); } };
  vm.runInNewContext(kes(UH, "function meIsle(j){", "meSur=false},function(){meSur=false})});"), ctx);
  return { k, ctx };
}

test("3a) UH (Stüdyo): /auth/me ağ ya da 5xx → online'da bir /auth/me (meTazele, kaux2 dönüş yolu); sürerken yeni istek yok; ad görünür", async () => {
  for (const ilk of [{ _s: 0 }, { _s: 500, error: "server" }, { _s: 502 }]) {
    const { k, ctx } = uhOn();
    k.online(); assert.equal(k.me, 0, "hata yokken istek yok");
    ctx.meIsle(ilk);
    k.online(); k.online(); assert.equal(k.me, 1, "online → 1, sürerken ikinci olay istek atmaz");
    k.coz[0]({ _s: 200, user: { id: 7, name: "Deniz Kaya" } }); await bekle();
    assert.deepEqual(k.durum.at(-1), ["uye", "Deniz Kaya"]);
    k.online(); assert.equal(k.me, 1, "toparlandıktan sonra istek yok");
  }
});

test("3b) UH: toparlanma yine düşerse bir sonraki online'da yeniden; 401 ve kapalı yanıtı hata sayılmaz; misafir ve Planlar dışı (ust yok) istek yok", async () => {
  const { k, ctx } = uhOn();
  ctx.meIsle({ _s: 0 }); k.online(); k.coz[0]({ _s: 0 }); await bekle(); k.online(); assert.equal(k.me, 2);
  k.coz[1]({ _s: 503, error: "not_ready" }); await bekle(); k.online(); assert.equal(k.me, 2);
  const h = uhOn({ ust: false }); h.ctx.meIsle({ _s: 0 }); h.k.online(); assert.equal(h.k.me, 0, "hesap sayfalarında J toparlar");
  /* dönüş yolu tek: meTazele hem pageshow hem online'da */
  assert.ok(UH.includes("function meTazele(){return istek('/auth/me').then(donusMe)}"));
  assert.ok(UH.includes("  if(ust){if(API)meTazele()}"));
  assert.equal((UH.match(/istek\('\/auth\/me'[,)]/g) || []).length, 3);
});

/* 3b) HC: kabuksuz sayfa (hesap) */
function oge(id) {
  return { id, hidden: false, children: [], attrs: {}, _text: "", className: "", classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle() {} },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; },
    addEventListener() {}, contains(x) { return x === this; }, querySelector() { return null; }, matches() { return false; },
    appendChild(c) { this.children.push(c); return c; }, insertBefore(c) { return this.appendChild(c); },
    get textContent() { return this._text + this.children.map((c) => (c.nodeType === 3 ? c.data : c.tagName === "BR" ? "\n" : c.textContent)).join(""); },
    set textContent(v) { this._text = String(v); this.children = []; } };
}
const proQ = (kalan) => ({ ok: true, plan: "pro", left: kalan, cap: 40, scope: "plan", month: { linkedin_blog: { used: 40 - kalan, limit: 40 }, video_gorsel: { used: 0, limit: 12 } } });
function hcKur({ kabuk = false } = {}) {
  const o = { "hak-k": oge("hak-k"), hak: oge("hak"), "hak-yazi": oge("hak-yazi"), "hak-balon": oge("hak-balon") };
  const ss = new Map(), ls = new Map([["smc-oturum", "A".repeat(43)]]);
  const k = { fetch: 0, coz: [], online: null };
  const document = {
    documentElement: { lang: "tr" }, body: {}, activeElement: null, getElementById: (id) => o[id] || null,
    querySelector: (s) => (s.includes("studyo-kabuk.js") ? (kabuk ? {} : null) : s.includes("api-base") ? { getAttribute: () => "https://api.example" } : null),
    querySelectorAll: () => [], createElement: (t) => Object.assign(oge(), { tagName: t.toUpperCase() }), createTextNode: (data) => ({ nodeType: 3, data }), addEventListener() {}, dispatchEvent() {},
  };
  const depo = (m) => ({ getItem: (a) => (m.has(a) ? m.get(a) : null), setItem: (a, v) => m.set(a, String(v)), removeItem: (a) => m.delete(a) });
  const window = { document, CustomEvent: class { constructor(t, x) { this.detail = x?.detail; } }, smcKabukHak: () => { k.fetch++; return Promise.resolve(); },
    addEventListener: (t, f) => { if (t === "online") k.online = f; } };
  const fetch = () => { k.fetch++; return new Promise((ok) => { k.coz.push((g) => ok({ ok: !!g, json: () => Promise.resolve(g) })); }); };
  /* kaux4: hak-cip.js ay başı/reset_at zamanlayıcısı (günlerce) test sürecini açık tutmasın */
  const zaman = (f, ms) => { const t = setTimeout(f, ms); if (ms > 6e4) t.unref(); return t; };
  vm.runInNewContext(HC, { window, document, location: { hostname: "app.socialmediacorner.co", hash: "" }, sessionStorage: depo(ss), localStorage: depo(ls),
    setTimeout: zaman, clearTimeout, Date, Math, JSON, Promise, CustomEvent: window.CustomEvent, Intl, AbortController, fetch });
  return { H: window.smcHak, o, k };
}

test("3c) HC: /gen/quota düştü (bitir(null)) → hap görünmez ama yerinde; online'da bir smcHak.tazele; sürerken yeni istek yok; hap geri gelir", async () => {
  const { H, o, k } = hcKur();
  assert.equal(typeof k.online, "function");
  k.coz[0](null); await bekle(); await bekle();
  assert.equal(H.son, null); assert.equal(H.hazir, true);
  assert.equal(o["hak-k"].getAttribute("data-hak-yok"), ""); assert.equal(o["hak-k"].hidden, false, "yer tutulur"); assert.equal(o.hak.getAttribute("aria-busy"), "true", "iskelet ölçüsü");
  k.online(); k.online(); assert.equal(k.fetch, 2, "1 → 2");
  k.coz[1](proQ(36)); await bekle(); await bekle();
  assert.equal(o["hak-k"].getAttribute("data-hak-yok"), null); assert.equal(o.hak.getAttribute("aria-busy"), "false"); assert.ok(o["hak-yazi"].textContent.startsWith("Bu ay 36/40 kaldı"));
  k.online(); assert.equal(k.fetch, 2, "bilinen değer varken istek yok");
});

test("3d) HC: açılış başarılıysa online istek atmaz; toparlanma yine düşerse sonraki online'da yeniden; Stüdyo'da dinleyici kabuğa bırakılır", async () => {
  const a = hcKur(); a.k.coz[0](proQ(20)); await bekle(); await bekle(); a.k.online(); assert.equal(a.k.fetch, 1);
  const b = hcKur(); b.k.coz[0](null); await bekle(); await bekle(); b.k.online(); b.k.coz[1](null); await bekle(); await bekle(); b.k.online(); assert.equal(b.k.fetch, 3);
  const s = hcKur({ kabuk: true }); assert.equal(s.k.online, null, "studyo-kabuk.js kendi online dinleyicisiyle sorar");
  assert.ok(K.includes("window.addEventListener('online',function(){if(D.hakHata&&!D.hakSoruluyor)quotaSor(false)});"), "K değişmedi");
  assert.ok(HC.includes("try{window.addEventListener('online',function(){if(H.hazir&&!H.son&&!TZ)tazele()})}catch(e){}"));
});

test("3e) J: /auth/me ağ/zaman aşımı hata ekranı → online'da Yeniden dene yolu (düğme meşgul, 'Deneniyor…', yokla) bir kez; oturum gelince sayfa kurulur", async () => {
  for (const kod of ["network", "timeout"]) {
    const { ctx, L, dug, n } = jKor({ r: { d: "hata", kod } });
    ctx.korumaliBasla(); await bekle();
    assert.equal(typeof ctx.online, "function");
    ctx.online(); ctx.online();
    assert.equal(n(), 2, kod + ": 1 → 2; sürerken ikinci olay istek atmaz");
    assert.ok(L.includes("mesgul:Deneniyor…"));
    await bekle();
    assert.deepEqual(L.slice(-3), ["bitir", "oturumKur", "yukle"]); assert.equal(dug.getAttribute("aria-busy"), null);
    ctx.online(); assert.equal(n(), 2, "toparlandıktan sonra istek yok");
  }
});

test("3f) J: 5xx hata ekranında online istek atmaz; elle Yeniden dene sürerken atmaz; yine ağla düşerse sonraki online'da yeniden", async () => {
  const a = jKor({ r: { d: "hata", kod: "500", s: 500 } }); a.ctx.korumaliBasla(); await bekle(); a.ctx.online(); assert.equal(a.n(), 1);
  const b = jKor({ r: { d: "hata", kod: "network" } }); b.ctx.korumaliBasla(); await bekle();
  b.ctx.TEKRAR = null; b.ctx.online(); assert.equal(b.n(), 1, "elle deneme TEKRAR'ı boşalttı");
  const c = jKor({ r: { d: "hata", kod: "network" }, r2: { d: "hata", kod: "network" } }); c.ctx.korumaliBasla(); await bekle();
  c.ctx.online(); await bekle(); c.ctx.online(); assert.equal(c.n(), 3);
  /* düğme zaten meşgulse (elle tıklama yolda) istek yok */
  const d = jKor({ r: { d: "hata", kod: "network" } }); d.ctx.korumaliBasla(); await bekle(); d.dug.setAttribute("aria-busy", "true"); d.ctx.online(); assert.equal(d.n(), 1);
});

/* ================= 4) hap yeri ================= */
test("4) /gen/quota hatası: hap data-hak-yok ile görünmez ama yerinde (hidden kullanılmaz); balon açılmaz; hata metni/ikonu eklenmedi (K11)", () => {
  assert.ok(HC.includes("function yerTut(gz){if(gz){k.setAttribute('data-hak-yok','');bekleCiz(true)}else k.removeAttribute('data-hak-yok')}"), "görünmez hap iskelet ölçüsünde");
  assert.ok(HC.includes("if(gz){if(acikMi())kapat();odakTasi()}yerTut(gz)}"));
  assert.ok(!/k\.hidden=/.test(HC), "hap kutusu hidden ile gizlenmez (kit !important display:none yer bırakmaz)");
  const i = SC.indexOf(".st-hak-k[data-hak-yok],.st-hak-k[data-hak-yok] .st-balon{visibility:hidden}");
  assert.ok(i > SC.indexOf(".st-hak-k:hover .st-balon,.st-hak:focus-visible+.st-balon,.st-hak-k.acik .st-balon{opacity:1;visibility:visible;"), "aynı özgüllükte, sonra: balon görünmez");
});

/* ================= 5) ckDuyur ================= */
const DUY = UH.slice(UH.indexOf("/* ---- Faz 12: ortak canlı duyuru (window.ckDuyur) ----"));
function duyKur({ kit = true, hazir = "interactive", mo = false } = {}) {
  const body = new E("body"), ozn = { dcl: null, load: null }, MOlar = [];
  let bolge = null;
  if (kit) { bolge = new E("div", { className: "ck-toast-bolge" }); const c = new E("div", { className: "ck-gizli ck-toast-canli" }), a = new E("div", { className: "ck-gizli ck-toast-acil" }); bolge.appendChild(c); bolge.appendChild(a); body.appendChild(bolge); }
  const byId = (id) => { const gez = (n) => { for (const c of n.children) { if (c.id === id) return c; const r = gez(c); if (r) return r; } return null; }; return gez(body); };
  const document = { readyState: hazir, body, documentElement: body, getElementById: byId, createElement: (t) => new E(t),
    querySelector: (s) => { if (s === ".ck-toast-bolge") return bolge; return null; }, addEventListener: (t, f) => { if (t === "DOMContentLoaded") ozn.dcl = f; } };
  if (bolge) bolge.querySelector = (s) => sinifli(bolge, s.slice(1))[0] || null;
  const window = { addEventListener: (t, f) => { if (t === "load") ozn.load = f; } };
  /* sahte MutationObserver: tetik() bağlı gözcülerin geri çağrısını (gerçekteki mikro görev gibi) elle çalıştırır */
  if (mo) window.MutationObserver = class { constructor(f) { this.f = f; this.acik = false; MOlar.push(this); } observe(h, o) { this.h = h; this.o = o; this.acik = true; } disconnect() { this.acik = false; } };
  const tetik = () => MOlar.filter((g) => g.acik).forEach((g) => g.f([]));
  vm.runInNewContext(DUY, { document, window, setTimeout, clearTimeout, String });
  return { D: window.ckDuyur, body, bolge, byId, ozn, MOlar, tetik };
}

test("5a) ckDuyur: kit bölgeleri varken yüklemede ikinci genel bölge açılmaz; ilk duyuru önceden var olan kit bölgesine (acil → .ck-toast-acil)", async () => {
  const { D, body, bolge, byId, ozn } = duyKur();
  assert.equal(typeof ozn.dcl, "function"); ozn.dcl(); ozn.load();
  assert.equal(byId("ck-duyuru"), null); assert.equal(byId("ck-duyuru-acil"), null); assert.equal(body.children.length, 1);
  D("Kaydedildi."); await bekle(60);
  assert.equal(sinifli(bolge, "ck-toast-canli")[0].textContent, "Kaydedildi.");
  D("Bağlantı yok.", { acil: true }); await bekle(60);
  assert.equal(sinifli(bolge, "ck-toast-acil")[0].textContent, "Bağlantı yok.");
  D("bir"); D("iki"); await bekle(60); assert.equal(sinifli(bolge, "ck-toast-canli")[0].textContent, "iki", "yalnız son metin");
  D.iptal(); assert.equal(sinifli(bolge, "ck-toast-canli")[0].textContent, ""); assert.equal(sinifli(bolge, "ck-toast-acil")[0].textContent, "");
  assert.equal(byId("ck-duyuru"), null, "hiç genel bölge açılmadı");
});

test("5b) ckDuyur: kit yoksa DOMContentLoaded'da boş #ck-duyuru (status, polite) + #ck-duyuru-acil (alert) kurulur; ilk duyuru oraya", async () => {
  const { D, byId, ozn } = duyKur({ kit: false });
  assert.equal(byId("ck-duyuru"), null, "betik çalışırken değil, yüklemede");
  ozn.dcl();
  const p = byId("ck-duyuru"), a = byId("ck-duyuru-acil");
  assert.equal(p.textContent, ""); assert.equal(p.getAttribute("role"), "status"); assert.equal(p.getAttribute("aria-live"), "polite"); assert.equal(p.getAttribute("aria-atomic"), "true"); assert.equal(p.className, "sr");
  assert.equal(a.getAttribute("role"), "alert");
  ozn.load(); assert.equal(byId("ck-duyuru"), p, "ikinci kez kurulmaz");
  D("Kaydedildi."); await bekle(60); assert.equal(p.textContent, "Kaydedildi.");
  /* sayfa zaten yüklenmişse (complete) hemen kurulur */
  const c = duyKur({ kit: false, hazir: "complete" }); assert.ok(c.byId("ck-duyuru")); assert.equal(c.ozn.dcl, null);
});

test("5c) ckDuyur: kit bölgesi inert atanın içindeyse (mobil çekmece) duyuru panel.js'in muaf tuttuğu #ck-duyuru'ya gider", async () => {
  const { D, bolge, byId, ozn } = duyKur(); ozn.dcl();
  bolge.setAttribute("inert", "");
  D("Taşındı."); await bekle(60);
  assert.equal(byId("ck-duyuru").textContent, "Taşındı."); assert.equal(sinifli(bolge, "ck-toast-canli")[0].textContent, "");
  assert.ok(PJ.includes("x.matches('#ck-duyuru,#ck-duyuru-acil')"), "panel.js muafiyeti aynı");
});

/* kitin ck.toast yazımı: bölgeyi boşaltır, 50 ms sonra metni yazar (bilesenler.js toast) */
const toastYaz = (canli, m, tetik) => { canli.textContent = ""; tetik(); setTimeout(() => { canli.textContent = m; tetik(); }, 50); };
test("5d) inceleme 1: ckDuyur ile ck.toast aynı anda aynı kit bölgesine yazınca hiçbiri silinmez (iki sırada da ikisi birlikte okunur)", async () => {
  for (const once of ["duyuru", "toast"]) {
    const { D, bolge, ozn, tetik } = duyKur({ mo: true }); ozn.dcl();
    const c = sinifli(bolge, "ck-toast-canli")[0];
    if (once === "duyuru") { D("AAA"); toastYaz(c, "BBB", tetik); } else { toastYaz(c, "BBB", tetik); D("AAA"); }
    await bekle(80);
    assert.ok(c.textContent.includes("AAA") && c.textContent.includes("BBB"), once + " önce: " + c.textContent);
    D.iptal(); assert.ok(c.textContent.includes("BBB"), "iptal yalnız kendi yazımını düşürür; toast metni kalır (" + once + ")");
  }
  /* 100 ms penceresinden sonra gelen toast normal sırayla bölgeyi alır; duyuru tek başına yazılırken gözcü kapanır */
  const { D, bolge, ozn, tetik, MOlar } = duyKur({ mo: true }); ozn.dcl();
  const c = sinifli(bolge, "ck-toast-canli")[0];
  D("AAA"); await bekle(60); assert.equal(c.textContent, "AAA");
  await bekle(110); assert.ok(MOlar.every((g) => !g.acik || g.h !== c), "pencere bitince gözcü kapalı");
  toastYaz(c, "BBB", tetik); await bekle(60); assert.equal(c.textContent, "BBB");
  D.iptal(); assert.equal(c.textContent, "BBB", "toast metnine dokunmaz");
  D("CCC"); await bekle(60); D.iptal(); assert.equal(c.textContent, "", "kendi metni duruyorsa boşaltır");
  D("DDD"); D.iptal(); await bekle(60); assert.equal(c.textContent, "", "bekleyen yazım düşer");
});

test("5e) inceleme 2: kit bölgesi inert olduğu anda (mobil çekmece) #ck-duyuru* duyurudan önce boş kurulur; yüklemede kurulmaz", async () => {
  const { D, body, bolge, byId, ozn, tetik, MOlar } = duyKur({ mo: true }); ozn.dcl(); ozn.load();
  assert.equal(byId("ck-duyuru"), null, "yüklemede tek aile (kit)");
  assert.equal(MOlar.length, 1, "load'da ikinci gözcü kurulmaz"); assert.equal(MOlar[0].h, body); assert.deepEqual([...MOlar[0].o.attributeFilter], ["inert"]);
  tetik(); assert.equal(byId("ck-duyuru"), null, "inert değilken kurulmaz");
  bolge.setAttribute("inert", ""); tetik();
  const p = byId("ck-duyuru"), a = byId("ck-duyuru-acil");
  assert.ok(p && a, "çekmece açılınca boş bölgeler hazır"); assert.equal(p.textContent, ""); assert.equal(MOlar[0].acik, false, "gözcü işini bitirince kapanır");
  D("Taşındı."); await bekle(60); assert.equal(p.textContent, "Taşındı.", "ilk duyuru önceden var olan bölgeye");
  bolge.removeAttribute("inert"); D("Kaydedildi."); await bekle(60); assert.equal(sinifli(bolge, "ck-toast-canli")[0].textContent, "Kaydedildi.", "çekmece kapanınca yine kit bölgesi");
  assert.ok(PJ.includes("x.matches('#ck-duyuru,#ck-duyuru-acil')"), "panel.js muafiyeti aynı");
});

/* ================= 6) metin ================= */
const HAK_ODEME_YASAL = /hak|kald|plan|ödem|öde|fiyat|abonel|fatura|iade|yasal|gizlilik|koşul|sözleşme|kvkk|çerez|credit|quota|payment|pay |price|pricing|billing|subscri|invoice|refund|legal|privacy|terms|cookie|remaining|left/i;
const metinOzet = (src) => { const out = []; for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g)) { const t = m[0], i = t.slice(1, -1); if (/ |[^\x00-\x7f]/.test(i) && HAK_ODEME_YASAL.test(i)) out.push(t); } return createHash("sha256").update(out.join("\n")).digest("hex").slice(0, 16); };
test("6) Yeni metin yok; hak/ödeme/yasal dizeleri taban (26e93dd1) ile aynı; 5xx görünür uyarısı (K4) ve hap hata metni (K11) eklenmedi", () => {
  // dalga3f: özet yalnız düğme sözü "Tekrar dene · 1 hak" → "Yeniden dene · 1 hak" (ve aria adı) için yenilendi; hak sayısı ve öteki hak, ödeme, yasal cümleler bayt bayt aynı
  const BEK = { "ust-hesap.js": ["9a8ed0b4defd24f7", UH], "hak-cip.js": ["b6a6bf427bb94ec6", HC], "smc-hesap.js": ["878965080635a8b5", J] };
  for (const [ad, [oz, src]] of Object.entries(BEK)) assert.equal(metinOzet(src), oz, ad);
  /* kaux3 dizeleri: yalnız var olan iki metin */
  const yeni = (src, bas, son) => [...kes(src, bas, son).matchAll(/'([^'\n]*[ \u00c0-\uffff][^'\n]*)'/g)].map((m) => m[1]);
  assert.deepEqual(yeni(UH, "      /* kaux3 (HR-2", "location.replace("), [NOT]);
  assert.deepEqual(yeni(J, "var AG_DENE=null;", "})}catch(e){}}"), ["Deneniyor…"]);
  assert.ok(J.includes("var bitir=mesgul(b,'Deneniyor…')"), "aynı meşgul metni Yeniden dene'de var");
});

/* ================= 7) ?v ================= */
test("7) ?v: ust-hesap.js f41 (43), smc-hesap.js f107 (33), hak-cip.js f33 (41), studyo.css f44 (53) TR + EN; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const V = { "ust-hesap.js": ["f58", 43], "smc-hesap.js": ["f121", 33], "hak-cip.js": ["f47", 41], "studyo.css": ["f62", 53] };
  for (const [f, [v, n]] of Object.entries(V)) {
    const re = new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g");
    let say = 0;
    for (const p of html) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + f); say++; }
    assert.equal(say, n, f);
  }
  for (const x of ["genel-bakis.html", "en/overview.html", "index.html", "en/index.html", "video.html", "en/video.html"])
    assert.ok(oku(x).includes('/assets/ust-hesap.js?v=f58" defer') && oku(x).includes('/assets/hak-cip.js?v=f47" defer') && oku(x).includes('/assets/studyo.css?v=f62"'), x);
});
