// node --test src/smc-kabuk-kaux2.test.mjs — kaux2 (kaux/YOL.md '### kaux2'; GÜV-1, YENİ-1, VE-1, VE-2 API, VE-8). Ağ yok, sahte DOM.
// 1) ust-hesap.js tek pageshow dinleyicisi (donusBak): e.persisted değilse hiçbir şey; belirteç yoksa (sayfa belirteçle açılmış ya da kimlik
//    biliniyorsa) gövde gizlenir + location.reload(); sahip etiketi (smc-yerel-sahip) bellekteki kimlikten (Stüdyo BILINEN, hesap sayfası
//    smcUye.id) farklıysa ya da kimlik bilinmiyorsa yine reload; aynıysa Stüdyo/Planlar'da bir /auth/me (donusMe → meIsle), hesap
//    sayfalarında smcOturumTazele, ikisinde de smcHak.tazele(). Dönüşte sunucu başka kimlik verirse reload. Misafir sayfa olduğu gibi kalır.
//    İnceleme #3: belirteç yüklemedeki ile aynıysa (aynı oturum) sahip karşılaştırması yapılmaz, yalnız tazelenir; dönüşte sahipBak yok.
// 2) smc-hesap.js smcOturumTazele: yalnız oturumlu sayfada bir yokla(); aynı kimlik → oturumKur, başka kimlik → reload, 401 → oturumBitti,
//    kapalı/hata → ekran aynı.
// 3) hak-cip.js smcHak.tazele(): kabuksuz sayfada tek /gen/quota (belirteç çağrı anında okunur), bitir yoluyla çizilir (hap + menü bayrakları);
//    istek sürerken ikinci çağrı aynı sözü alır; açılışta sormayan sayfada istek yok; Stüdyo'da window.smcKabukHak'a gider.
// 4) studyo-kabuk.js smcKabukHak: formlu sayfada quotaSor(false,true) (sürerken aynı söz), formsuzda hakHafif(true) (sürerken aynı söz).
//    İnceleme #1: dönüşte hak bittiyse duvar açılıştaki gibi (odaksız); #2: tazeleme hatasında bilinen son değer kalır (K ve HC).
// 5) Çıkış location.replace (UH #cikis/[data-cikis], J #cikis ve "tüm cihazlar"); assign kalmadı.
// 6) VE-8: smc-avpt iki YEREL_TAM listesinde (yerel-temizlik.test vm'de siler).
// 7) Metin: dört dosyada hak/ödeme/yasal dizelerinin (anahtar sözcüklü) özeti tabanla (origin/main b233b7e3) aynı.
// 8) ?v: ust-hesap.js f39 (43 HTML), hak-cip.js f31 (41), studyo-kabuk.js f64 (20), smc-hesap.js f105 (33); eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const UH = oku("assets/ust-hesap.js"), HC = oku("assets/hak-cip.js"), K = oku("assets/studyo-kabuk.js"), J = oku("assets/smc-hesap.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };
const bekle = () => new Promise((r) => setTimeout(r, 0));

/* ---------- 1) ust-hesap.js donusBak ---------- */
const DONUS = kes(UH, "var YUK_TOK=tokenAl();", "window.addEventListener('pageshow',donusBak);");
function uhKur({ tok = "T", yukTok = tok, sahip = "7", bilinen = "7", uye = null, ust = true, ornek = false, me = { _s: 200, user: { id: 7 } } } = {}) {
  const k = { reload: 0, me: 0, meIsle: [], durum: [], tazele: 0, oturum: 0, dinleyici: null, body: { hidden: false } };
  let simdi = yukTok;
  const window = {
    smcUye: uye, smcHak: { tazele: () => { k.tazele++; return Promise.resolve(null); } },
    smcOturumTazele: () => { k.oturum++; }, addEventListener: (t, f) => { if (t === "pageshow") k.dinleyici = f; },
  };
  const ctx = {
    window, d: { body: k.body }, location: { reload: () => { k.reload++; } }, ORNEK: ornek, API: "https://api", ust: ust ? {} : null,
    SAHIP: "smc-yerel-sahip", BILINEN: bilinen,
    tokenAl: () => simdi, depo: () => ({ getItem: (a) => (a === "smc-yerel-sahip" ? sahip : null) }),
    istek: (y) => { k.me++; assert.equal(y, "/auth/me"); return Promise.resolve(me); }, meIsle: (j) => { k.meIsle.push(j); },
    durum: (d, u) => { k.durum.push([d, u]); },
  };
  vm.runInNewContext(DONUS, ctx);
  simdi = tok;
  return { k, olay: (persisted) => k.dinleyici({ persisted }) };
}

test("1a) UH: pageshow dinleyicisi tek, UH'de; kabukta başka pageshow yok (HC, K, J)", () => {
  assert.equal((UH.match(/addEventListener\('pageshow'/g) || []).length, 1);
  for (const [ad, src] of [["hak-cip.js", HC], ["studyo-kabuk.js", K], ["smc-hesap.js", J]]) assert.ok(!src.includes("pageshow',"), ad);
  const { k, olay } = uhKur({ tok: null });
  assert.equal(typeof k.dinleyici, "function");
  olay(false); assert.deepEqual([k.reload, k.me, k.tazele, k.oturum], [0, 0, 0, 0], "bfcache dışı gösterim (ilk yükleme) dokunulmaz");
});

test("1b) UH: çıkıştan sonra geri (belirteç yok) → gövde gizli + reload; istek yok", () => {
  const { k, olay } = uhKur({ tok: null, yukTok: "T" });
  olay(true);
  assert.deepEqual([k.reload, k.body.hidden, k.me, k.tazele, k.oturum], [1, true, 0, 0, 0]);
  /* belirteçsiz açılmış ama kimliği bilinen sayfa (ör. 401 sonrası) da yenilenir */
  const b = uhKur({ tok: null, yukTok: null, bilinen: "7" }); b.olay(true); assert.equal(b.k.reload, 1);
});

test("1c) UH: misafir açılmış, hâlâ belirteçsiz sayfa (Planlar) olduğu gibi kalır", () => {
  const { k, olay } = uhKur({ tok: null, yukTok: null, bilinen: null, sahip: null });
  olay(true);
  assert.deepEqual([k.reload, k.body.hidden, k.me, k.tazele], [0, false, 0, 0]);
});

test("1d) UH (YENİ-1): A çıkar, B girer, geri → sahip etiketi (B) bellekteki kimlikten (A) farklı → reload, istek yok", () => {
  const { k, olay } = uhKur({ tok: "B-tok", yukTok: "A-tok", sahip: "8", bilinen: "7" });
  olay(true);
  assert.deepEqual([k.reload, k.body.hidden, k.me, k.tazele, k.oturum], [1, true, 0, 0, 0]);
  /* hesap sayfası: kimlik smcUye.id'den (smc-hesap.js SAHIP_ID ile aynı kullanıcı) */
  const h = uhKur({ yukTok: "A-tok", ust: false, bilinen: null, uye: { id: 7 }, sahip: "8" }); h.olay(true);
  assert.deepEqual([h.k.reload, h.k.oturum, h.k.tazele], [1, 0, 0]);
  /* etiket silinmiş (başka sekmede çıkış + misafir) */
  const s = uhKur({ yukTok: "A-tok", sahip: null }); s.olay(true); assert.equal(s.k.reload, 1);
});

test("1d2) UH (inceleme #3): belirteç yüklemedekiyle aynı (sekmeye özel oturum), başka sekmede B girişi etiketi değiştirmiş → reload yok, tazele; sahipBak yok", async () => {
  const { k, olay } = uhKur({ tok: "A-tok", yukTok: "A-tok", sahip: "8", bilinen: "7", me: { _s: 200, user: { id: 7, name: "Deniz" } } });
  olay(true); await bekle();
  assert.deepEqual([k.reload, k.body.hidden, k.me, k.tazele, k.meIsle.length], [0, false, 1, 1, 0]);
  assert.deepEqual(k.durum, [["uye", { id: 7, name: "Deniz" }]], "yalnız durum çizilir; sahipBak (yerel kayıt silme) çağrılmaz");
  assert.ok(!kes(UH, "function donusMe(j){", "}meIsle(j)}").includes("sahipBak"));
  /* aynı belirteçle sunucu yine de başka kimlik verirse reload (YENİ-1) */
  const b = uhKur({ tok: "A-tok", yukTok: "A-tok", sahip: "8", bilinen: "7", me: { _s: 200, user: { id: 8 } } }); b.olay(true); await bekle();
  assert.deepEqual([b.k.reload, b.k.body.hidden], [1, true]);
  /* hesap sayfası: aynı belirteç → smcOturumTazele (sunucu kimliğini SAHIP_ID ile karşılaştırır) */
  const h = uhKur({ yukTok: "T", tok: "T", ust: false, bilinen: null, uye: { id: 7 }, sahip: "8" }); h.olay(true);
  assert.deepEqual([h.k.reload, h.k.oturum, h.k.tazele], [0, 1, 1]);
});

test("1e) UH: belirteç değişmiş ve kimlik bilinmiyor (yanıt gelmemiş sayfa) → karşılaştırılamaz, reload; belirteç aynıysa tazele", async () => {
  const { k, olay } = uhKur({ yukTok: "A-tok", bilinen: null, uye: null, sahip: "7" });
  olay(true);
  assert.deepEqual([k.reload, k.me, k.tazele], [1, 0, 0]);
  const b = uhKur({ yukTok: "A-tok", bilinen: null, uye: null, sahip: null }); b.olay(true); assert.equal(b.k.reload, 1);
  /* aynı belirteç, kimlik bilinmiyor: açılıştaki eşleme (meIsle, sahipBak dahil) */
  const c = uhKur({ bilinen: null, uye: null, sahip: null }); c.olay(true); await bekle();
  assert.deepEqual([c.k.reload, c.k.me, c.k.tazele, c.k.meIsle.length], [0, 1, 1, 1]);
});

test("1f) UH: aynı kullanıcı, Stüdyo/Planlar → bir /auth/me (donusMe → durum) + bir smcHak.tazele; reload yok", async () => {
  const { k, olay } = uhKur({ me: { _s: 200, user: { id: 7, name: "Deniz" } } });
  olay(true); await bekle();
  assert.deepEqual([k.reload, k.me, k.tazele, k.oturum], [0, 1, 1, 0]);
  assert.equal(k.meIsle.length, 0); assert.equal(k.durum.length, 1); assert.equal(k.durum[0][1].name, "Deniz");
  /* belirteç değişmiş ama sahip etiketi bu sayfanın kimliği (aynı kullanıcı yeniden girmiş): karşılaştırma geçer, tazele */
  const y = uhKur({ tok: "T2", yukTok: "T1" }); y.olay(true); await bekle(); assert.deepEqual([y.k.reload, y.k.me, y.k.tazele], [0, 1, 1]);
  /* 401 ve hata yanıtı da açılıştaki eşlemeye (meIsle) gider */
  for (const me of [{ _s: 401 }, { _s: 0 }, { _s: 503, error: "not_ready" }]) { const x = uhKur({ me }); x.olay(true); await bekle(); assert.deepEqual([x.k.reload, x.k.meIsle.length], [0, 1], JSON.stringify(me)); }
});

test("1g) UH: dönüşte sunucu başka kimlik verirse (belirteç başka hesabın) reload, meIsle çizmez", async () => {
  const { k, olay } = uhKur({ me: { _s: 200, user: { id: 8, name: "Başka" } } });
  olay(true); await bekle();
  assert.deepEqual([k.reload, k.body.hidden, k.meIsle.length], [1, true, 0]);
});

test("1h) UH: aynı kullanıcı, hesap sayfası → smcOturumTazele + smcHak.tazele; UH /auth/me istemez", () => {
  const { k, olay } = uhKur({ ust: false, bilinen: null, uye: { id: 7 }, sahip: "7" });
  olay(true);
  assert.deepEqual([k.reload, k.me, k.oturum, k.tazele], [0, 0, 1, 1]);
});

test("1i) UH: yerel örnek kipinde (#oturum) dinleyici bir şey yapmaz", () => {
  const { k, olay } = uhKur({ ornek: true, tok: null });
  olay(true); assert.deepEqual([k.reload, k.me, k.tazele], [0, 0, 0]);
});

test("1j) UH: açılış /auth/me eşlemesi değişmedi (meIsle), soğuk açılışta istek sayısı aynı", () => {
  /* kaux8: açılış isteği giris-kapisi.js'in erken sözünü alabilir (onAl); eşleme yine meIsle */
  assert.ok(UH.includes("  istek('/auth/me',undefined,onAl('me',tokenAl())).then(meIsle);\n}"));
  assert.ok(UH.includes("function meIsle(j){\n  if(j._s===200&&j.user&&typeof j.user==='object'){sahipBak(j.user);durum('uye',j.user);return}"));
  assert.ok(UH.includes("function donusMe(j){if(j._s===200&&j.user&&typeof j.user==='object'&&BILINEN){if(String(j.user.id)!==BILINEN){yenidenYukle();return}durum('uye',j.user);return}meIsle(j)}"));
  /* /auth/me: açılış (studyoBasla), misafir üyelik yoklaması, bfcache dönüşü */
  assert.equal((UH.match(/istek\('\/auth\/me'[,)]/g) || []).length, 3);
  assert.equal((UH.match(/\.then\(donusMe\)/g) || []).length, 1);
});

/* ---------- 2) smc-hesap.js smcOturumTazele ---------- */
const OT = kes(J, "window.smcOturumTazele=function T(){", "\n};");
function jKur({ ornek = false, korumali = true, kullanici = { id: 7 }, sahip = "7", r = { d: "oturum", user: { id: 7, name: "Deniz" } } } = {}) {
  const k = { yokla: 0, kur: [], bitti: 0, reload: 0, body: { hidden: false } };
  const window = {};
  vm.runInNewContext(OT, {
    window, d: { body: k.body }, location: { reload: () => { k.reload++; } }, ORNEK: ornek, KORUMALI: korumali, KULLANICI: kullanici, SAHIP_ID: sahip,
    yokla: () => { k.yokla++; return Promise.resolve(r); }, oturumKur: (u) => { k.kur.push(u); }, oturumBitti: () => { k.bitti++; },
  });
  return { k, f: window.smcOturumTazele };
}

test("2a) J smcOturumTazele: aynı kimlik → bir yokla + oturumKur (ad, menü, plan satırı yeniden çizilir)", async () => {
  const { k, f } = jKur(); f(); await bekle();
  assert.deepEqual([k.yokla, k.kur.length, k.bitti, k.reload], [1, 1, 0, 0]); assert.equal(k.kur[0].name, "Deniz");
});

test("2b) J smcOturumTazele: başka kimlik → gövde gizli + reload; 401 → oturumBitti; kapalı/hata → ekran aynı", async () => {
  let x = jKur({ r: { d: "oturum", user: { id: 8 } } }); x.f(); await bekle();
  assert.deepEqual([x.k.reload, x.k.body.hidden, x.k.kur.length], [1, true, 0]);
  x = jKur({ r: { d: "acik" } }); x.f(); await bekle(); assert.deepEqual([x.k.bitti, x.k.kur.length, x.k.reload], [1, 0, 0]);
  for (const r of [{ d: "kapali" }, { d: "hata", kod: "network" }]) { x = jKur({ r }); x.f(); await bekle(); assert.deepEqual([x.k.bitti, x.k.kur.length, x.k.reload], [0, 0, 0], r.d); }
});

test("2c) J smcOturumTazele: oturum kurulmamış sayfada (hata ekranı, ÖRNEK, korumasız) istek yok", () => {
  for (const o of [{ kullanici: null }, { sahip: null }, { ornek: true }, { korumali: false }]) { const { k, f } = jKur(o); f(); assert.equal(k.yokla, 0, JSON.stringify(o)); }
});

/* ---------- 3) hak-cip.js smcHak.tazele ---------- */
function oge(id) {
  return { id, hidden: false, children: [], attrs: {}, _text: "", className: "", classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle() {} },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; },
    addEventListener() {}, contains(x) { return x === this; }, querySelector() { return null; }, matches() { return false; },
    appendChild(c) { this.children.push(c); return c; }, insertBefore(c) { return this.appendChild(c); },
    get textContent() { return this._text + this.children.map((c) => (c.nodeType === 3 ? c.data : c.tagName === "BR" ? "\n" : c.textContent)).join(""); },
    set textContent(v) { this._text = String(v); this.children = []; } };
}
const proQ = (kalan) => ({ ok: true, plan: "pro", left: kalan, cap: 40, scope: "plan", month: { linkedin_blog: { used: 40 - kalan, limit: 40 }, video_gorsel: { used: 0, limit: 12 } }, aivideo: true, aivideo_posttan: true });
function hcKur({ kabuk = false, hap = true, kuyruk = null, kabukHak = null } = {}) {
  const o = { "hak-k": oge("hak-k"), hak: oge("hak"), "hak-yazi": oge("hak-yazi"), "hak-balon": oge("hak-balon") };
  const ss = new Map(), ls = new Map([["smc-oturum", "A".repeat(43)]]);
  const k = { fetch: [], coz: [] };
  const document = {
    documentElement: { lang: "tr" }, body: {}, activeElement: null,
    getElementById: (id) => (hap ? o[id] || null : null),
    querySelector: (s) => (s.includes("studyo-kabuk.js") ? (kabuk ? {} : null) : s.includes("api-base") ? { getAttribute: () => "https://api.example" } : null),
    querySelectorAll: () => [], createElement: (t) => Object.assign(oge(), { tagName: t.toUpperCase() }), createTextNode: (data) => ({ nodeType: 3, data }),
    addEventListener() {}, dispatchEvent() {},
  };
  const depo = (m) => ({ getItem: (a) => (m.has(a) ? m.get(a) : null), setItem: (a, v) => m.set(a, String(v)), removeItem: (a) => m.delete(a) });
  const window = { document, CustomEvent: class { constructor(t, x) { this.type = t; this.detail = x?.detail; } }, smcHakCb: kuyruk, smcKabukHak: kabukHak };
  const fetch = (url, init) => { k.fetch.push({ url, auth: init.headers.Authorization || "" }); return new Promise((ok) => { k.coz.push((g) => ok({ ok: true, json: () => Promise.resolve(g) })); }); };
  /* kaux4: hak-cip.js ay başı/reset_at zamanlayıcısı (günlerce) test sürecini açık tutmasın */
  const zaman = (f, ms) => { const t = setTimeout(f, ms); if (ms > 6e4) t.unref(); return t; };
  vm.runInNewContext(HC, { window, document, location: { hostname: "app.socialmediacorner.co", hash: "" }, sessionStorage: depo(ss), localStorage: depo(ls),
    setTimeout: zaman, clearTimeout, Date, Math, JSON, Promise, CustomEvent: window.CustomEvent, Intl, AbortController, fetch });
  return { H: window.smcHak, o, k, ss, ls, window };
}

test("3a) HC tazele (hesap sayfası): açılışta 1 istek; tazele +1, yanıt bitir yoluyla çizilir (hap 36 → 10, Videoya çevir bayrağı)", async () => {
  const { H, o, k, ss } = hcKur();
  assert.equal(k.fetch.length, 1, "soğuk açılış: tek /gen/quota");
  assert.equal(k.fetch[0].url, "https://api.example/gen/quota");
  k.coz[0](proQ(36)); await bekle(); await bekle();
  assert.ok(o["hak-yazi"].textContent.startsWith("Bu ay 36/40 kaldı"), o["hak-yazi"].textContent);
  const s = H.tazele();
  assert.equal(typeof s.then, "function");
  assert.equal(k.fetch.length, 2);
  k.coz[1](proQ(10)); const son = await s;
  assert.ok(o["hak-yazi"].textContent.startsWith("Bu ay 10/40 kaldı"), o["hak-yazi"].textContent);
  assert.equal(son.left, 10); assert.equal(H.son.left, 10); assert.equal(ss.get("smc-avpt"), "1");
});

test("3b) HC tazele: istek sürerken ikinci çağrı aynı sözü alır (yeni istek yok); bitince yeni çağrı yeni istek", async () => {
  const { H, k } = hcKur();
  k.coz[0](proQ(36)); await bekle(); await bekle();
  const a = H.tazele(), b = H.tazele();
  assert.equal(a, b); assert.equal(k.fetch.length, 2);
  k.coz[1](proQ(20)); await a;
  const c = H.tazele(); assert.equal(k.fetch.length, 3); k.coz[2](proQ(20)); await c;
});

test("3c) HC tazele: belirteç çağrı anında okunur (dönüşte güncel oturum); hata → bilinen son değer kalır (inceleme #2), söz düşmez", async () => {
  const { H, o, k, ls } = hcKur();
  assert.equal(k.fetch[0].auth, "Bearer " + "A".repeat(43));
  k.coz[0](proQ(36)); await bekle(); await bekle();
  ls.set("smc-oturum", "B".repeat(43));
  const s = H.tazele(); assert.equal(k.fetch[1].auth, "Bearer " + "B".repeat(43));
  k.coz[1]({ ok: false }); const son = await s;
  assert.equal(son.left, 36); assert.equal(H.son.left, 36);
  assert.ok(o["hak-yazi"].textContent.startsWith("Bu ay 36/40 kaldı"), "iskelete dönmez: " + o["hak-yazi"].textContent);
  /* açılışta da değer gelmemişse tazeleme hatası açılıştaki hata yolunu (bitir(null)) izler */
  const x = hcKur(); x.k.coz[0]({ ok: false }); await bekle(); await bekle(); assert.equal(x.H.son, null);
  const t = x.H.tazele(); x.k.coz[1]({ ok: false }); assert.equal(await t, null); assert.equal(x.H.hazir, true);
  assert.ok(!HC.includes("TNO"), "ölü sayaç kalmadı");
});

test("3d) HC tazele: açılışta sormayan sayfa (hap yok, bekleyen yok) tazelede de istek atmaz", async () => {
  const { H, k } = hcKur({ hap: false });
  assert.equal(k.fetch.length, 0);
  assert.equal(await H.tazele(), null); assert.equal(k.fetch.length, 0);
});

test("3e) HC tazele (Stüdyo): kendi isteği yok, window.smcKabukHak'a gider; sürerken aynı söz", async () => {
  let n = 0, coz; const kabukHak = () => { n++; return new Promise((r) => { coz = r; }); };
  const { H, k } = hcKur({ kabuk: true, kabukHak });
  assert.equal(k.fetch.length, 0);
  const a = H.tazele(), b = H.tazele();
  assert.equal(a, b); assert.equal(n, 1);
  coz(); await a; H.tazele(); assert.equal(n, 2); assert.equal(k.fetch.length, 0);
  /* kabuk henüz kurulmamış: istek yok, söz çözülür */
  const x = hcKur({ kabuk: true }); assert.equal(await x.H.tazele(), null);
});

/* ---------- 4) studyo-kabuk.js smcKabukHak ---------- */
const KH = kes(K, "var hafifSoz=null;", "\n};");
function kKur({ form = true, soruluyor = false } = {}) {
  const k = { quota: [], hafif: 0, coz: null };
  const window = {}, soz = new Promise((r) => { k.coz = r; });
  const D = { hakSoruluyor: soruluyor, hakSoz: soruluyor ? soz : null };
  vm.runInNewContext(KH, { window, form: form ? {} : null, D, quotaSor: (ilk, donus) => { k.quota.push([ilk, donus]); D.hakSoruluyor = true; D.hakSoz = soz; return soz; }, hakHafif: (donus) => { assert.equal(donus, true); k.hafif++; return soz; } });
  return { k, f: window.smcKabukHak, D, soz };
}

test("4a) K smcKabukHak: formlu sayfada quotaSor(false,true) (hap, duvar, form altı satırı kabuktan); sorgu sürerken aynı söz", () => {
  let x = kKur();
  const a = x.f(); assert.deepEqual(x.k.quota, [[false, true]]); assert.equal(a, x.soz);
  assert.equal(x.f(), a); assert.equal(x.k.quota.length, 1);
  x = kKur({ soruluyor: true }); assert.equal(x.f(), x.soz); assert.equal(x.k.quota.length, 0, "açılış sorgusu sürüyorsa yeni istek yok");
});

test("4b) K smcKabukHak: formsuz sayfada hakHafif(true); sürerken aynı söz, bitince yeni", async () => {
  const x = kKur({ form: false });
  const a = x.f(), b = x.f(); assert.equal(a, b); assert.equal(x.k.hafif, 1);
  x.k.coz(); await a; await bekle(); x.f(); assert.equal(x.k.hafif, 2);
});

test("4c) K: quotaSor ve hakHafif sözü döndürür (D.hakSoz), istek yolu aynı", () => {
  assert.ok(K.includes("  D.hakSoruluyor=true;\n  return D.hakSoz=hakSor().then(function(r){"));
  assert.ok(K.includes("  return hakSor().then(function(r){hakAl(r);avBildir(r);D.hakBilinmez=false;hakYaz()},function(){avBildir(null);hakYaz()});"));
  /* kaux8b: iki yol da hakSor'dan geçer; /gen/quota yalnız orada (kaynak var / kaynak yok dalları) */
  assert.equal((K.match(/\bhakSor\(\)\./g) || []).length, 2);
  assert.equal((K.match(/post\('\/gen\/quota'/g) || []).length, 2);
  assert.equal((kes(K, "function hakSor(){", "\n  var t=").match(/post\('\/gen\/quota'/g) || []).length, 1);
  /* açılış çağrıları değişmedi */
  assert.ok(K.includes("  if(!form){hakHafif();return}")); assert.ok(K.includes("  quotaSor(true);\n"));
});

/* quotaSor ve hakHafif gövdeleri sahte bağlamda: dönüş tazelemesinin duvar ve hata davranışı */
const QS = kes(K, "function quotaSor(ilk,donus){", "\n  });\n}");
const HH = kes(K, "function hakHafif(donus){", "\n}");
function qKur(D0 = {}, { hata = null, yanit = { left: 0, cap: 40, scope: "plan" } } = {}) {
  const k = { duvar: [], goster: [], uyari: 0, durum: [], yaz: 0 };
  const D = { view: "bos", left: 36, hakBilinmez: false, hakHata: "", mesgul: false, kartVar: false, scope: "", ...D0 };
  const uretB = { removeAttribute: () => {} };
  const ctx = { D, API: "https://api", uretB, hakGeldi: false, d: { dispatchEvent() {} }, CustomEvent: class {},
    hakSor: () => (hata ? Promise.reject(hata) : Promise.resolve(yanit)), anonAl: () => "", depo: () => {}, avBildir: () => {}, tsYukle: () => {}, hakTekrarDuyur: () => {},
    hakAl: (r) => { D.left = r.left; }, hakKapali: () => {}, goster: (v) => { k.goster.push(v); D.view = v; }, duvarGoster: (sc, odak) => { k.duvar.push([sc, odak]); D.view = "duvar"; },
    duvarSc: () => "plan", kotaUyariYaz: () => { k.uyari++; return true; }, hakYaz: () => { k.yaz++; }, hakHataMetni: () => "", durum: (m) => { k.durum.push(m); }, kotaBaslik: () => "başlık",
    $: () => ({}) };
  vm.runInNewContext(QS + "\n" + HH, ctx);
  return { k, D, ctx };
}

test("4d) K quotaSor dönüşü (inceleme #1): hak 36 → 0 → duvar odaksız (açılıştaki gibi); sonuç görünümü, duvar ve üretim sürerken dokunulmaz", async () => {
  let x = qKur(); await x.ctx.quotaSor(false, true);
  assert.deepEqual(x.k.duvar, [["plan", false]]);
  for (const D0 of [{ view: "sonuc" }, { view: "duvar", scope: "giris" }, { mesgul: true }]) { x = qKur(D0); await x.ctx.quotaSor(false, true); assert.deepEqual(x.k.duvar, [], JSON.stringify(D0)); }
  /* "Tekrar dene" ve çevrimiçi olma (quotaSor(false)) eskisi gibi duvar açmaz */
  x = qKur(); await x.ctx.quotaSor(false); assert.deepEqual(x.k.duvar, []);
  /* hak varsa duvar yok */
  x = qKur({}, { yanit: { left: 10 } }); await x.ctx.quotaSor(false, true); assert.deepEqual(x.k.duvar, []); assert.equal(x.D.left, 10);
});

test("4e) K tazeleme hatası (inceleme #2): bilinen değer kalır (uyarı, kilit, duyuru yok); açılış ve bilinmeyen değerde eski hata yolu", async () => {
  let x = qKur({}, { hata: { kod: "http", status: 500 } }); await x.ctx.quotaSor(false, true);
  assert.deepEqual([x.D.hakHata, x.k.uyari, x.k.durum.length, x.D.left, x.k.yaz], ["", 0, 0, 36, 1]);
  x = qKur({}, { hata: { kod: "http", status: 500 } }); await x.ctx.quotaSor(true);
  assert.deepEqual([x.D.hakHata, x.k.uyari], ["http", 1]);
  x = qKur({ hakBilinmez: true }, { hata: { kod: "http", status: 500 } }); await x.ctx.quotaSor(false, true); assert.equal(x.D.hakHata, "http");
  x = qKur({ view: "bos" }, { hata: { kod: "not_ready" } }); await x.ctx.quotaSor(false, true); assert.deepEqual(x.k.duvar, [["yakinda", false]], "kapandıysa yine çok yakında");
  /* hakHafif: dönüşte bilinen değer iskelete dönmez, hatada da kalır; açılışta iskelet */
  x = qKur({}, { hata: { kod: "http" } }); await x.ctx.hakHafif(true); assert.equal(x.D.hakBilinmez, false);
  x = qKur({}, { hata: { kod: "http" } }); await x.ctx.hakHafif(); assert.equal(x.D.hakBilinmez, true);
  x = qKur({}, { yanit: { left: 10 } }); await x.ctx.hakHafif(true); assert.deepEqual([x.D.hakBilinmez, x.D.left], [false, 10]);
});

/* ---------- 5) çıkış replace ---------- */
test("5) Çıkış location.replace: UH (#cikis/[data-cikis]), J (#cikis, Ayarlar data-cikis, tüm cihazlar); giriş sayfasına assign yok", () => {
  assert.ok(UH.includes("location.replace(GIRIS+(ORNEK?'#ornek':''))"));
  assert.ok(!UH.includes("location.assign(GIRIS"));
  assert.ok(J.includes("tokenSil();yerelTemizle();notBirak('Çıkış yaptın.','ok');location.replace(yol('giris'))"));
  assert.ok(J.includes("tokenSil();yerelTemizle();notBirak('Tüm cihazlardan çıkış yaptın.','ok');location.replace(yol('giris'))"));
  assert.ok(!/notBirak\('(Tüm cihazlardan ç|Ç)ıkış yaptın\.','ok'\);location\.assign/.test(J));
});

/* ---------- 6) VE-8 ---------- */
test("6) VE-8: smc-avpt iki YEREL_TAM listesinde (UH + J birebir); hak-cip.js anahtarı aynı ad", () => {
  for (const src of [UH, J]) assert.ok(src.includes("'smc-editor','smc-viralpro','smc-avpt','smc-rehber'];"));
  assert.ok(HC.includes("var AVPT='smc-avpt'"));
});

/* ---------- 7) metin ---------- */
/* İnceleme #4: yalnız hak/ödeme/yasal anahtar sözcüklü dizeler (dört dosyanın bütün metni değil; paralel hatların öteki metin işleri düşürmez).
   Bu metinleri bilerek değiştiren iş beklenen özeti yeniden hesaplar: node -e "…metinOzet(readFileSync(dosya,'utf8'))" (aşağıdaki işlev) */
const HAK_ODEME_YASAL = /hak|kald|plan|ödem|öde|fiyat|abonel|fatura|iade|yasal|gizlilik|koşul|sözleşme|kvkk|çerez|credit|quota|payment|pay |price|pricing|billing|subscri|invoice|refund|legal|privacy|terms|cookie|remaining|left/i;
const metinOzet = (src) => { const out = []; for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g)) { const t = m[0], i = t.slice(1, -1); if (/ |[^\x00-\x7f]/.test(i) && HAK_ODEME_YASAL.test(i)) out.push(t); } return createHash("sha256").update(out.join("\n")).digest("hex").slice(0, 16); };
test("7) Hak/ödeme/yasal metin değişmedi: anahtar sözcüklü dizelerin özeti taban (b233b7e3) ile aynı", () => {
  /* kv2ux9: üretim hatası gövdesi geldi ("Yapay zekâ yanıt vermedi…"). Süzgeç "Yapay " içindeki "pay " parçasını yakaladığı için özet değişti;
     hak, ödeme ve yasal cümleler bayt bayt aynı (eklenen tek dize bu, silinen yok). */
  // dalga1d: studyo-kabuk.js özeti yalnız "…tekrar deneyebilirsin." → "…yeniden deneyebilirsin." için yenilendi; hak, ödeme ve yasal cümleler bayt bayt aynı
  // dalga3f: özet yalnız düğme sözü "Tekrar dene · 1 hak" → "Yeniden dene · 1 hak" (ve aria adı) için yenilendi; hak sayısı ve öteki hak, ödeme, yasal cümleler bayt bayt aynı
  const BEK = { "ust-hesap.js": ["9a8ed0b4defd24f7", UH], "hak-cip.js": ["b6a6bf427bb94ec6", HC], "studyo-kabuk.js": ["8860e213cbbf33c7", K], "smc-hesap.js": ["878965080635a8b5", J] };
  for (const [ad, [oz, src]] of Object.entries(BEK)) assert.equal(metinOzet(src), oz, ad + ": hak/ödeme/yasal dizesi değişti; bilerek değiştirdiysen beklenen özeti metinOzet ile yeniden hesapla");
});

/* ---------- 8) ?v ---------- */
test("8) ?v: ust-hesap.js f41 (43), hak-cip.js f33 (41), studyo-kabuk.js f64 (20), smc-hesap.js f107 (33) TR + EN; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const V = { "ust-hesap.js": ["f59", 45], "hak-cip.js": ["f47", 43], "studyo-kabuk.js": ["f82", 20], "smc-hesap.js": ["f122", 35] };
  for (const [f, [v, n]] of Object.entries(V)) {
    const re = new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g");
    let say = 0;
    for (const p of html) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + f); say++; }
    assert.equal(say, n, f);
  }
  for (const [p, en] of [["genel-bakis.html", "en/overview.html"], ["index.html", "en/index.html"], ["gorsel.html", "en/visual.html"], ["video.html", "en/video.html"]])
    for (const x of [p, en]) assert.ok(oku(x).includes('/assets/ust-hesap.js?v=f59" defer') && oku(x).includes('/assets/hak-cip.js?v=f47" defer'), x);
});
