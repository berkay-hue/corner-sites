// node --test src/smc-kabuk-ek3.test.mjs — ek3 (29.12): kabukek1 "Sonraki iş" notlarından dört kabuk artığı. Yeni dize yok, metin değişmedi.
// Ağ yok; kaynak okunur, betikler vm'de sahte DOM/depo ile çalışır.
// 1) Gizlilik: kabuk ipucu (localStorage smc-kabuk-ipucu) iki YEREL_TAM listesinde (ust-hesap.js + smc-hesap.js): çıkışta, oturum bitince ve
//    hesap değişiminde (sahipBak → yerelTemizle) silinir. kaux2 çıkış/pageshow akışı ve kaux8 erken istek aynı.
// 2) Ayarlar #a-dogrula: kutu çizilince hesap-ayar.js ust-hesap.js smcAyarYer'e bildirir (yükseklik 'a' kaydına, yol|genişlik başına);
//    theme.js ilk karede html[data-on-a-dogrula] + --on-a-dogrula koyar, smc-hesap.css kutu gizliyken yerini ayırır. Kutu gizlenince,
//    kullanıcısız açılışta ve doğrulanmış (bekleyen adres yok) üyede ayrılan yer kalkar; yerSil 'a'ya dokunmaz (bekleyen adreste kutu görünür).
// 3) /video ve /gorsel ilk ziyaret: örnek kart (studyo-kurgu-ek.js ornekKur) ilk boyamadan sonra gelip #d-bos'u büyütüyordu (CLS 0,06–0,09).
//    Kart gelene dek (#d-bos:not(.kr-bos):not(.kr-yok)) aynı boyda yer tutucu; Görsel'de kartlı düzen baştan uygulanır.
//    İnceleme 1: kart hiç gelmeyecekse (kurgu/motor yüklenemedi, kurgu erken döndü) kr-yok: yer tutucu kalkar, eski boş durum döner.
//    İnceleme 2: Stüdyo'da doğrulanmış (bekleyen adres yok) üye görülünce Ayarlar 'a' kaydı da silinir. İnceleme 3: hesap-ayar.js gelmezse yer bırakılır.
// 4) panel.js boot.css yedeği HTML'lerin bağladığı sürümle aynı (f3 → f5) + eşlik testi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const UH = oku("assets/ust-hesap.js"), J = oku("assets/smc-hesap.js"), TM = oku("assets/theme.js"), PJ = oku("assets/panel.js"), HA = oku("assets/hesap-ayar.js");
const HCSS = oku("assets/smc-hesap.css"), VC = oku("assets/studyo-video.css"), GC = oku("assets/studyo-gorsel.css"), KE = oku("assets/studyo-kurgu-ek.js");
const yorumsuz = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
const HTML = [];
(function gez(d) { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) HTML.push(p); } })("");
function govde(src, bas) {
  const i = src.indexOf(bas); assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}
function depo(ilk = {}) { const m = new Map(Object.entries(ilk)); return { m, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }

/* ---------- 1) gizlilik ---------- */
const liste = (src) => { const m = src.match(/var YEREL_ON=(\[[^\]]*\]),YEREL_TAM=(\[[^\]]*\]);/); assert.ok(m); return { on: vm.runInNewContext(m[1]), tam: vm.runInNewContext(m[2]) }; };
test("1a gizlilik: smc-kabuk-ipucu iki YEREL_TAM listesinde (birebir aynı); anahtar adı ust-hesap.js yazıcısı ve theme.js okuyucusuyla aynı", () => {
  const u = liste(UH), h = liste(J);
  assert.deepEqual(JSON.parse(JSON.stringify(u)), JSON.parse(JSON.stringify(h)));
  assert.ok(u.tam.includes("smc-kabuk-ipucu"));
  assert.ok(UH.includes("var IPUCU='smc-kabuk-ipucu',IPUCU_N=12;") && TM.includes("localStorage.getItem('smc-kabuk-ipucu')"));
  /* kalıcı tercihler hâlâ dışarıda (tema, dil, ray, çerez, kapı işareti) */
  for (const a of ["smc-tema", "smc-dil", "smc-ray", "smc-cerez", "smc-hesap-var", "smc-anon"]) assert.ok(!u.tam.includes(a) && !u.on.some((o) => a.startsWith(o)), a);
});
test("1b gizlilik: gerçek yerelTemizle (iki dosya) ipucunu siler; sahipBak başka hesabın etiketinde ipucu dahil temizler, aynı hesapta dokunmaz", () => {
  for (const [ad, src] of [["ust-hesap.js", UH], ["smc-hesap.js", J]]) {
    const kod = src.match(/var YEREL_ON=[^\n]*\n/)[0] + govde(src, "function yerelTemizle(){") + "\n" + govde(src, "function depo(k){") + "\n";
    /* çıkış: yerelTemizle */
    let l = depo({ "smc-kabuk-ipucu": '{"f":"x","r":"av"}', "smc-tema": "koyu", "smc-yerel-sahip": "7" }), s = depo();
    vm.runInNewContext(kod + "yerelTemizle();", { window: { localStorage: l, sessionStorage: s } });
    assert.deepEqual([...l.m.keys()], ["smc-tema"], ad + " çıkış");
    /* hesap değişimi: sahipBak (etiket A, gelen B) → temizlik + yeni etiket; aynı hesapta ipucu kalır */
    const sb = govde(src, "function sahipBak(u){");
    for (const [gelen, kalir] of [["8", false], ["7", true]]) {
      l = depo({ "smc-kabuk-ipucu": '{"f":"x"}', "smc-yerel-sahip": "7" });
      vm.runInNewContext(kod + "var SAHIP='smc-yerel-sahip',BILINEN=null,SAHIP_ID=null;function gbDenemeKullanici(){}function hesapIsaret(){}\n" + sb + "\nsahipBak({id:" + gelen + "});",
        { window: { localStorage: l, sessionStorage: depo() } });
      assert.equal(l.m.has("smc-kabuk-ipucu"), kalir, ad + " sahip " + gelen);
      assert.equal(l.getItem("smc-yerel-sahip"), gelen);
    }
  }
});
test("1c kaux2 çıkış/pageshow ve kaux8 erken istek korunur; 401'de ipucuSil sürer", () => {
  assert.ok(UH.includes("var git=function(){tokenSil();yerelTemizle();try{sessionStorage.setItem('smc-hesap-not',JSON.stringify(['Çıkış yaptın.','ok',null]))}catch(e){}location.replace(GIRIS+(ORNEK?'#ornek':''))};"));
  assert.ok(J.includes("istek('/auth/logout','POST',{}).then(function(){bitir();tokenSil();yerelTemizle();notBirak('Çıkış yaptın.','ok');location.replace(yol('giris'))});"));
  assert.ok(J.includes("function oturumBitti(){tokenSil();yerelTemizle();notBirak('Oturumun sona erdi. Yeniden giriş yap.','uyari');location.replace(girisYolu())}"));
  assert.ok(UH.includes("function donusBak(e){\n  if(!e||!e.persisted||ORNEK)return;"));
  assert.ok(UH.includes("istek('/auth/me',undefined,onAl('me',tokenAl())).then(meIsle);"));
  assert.ok(UH.includes("if(j._s===401){tokenSil();yerelTemizle();yerBirak();ipucuSil();"));
});

/* ---------- 2) Ayarlar #a-dogrula ---------- */
const izKod = (src) => /function iz\(x\)\{[^\n]*?return \(h>>>0\)\.toString\(36\)\}/.exec(src)[0];
const iz = vm.runInNewContext(izKod(TM) + ";iz");
const TOK = "A".repeat(20) + "b_c-" + "9".repeat(19);
function temaKos({ ipucu, yol = "/hesap/ayarlar", w = 1280 }) {
  const ls = depo({ "smc-oturum": TOK, "smc-kabuk-ipucu": JSON.stringify(ipucu) }), ss = depo(), oz = {}, stil = {};
  const document = { documentElement: { setAttribute: (k, v) => { oz[k] = v; }, style: { setProperty: (k, v) => { stil[k] = v; } } }, getElementById: () => null, addEventListener() {} };
  vm.runInNewContext(TM.slice(TM.indexOf("/* kabukek1 CLS:")), { document, window: { innerWidth: w, sessionStorage: ss, localStorage: ls }, sessionStorage: ss, localStorage: ls, location: { pathname: yol }, MutationObserver: class { observe() {} disconnect() {} } });
  return { oz, stil };
}
test("2a theme.js: 'a' kaydı bu yol|genişlikte varsa html[data-on-a-dogrula] + --on-a-dogrula px; d/n ile aynı denetimler", () => {
  const ip = { f: iz(TOK), r: "", d: {}, a: { "/hesap/ayarlar|1280": 76, "/en/hesap/settings|390": 112 } };
  assert.deepEqual(temaKos({ ipucu: ip }), { oz: { "data-on-a-dogrula": "" }, stil: { "--on-a-dogrula": "76px" } });
  assert.deepEqual(temaKos({ ipucu: ip, yol: "/en/hesap/settings", w: 390 }).stil, { "--on-a-dogrula": "112px" });
  for (const o of [{ ipucu: ip, w: 1440 }, { ipucu: ip, yol: "/kutuphane" }, { ipucu: { ...ip, f: "baska" } }, { ipucu: { ...ip, a: { "/hesap/ayarlar|1280": 900 } } }, { ipucu: { ...ip, a: { "/hesap/ayarlar|1280": "76" } } }])
    assert.deepEqual(temaKos(o), { oz: {}, stil: {} });
  assert.ok(TM.includes("[['d','on-dogrula'],['n','on-dogrula-not'],['a','on-a-dogrula']].forEach("));
});
const UH_IPUCU = UH.slice(UH.indexOf("var IPUCU='smc-kabuk-ipucu'"), UH.indexOf("/* plan tek yerde:"));
function uhKos({ ipucu = null, html = {}, yol = "/hesap/ayarlar", w = 1280 } = {}) {
  const ls = depo(); if (ipucu) ls.setItem("smc-kabuk-ipucu", JSON.stringify(ipucu));
  const kok = { oz: { ...html }, stil: {}, hasAttribute(k) { return k in this.oz; }, removeAttribute(k) { delete this.oz[k]; }, style: { removeProperty: (k) => { kok.stil[k] = "silindi"; } } };
  const win = { innerWidth: w }, zam = [];
  const ctx = { tokenAl: () => TOK, depo: (k) => (k === "l" ? ls : null), root: kok, location: { pathname: yol }, window: win, setTimeout: (f) => zam.push(f), $: () => null, d: { addEventListener() {} } };
  vm.runInNewContext(UH_IPUCU + ";this.ipucuDogrula=ipucuDogrula;", ctx);
  return { ctx, ls, kok, win, oku: () => JSON.parse(ls.getItem("smc-kabuk-ipucu") || "null") };
}
const kutu = (h, gizli = false) => ({ nodeType: 1, hidden: gizli, getBoundingClientRect: () => ({ height: h }) });
test("2b ust-hesap.js smcAyarYer: görünür kutunun yüksekliği 'a'ya yazılır (değişmezse yazılmaz); gizli kutuda 'a' kaydı ve ayrılan yer kalkar", () => {
  let k = uhKos();
  k.win.smcAyarYer(kutu(76));
  assert.deepEqual(k.oku(), { f: iz(TOK), r: "", d: {}, a: { "/hesap/ayarlar|1280": 76 } });
  k.ls.setItem = () => assert.fail("değişiklik yokken yazılmaz"); k.win.smcAyarYer(kutu(76));
  k = uhKos({ ipucu: { f: iz(TOK), r: "av", d: { "/|1280": 56 }, a: { "/hesap/ayarlar|1280": 76, "/hesap/ayarlar|390": 112 } }, html: { "data-on-a-dogrula": "", "data-on-dogrula": "" } });
  k.win.smcAyarYer(kutu(0, true));
  assert.deepEqual(k.oku(), { f: iz(TOK), r: "av", d: { "/|1280": 56 }, a: {} }, "yalnız 'a' boşalır");
  assert.deepEqual([k.kok.oz, k.kok.stil], [{ "data-on-dogrula": "" }, { "--on-a-dogrula": "silindi" }]);
  /* kayıt yoksa gizli kutu depoya yazmaz; geçersiz argüman bir şey yapmaz */
  k = uhKos(); k.win.smcAyarYer(kutu(0, true)); assert.equal(k.oku(), null); k.win.smcAyarYer(null); k.win.smcAyarYer({}); assert.equal(k.oku(), null);
  /* inceleme 3: kutusuz çağrı (hesap-ayar.js gelmedi) yalnız ayrılan yeri bırakır, kayıt kalır */
  const ip = { f: iz(TOK), r: "", d: {}, a: { "/hesap/ayarlar|1280": 76 } };
  k = uhKos({ ipucu: ip, html: { "data-on-a-dogrula": "", "data-on-dogrula": "" } }); k.win.smcAyarYer(null);
  assert.deepEqual([k.kok.oz, k.kok.stil, k.oku()], [{ "data-on-dogrula": "" }, { "--on-a-dogrula": "silindi" }, ip]);
});
test("2c yerSil (doğrulanmış üye) 'a'ya dokunmaz: bekleyen adreste kutu görünür, karar kutuyu çizenin; yerBirak() üçünü de bırakır", () => {
  const ip = { f: iz(TOK), r: "", d: { "/|1280": 56 }, n: {}, a: { "/hesap/ayarlar|1280": 76 } }, H = { "data-on-dogrula": "", "data-on-a-dogrula": "" };
  let k = uhKos({ ipucu: ip, html: H });
  k.ctx.ipucuDogrula({ email_verified: true, pending_email: "yeni@ornek.com" });
  assert.deepEqual(k.oku().a, { "/hesap/ayarlar|1280": 76 }); assert.deepEqual(k.kok.oz, { "data-on-a-dogrula": "" }); assert.deepEqual(k.oku().d, {});
  /* inceleme 2: doğrulanmış ve bekleyen adres yok (alan yok ya da boş) → kutu çizilmeyecek: 'a' kaydı ve yeri de kalkar (Stüdyo'da görülünce
     Ayarlar'a dönüşte yer ayrılıp çökmez); d/n aynı */
  for (const u of [{ email_verified: true }, { email_verified: true, pending_email: "" }, {}]) {
    k = uhKos({ ipucu: ip, html: H }); k.ctx.ipucuDogrula(u);
    assert.deepEqual([k.oku().a, k.oku().d, k.kok.oz], [{}, {}, {}], JSON.stringify(u));
  }
  /* 'a' yokken de d boşaltılır; hiçbir şey yokken depoya yazılmaz */
  k = uhKos({ ipucu: { f: iz(TOK), r: "", d: { "/|1280": 56 } } }); k.ctx.ipucuDogrula({ email_verified: true }); assert.deepEqual(k.oku().d, {});
  k = uhKos({ ipucu: { f: iz(TOK), r: "av", d: {}, a: {} } }); k.ls.setItem = () => assert.fail("değişiklik yokken yazılmaz"); k.ctx.ipucuDogrula({ email_verified: true });
  /* doğrulanmamış üyede 'a' kalır */
  k = uhKos({ ipucu: ip, html: H }); k.ctx.ipucuDogrula({ email_verified: false }); assert.deepEqual(k.oku().a, { "/hesap/ayarlar|1280": 76 });
  k = uhKos({ ipucu: ip, html: { ...H, "data-on-dogrula-not": "" } }); vm.runInContext("yerBirak()", k.ctx);
  assert.deepEqual(k.kok.oz, {}); assert.deepEqual(Object.keys(k.kok.stil).sort(), ["--on-a-dogrula", "--on-dogrula", "--on-dogrula-not"]);
});
test("2d hesap sayfası gözlemcisi: yalnız a ayrılmışken de kurulur; kullanıcısız açılışta hepsi, doğrulanmış üyede bekleyen adres yoksa a da bırakılır", () => {
  const HB = UH.slice(UH.indexOf("if(!ust&&$('#hesap-menu')&&(root.hasAttribute('data-on-dogrula')"), UH.indexOf("menuKur();teklifKur();studyoBasla();"));
  function kos(html, u) {
    const kok = { oz: html, hasAttribute(a) { return a in this.oz; } }, s = { cagri: [], gozcu: null }, k = { hidden: true }, win = {};
    class MutationObserver { constructor(f) { this.f = f; s.gozcu = this; } observe() {} disconnect() {} }
    vm.runInNewContext(HB, { ust: null, root: kok, window: win, MutationObserver, yerBirak: (l) => s.cagri.push(l === undefined ? "hepsi" : l.join(",")), $: (q) => (q === "#hesap-menu" ? {} : q === "[data-oturum]" ? k : null) });
    if (s.gozcu) { win.smcUye = u; k.hidden = false; s.gozcu.f(); }
    return s;
  }
  const A = { "data-on-a-dogrula": "" };
  assert.deepEqual(kos(A, undefined).cagri, ["hepsi"]);
  assert.deepEqual(kos(A, { email_verified: true }).cagri, ["d,n,a"]);
  assert.deepEqual(kos(A, { email_verified: true, pending_email: "yeni@ornek.com" }).cagri, ["d,n"]);
  assert.deepEqual(kos(A, { email_verified: false }).cagri, []);
  assert.equal(kos({}, undefined).gozcu, null, "ayrılan yer yoksa kurulmaz");
});
test("2e hesap-ayar.js dogrulaCiz: kutu her çizilişte smcAyarYer'e bildirilir (görünür ve gizli); ust-hesap.js yoksa hata yok; metin aynı", () => {
  const kod = govde(HA, "function yerBildir(k){") + "\n" + govde(HA, "function kutuGerek(u){") + "\n" + govde(HA, "function dogrulaCiz(){") + "\nthis.dogrulaCiz=dogrulaCiz;";
  function kos(u, yer = true) {
    const k = { hidden: true, textContent: "", cocuk: [], appendChild(x) { this.cocuk.push(x); } }, cagri = [];
    const el = (t, c, m, o) => ({ t, c, m, o, appendChild() {}, addEventListener() {} });
    const window = yer ? { smcAyarYer: (x) => cagri.push([x === k, x.hidden]) } : {};
    const ctx = { window, KU: () => u, $: (q) => (q === "#a-dogrula" ? k : null), $$: () => [], el, t: (x) => x, d: { createTextNode: (x) => x } };
    vm.runInNewContext(kod, ctx); ctx.dogrulaCiz();
    return { k, cagri };
  }
  let r = kos({ email_verified: false }); assert.deepEqual([r.k.hidden, r.cagri], [false, [[true, false]]]);
  r = kos({ email_verified: true, pending_email: "yeni@ornek.com" }); assert.deepEqual([r.k.hidden, r.cagri], [false, [[true, false]]]);
  r = kos({ email_verified: true }); assert.deepEqual([r.k.hidden, r.cagri], [true, [[true, true]]]);
  r = kos({ email_verified: false }, false); assert.equal(r.k.hidden, false, "ust-hesap.js yokken kutu yine çizilir");
  /* kutu görünür yapıldıktan sonra ölçülür (gizliyken yükseklik 0) */
  assert.ok(HA.includes("k.appendChild(s);k.hidden=false;yerBildir(k);\n}") && HA.includes("if(!kutuGerek(u)){k.hidden=true;yerBildir(k);return}"));
});
test("2e2 inceleme 3: smc-hesap.js hesap-ayar.js modülü yüklenemezse smcAyarYer kutusuz çağrılır (yalnız o modülde; ust-hesap.js yoksa hata yok)", async () => {
  const kod = govde(J, "function modul(ad){");
  for (const [ad, bek] of [["hesap-ayar.js", 1], ["hesap-giris.js", 0]]) {
    for (const yer of [true, false]) {
      const cagri = [], window = yer ? { smcAyarYer: (x) => cagri.push(x) } : {};
      const ctx = { window, MOD: {}, MODS: {}, MOD_N: {}, MOD_YEREL: {}, MV: { [ad]: "f1" }, Promise };
      window.ckModulAl = () => Promise.reject(new Error("ag"));
      vm.runInNewContext(kod + "\nthis.modul=modul;", ctx);
      await ctx.modul(ad).catch(() => {});
      await new Promise((r) => setTimeout(r, 0));
      assert.deepEqual(cagri, yer && bek ? [null] : [], ad + " " + yer);
      assert.equal(ad in ctx.MOD, false, "yeniden deneme için söz silinir");
    }
  }
});
test("2f smc-hesap.css: yer yalnız html[data-on-a-dogrula] altında, kutu gizliyken alt satırın üstünde; kutu + .sheet aralığı (s3); !important yok", () => {
  const c = yorumsuz(HCSS);
  const R = 'html[data-on-a-dogrula] body[data-sayfa="ayarlar"] .st-icerik .kol.ayar .ck-sekme-panel>.sheet>#a-dogrula[hidden]+.alt-sira{margin-block-start:calc(var(--on-a-dogrula,0px) + var(--s3))}';
  assert.equal(c.split(R).length - 1, 1);
  assert.equal((c.match(/data-on-a-dogrula/g) || []).length, 1);
  assert.ok(c.includes('body[data-sayfa="ayarlar"] .st-icerik .kol.ayar .ck-sekme-panel>.sheet{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--s3);'), ".sheet aralığı s3");
  assert.ok(!/!important/.test(R));
  /* HTML: kutu Profil'de alt satırdan hemen önce (TR + EN) */
  for (const p of ["hesap/ayarlar.html", "en/hesap/settings.html"]) assert.match(oku(p), /<div class="bildirim bildirim-uyari" id="a-dogrula" role="status" hidden><\/div>\s*<div class="alt-sira">/, p);
});

/* ---------- 3) /video, /gorsel boş durum ---------- */
test("3a kurgu-ek ornekKur: kr-bos sınıfı ve örnek kart aynı eşzamanlı adımda gelir (yer tutucu ile kart arasında ara kare yok)", () => {
  const f = govde(KE, "function ornekKur(){");
  const a = f.indexOf("bos.classList.add('kr-bos');"), b = f.indexOf("bos.insertBefore(fig,ornekler||null);");
  assert.ok(a > 0 && b > a);
  assert.ok(!/setTimeout|requestAnimationFrame|\.then\(|await /.test(f.slice(a, b)), "arada zamanlayıcı/söz yok");
  assert.ok(f.includes("if(!bos||!Mo||bos.querySelector('.kr-ornek'))return;"));
});
test("3b studyo-video.css: yer tutucu kartla aynı ölçü (aynı clamp, 9:16, iç boşluk, alt satır --kontrol-k) ve aynı yerde (dar sütunda order 4, ızgarada 1/1/-1/2)", () => {
  const c = yorumsuz(VC);
  const Y = 'body[data-studyo="video"] #icerik #d-bos:not(.kr-bos):not(.kr-yok)::before{content:"";box-sizing:content-box;align-self:center;inline-size:clamp(168px,calc((100vh - var(--st-ust) - 210px) * .5625),264px);aspect-ratio:9/16;margin:var(--s3b) 0 0;padding:var(--s3b) var(--s3b) calc(var(--s2) + var(--s2) + var(--kontrol-k));border-radius:var(--ck-r-lg);background:var(--sahne-bg);box-shadow:var(--yuk-2)}';
  assert.equal(c.split(Y).length - 1, 1);
  /* ölçü kaynağı kartın kurallarıyla aynı */
  const cer = /#d-bos \.kr-ornek-cerceve\{width:(clamp\([^;]*\));/.exec(c)[1];
  assert.ok(Y.includes("inline-size:" + cer + ";"), "çerçeve genişliği aynı");
  assert.ok(c.includes('#d-bos .kr-ornek{align-self:center;width:auto;max-width:none;margin:var(--s3b) 0 0;padding:var(--s3b) var(--s3b) var(--s2);gap:var(--s2);'), "kart iç boşluk + aralık");
  assert.ok(oku("assets/studyo-kurgu.css").includes(".kr-ornek-cerceve{--kr-oran:.5625;"), "9:16 = .5625");
  assert.ok(c.includes('  body[data-studyo="video"] #icerik #d-bos .kr-ornek{order:4}\n  body[data-studyo="video"] #icerik #d-bos:not(.kr-bos):not(.kr-yok)::before{order:4}\n'));
  assert.ok(c.includes('  body[data-studyo="video"] #icerik #d-bos .kr-ornek{grid-area:1/1/-1/2;align-self:center;margin:0}\n  body[data-studyo="video"] #icerik #d-bos:not(.kr-bos):not(.kr-yok)::before{grid-area:1/1/-1/2;margin:0}\n'));
  /* metin yok (content boş), yeni renk/jeton yok, amber yok */
  assert.ok(!/--accent|#[0-9a-f]{3,6}\b/i.test(Y));
});
test("3c studyo-gorsel.css: kart gelene dek kartlı düzen (:not(.kr-bos)) + aynı boyda yüzey (::after, order yok); simge baştan gizli", () => {
  const c = yorumsuz(GC);
  assert.ok(c.includes("body[data-studyo=gorsel] main#icerik #d-bos:is(:has(>.kr-ornek),:not(.kr-bos):not(.kr-yok))>.st-simge{display:none}"));
  const Y = 'body[data-studyo=gorsel] main#icerik #d-bos:not(.kr-bos):not(.kr-yok)::after{content:"";box-sizing:border-box;align-self:center;inline-size:100%;max-inline-size:220px;aspect-ratio:4/5;margin:var(--s3) 0 calc(var(--s2b) + max(calc(var(--ck-lh-12) + var(--ck-lh-12)),var(--kontrol-k)));border-radius:var(--ck-r-lg);background:var(--surface);box-shadow:var(--yuk-2)}';
  assert.equal(c.split(Y).length - 1, 1);
  assert.ok(c.includes("main#icerik #d-bos>.kr-ornek{position:relative;isolation:isolate;align-self:center;width:100%;max-width:220px;margin-top:var(--s3);gap:var(--s2b)}"), "kartın tek sütun ölçüsü");
  const blok = c.slice(c.indexOf("@container kr (min-width:560px){"), c.indexOf("@container kr (min-width:760px){"));
  for (const s of ["#d-bos:is(:has(>.kr-ornek),:not(.kr-bos):not(.kr-yok)){display:grid;", "#d-bos:is(:has(>.kr-ornek),:not(.kr-bos):not(.kr-yok))>h2{grid-area:h}", "#d-bos:is(:has(>.kr-ornek),:not(.kr-bos):not(.kr-yok))>p{grid-area:p}",
    "#d-bos:is(:has(>.kr-ornek),:not(.kr-bos):not(.kr-yok))>.st-ornekler{grid-area:e;", "#d-bos:has(>.kr-ornek)>.kr-ornek{grid-area:o;align-self:center;max-width:none;margin:0 6% 0 0;width:auto}",
    "#d-bos:not(.kr-bos):not(.kr-yok)::after{grid-area:o;justify-self:stretch;inline-size:auto;max-inline-size:none;margin:0 6% calc(var(--s2b) + max(calc(var(--ck-lh-12) + var(--ck-lh-12)),var(--kontrol-k))) 0}"]) assert.ok(blok.includes(s), s);
  assert.ok(oku("assets/studyo-kurgu-ek.js").includes("ornekProje") && /aspect:VID\?'9:16':'4:5'/.test(KE), "Görsel örneği 4:5");
  assert.ok(!/#d-bos:not\(\.kr-bos\)::before/.test(c), "Görsel'de yer tutucu yalnız ::after");
});

test("3d inceleme 1: kart hiç gelmezse kr-yok — kurgu-ek load yedeği (kart kurulduysa dokunmaz) ve kurgu.js erken dönüşleri; seçiciler kr-yok'ta bırakır", () => {
  const ust = KE.slice(KE.indexOf("(function(){'use strict';") + 25, KE.indexOf("var S=window.Studyo;if(!S)return;"));
  for (const [sinif, bek] of [[[], ["kr-yok"]], [["kr-bos"], ["kr-bos"]]]) {
    const l = new Set(sinif), b = { classList: { contains: (x) => l.has(x), add: (x) => l.add(x) } }, dn = {};
    vm.runInNewContext(ust, { window: { addEventListener: (o, f) => { dn[o] = f; } }, document: { getElementById: (i) => (i === "d-bos" ? b : null) } });
    assert.deepEqual(Object.keys(dn), ["load"]); dn.load(); assert.deepEqual([...l], bek);
  }
  /* sahte ortamda (addEventListener yok) hata atmaz */
  vm.runInNewContext(ust, { window: {}, document: {} });
  const KJ = oku("assets/studyo-kurgu.js");
  assert.ok(KJ.includes("function krYok(){try{var b=document.getElementById('d-bos');if(b&&!b.classList.contains('kr-bos'))b.classList.add('kr-yok')}catch(e){}}"));
  for (const x of ["var S=window.Studyo;if(!S){krYok();return}", "var kok=$('#studyo-medya');if(!kok){krYok();return}", "if(typeof S.kurguSes!=='function'||typeof S.kurguEk!=='function'){krYok();return}"]) assert.ok(KJ.includes(x), x);
  /* yer tutucu ve kartlı düzen seçicilerinin hepsi kr-yok'ta düşer */
  for (const c of [yorumsuz(VC), yorumsuz(GC)]) { const n = (c.match(/:not\(\.kr-bos\)/g) || []).length; assert.ok(n > 0); assert.equal((c.match(/:not\(\.kr-bos\):not\(\.kr-yok\)/g) || []).length, n); }
});

/* ---------- 4) panel.js boot.css yedeği ---------- */
test("4 eşlik: panel.js boot.css yedeği = HTML'lerin boot.css sürümü (TR + EN, hepsi); panel.css yedeği de eş", () => {
  const surum = (f) => { const s = new Set(); let n = 0; for (const p of HTML) for (const m of oku(p).matchAll(new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g"))) { s.add(m[1]); n++; } return { s: [...s], n }; };
  const bc = surum("boot.css"), pc = surum("panel.css");
  assert.equal(bc.s.length, 1, "boot.css tek sürüm"); assert.ok(bc.n >= 50, "boot.css yükleyen HTML sayısı");
  assert.deepEqual(PJ.match(/\/assets\/boot\.css\?v=[a-z0-9]+/g), ["/assets/boot.css?v=" + bc.s[0]]);
  assert.deepEqual(PJ.match(/\/assets\/panel\.css\?v=[a-z0-9]+/g), ["/assets/panel.css?v=" + pc.s[0]]);
});

/* ---------- 5) metin ---------- */
/* taban: bu testi ekleyen commit'in atası. Uçtaki commit'lerin hepsi ek3'ken karşılaştırılır; sonraki işler metni bilerek değiştirebilir (atlanır) */
const AG = fileURLToPath(new URL("../..", import.meta.url));
const git = (...a) => execFileSync("git", ["-C", AG, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 });
function tabanBul() {
  try {
    const bas = git("rev-parse", "HEAD").trim(), ekl = git("log", "--diff-filter=A", "--format=%H", "--", "form-worker/src/smc-kabuk-ek3.test.mjs").trim().split("\n").pop();
    if (!ekl) return bas;
    const konular = git("log", "--format=%s", ekl + "^..HEAD").trim().split("\n");
    return konular.every((k) => /\bek3\b|Ek 3/.test(k)) ? ekl + "^" : null;
  } catch { return null; }
}
const TABAN = tabanBul();
function tabanOku(p) { try { return git("show", TABAN + ":sites/app.socialmediacorner.co/" + p); } catch { return null; } }
const dizeler = (src) => [...src.matchAll(/\b(?:T|L|t)\(('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g)].map((m) => m[1]).sort();
const dizgiler = (src) => [...yorumsuz(src).matchAll(/'(?:[^'\\\n]|\\.)*'/g)].map((m) => m[0]).filter((x) => / |[^\x00-\x7f]/.test(x)).sort();
test("5 metin: değişen betiklerde kullanıcı dizeleri tabanla aynı (yeni dize yok); HTML'ler ?v dışında bayt bayt aynı (hak/kota/ödeme/yasal dahil)", (t) => {
  if (!TABAN || tabanOku("index.html") == null) { t.skip("ek3 commit'i uçta değil ya da git yok"); return; }
  for (const f of ["assets/ust-hesap.js", "assets/smc-hesap.js", "assets/hesap-ayar.js", "assets/theme.js", "assets/panel.js", "assets/studyo-kurgu.js", "assets/studyo-kurgu-ek.js"]) {
    assert.deepEqual(dizeler(oku(f)), dizeler(tabanOku(f)), f + " T()/L()/t()");
    assert.deepEqual(dizgiler(oku(f)).filter((x) => !/smc-kabuk-ipucu|on-a-dogrula/.test(x)), dizgiler(tabanOku(f)).filter((x) => !/smc-kabuk-ipucu|on-a-dogrula/.test(x)), f + " boşluklu/TR dizgiler");
  }
  for (const f of ["assets/studyo-video.css", "assets/studyo-gorsel.css", "assets/smc-hesap.css"]) {
    const icerik = (c) => (yorumsuz(c).match(/content:"[^"]*"/g) || []).filter((x) => x !== 'content:""').sort();
    assert.deepEqual(icerik(oku(f)), icerik(tabanOku(f)), f + " CSS içerik metni");
  }
  const vsiz = (h) => h.replace(/\?v=[a-z0-9.]+/g, "?v=");
  for (const p of HTML) { const eski = tabanOku(p); if (eski != null) assert.equal(vsiz(oku(p)), vsiz(eski), p); }
});

/* ---------- 6) ?v ---------- */
test("6 ?v: değişen dosyalar tüm yükleyicilerde tek ve yeni sürüm; eski sürüm yok; theme.js panel.js yedeği, MV hesap-ayar", () => {
  /* [yeni, eski, yükleyen HTML (kit/assets dışı)] */
  const V = { "theme.js": ["f30", "f29", 59], "panel.js": ["f30", "f29", 59], "ust-hesap.js": ["f58", "f57", 43], "smc-hesap.js": ["f121", "f120", 33], "smc-hesap.css": ["f75", "f74", 12],
    "studyo-video.css": ["f58", "f57", 2], "studyo-gorsel.css": ["f58", "f57", 2],
    "studyo-kurgu.js": ["f102", "f101", 4], "studyo-kurgu-ek.js": ["f51", "f50", 4] };
  for (const [f, [y, e, n]] of Object.entries(V)) {
    let say = 0;
    for (const p of HTML) { const m = oku(p).match(new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=[a-z0-9]+`, "g")) || []; if (!m.length) continue; assert.deepEqual(m, [`/assets/${f}?v=${y}`], p + " " + f); say++; }
    assert.equal(say, n, f);
    assert.ok(!HTML.some((p) => oku(p).includes(`/assets/${f}?v=${e}"`)), f + " eski " + e);
  }
  assert.deepEqual(TM.match(/\/assets\/panel\.js\?v=[a-z0-9]+/g), ["/assets/panel.js?v=f30"]);
  assert.ok(J.includes("var MV={'hesap-giris.js':'f10','hesap-ayar.js':'f18','hesap-kurulum.js':'f7'}"));
  /* hak-yonetici V tablosu: ust-hesap.js ve smc-hesap.js yeni sürüm başta */
  const HY = readFileSync(new URL("./hak-yonetici-istemci.test.mjs", import.meta.url), "utf8");
  assert.ok(HY.includes('"ust-hesap.js": ["f58", "f57", "f56", "f55", "f54", "f53", ') && HY.includes('"smc-hesap.js": ["f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", '));
});
