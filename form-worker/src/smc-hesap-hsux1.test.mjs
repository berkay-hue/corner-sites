// node --test src/smc-hesap-hsux1.test.mjs — hsux1: kapı ve doğrulama (yalnız istemci; sunucu değişmez).
// 1) Kapı işareti: localStorage 'smc-hesap-var' = "1" oturum yazılınca (tokenYaz, sahipBak); çıkış/oturum bitişi/yerelTemizle'de kalır,
//    yalnız hesap silme başarısında kalkar (ust-hesap.js /auth/me 200'de de yazar). giris-kapisi.js işaretliyse girişe, değilse kayda yollar
//    (?r= korunur); kapının geçirdiği korumaliBasla (admin, eski biçimli oturum) hep girişe.
// 2-4) E-posta doğrulama: oturumlu "Devam et" → Genel bakış, oturumsuz "Giriş yap" (?r=); changed:true cümlesi (alan yoksa bugünkü);
//    geçersiz (oturuma göre iki eylem), adres dolu (uyarı tonu, "Ayarlar’a git"); 10 dk içindeki yenilemede "tamam".
// 5) Doğrulama uyarısı her menülü hesap sayfasında (ust-hesap.js smc-uye yolu), Ayarlar ve Ödeme'de çift değil; kayıt bildirimi tek iş.
// 6) Açık sayfaların "kapalı" ekranı "Ana siteye dön" (kapılı sayfaya bağlantı yok).
// ?v: smc-hesap.js f103 (33; hsux7 artırdı), ust-hesap.js f37 (43), giris-kapisi.js g2 (40 HTML); MV hesap-giris f8 (hsux8), hesap-ayar f14 (hsux7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const J = oku("assets/smc-hesap.js"), JG = oku("assets/hesap-giris.js"), JA = oku("assets/hesap-ayar.js"), UH = oku("assets/ust-hesap.js"), GK = oku("assets/giris-kapisi.js");
const TOK = "a".repeat(43);

/* ---- sahte depo ---- */
function depoYap(ilk = {}) {
  const m = new Map(Object.entries(ilk));
  return { m, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
}

/* ================= 1) kapı: giris-kapisi.js ================= */
function kapi({ yol = "/hesap/ayarlar", arama = "", yerel = {}, oturum = {}, hash = "", yerelPatlar = false, host = "app.socialmediacorner.co" } = {}) {
  const git = [];
  const l = depoYap(yerel), s = depoYap(oturum);
  const w = { location: { hostname: host, pathname: yol, search: arama, hash, replace: (u) => git.push(u) }, sessionStorage: s, URLSearchParams };
  Object.defineProperty(w, "localStorage", { get() { if (yerelPatlar) throw new Error("SecurityError"); return l; } });
  w.window = w;
  vm.runInNewContext(GK, w);
  return { git, s, l };
}

test("1a) giris-kapisi: işaret yoksa kayıt, \"1\" ise giriş; ?r= iki yolda da korunur (TR + EN)", () => {
  assert.deepEqual(kapi().git, ["/hesap/kayit?r=%2Fhesap%2Fayarlar"]);
  assert.deepEqual(kapi({ yerel: { "smc-hesap-var": "1" } }).git, ["/hesap/giris?r=%2Fhesap%2Fayarlar"]);
  assert.deepEqual(kapi({ yol: "/en/hesap/settings" }).git, ["/en/hesap/register?r=%2Fen%2Fhesap%2Fsettings"]);
  assert.deepEqual(kapi({ yol: "/en/hesap/settings", yerel: { "smc-hesap-var": "1" } }).git, ["/en/hesap/login?r=%2Fen%2Fhesap%2Fsettings"]);
  assert.deepEqual(kapi({ yol: "/gorsel.html", yerel: { "smc-hesap-var": "1" } }).git, ["/hesap/giris?r=%2Fgorsel"]);
});

test("1b) giris-kapisi: yalnız \"1\" sayılır; depo erişilemezse kayıt; oturum varsa yönlendirme yok; ?konu= aynı", () => {
  for (const v of ["", "0", "true", "deniz@ornekajans.com.tr", "4242"]) assert.deepEqual(kapi({ yerel: { "smc-hesap-var": v } }).git, ["/hesap/kayit?r=%2Fhesap%2Fayarlar"], v);
  assert.deepEqual(kapi({ yerelPatlar: true }).git, ["/hesap/kayit?r=%2Fhesap%2Fayarlar"]);
  assert.deepEqual(kapi({ yerel: { "smc-oturum": TOK, "smc-hesap-var": "1" } }).git, []);
  assert.deepEqual(kapi({ oturum: { "smc-oturum": TOK } }).git, []);
  const k = kapi({ yol: "/linkedin", arama: "?konu=Yıl%20sonu", yerel: { "smc-hesap-var": "1" } });
  assert.deepEqual(k.git, ["/hesap/giris?r=%2Flinkedin"]);
  assert.equal(k.s.getItem("smc-konu"), "Yıl sonu");
  // örnek kipi kapıdan geçer
  assert.deepEqual(kapi({ host: "localhost", hash: "#ornek" }).git, []);
  // güvenlik: kapı e-posta/kimlik okumaz ya da yazmaz, adresten önceden doldurma yok
  assert.ok(!/email|smc-yerel-sahip|setItem\('smc-hesap-var'/.test(GK));
});

/* ================= 1) kapı işareti: smc-hesap.js ================= */
function dilim(src, bas, son) { const i = src.indexOf(bas); assert.ok(i >= 0, bas); const j = src.indexOf(son, i); assert.ok(j > i, son); return src.slice(i, j + son.length); }
function jKur({ yerel = {}, oturum = {}, yol = "/hesap/kurulum", dil = "tr" } = {}) {
  const l = depoYap(yerel), s = depoYap(oturum);
  const kod = [
    "var TOKEN_RE=/^[A-Za-z0-9_-]{43}$/,dil=" + JSON.stringify(dil) + ";",
    dilim(J, "var YOL={genel:", "};"),
    "function yol(k){var y=YOL[k];return y?y[dil==='en'?1:0]:'/'}",
    dilim(J, "function depo(k){", "\n"),
    dilim(J, "function tokenAl(){", "\n"),
    dilim(J, "function tokenSil(){", "\n"),
    dilim(J, "function tokenYaz(tok,kalici){", "\n"),
    dilim(J, "var HESAP_VAR=", "\n"),
    dilim(J, "function hesapIsaret(v){", "\n"),
    dilim(J, "var R_TASLAK=", "\n"),
    dilim(J, "function girisYolu(){", "\n"),
    dilim(J, "var YEREL_ON=", "\n"),
    dilim(J, "function yerelTemizle(){", "deleteDatabase('smc-aivideo-taslak')}catch(e){}}"),
    "this.f={tokenYaz:tokenYaz,tokenSil:tokenSil,hesapIsaret:hesapIsaret,girisYolu:girisYolu,yerelTemizle:yerelTemizle};",
  ].join("\n");
  const w = { localStorage: l, sessionStorage: s, location: { pathname: yol }, encodeURIComponent };
  w.window = w;
  vm.runInNewContext(kod, w);
  return { f: w.f, l, s };
}

test("1c) tokenYaz başarılı dalı işareti \"1\" yazar (kalıcı ya da değil); geçersiz jeton yazmaz", () => {
  for (const kalici of [true, false]) { const k = jKur(); k.f.tokenYaz(TOK, kalici); assert.equal(k.l.getItem("smc-hesap-var"), "1", String(kalici)); }
  const k = jKur(); k.f.tokenYaz("kisa", true); assert.equal(k.l.getItem("smc-hesap-var"), null);
  // giriş, kayıt ve şifre yenileme tokenYaz'dan geçer (üçü de); işaret değeri yalnız "1"
  assert.equal((J.match(/tokenYaz\(j\.token,[^;]*;sahipBak\(j\.user\);/g) || []).length, 3);
  assert.match(J, /if\(s\)\{s\.setItem\('smc-oturum',tok\);hesapIsaret\(true\)\}/);
  assert.match(J, /if\(v\)l\.setItem\(HESAP_VAR,'1'\);else l\.removeItem\(HESAP_VAR\)/);
  assert.equal((J.match(/HESAP_VAR/g) || []).length, 3, "HESAP_VAR yalnız tanım + yaz/sil");
  assert.ok(!/hesapVarMi|kapiYolu/.test(J), "J işareti okumaz; kararı yalnız giris-kapisi.js verir");
  // /auth/me 200 (sahipBak): bu cihazda oturumu açık eski kullanıcı da işaret alır
  assert.match(J, /function sahipBak\(u\)\{if\(!u\|\|u\.id==null\)return;var id=String\(u\.id\);SAHIP_ID=id;gbDenemeKullanici\(u\);hesapIsaret\(true\);/);
  // ust-hesap.js /auth/me 200 (Stüdyo sayfaları): yalnız Stüdyo'yu kullanan eski kullanıcı da işaret alır; değer yalnız "1"
  assert.match(UH, /function sahipBak\(u\)\{if\(!u\|\|u\.id==null\)return;var id=String\(u\.id\);BILINEN=id;try\{var s=depo\('l'\);if\(!s\)return;s\.setItem\('smc-hesap-var','1'\);/);
  assert.equal((UH.match(/smc-hesap-var/g) || []).length, 1);
  assert.match(UH, /if\(j\._s===200&&j\.user&&typeof j\.user==='object'\)\{sahipBak\(j\.user\);/);
});

test("1d) çıkış/oturum bitişi/yerelTemizle işareti silmez; hesap silme başarısında kalkar", () => {
  const k = jKur({ yerel: { "smc-hesap-var": "1", "smc-oturum": TOK, "smc-yerel-sahip": "4242", "smc-ses-v1": "{}" } });
  k.f.tokenSil(); k.f.yerelTemizle();
  assert.equal(k.l.getItem("smc-hesap-var"), "1");
  assert.equal(k.l.getItem("smc-oturum"), null);
  assert.equal(k.l.getItem("smc-yerel-sahip"), null);
  k.f.hesapIsaret(false); assert.equal(k.l.getItem("smc-hesap-var"), null);
  assert.ok(!/smc-hesap-var/.test(dilim(J, "var YEREL_ON=", "\n")) && !/smc-hesap-var/.test(dilim(UH, "var YEREL_ON=", "\n")));
  assert.match(J, /function oturumBitti\(\)\{tokenSil\(\);yerelTemizle\(\);notBirak/);
  // hesap silme: başarılı dal (200) işareti kaldırır, hata dalları dokunmaz
  assert.match(JA, /if\(j\._s===200\)\{tokenSil\(\);yerelTemizle\(\);C\.hesapIsaret\(false\);notBirak\('Hesabın silindi\./);
  assert.equal((JA.match(/hesapIsaret/g) || []).length, 1);
  assert.match(J, /tokenAl:tokenAl,hesapIsaret:hesapIsaret,/);
});

test("1e) korumaliBasla (kapının geçirdiği: admin, eski biçimli oturum) işarete bakmaz, hep girişe (TR + EN)", () => {
  assert.equal(jKur().f.girisYolu(), "/hesap/giris?r=%2Fhesap%2Fkurulum");
  assert.equal(jKur({ yerel: { "smc-hesap-var": "1" } }).f.girisYolu(), "/hesap/giris?r=%2Fhesap%2Fkurulum");
  assert.equal(jKur({ dil: "en", yol: "/en/hesap/connections" }).f.girisYolu(), "/en/hesap/login?r=%2Fen%2Fhesap%2Fconnections");
  assert.match(J, /if\(!tokenAl\(\)\)\{location\.replace\(girisYolu\(\)\);return\}/);
  // oturum bitince yine giriş (kişi bu cihazda oturum açmıştı)
  assert.match(J, /notBirak\('Oturumun sona erdi\. Yeniden giriş yap\.','uyari'\);location\.replace\(girisYolu\(\)\)/);
});

/* ================= 2-4) e-posta doğrulama: hesap-giris.js ================= */
const SEC = ["#dogrula-adres", "#dogrula-devam", "#dogrula-ayar", "#dogrula-giris", "#dogrula-g-giris", "#dogrula-g-yeni", "#dogrula-g-ayar",
  "#h-dogrula-gecersiz", "#dogrula-neden", '[data-ekran="gecersiz"] .au-kart', '[data-ekran="gecersiz"] .st-simge'];
class E {
  constructor(s) { this.s = s; this.hidden = false; this.textContent = ""; this.attrs = {}; this.cl = new Set(); const me = this;
    this.classList = { add: (c) => me.cl.add(c), remove: (c) => me.cl.delete(c), contains: (c) => me.cl.has(c), toggle: (c, v) => { if (v) me.cl.add(c); else me.cl.delete(c); } }; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
}
async function dogrula({ hash = "#t=" + "B".repeat(43), oturumJeton = false, yanit = { _s: 200, user: { email: "deniz@ornekajans.com.tr" } }, ss = {}, dil = "tr", ornek = false } = {}) {
  const el = {}; for (const s of SEC) el[s] = new E(s);
  // HTML başlangıcı (TR/EN sayfalarla aynı): tamamda yalnız Giriş yap, geçersizde yalnız Giriş yap görünür; kart hata tonunda
  for (const s of ["#dogrula-devam", "#dogrula-ayar", "#dogrula-g-yeni", "#dogrula-g-ayar"]) el[s].hidden = true;
  el['[data-ekran="gecersiz"] .au-kart'].cl.add("au-kart").add("au-durum").add("au-durum-hata"); el['[data-ekran="gecersiz"] .au-kart'].attrs.role = "alert";
  el['[data-ekran="gecersiz"] .st-simge'].cl.add("st-simge").add("st-simge-hata");
  el["#dogrula-g-giris"].attrs.href = dil === "en" ? "/en/hesap/login?r=%2Fen%2Fhesap%2Fsettings" : "/hesap/giris?r=%2Fhesap%2Fayarlar";
  el["#dogrula-g-ayar"].attrs.href = dil === "en" ? "/en/hesap/settings" : "/hesap/ayarlar";
  el["#dogrula-adres"].textContent = "Teşekkürler. Artık Stüdyo’da içerik üretebilirsin.";
  el["#dogrula-neden"].textContent = "Doğrulama bağlantısı 24 saat geçerli ve tek kullanımlık.";
  const s = depoYap(ss), ekr = [], istekler = [], EN = {};
  const t = (k, p) => { let r = dil === "en" && EN[k] ? EN[k] : k; if (p) r = r.replace(/\{(\w+)\}/g, (m, x) => (p[x] != null ? String(p[x]) : m)); return r; };
  const C = { $: (q) => el[q] || null, el: () => new E("x"), t, dil, ORNEK: ornek, T0: 0, perf() {}, hataYaz() {}, epostaBak() {}, ilkHata() {}, bildir() {}, bosMu() {}, mesgul: () => () => {},
    zaman: setTimeout, notBirak() {}, gitYol() {}, rEk: (x) => x, yol: (k) => k, istek: (y, m, g) => { istekler.push([y, m, g]); return Promise.resolve(yanit); },
    tokenYaz() {}, sahipBak() {}, bolumYok: (j) => j._s === 404 || (j._s === 503 && j.error === "not_ready"), uyelikKapali() {}, genelHata() {}, adresTemizle() {},
    ekran: (a, o) => ekr.push([a, o]), hataGoster: (k) => ekr.push(["hata", k]), tekrar() {}, tokenAl: () => (oturumJeton ? TOK : null),
    en: (o) => Object.assign(EN, o) };
  const w = { document: { querySelector: () => null }, location: { hash }, sessionStorage: s, Date, setTimeout, Promise };
  w.window = w;
  vm.runInNewContext(JG, w);
  const m = w.ckModul["hesap-giris"].kur(C);
  m.dogrulaBasla();
  await new Promise((r) => setTimeout(r, 0));
  const gor = (q) => !el[q].hidden;
  return { el, ekr, istekler, s, EN, gor, son: ekr[ekr.length - 1][0] };
}

test("2a) tamam + oturum: tek birincil \"Devam et\" ve ikincil \"Ayarlar\"; Giriş yap gizli; bugünkü cümle", async () => {
  const r = await dogrula({ oturumJeton: true });
  assert.equal(r.son, "tamam");
  assert.ok(r.gor("#dogrula-devam") && r.gor("#dogrula-ayar") && !r.gor("#dogrula-giris"));
  assert.equal(r.el["#dogrula-adres"].textContent, "deniz@ornekajans.com.tr adresi doğrulandı. Artık Stüdyo’da içerik üretebilirsin.");
  assert.deepEqual(JSON.parse(JSON.stringify(r.istekler)), [["/auth/verify", "POST", { token: "B".repeat(43) }]]);
});

test("2b) tamam + oturumsuz (yeni sekme): yalnız \"Giriş yap\", ikincil yok; giriş cümlesi", async () => {
  const r = await dogrula();
  assert.ok(!r.gor("#dogrula-devam") && !r.gor("#dogrula-ayar") && r.gor("#dogrula-giris"));
  assert.equal(r.el["#dogrula-adres"].textContent, "deniz@ornekajans.com.tr adresi doğrulandı. Devam etmek için giriş yap.");
  const en = await dogrula({ dil: "en" });
  assert.equal(en.el["#dogrula-adres"].textContent, "Your address is verified. Log in to continue.");
});

test("2c) VE-12: changed:true → adres değişti cümlesi; alan yok ya da false → bugünkü cümle (hsux2 öncesi ve sonrası)", async () => {
  for (const jt of [true, false]) {
    const r = await dogrula({ oturumJeton: jt, yanit: { _s: 200, changed: true, user: { email: "yeni@ornekajans.com.tr" } } });
    assert.equal(r.el["#dogrula-adres"].textContent, "Adresin yeni@ornekajans.com.tr olarak değişti. Güvenlik için öbür cihazlardaki oturumlar kapandı.");
    assert.equal(r.gor("#dogrula-devam"), jt);
  }
  for (const changed of [false, undefined, "true", 1]) {
    const r = await dogrula({ oturumJeton: true, yanit: { _s: 200, changed, user: { email: "d@o.co" } } });
    assert.equal(r.el["#dogrula-adres"].textContent, "d@o.co adresi doğrulandı. Artık Stüdyo’da içerik üretebilirsin.", String(changed));
  }
  const en = await dogrula({ dil: "en", yanit: { _s: 200, changed: true, user: { email: "new@x.co" } } });
  assert.equal(en.el["#dogrula-adres"].textContent, "Your address is now new@x.co. For security, you’ve been logged out on your other devices.");
});

test("3a) geçersiz: oturumsuz amber \"Giriş yap\", oturumlu \"Ayarlar’dan yeni bağlantı iste\"; hata tonu ve role=alert", async () => {
  const a = await dogrula({ yanit: { _s: 400, error: "verify_invalid" } });
  assert.equal(a.son, "gecersiz");
  assert.ok(a.gor("#dogrula-g-giris") && !a.gor("#dogrula-g-yeni") && !a.gor("#dogrula-g-ayar"));
  const b = await dogrula({ oturumJeton: true, yanit: { _s: 400, error: "verify_invalid" } });
  assert.ok(!b.gor("#dogrula-g-giris") && b.gor("#dogrula-g-yeni") && !b.gor("#dogrula-g-ayar"));
  for (const r of [a, b]) {
    assert.ok(r.el['[data-ekran="gecersiz"] .au-kart'].cl.has("au-durum-hata"));
    assert.equal(r.el['[data-ekran="gecersiz"] .au-kart'].attrs.role, "alert");
    assert.ok(r.el['[data-ekran="gecersiz"] .st-simge'].cl.has("st-simge-hata"));
  }
});

test("3b) adres dolu (409): uyarı tonu, role=status, hata ikonu yok; tek eylem \"Ayarlar’a git\" (oturumsuz → giriş ?r= Ayarlar); metin Ayarlar’dan", async () => {
  for (const jt of [true, false]) {
    const r = await dogrula({ oturumJeton: jt, yanit: { _s: 409, error: "email_taken" } });
    assert.equal(r.son, "gecersiz");
    assert.ok(!r.gor("#dogrula-g-giris") && !r.gor("#dogrula-g-yeni") && r.gor("#dogrula-g-ayar"));
    const k = r.el['[data-ekran="gecersiz"] .au-kart'], i = r.el['[data-ekran="gecersiz"] .st-simge'];
    assert.ok(!k.cl.has("au-durum-hata") && k.attrs.role === "status");
    assert.ok(!i.cl.has("st-simge-hata") && i.cl.has("st-simge-uyari"));
    assert.equal(r.el["#h-dogrula-gecersiz"].textContent, "Bu adres kullanılamıyor");
    assert.equal(r.el["#dogrula-neden"].textContent, "Bu e-posta adresi başka bir hesapta kullanılıyor. Ayarlar’dan başka bir adres dene.");
    // oturumsuz (yeni cihaz): kapıdan kayda düşmesin diye doğrudan giriş, sonra Ayarlar
    assert.equal(r.el["#dogrula-g-ayar"].attrs.href, jt ? "/hesap/ayarlar" : "/hesap/giris?r=%2Fhesap%2Fayarlar", String(jt));
  }
  const en = await dogrula({ dil: "en", yanit: { _s: 409, error: "email_taken" } });
  assert.equal(en.el["#dogrula-neden"].textContent, "This email address is used by another account. Try a different address from Settings.");
  assert.equal(en.el["#dogrula-g-ayar"].attrs.href, "/en/hesap/login?r=%2Fen%2Fhesap%2Fsettings");
  assert.ok(!/Hesap sayfası|Account page/.test(JG), "eski \"Hesap sayfası\" dizesi kalmadı");
});

test("4) yenileme: başarıda yalnız zaman damgası (adres yok); biletsiz açılışta 10 dk içinde tamam, sonra geçersiz", async () => {
  const r = await dogrula();
  const z = r.s.getItem("smc-dogrula-tamam");
  assert.match(z, /^\d{13}$/);
  assert.ok(Math.abs(+z - Date.now()) < 5000);
  assert.equal(r.s.getItem("smc-dogrula-bilet"), null, "bilet kesin sonuçta silinir");
  for (const [k, v] of r.s.m) assert.ok(!/@/.test(v), k + " adres tutmaz");
  const taze = await dogrula({ hash: "", ss: { "smc-dogrula-tamam": String(Date.now() - 9 * 60e3) } });
  assert.equal(taze.son, "tamam"); assert.deepEqual(taze.istekler, []);
  assert.equal(taze.el["#dogrula-adres"].textContent, "Teşekkürler. Artık Stüdyo’da içerik üretebilirsin.", "genel cümle");
  assert.ok(taze.gor("#dogrula-giris"));
  const eski = await dogrula({ hash: "", ss: { "smc-dogrula-tamam": String(Date.now() - 11 * 60e3) } });
  assert.equal(eski.son, "gecersiz");
  const bos = await dogrula({ hash: "" });
  assert.equal(bos.son, "gecersiz");
  const gelecek = await dogrula({ hash: "", ss: { "smc-dogrula-tamam": String(Date.now() + 60e3) } });
  assert.equal(gelecek.son, "gecersiz", "ileri tarihli damga sayılmaz");
  // hata ve sınır dalı değişmedi: kesin sonuç değil, damga yazılmaz
  const h = await dogrula({ yanit: { _s: 500, error: "server" } });
  assert.equal(h.son, "hata"); assert.equal(h.s.getItem("smc-dogrula-tamam"), null);
});

test("2-4) HTML: TR + EN doğrulama sayfası eylemleri, başlangıç görünürlüğü ve metinler", () => {
  const D = { tr: oku("hesap/eposta-dogrula.html"), en: oku("en/hesap/verify-email.html") };
  const B = {
    tr: ['<a class="btn btn-ana btn-tam" id="dogrula-devam" href="/genel-bakis" hidden>Devam et</a>',
      '<a class="btn btn-ana btn-tam" id="dogrula-giris" href="/hesap/giris?r=%2Fgenel-bakis">Giriş yap</a>',
      '<p class="alt-gecis" id="dogrula-ayar" hidden><a class="bag" href="/hesap/ayarlar">Ayarlar</a></p>',
      '<a class="btn btn-ana btn-tam" id="dogrula-g-giris" href="/hesap/giris?r=%2Fhesap%2Fayarlar">Giriş yap</a>',
      '<a class="btn btn-ana btn-tam" id="dogrula-g-yeni" href="/hesap/ayarlar" hidden>Ayarlar’dan yeni bağlantı iste</a>',
      '<a class="btn btn-ana btn-tam" id="dogrula-g-ayar" href="/hesap/ayarlar" hidden>Ayarlar’a git</a>',
      "Ayarlar’dan yeni bağlantı isteyebilirsin. Adresin zaten doğrulandıysa bir şey yapman gerekmez.</p>"],
    en: ['<a class="btn btn-ana btn-tam" id="dogrula-devam" href="/en/overview" hidden>Continue</a>',
      '<a class="btn btn-ana btn-tam" id="dogrula-giris" href="/en/hesap/login?r=%2Fen%2Foverview">Log in</a>',
      '<p class="alt-gecis" id="dogrula-ayar" hidden><a class="bag" href="/en/hesap/settings">Settings</a></p>',
      '<a class="btn btn-ana btn-tam" id="dogrula-g-giris" href="/en/hesap/login?r=%2Fen%2Fhesap%2Fsettings">Log in</a>',
      '<a class="btn btn-ana btn-tam" id="dogrula-g-yeni" href="/en/hesap/settings" hidden>Request a new link from Settings</a>',
      '<a class="btn btn-ana btn-tam" id="dogrula-g-ayar" href="/en/hesap/settings" hidden>Go to Settings</a>',
      "You can request a new link from Settings. If your address is already verified, you don’t need to do anything.</p>"],
  };
  for (const d of ["tr", "en"]) {
    for (const b of B[d]) assert.equal(D[d].split(b).length, 2, d + ": " + b);
    assert.ok(!/Stüdyo’yu aç|Open the Studio|Open Studio|Hesap sayfası|Account page/.test(D[d]), d + ": eski eylem/terim yok");
    assert.ok(!/style=|onclick=|<script>/.test(D[d].slice(D[d].indexOf("<main"), D[d].indexOf("</main>"))), d);
  }
  // ?r= hedefleri smc-hesap.js beyaz listesinden geçer
  const R_RE = new RegExp(J.match(/R_RE=\/(.*?)\/,EPOSTA/)[1]);
  for (const r of ["/genel-bakis", "/en/overview", "/hesap/ayarlar", "/en/hesap/settings"]) assert.ok(R_RE.test(r), r);
  assert.match(JG, /"\{e\} adresi doğrulandı\. Devam etmek için giriş yap\.":"Your address is verified\. Log in to continue\."/);
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(JG));
});

/* ================= 5) doğrulama uyarısı + kayıt bildirimi ================= */
test("5a) ust-hesap.js: smc-uye yolu menuUye ile birlikte dogrulaUyari çağırır; Ayarlar (#a-dogrula) ve Ödeme'de (#od-dogrula) çağırmaz", () => {
  const satir = UH.split("\n").find((x) => x.startsWith("if(!ust&&$('#hesap-menu')){"));
  assert.ok(satir);
  for (const kutu of ["", "#a-dogrula", "#od-dogrula"]) {
    const ayar = !!kutu, cagri = [], dinle = {};
    const w = { ust: null, menuUye: (u) => cagri.push(["menu", u.id]), dogrulaUyari: (u) => cagri.push(["uyari", u.id]),
      $: (q) => (q === "#hesap-menu" ? {} : kutu && q.split(",").includes(kutu) ? {} : null), window: { smcUye: { id: 1 } },
      d: { addEventListener: (t, f) => { dinle[t] = f; } } };
    vm.runInNewContext(satir, w);
    dinle["smc-uye"]({ detail: { id: 2 } });
    assert.deepEqual(cagri, ayar ? [["menu", 1], ["menu", 2]] : [["menu", 1], ["uyari", 1], ["menu", 2], ["uyari", 2]], kutu || "kutusuz");
  }
  // uyarı tek: dogrulaUyari zaten .st-dogrula varsa yazmaz; email_verified false değilse yazmaz
  /* kaux4: .st-dogrula varken email_verified:true gelirse uyarı kalkar (smc-kabuk-kaux4 1e) */
  assert.match(UH, /function dogrulaUyari\(u\)\{\n  var ic=\$\('main#icerik'\),x=ic&&\$\('\.st-dogrula',ic\);if\(!ic\)return;\n  if\(x\)\{if\(u\.email_verified===true\)\{[^\n]*\}return\}\n  if\(u\.email_verified!==false\)return;/);
  // kapılı stüdyo sayfası tespiti ?v'li betik adını da tanır
  assert.match(UH, /document\.querySelector\('script\[src\^="\/assets\/giris-kapisi\.js"\]'\)/);
  assert.ok(!UH.includes('script[src="/assets/giris-kapisi.js"]'));
});

test("5b) kayıt bildirimi tek iş: \"Hesabın açıldı. Şimdi marka sesini tanıt.\" (doğrulamayı kalıcı uyarı taşır)", () => {
  assert.match(J, /function kayitOturum\(j\)\{tokenYaz\(j\.token,false\);sahipBak\(j\.user\);notBirak\('Hesabın açıldı\. Şimdi marka sesini tanıt\.','ok'\);/);
  assert.ok(!J.includes("E-postana bir doğrulama bağlantısı gönderdik"));
  assert.match(J, /"Hesabın açıldı\. Şimdi marka sesini tanıt\.":"Your account is ready\. Now introduce your brand voice\."/);
});

/* ================= 6) açık sayfaların kapalı ekranı ================= */
test("6) açık sayfa kapalı ekranı: \"Ana siteye dön\" (TR + EN), kapılı sayfaya bağlantı yok", () => {
  const P = [["hesap/giris.html", "tr"], ["hesap/kayit.html", "tr"], ["hesap/eposta-dogrula.html", "tr"], ["hesap/sifre-unuttum.html", "tr"], ["hesap/sifre-yenile.html", "tr"],
    ["en/hesap/login.html", "en"], ["en/hesap/register.html", "en"], ["en/hesap/verify-email.html", "en"], ["en/hesap/forgot-password.html", "en"], ["en/hesap/reset-password.html", "en"]];
  for (const [p, d] of P) {
    const h = oku(p), i = h.indexOf('<section data-ekran="kapali"'), b = h.slice(i, h.indexOf("</section>", i));
    assert.ok(i > 0, p);
    assert.ok(b.includes(d === "en" ? '<a class="btn btn-ana btn-tam" href="https://socialmediacorner.co/en/">Back to the main site</a>' : '<a class="btn btn-ana btn-tam" href="https://socialmediacorner.co/">Ana siteye dön</a>'), p);
    const hrefs = [...b.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(hrefs.every((x) => /^https:\/\/socialmediacorner\.co\//.test(x)), p + ": " + hrefs.join(","));
  }
});

/* ================= ?v ================= */
test("?v: smc-hesap.js f103 (33; hsux7), ust-hesap.js f37 (43), giris-kapisi.js g2 (40) TR + EN; eski sürüm ve ?v'siz kapı yok; MV f8/f11", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { j: 0, uh: 0, gk: 0 };
  for (const p of html) {
    const h = oku(p);
    say.j += (h.match(/\/assets\/smc-hesap\.js\?v=f122" defer/g) || []).length;
    say.uh += (h.match(/\/assets\/ust-hesap\.js\?v=f59"/g) || []).length;
    say.gk += (h.match(/<script src="\/assets\/giris-kapisi\.js\?v=g13" data-erken="me( quota( paylas)?)?"><\/script>/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f(8[3-9]|9[0-3])"|ust-hesap\.js\?v=f3[456]"|giris-kapisi\.js(\?v=g1)?"/.test(h), p);
    if (h.includes("giris-kapisi.js")) assert.ok(h.indexOf("giris-kapisi.js?v=g13") < h.indexOf("</head>"), p + ": kapı <head>'de");
  }
  assert.deepEqual(say, { j: 35, uh: 45, gk: 42 });
  assert.match(J, /var MV=\{'hesap-giris\.js':'f10','hesap-ayar\.js':'f18','hesap-kurulum\.js':'f7'\}/);
});
