// node --test src/smc-kabuk-kaux4.test.mjs — kaux4 (kaux/YOL.md '### kaux4'; VE-1 adım 2-3, VE-2, VE-3, VE-6, VE-9). Ağ yok, sahte DOM ve sahte saat.
// 1) ust-hesap.js: sekme 60 sn'den uzun gizli kalıp dönünce bfcache dönüşüyle aynı yol (tazeleBak): bir /auth/me + bir smcHak.tazele; 59 sn'de
//    istek yok; bfcache dönüşünde iki olay (visibilitychange + pageshow) tek tazeleme; arka planda açılan sekme gizli başlar; örnek kipte yok.
//    /auth/me email_verified:true gelirse .st-dogrula kalkar (odak içindeyse sayfa başlığına).
// 2) hak-cip.js: reset_at ve ayın 1'i 00:00 İstanbul'da bir kez tazeleme (yalnız hapı değiştirecekse; gizli sekmede görünür olunca; aynı an
//    yeniden kurulmaz; ~23 günden (2e9 ms) uzak an kurulmaz; günlük an yalnız bugün kullanılmışken); hesap kabuğunda scope global/user + kalan 0 → "Bugünlük kapalı" (TR/EN, data-hak 0,
//    balon Stüdyo metniyle); aylık hak da bittiyse "Bu ay …"; yönetici + kalan 0 → "Bugünlük kapalı" (Sınırsız değil); örnek kip yalnız
//    yerel alan adında; api-base yokken hap görünmez (yer tutar) ve istek yok; bitir 'smc:hak' olayı atar; soğuk açılışta tek /gen/quota.
// 3) smc-hesap.js: Genel bakış şeridi bugünlük kapalıyken hap metnini eylemsiz gösterir ("Planları gör" yok, "Yeni içerik oluştur" amber
//    değil); aylık hak bittiyse "Planları gör" kalır; smcOturumTazele sürerken ikinci çağrı ve Ayarlar doğrulama tazelemesi istek atmaz
//    (gerçek dinleyici sırası: önce smc-hesap, sonra ust-hesap).
// 4) Harcama sonrası tek tazeleme: cms.js elle yazı 200, editor-ai-panel.js AI yanıtı tamam ya da gidip eski/iptal kalan yanıt, aivideo.js
//    plan/sahne sonu ve plan alındıktan sonraki istemci hata yolları (smcHak.tazele).
// 5) Metin: hak/ödeme/yasal dizeleri değişmedi (özet tabanla aynı); YEDEK "Bugünlük kapalı" balonları studyo-kabuk.js DUVAR ile birebir.
// 6) ?v: hak-cip.js f35, ust-hesap.js f43, smc-hesap.js f109, cms.js f40, editor-ai-panel.js f12, aivideo.js f90; eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const UH = oku("assets/ust-hesap.js"), HC = oku("assets/hak-cip.js"), K = oku("assets/studyo-kabuk.js"), J = oku("assets/smc-hesap.js");
const CM = oku("assets/cms.js"), EAP = oku("assets/editor-ai-panel.js"), AV = oku("assets/aivideo.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };
const bekle = () => new Promise((r) => setTimeout(r, 0));

/* ---------- 1) ust-hesap.js: sekme dönüşü ---------- */
const DONUS = kes(UH, "var YUK_TOK=tokenAl();", "window.addEventListener('pageshow',donusBak);") + kes(UH, "var GIZLI=0;try{if(d.visibilityState==='hidden')GIZLI=Date.now()}catch(e){}", "tazeleBak();\n});");
function uhKur({ ust = true, ornek = false, gizliBasla = false, tok = "T" } = {}) {
  let now = 1_000_000;
  const k = { me: 0, tazele: 0, oturum: 0, reload: 0, gor: gizliBasla ? "hidden" : "visible", vis: null, ps: null };
  const d = { body: { hidden: false }, get visibilityState() { return k.gor; }, addEventListener: (t, f) => { if (t === "visibilitychange") k.vis = f; } };
  const window = { smcUye: ust ? null : { id: 7 }, smcHak: { tazele: () => { k.tazele++; return Promise.resolve(null); } }, smcOturumTazele: () => { k.oturum++; },
    addEventListener: (t, f) => { if (t === "pageshow") k.ps = f; } };
  vm.runInNewContext(DONUS + "\nthis.donusBak=donusBak;", Object.assign(Object.create(null), {
    window, d, location: { reload: () => { k.reload++; } }, ORNEK: ornek, API: "https://api", ust: ust ? {} : null, SAHIP: "smc-yerel-sahip", BILINEN: ust ? "7" : null,
    tokenAl: () => tok, depo: () => ({ getItem: () => "7" }), istek: () => { k.me++; return Promise.resolve({ _s: 200, user: { id: 7 } }); }, meIsle: () => {}, durum: () => {},
    Date: { now: () => now } }));
  const gizle = () => { k.gor = "hidden"; k.vis(); }, goster = () => { k.gor = "visible"; k.vis(); };
  return { k, ileri: (sn) => { now += sn * 1000; }, gizle, goster };
}

test("1a) UH: sekme 59 sn gizli → istek yok; 61 sn → bir /auth/me + bir smcHak.tazele (Stüdyo/Planlar)", async () => {
  const x = uhKur();
  assert.equal(typeof x.k.vis, "function");
  x.gizle(); x.ileri(59); x.goster(); await bekle();
  assert.deepEqual([x.k.me, x.k.tazele], [0, 0]);
  x.gizle(); x.ileri(61); x.goster(); await bekle();
  assert.deepEqual([x.k.me, x.k.tazele, x.k.reload], [1, 1, 0]);
  /* ardından hemen kısa geçiş: yeni istek yok */
  x.ileri(5); x.gizle(); x.ileri(10); x.goster(); await bekle();
  assert.deepEqual([x.k.me, x.k.tazele], [1, 1]);
});

test("1b) UH: hesap sayfasında 61 sn → smcOturumTazele + smcHak.tazele (UH /auth/me istemez)", async () => {
  const x = uhKur({ ust: false });
  x.gizle(); x.ileri(61); x.goster(); await bekle();
  assert.deepEqual([x.k.me, x.k.oturum, x.k.tazele], [0, 1, 1]);
});

test("1c) UH: bfcache dönüşünde visibilitychange + pageshow art arda → tek tazeleme; arka planda açılan sekme gizli başlar; örnek kipte istek yok", async () => {
  let x = uhKur();
  x.gizle(); x.ileri(120); x.goster(); x.k.ps({ persisted: true }); await bekle();
  assert.deepEqual([x.k.me, x.k.tazele], [1, 1]);
  x = uhKur(); x.gizle(); x.ileri(120); x.k.ps({ persisted: true }); x.goster(); await bekle();
  assert.deepEqual([x.k.me, x.k.tazele], [1, 1], "pageshow önce gelirse de tek");
  x = uhKur({ gizliBasla: true }); x.ileri(61); x.goster(); await bekle();
  assert.deepEqual([x.k.me, x.k.tazele], [1, 1], "gizli açılan sekme ilk görünüşte tazelenir");
  x = uhKur({ ornek: true }); x.gizle(); x.ileri(61); x.goster(); await bekle();
  assert.deepEqual([x.k.me, x.k.tazele], [0, 0]);
  /* belirteç yoksa (başka sekmede çıkış) bfcache dönüşüyle aynı: baştan yükleme, istek yok */
  x = uhKur({ tok: null }); x.gizle(); x.ileri(61); x.goster(); await bekle();
  assert.deepEqual([x.k.reload, x.k.me, x.k.tazele], [1, 0, 0]);
});

test("1d) UH: pageshow dinleyicisi tek; visibilitychange dinleyicisi tek ve 60 sn eşikli", () => {
  assert.equal((UH.match(/addEventListener\('pageshow'/g) || []).length, 1);
  assert.equal((UH.match(/addEventListener\('visibilitychange'/g) || []).length, 1);
  assert.ok(UH.includes("var g=GIZLI;GIZLI=0;if(g&&Date.now()-g>60000)tazeleBak();"));
  assert.equal((UH.match(/istek\('\/auth\/me'[,)]/g) || []).length, 3, "yeni /auth/me yolu yok (meTazele)");
});

const DOG = kes(UH, "function dogrulaUyari(u){", "\n}");
function dogKur({ odakIcinde = false } = {}) {
  const k = { odak: 0 };
  const not = { parentNode: null, contains: (a) => a === bag }, bag = {};
  const ic = { firstChild: null, ekli: [not], insertBefore(n) { this.ekli.unshift(n); n.parentNode = this; }, removeChild(n) { this.ekli = this.ekli.filter((x) => x !== n); } };
  not.parentNode = ic;
  const ctx = { d: { get activeElement() { return odakIcinde ? bag : null; }, createElement: () => ({ setAttribute() {}, appendChild() {} }), createTextNode: () => ({}) }, EN: false, T: (a) => a,
    $: (s, kok) => (s === "main#icerik" ? ic : s === ".st-dogrula" ? ic.ekli.find((x) => x === not) || null : null), odakVer: () => { k.odak++; } };
  vm.runInNewContext(DOG + "\nthis.f=dogrulaUyari;", ctx);
  return { f: ctx.f, ic, not, k };
}
test("1e) UH: email_verified:true gelince .st-dogrula kalkar; odak içindeyse başlığa; false/alan yoksa kalır", () => {
  let x = dogKur(); x.f({ email_verified: false }); assert.equal(x.ic.ekli.length, 1, "çift uyarı yok");
  x.f({}); assert.equal(x.ic.ekli.length, 1, "alan yoksa kalır");
  x.f({ email_verified: true }); assert.equal(x.ic.ekli.length, 0); assert.equal(x.k.odak, 0);
  x = dogKur({ odakIcinde: true }); x.f({ email_verified: true }); assert.deepEqual([x.ic.ekli.length, x.k.odak], [0, 1]);
});

/* ---------- 2) hak-cip.js ---------- */
function oge(id) {
  return { id, hidden: false, children: [], attrs: {}, _text: "", className: "", classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle() {} },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; },
    addEventListener() {}, contains(x) { return x === this; }, querySelector() { return null; }, matches() { return false; },
    appendChild(c) { this.children.push(c); return c; }, insertBefore(c) { return this.appendChild(c); },
    get textContent() { return this._text + this.children.map((c) => (c.nodeType === 3 ? c.data : c.tagName === "BR" ? "\n" : c.textContent)).join(""); },
    set textContent(v) { this._text = String(v); this.children = []; } };
}
const ay = (lu, ll, vu = 0, vl = 12) => ({ linkedin_blog: { used: lu, limit: ll }, video_gorsel: { used: vu, limit: vl } });
/* 15 Aralık 2026 12:00 İstanbul: ay sonuna 16,5 gün (aylık zamanlayıcı kurulur); now ileri alınabilir */
const T0 = Date.UTC(2026, 11, 15, 9, 0);
function hcKur({ lang = "tr", host = "app.socialmediacorner.co", hash = "", api = "https://api.example", kabuk = false, kabukHak = null, now = T0, gor = "visible", ust = false } = {}) {
  const o = { "hak-k": oge("hak-k"), hak: oge("hak"), "hak-yazi": oge("hak-yazi"), "hak-balon": oge("hak-balon") };
  const ls = new Map([["smc-oturum", "A".repeat(43)]]), ss = new Map();
  const k = { fetch: [], coz: [], zaman: [], olay: [], vis: [], now, gor };
  const document = {
    documentElement: { lang }, body: {}, activeElement: null, get visibilityState() { return k.gor; },
    getElementById: (id) => o[id] || null,
    querySelector: (s) => (s.includes("studyo-kabuk.js") ? (kabuk ? {} : null) : s.includes("api-base") ? (api ? { getAttribute: () => api } : null) : s === ".st-ust[data-hesap]" ? (ust ? {} : null) : null),
    querySelectorAll: () => [], createElement: (t) => Object.assign(oge(), { tagName: t.toUpperCase() }), createTextNode: (data) => ({ nodeType: 3, data }),
    addEventListener: (t, f) => { if (t === "visibilitychange") k.vis.push(f); }, dispatchEvent: (e) => { k.olay.push(e.type); },
  };
  const depo = (m) => ({ getItem: (a) => (m.has(a) ? m.get(a) : null), setItem: (a, v) => m.set(a, String(v)), removeItem: (a) => m.delete(a) });
  const window = { document, smcKabukHak: kabukHak, CustomEvent: class { constructor(t, x) { this.type = t; this.detail = x?.detail; } } };
  const fetch = (url, init) => { k.fetch.push(url); return new Promise((ok) => { k.coz.push((g) => ok({ ok: true, json: () => Promise.resolve(g) })); }); };
  const SahteDate = class extends Date { constructor(...a) { super(...(a.length ? a : [k.now])); } static now() { return k.now; } };
  vm.runInNewContext(HC, { window, document, location: { hostname: host, hash }, sessionStorage: depo(ss), localStorage: depo(ls),
    setTimeout: (f, ms) => { k.zaman.push({ f, ms, iptal: false }); return k.zaman.length; }, clearTimeout: (i) => { if (k.zaman[i - 1]) k.zaman[i - 1].iptal = true; },
    Date: SahteDate, Math, JSON, Promise, CustomEvent: window.CustomEvent, Intl, AbortController, fetch });
  const aktif = () => k.zaman.filter((z) => !z.iptal && z.ms > 9000 && !z.calisti);
  const calistir = (z) => { z.calisti = true; z.f(); };
  const gorun = (v) => { k.gor = v; k.vis.forEach((f) => f()); };
  return { H: window.smcHak, o, k, aktif, calistir, gorun, yazi: () => o["hak-yazi"].textContent, veri: () => o.hak.getAttribute("data-hak"), balon: () => o["hak-balon"].textContent };
}
const proQ = (o = {}) => ({ ok: true, plan: "pro", left: 36, cap: 40, scope: "plan", reset_at: new Date(T0 + 3 * 36e5).toISOString(), month: ay(4, 40), ...o });
const yonQ = (left, scope) => ({ ok: true, plan: "pro", left, cap: 1e6, scope, unlimited: true, yonetici: true, reset_at: new Date(T0 + 3 * 36e5).toISOString(),
  month: { linkedin_blog: { used: 3, limit: null, ek: 0, sinirsiz: true }, video_gorsel: { used: 1, limit: null, ek: 0, sinirsiz: true } } });
const ac = async (x, q) => { x.k.coz[x.k.coz.length - 1](q); await bekle(); await bekle(); };

test("2a) HC (VE-3): hesap kabuğu, left 0 + scope global → 'Bugünlük kapalı', data-hak 0, balon Stüdyo metni + aylık satırlar (TR/EN); soğuk açılış tek istek", async () => {
  let x = hcKur(); assert.equal(x.k.fetch.length, 1);
  await ac(x, proQ({ left: 0, scope: "global", month: ay(2, 40) }));
  assert.equal(x.yazi(), "Bugünlük kapalı"); assert.equal(x.veri(), "0");
  assert.ok(x.balon().startsWith("Bugünkü kapasite doldu. Yenilenme: gece yarısı (İstanbul saati), yaklaşık 3 sa 0 dk sonra."), x.balon());
  assert.ok(x.balon().includes("LinkedIn+Blog: 38/40 kaldı"), x.balon());
  x = hcKur({ lang: "en" }); await ac(x, proQ({ left: 0, scope: "user", month: ay(2, 40) }));
  assert.equal(x.yazi(), "Closed for today"); assert.equal(x.veri(), "0");
  assert.ok(x.balon().startsWith("You’ve reached your account’s generation limit for today. Renews: midnight (Istanbul time)"), x.balon());
  assert.equal(x.k.fetch.length, 1);
});

test("2b) HC: aylık hak da bitmişse 'Bu ay 0/40 kaldı' kalır; scope plan değişmez; kalan > 0 iken günlük durum yok", async () => {
  let x = hcKur(); await ac(x, proQ({ left: 0, scope: "user", month: ay(40, 40) }));
  assert.ok(x.yazi().startsWith("Bu ay 0/40 kaldı"), x.yazi());
  x = hcKur(); await ac(x, proQ({ left: 0, scope: "plan", month: ay(40, 40) })); assert.ok(x.yazi().startsWith("Bu ay 0/40 kaldı"));
  x = hcKur(); await ac(x, proQ({ left: 5, scope: "user", month: ay(2, 40) })); assert.ok(x.yazi().startsWith("Bu ay 38/40 kaldı"), x.yazi());
  assert.ok(x.balon().includes("Bugün en çok 5 üretim daha yapabilirsin"), "balon cümlesi aynen");
});

test("2c) HC (VE-6): yönetici + left 0 + global → 'Bugünlük kapalı' (Sınırsız değil); yönetici normalde 'Sınırsız · yönetici'; Stüdyo yazımında da aynı", async () => {
  let x = hcKur(); await ac(x, yonQ(0, "global"));
  assert.equal(x.yazi(), "Bugünlük kapalı"); assert.equal(x.veri(), "0");
  x = hcKur(); await ac(x, yonQ(1e6, "yonetici")); assert.ok(x.yazi().startsWith("Sınırsız · yönetici"), x.yazi()); assert.equal(x.veri(), "2");
  /* Stüdyo: kabuk sc vermeden (sonuç görünümü) yönetici + left 0 yazdırır */
  x = hcKur({ kabuk: true, kabukHak: () => null });
  x.H.yaz({ left: 0, cap: 1e6, plan: "pro", yonetici: true, tur: "linkedin_blog", ay: yonQ(0).month, dv: { global: { b: "Bugünkü kapasite doldu." } } });
  assert.equal(x.yazi(), "Bugünlük kapalı");
  x.H.yaz({ left: 1e6, cap: 1e6, plan: "pro", yonetici: true, tur: "linkedin_blog", ay: yonQ(0).month, dv: {} }); assert.ok(x.yazi().startsWith("Sınırsız · yönetici"));
});

test("2d) HC (VE-1 adım 3): reset_at anında bir kez tazele (günlük tavan dolu); hak gelince zamanlayıcı yeniden kurulmaz", async () => {
  const x = hcKur(); await ac(x, proQ({ left: 0, scope: "global", month: ay(2, 40) }));
  const z = x.aktif(); assert.equal(z.length, 1);
  assert.ok(z[0].ms >= 3 * 36e5 + 1000 && z[0].ms <= 3 * 36e5 + 15000, "reset_at + 1–15 sn: " + z[0].ms);
  x.k.now += 3 * 36e5 + 5000; x.calistir(z[0]);
  assert.equal(x.k.fetch.length, 2, "tek istek");
  await ac(x, proQ({ left: 38, scope: "plan", reset_at: new Date(T0 + 27 * 36e5).toISOString(), month: ay(2, 40) }));
  assert.ok(x.yazi().startsWith("Bu ay 38/40 kaldı"), x.yazi());
  /* hak geldi: günlük an gerekmez; ay başı (16,5 gün) zamanlayıcısı kurulur */
  const y = x.aktif(); assert.equal(y.length, 1); assert.equal(Math.round((x.k.now + y[0].ms - 8000) / 6e4) * 6e4 >= Date.UTC(2026, 11, 31, 21, 0), true);
});

test("2e) HC: sunucu aynı reset_at'ı dönerse (saat farkı) aynı an yeniden kurulmaz; an geçmişse ya da ~23 günden (2e9 ms) uzaksa kurulmaz", async () => {
  const x = hcKur(); const q = proQ({ left: 0, scope: "user", month: ay(2, 40) }); await ac(x, q);
  x.k.now += 3 * 36e5 + 2000; x.calistir(x.aktif()[0]); await ac(x, q);
  assert.equal(x.aktif().filter((z) => z.ms < 20000).length, 0, "aynı an için döngü yok");
  const g = hcKur(); await ac(g, proQ({ left: 0, scope: "user", reset_at: new Date(T0 - 6e4).toISOString(), month: ay(2, 40) }));
  assert.equal(g.aktif().filter((z) => z.ms < 4 * 36e5).length, 0, "geçmiş an");
  const u = hcKur({ now: Date.UTC(2026, 11, 1, 9, 0) }); await ac(u, proQ({ reset_at: new Date(Date.UTC(2026, 11, 1, 21, 0)).toISOString() }));
  assert.equal(u.aktif().length, 0, "bol hak, ay başı 30 gün uzakta: zamanlayıcı yok");
});

test("2e2) HC (inceleme): günlük hak bugün hiç kullanılmamışsa (kalan = cap) gece yarısı anı kurulmaz; kullanılmışsa kurulur", async () => {
  const x = hcKur(); await ac(x, proQ({ left: 20, cap: 20, month: ay(10, 100) }));
  assert.equal(x.aktif().filter((z) => z.ms < 4 * 36e5).length, 0, "kalan = cap: gece yarısı boşa /gen/quota yok");
  assert.equal(x.aktif().length, 1, "ay başı anı kalır");
  const y = hcKur(); await ac(y, proQ({ left: 19, cap: 20, month: ay(10, 100) }));
  const z = y.aktif().filter((q) => q.ms < 4 * 36e5); assert.equal(z.length, 1); assert.ok(z[0].ms >= 3 * 36e5 + 1000, String(z[0].ms));
});

test("2f) HC: ay başı (1'i 00:00 İstanbul) tek tazeleme; deneme ve yöneticide aylık an yok", async () => {
  const son = Date.UTC(2026, 11, 31, 20, 59, 50); /* 31 Aralık 23:59:50 İstanbul */
  const x = hcKur({ now: son }); await ac(x, proQ({ left: 0, scope: "plan", reset_at: new Date(Date.UTC(2026, 11, 31, 21, 0)).toISOString(), month: ay(40, 40) }));
  const z = x.aktif().length ? x.aktif() : x.k.zaman.filter((q) => !q.iptal && q.ms <= 26000);
  assert.equal(z.length, 1); assert.ok(z[0].ms >= 11000 && z[0].ms <= 25000, String(z[0].ms));
  x.k.now = Date.UTC(2026, 11, 31, 21, 0, 5); x.calistir(z[0]); assert.equal(x.k.fetch.length, 2);
  await ac(x, proQ({ left: 40, month: ay(0, 40), reset_at: new Date(Date.UTC(2027, 0, 1, 21, 0)).toISOString() }));
  assert.ok(x.yazi().startsWith("Bu ay 40/40 kaldı"), x.yazi());
  const d = hcKur({ now: son }); await ac(d, { ok: true, plan: "demo", left: 3, cap: 40, scope: "plan", reset_at: new Date(Date.UTC(2026, 11, 31, 21, 0)).toISOString(), month: ay(1, 4, 0, 1), trial_ends_at: new Date(son + 5 * 864e5).toISOString() });
  assert.equal(d.k.zaman.filter((q) => !q.iptal && q.ms > 9000).length, 0, "deneme ayda yenilenmez");
  const y = hcKur({ now: son }); await ac(y, yonQ(1e6, "yonetici")); assert.equal(y.k.zaman.filter((q) => !q.iptal && q.ms > 9000).length, 0, "yönetici");
});

test("2g) HC: gizli sekmede an gelirse istek görünür olunca; uykudan dönüşte an geçmişse görünür olunca hemen", async () => {
  const x = hcKur(); await ac(x, proQ({ left: 0, scope: "global", month: ay(2, 40) }));
  x.k.gor = "hidden"; x.k.now += 4 * 36e5; x.calistir(x.aktif()[0]);
  assert.equal(x.k.fetch.length, 1, "gizliyken istek yok");
  x.gorun("visible"); assert.equal(x.k.fetch.length, 2);
  x.gorun("visible"); assert.equal(x.k.fetch.length, 2, "bir kez");
  const u = hcKur(); await ac(u, proQ({ left: 0, scope: "global", month: ay(2, 40) }));
  u.k.now += 9 * 36e5; u.gorun("visible"); assert.equal(u.k.fetch.length, 2, "zamanlayıcı gecikti: görünür olunca");
});

test("2h) HC (Stüdyo): zamanlayıcı kabuğun çiziminden kurulur, tetiklenince smcKabukHak (quotaSor) — HC kendi isteğini atmaz", () => {
  let n = 0; const x = hcKur({ kabuk: true, kabukHak: () => { n++; return null; } });
  x.H.yaz({ sc: "user", left: 0, cap: 40, plan: "pro", reset: new Date(T0 + 2 * 36e5).toISOString(), tur: "linkedin_blog", ay: ay(10, 40), dv: { user: { b: "x" } } });
  assert.equal(x.yazi(), "Bugünlük kapalı");
  const z = x.aktif(); assert.equal(z.length, 1); x.k.now += 2 * 36e5 + 2000; x.calistir(z[0]);
  assert.equal(n, 1); assert.equal(x.k.fetch.length, 0);
  /* aynı durum yeniden çizilince (her görünüm değişimi) tek zamanlayıcı */
  const y = hcKur({ kabuk: true, kabukHak: () => null }), st = { sc: "user", left: 0, cap: 40, plan: "pro", reset: new Date(T0 + 2 * 36e5).toISOString(), tur: "linkedin_blog", ay: ay(10, 40), dv: { user: { b: "x" } } };
  y.H.yaz({ ...st }); y.H.yaz({ ...st }); y.H.yaz({ ...st }); assert.equal(y.aktif().length, 1);
});

test("2i) HC (VE-9): örnek kip yalnız yerel alan adında (#ornek; #oturum yalnız üst çubuklu sayfada); canlıda #ornek istek atar; api-base yoksa hap görünmez, istek yok", async () => {
  let x = hcKur({ hash: "#ornek" }); assert.equal(x.k.fetch.length, 1, "canlı alan adında #ornek örnek kip açmaz");
  x = hcKur({ host: "localhost", hash: "#oturum", ust: true }); assert.equal(x.k.fetch.length, 0); assert.ok(x.yazi().startsWith("Bu ay 7/8 kaldı"), x.yazi());
  x = hcKur({ host: "localhost", hash: "#oturum" }); assert.equal(x.k.fetch.length, 1, "inceleme: menülü hesap sayfasında #oturum örnek değil (smc-hesap.js gibi)");
  x = hcKur({ host: "localhost", hash: "#ornek" }); assert.equal(x.k.fetch.length, 0); assert.equal(x.aktif().length, 0, "örnek kipte zamanlayıcı yok");
  x = hcKur({ api: "" }); assert.equal(x.k.fetch.length, 0); assert.equal(x.o["hak-k"].getAttribute("data-hak-yok"), ""); assert.equal(x.o["hak-k"].hidden, false, "kaux3: yer tutar");
  assert.equal(await x.H.tazele(), null); assert.equal(x.k.fetch.length, 0, "tazele de istek atmaz");
  assert.equal(x.H.hazir, true, "bekleyen sayfa betikleri boş yanıtla çağrılır");
});

test("2j) HC: her bitir 'smc:hak' olayı atar (Genel bakış şeridi yeniden hesaplanır)", async () => {
  const x = hcKur(); await ac(x, proQ());
  assert.ok(x.k.olay.includes("smc:hak"));
  const n = x.k.olay.filter((t) => t === "smc:hak").length; x.H.tazele(); await ac(x, proQ({ left: 10 }));
  assert.equal(x.k.olay.filter((t) => t === "smc:hak").length, n + 1);
});

/* ---------- 3) smc-hesap.js ---------- */
const GB = kes(J, "function gbHakBaslik(r){", "\n  return null}");
function gbKur({ veri = "0", ust = "Bugünlük kapalı", dil = "tr" } = {}) {
  const hak = { getAttribute: () => veri }, yazi = { firstChild: { nodeType: 3, nodeValue: ust } };
  const ctx = { $: (s) => (s === "#hak" ? hak : s === "#hak-yazi" ? yazi : null), t: (s) => (dil === "en" && s === "Planları gör" ? "See plans" : s), dil, ORNEK: false, MOCKHOST: false,
    GB_ADIM: { h: 1, r: null, b: 0, t: 0 }, bagP: [], bag: {}, liste: [], yol: (k) => "/" + k };
  vm.runInNewContext(GB + "\nthis.sec=gbAdimSec;", ctx);
  return (r) => { ctx.GB_ADIM.r = r; return ctx.sec(); };
}
test("3a) J (VE-3): şerit bugünlük kapalıyken hap metnini eylemsiz gösterir; aylık hak bittiyse 'Planları gör' kalır; yönetici de eylemsiz", () => {
  let sec = gbKur();
  assert.deepEqual(JSON.parse(JSON.stringify(sec(proQ({ left: 0, scope: "global", month: ay(2, 40) })))), { tur: "hak", baslik: "Bugünlük kapalı" });
  assert.deepEqual(JSON.parse(JSON.stringify(sec(yonQ(0, "global")))), { tur: "hak", baslik: "Bugünlük kapalı" });
  sec = gbKur({ ust: "Closed for today", dil: "en" }); assert.equal(sec(proQ({ left: 0, scope: "user", month: ay(2, 40) })).baslik, "Closed for today");
  sec = gbKur({ ust: "Bu ay 0/40 kaldı" });
  const a = sec(proQ({ left: 0, scope: "user", month: ay(40, 40) })); assert.equal(a.eylem, "Planları gör"); assert.equal(a.baslik, "Bu ay doldu");
  sec = gbKur({ veri: "2", ust: "Bu ay 36/40 kaldı" }); assert.equal(sec(proQ()), null, "hak varken şerit yok");
});

test("3b) J: eylemsiz şerit düğme taşımaz, 'Yeni içerik oluştur' amber değil (Başlarken adımı amber kalabilir); eylemli şeritte eski davranış", () => {
  const ciz = kes(J, "function gbAdimCiz(a){", "if(od)l.focus()}");
  assert.ok(ciz.includes("GB_SERIT=!!(a&&a.eylem);GB_KAPALI=!!(a&&!a.eylem);gbBirincil();"));
  assert.ok(ciz.includes("if(!a.eylem){if(od&&y)y.focus();return}"));
  const bir = kes(J, "function gbBirincil(){", "y.removeAttribute('data-birincil')}}");
  assert.ok(bir.includes("ana=!GB_SERIT&&!GB_KAPALI&&!a&&!bek"));
  assert.ok(bir.includes("a.classList.toggle('btn-ana',!GB_SERIT)"), "Başlarken adımı yalnız eylemli şeritte iner");
  assert.ok(J.includes("try{document.addEventListener('smc:hak',function(){var g=GB_ADIM,H=window.smcHak;if(!g.h||!H||!H.son||g.r===H.son)return;g.r=H.son;gbAdim()})}catch(e){}"));
});

test("3c) J: smcOturumTazele sürerken ikinci çağrı istek atmaz; Ayarlar doğrulama tazelemesi (hsux7) o sürerken istek atmaz", async () => {
  const OT = kes(J, "window.smcOturumTazele=function T(){", "\n};");
  let n = 0, coz; const window = {};
  vm.runInNewContext(OT, { window, d: { body: {} }, location: {}, ORNEK: false, KORUMALI: true, KULLANICI: { id: 7 }, SAHIP_ID: "7",
    yokla: () => { n++; return new Promise((r) => { coz = r; }); }, oturumKur: () => {}, oturumBitti: () => {} });
  window.smcOturumTazele(); window.smcOturumTazele(); assert.equal(n, 1); assert.equal(window.smcOturumTazele.sur, true);
  coz({ d: "oturum", user: { id: 7 } }); await bekle(); assert.equal(window.smcOturumTazele.sur, false);
  window.smcOturumTazele(); assert.equal(n, 2);
  assert.ok(J.includes("var ot=window.smcOturumTazele;if(d.visibilityState!=='visible'||sur||ot&&ot.sur||"));
});

test("3d) J + UH (inceleme): Ayarlar'da gerçek dinleyici sırası (önce smc-hesap, sonra ust-hesap) — 61 sn dönüşte tek /auth/me; 59 sn'de hsux7 tek /auth/me", async () => {
  const AYAR = kes(J, "function ayarTazeleKur(){", "ayarDogrula()})}}") + "\n" + kes(J, "function dogrulaIz(u){", ".join('\\n')}");
  assert.ok(J.includes("d.addEventListener('visibilitychange',function(){if(d.visibilityState==='visible')setTimeout(ayarTazeleBak,0)});"));
  const OT = kes(J, "window.smcOturumTazele=function T(){", "\n};");
  const kur = () => {
    let now = 1_000_000; const k = { me: 0, tazele: 0, gor: "visible", vis: [] }, coz = [];
    const d = { body: {}, get visibilityState() { return k.gor; }, addEventListener: (t, f) => { if (t === "visibilitychange") k.vis.push(f); } };
    const u = { id: 7, email: "a@b.co", email_verified: false };
    const window = { smcUye: { id: 7 }, smcHak: { tazele: () => { k.tazele++; return Promise.resolve(null); } }, addEventListener: () => {} };
    const me = () => { k.me++; return new Promise((r) => coz.push(r)); };
    /* yükleme sırası: smc-hesap.js (smcOturumTazele tanımı + ayarSekmeKur → ayarTazeleKur), sonra ust-hesap.js */
    vm.runInNewContext(OT + "\n" + AYAR + "\nayarTazeleKur();", { window, d, location: {}, setTimeout, ORNEK: false, KORUMALI: true, KULLANICI: u, SAHIP_ID: "7",
      yokla: () => me().then(() => ({ d: "oturum", user: u })), oturumKur: () => {}, oturumBitti: () => {}, $: () => null, $$: () => [], istek: me, ayarDogrula: () => {} });
    vm.runInNewContext(DONUS, { window, d, location: { reload: () => {} }, ORNEK: false, API: "https://api", ust: null, SAHIP: "smc-yerel-sahip", BILINEN: null,
      tokenAl: () => "T", depo: () => ({ getItem: () => "7" }), istek: me, meIsle: () => {}, durum: () => {}, Date: { now: () => now } });
    const olay = (v) => { k.gor = v; k.vis.forEach((f) => f()); };
    return { k, olay, ileri: (sn) => { now += sn * 1000; } };
  };
  const bekleT = () => new Promise((r) => setTimeout(r, 5));
  let x = kur(); assert.equal(x.k.vis.length, 2);
  x.olay("hidden"); x.ileri(61); x.olay("visible"); await bekleT();
  assert.deepEqual([x.k.me, x.k.tazele], [1, 1], "61 sn: smcOturumTazele'nin tek /auth/me'si + tek hap tazelemesi");
  x = kur(); x.olay("hidden"); x.ileri(59); x.olay("visible"); await bekleT();
  assert.deepEqual([x.k.me, x.k.tazele], [1, 0], "59 sn: yalnız hsux7 doğrulama tazelemesi");
});

/* ---------- 4) harcama sonrası tek tazeleme ---------- */
test("4a) CM (VE-2): elle yazı 200 sonrası tek smcHak.tazele; yerel sayaç kalır; hata dallarında yok", () => {
  const f = kes(CM, "function simdiYaz(s,b){", "\n  });\n}");
  const ok = kes(f, "if(j._s===200&&j.post){", "yoklaBastan();return}");
  assert.equal((f.match(/\.tazele\(\)/g) || []).length, 1); assert.ok(ok.includes("var HK=window.smcHak;if(HK&&typeof HK.tazele==='function')HK.tazele();"));
  assert.ok(ok.includes("q0.lb_used+=1}"), "CM:1569 yerel sayaç kalır");
});

test("4b) Editör AI paneli: 'tamam' yanıtında (kredi düştü) ve gidip eski/iptal kalan yanıtta (inceleme) tek smcHak.tazele; hata yolunda yok (krediYenile aynen)", () => {
  const f = kes(EAP, "  function bitir(kip,r,L,hataKutusu){", "\n  function hataGoster(");
  const tamam = kes(f, "if(r.durum==='tamam'){", "ciz();\n      return;\n    }");
  assert.equal((f.match(/\.tazele\(\)/g) || []).length, 1); assert.ok(f.includes("var HK=kok&&kok.smcHak,hakTaze=function(){if(HK&&typeof HK.tazele==='function')HK.tazele()};"));
  assert.equal((f.match(/hakTaze\(\)/g) || []).length, 2, "tamam + eski/iptal");
  assert.ok(tamam.includes("hakTaze();"));
  assert.ok(f.includes("if(r.gitti&&(r.durum==='eski'||r.durum==='iptal')){if(typeof o.krediYenile==='function')o.krediYenile(null);hakTaze()}"));
  assert.ok(!/\bfetch\s*\(/.test(EAP), "panel kendi isteğini atmaz");
});

test("4c) AI Video: plan sonu (ac), yaratıcı sahne hazırlığı durunca (dur) ve plan alındıktan sonraki istemci hata yolları (inceleme) tek smcHak.tazele; revize ve istem yok", () => {
  /* tanım gönderim işleyicisinin gövdesinde (try ve catch ikisi de görür; 'use strict' blok kapsamı) */
  assert.ok(AV.includes("*/function hakTaze(){var H=w.smcHak;if(H&&typeof H.tazele==='function')H.tazele()}var v=o.oku();"));
  assert.ok(AV.includes("if(!r.ok){bitir();hakTaze();yaz('not not-hata',hataYazi({kod:'invalid_output'}));not.focus();return}"), "geçersiz film");
  assert.ok(AV.includes("}catch(_){bitir();hakTaze();yaz('not not-hata',hataYazi({kod:'invalid_output'}));not.focus()}}"), "işleyici istisnası");
  assert.ok(AV.includes("function ac(ozelNot){bitir();hakTaze();duyur("));
  assert.ok(AV.includes("var dur=function(e){bitir();yaz(") && AV.includes("if(e)not.focus();hakTaze()};"), "dur sonunda (metin özeti değişmez)");
  assert.equal((AV.match(/hakTaze\(\)/g) || []).length, 5, "tanım + ac + dur + geçersiz film + istisna");
  assert.ok(!kes(AV, "function revize(dizin,talimat,tetik){", "\n  }").includes("hakTaze"));
});

/* ---------- 5) metin ---------- */
const HAK_ODEME_YASAL = /hak|kald|plan|ödem|öde|fiyat|abonel|fatura|iade|yasal|gizlilik|koşul|sözleşme|kvkk|çerez|credit|quota|payment|pay |price|pricing|billing|subscri|invoice|refund|legal|privacy|terms|cookie|remaining|left/i;
const metinOzet = (src) => { const out = []; for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g)) { const t = m[0], i = t.slice(1, -1); if (/ |[^\x00-\x7f]/.test(i) && HAK_ODEME_YASAL.test(i)) out.push(t); } return createHash("sha256").update(out.join("\n")).digest("hex").slice(0, 16); };
test("5a) Hak/ödeme/yasal dizeleri değişmedi (taban 1fd2beaf ile aynı özet): UH, HC, K, J, CM, editor-ai-panel, aivideo", () => {
  /* kv2ux9: üretim hatası gövdesi geldi ("Yapay zekâ yanıt vermedi…"). Süzgeç "Yapay " içindeki "pay " parçasını yakaladığı için özet değişti;
     hak, ödeme ve yasal cümleler bayt bayt aynı (eklenen tek dize bu, silinen yok). */
  // dalga1d: studyo-kabuk.js özeti yalnız "…tekrar deneyebilirsin." → "…yeniden deneyebilirsin." için yenilendi; hak, ödeme ve yasal cümleler bayt bayt aynı
  // dalga3e: editor-ai-panel.js özeti yalnız gorsel_uyari EN metnindeki "colours" → "colors" için yenilendi; TR ve kredi cümlesi aynı
  // dalga3f: özet yalnız düğme sözü "Tekrar dene · 1 hak" → "Yeniden dene · 1 hak" (ve aria adı) için yenilendi; hak sayısı ve öteki hak, ödeme, yasal cümleler bayt bayt aynı
  /* tas2-otoblog: cms.js özeti yalnız iki YENİ sahne cümlesi ("Yazının metni şu an açılamadı. Gönderim planı değişmedi.", "Zamanı hesaplanıyor";
     süzgeç "plan" ve "hesaplanıyor"u yakalar) için yenilendi; tabandaki hak, ödeme ve yasal dizelerin hepsi aynen duruyor */
  const BEK = { "ust-hesap.js": ["9a8ed0b4defd24f7", UH], "hak-cip.js": ["b6a6bf427bb94ec6", HC], "studyo-kabuk.js": ["8860e213cbbf33c7", K], "smc-hesap.js": ["878965080635a8b5", J],
    "cms.js": ["32e064b581e768ec", CM], "editor-ai-panel.js": ["17aee05a3d130663", EAP], "aivideo.js": ["72eb1088049210cc", AV] };
  for (const [ad, [oz, src]] of Object.entries(BEK)) assert.equal(metinOzet(src), oz, ad);
});

test("5b) YEDEK 'Bugünlük kapalı' balonları studyo-kabuk.js DUVAR.global.b / DUVAR.user.b ile birebir; hap metni HC'de tek yerde", () => {
  for (const sc of ["global", "user"]) {
    const kb = K.match(new RegExp(`  ${sc}:\\{h:T\\('[^']*','[^']*'\\),b:(T\\('[^']*','[^']*'\\))`))[1];
    assert.ok(HC.includes(`  ${sc}:{b:${kb}}`), sc);
  }
  assert.equal((HC.match(/T\('Bugünlük kapalı','Closed for today'\)/g) || []).length, 1);
});

/* ---------- 6) ?v ---------- */
test("6) ?v: hak-cip.js f35 (41), ust-hesap.js f43 (43), smc-hesap.js f109 (33), cms.js f40 (2), editor-ai-panel.js f12 (2), aivideo.js f90 (2); eski yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const V = { "hak-cip.js": ["f47", 43], "ust-hesap.js": ["f59", 45], "smc-hesap.js": ["f122", 35], "cms.js": ["f47", 2], "editor-ai-panel.js": ["f14", 2], "aivideo.js": ["f102", 2] };
  for (const [f, [v, n]] of Object.entries(V)) {
    const re = new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g");
    let say = 0;
    for (const p of html) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + f); say++; }
    assert.equal(say, n, f);
  }
  assert.ok(EAP.startsWith("/* editor-ai-panel.js?v=f14 "));
});
