// node --test src/yerel-temizlik.test.mjs — 29.11 smc denetimi, yalnız ön yüz; statik denetim.
// a) smc-hesap.js ve ust-hesap.js YEREL_ON/YEREL_TAM listeleri birebir aynı; kullanıcıya ait kayıtlar listede, tema/anonim kimlik değil.
// b) Oturum bitince (oturumBitti, /auth/me 401) yerel kayıtlar da silinir; sahip etiketi 'smc-yerel-sahip' hesap değişince temizletir.
// c) Verilerimi indir: this_browser yalnız izin listesinden; oturum jetonu, notlar, biletler asla.
// d) Başka sekmede çıkış/temizlik/hesap değişimi için 'storage' dinleyicisi; 30 sn sekme kilidi.
// e) Stüdyo login_required körlemesine jeton silmez: bir kez /auth/me sorar, 401'de siler.
// g) 05.12 LinkedIn medya ekleri: çıkışta IndexedDB 'smc-ek' ve sessionStorage 'studyo-li-donus' da silinir (gerçek yerelTemizle vm'de çalıştırılır).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const APP = join(fileURLToPath(new URL(".", import.meta.url)), "../../sites/app.socialmediacorner.co/assets/");
const oku = (a) => readFileSync(APP + a, "utf8");
const HESAP = oku("smc-hesap.js"), UST = oku("ust-hesap.js"), KABUK = oku("studyo-kabuk.js"), APPJS = oku("smc-app.js");

function listeler(src) {
  const m = src.match(/var YEREL_ON=(\[[^\]]*\]),YEREL_TAM=(\[[^\]]*\]);/);
  assert.ok(m, "YEREL_ON/YEREL_TAM bulunamadı");
  return JSON.parse(JSON.stringify({ on: vm.runInNewContext(m[1]), tam: vm.runInNewContext(m[2]) }));
}
const silinir = (l, a) => l.tam.includes(a) || l.on.some((o) => a.startsWith(o));

test("a) iki dosyada liste aynı; kullanıcı kayıtları içeride, kalıcı tercihler dışarıda", () => {
  const h = listeler(HESAP), u = listeler(UST);
  assert.deepEqual(h, u);
  for (const a of ["smc-ses-secim", "smc-ses-v1", "smc-kurgu-video", "smc-kurgu-gorsel", "smc-gorsel-video", "smc-gorsel-blog",
    "smc-konu", "studyo-konu", "studyo-kanca", "smc-yerel-sahip", "studyo-son-linkedin", "studyo-bekleyen-blog", "studyo-medya-12", "studyo-li-donus",
    "smc-avpt"]) // kaux2 (VE-8): Videoya çevir bayrağı (hak-cip.js, sessionStorage) çıkışta ve hesap değişince silinir
    assert.ok(silinir(h, a), a + " silinmeli");
  for (const a of ["smc-anon", "smc-tema", "smc-dil", "smc-ray", "smc-cerez", "smc-acik", "smc-son", "smc-onz-sessiz",
    "smc-kelime-hizi", "smc-alakasiz-not", "smc-cb-acik", "smc-oturum", "smc-hesap-not",
    "smc-hesap-var"]) // hsux1 kapı işareti: çıkışta ve yerelTemizle'de kalır, yalnız hesap silmede kalkar
    assert.ok(!silinir(h, a), a + " kalmalı");
});

test("b) oturum bitince temizlik + sahip etiketi", () => {
  assert.match(HESAP, /function oturumBitti\(\)\{tokenSil\(\);yerelTemizle\(\);/);
  assert.match(UST, /if\(j\._s===401\)\{tokenSil\(\);yerelTemizle\(\);/);
  assert.match(UST, /window\.smcYerelTemizle=yerelTemizle;/);
  for (const src of [HESAP, UST]) {
    assert.match(src, /var SAHIP='smc-yerel-sahip'/);
    assert.match(src, /function sahipBak\(u\)\{if\(!u\|\|u\.id==null\)return;var id=String\(u\.id\);/);
    assert.match(src, /if\(e===id\)return;if\(e\)yerelTemizle\(\);s\.setItem\(SAHIP,id\)/);
  }
  assert.match(HESAP, /if\(j\._s===200&&j\.user\)\{sahipBak\(j\.user\);return \{d:'oturum',user:j\.user\}\}/);
  assert.match(UST, /sahipBak\(j\.user\);durum\('uye',j\.user\)/);
  assert.equal((HESAP.match(/tokenYaz\(j\.token,[^;]*;sahipBak\(j\.user\);/g) || []).length, 3, "giriş, kayıt, şifre yenileme");
});

test("c) indirKur this_browser: izin listesi, yasak anahtarlar yok", () => {
  const m = HESAP.match(/var IZINLI_TAM=(\[[^\]]*\]),\s*IZINLI_ON=(\[[^\]]*\]),IZIN_MAX=(\d+);/);
  assert.ok(m, "izin listesi bulunamadı");
  const tam = vm.runInNewContext(m[1]), on = vm.runInNewContext(m[2]);
  for (const a of ["smc-oturum", "smc-hesap-not", "smc-dogrula-bilet"]) {
    assert.ok(!tam.includes(a) && !on.some((o) => a.startsWith(o)), a + " indirilmemeli");
  }
  assert.ok(+m[3] <= 20000);
  assert.ok(tam.includes("smc-ses-v1"));
  assert.match(HESAP, /j\.this_browser=buTarayici\(\);if\(indir\(j,'smc-verilerim\.json'\)\)/);
  assert.match(HESAP, /this_browser:buTarayici\(\)\},'smc-verilerim-ORNEK\.json'\)/);
  assert.match(HESAP, /try\{o\[p\[1\]\]\[a\]=JSON\.parse\(v\)\}catch\(e\)\{o\[p\[1\]\]\[a\]=v\}/);
  assert.match(HESAP, /dil==='en'\?'Panel records kept in this device/);
});

test("d) storage dinleyicisi iki dosyada, döngü kilidiyle", () => {
  for (const src of [HESAP, UST]) {
    assert.match(src, /window\.addEventListener\('storage',function\(e\)\{/);
    assert.match(src, /e\.storageArea!==l\)return;/);
    assert.match(src, /e\.key===null\|\|\(e\.key==='smc-oturum'&&!e\.newValue\)\|\|\(e\.key===SAHIP&&e\.newValue&&e\.newValue!==/);
    assert.match(src, /'smc-yerel-yenile'.*n-z<30000\)return;/);
  }
  assert.match(HESAP, /yerelDinle\(\);\nif\(KORUMALI\)korumaliBasla\(\);else acikBasla\(\);/);
  assert.match(UST, /if\(ORNEK\)\{durum\('uye'[^\n]*\n  yerelDinle\(\);/);
});

test("e) stüdyo login_required: tek /auth/me sınaması, 401'de jeton silinir", () => {
  assert.match(KABUK, /var SINANDI=false;\nfunction oturumSina\(\)\{if\(SINANDI\)return;SINANDI=true;/);
  assert.match(KABUK, /fetch\(API\+'\/auth\/me',\{headers:\{authorization:'Bearer '\+tk\}/);
  assert.match(KABUK, /if\(!r\|\|r\.status!==401\)return;/);
  assert.match(KABUK, /window\.smcYerelTemizle\(\)/);
  assert.match(KABUK, /if\(k==='login_required'\)\{oturumSina\(\);[^}]*duvarGoster\('giris',true\)/);
  assert.match(KABUK, /c==='login_required'\|\|c==='invalid'\)\{oturumSina\(\);aktarimDuyur\(/);
  assert.doesNotMatch(KABUK, /tokenSil/);
  assert.match(APPJS, /login_required:root\.lang==='en'\?\{[^}]*e:'giris'\}:\{[^}]*e:'giris'\}/);
});

test("f) yorumlarda sunucu dosya yolu ya da göç numarası yok", () => {
  for (const [ad, src] of [["smc-hesap.js", HESAP], ["ust-hesap.js", UST], ["studyo-kabuk.js", KABUK], ["smc-app.js", APPJS], ["smc-ses.js", oku("smc-ses.js")]]) {
    assert.doesNotMatch(src, /form-worker\/|fw\/|generate\.js|platform\.js|gen-prompt/, ad);
    const yorumlar = src.match(/\/\*[\s\S]*?\*\//g) || [];
    for (const y of yorumlar) assert.doesNotMatch(y, /\b00[12]\d\b/, ad + ": " + y.slice(0, 60));
  }
});

/* g) LinkedIn medya ekleri: dosyalar IndexedDB 'smc-ek' içinde, dönüş işareti sessionStorage 'studyo-li-donus' içinde durur.
   Çıkışta ikisi de gitmeli: ortak bilgisayarda sıradaki kişi önceki hesabın medyasını görmesin. Gerçek yerelTemizle çalıştırılır. */
function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}
const SILINEN = ["smc-ses-secim", "smc-ses-v1", "smc-kurgu-video", "smc-kurgu-gorsel", "smc-konu", "studyo-konu", "studyo-kanca", "smc-yerel-sahip",
  "studyo-li-donus", "studyo-son-linkedin", "studyo-bekleyen-video", "studyo-medya-3", "smc-gorsel-blog", "smc-avpt"];
const KALAN = ["smc-anon", "smc-tema", "smc-dil", "smc-ray", "smc-cerez", "smc-oturum", "smc-hesap-not", "baska-uygulama", "li-donus"];
function sahteDepo() {
  const m = new Map([...SILINEN, ...KALAN].map((a) => [a, "x"]));
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, removeItem: (a) => { m.delete(a); }, anahtarlar: () => [...m.keys()] };
}
/* idbKur(window): window.indexedDB'yi sınamanın istediği biçimde kurar (yok, kayıt tutan, hata atan…) */
function temizleKos(src, idbKur) {
  const l = sahteDepo(), s = sahteDepo(), window = { localStorage: l, sessionStorage: s };
  if (idbKur) idbKur(window);
  const liste = src.match(/var YEREL_ON=[^\n]*\n/);
  assert.ok(liste, "liste satırı bulunamadı");
  vm.runInNewContext(liste[0] + govde(src, "function yerelTemizle(){") + "\n" + govde(src, "function depo(k){") + "\nyerelTemizle();", { window });
  return { l: l.anahtarlar(), s: s.anahtarlar() };
}

test("g) çıkışta LinkedIn ek deposu (IndexedDB 'smc-ek'), AI Video taslakları ('smc-aivideo-taslak') ve dönüş işareti de silinir", () => {
  const LI = oku("studyo-linkedin.js");
  /* AX2: AI Video taslak deposu aivideo-taslak-db.js'te (aivideo.js'ten taşındı) */
  assert.ok(oku("aivideo-taslak-db.js").includes("DB_AD='smc-aivideo-taslak'"), "AI Video taslak deposunun adı değişti: yerelTemizle de güncellenmeli");
  assert.ok(LI.includes("var EK_DB='smc-ek',"), "ek deposunun adı değişti: yerelTemizle de güncellenmeli");
  assert.ok(LI.includes("DONUS='studyo-li-donus'"), "dönüş işaretinin adı değişti: YEREL_TAM da güncellenmeli");
  assert.equal(govde(HESAP, "function yerelTemizle(){"), govde(UST, "function yerelTemizle(){"), "iki dosyada yerelTemizle birebir aynı olmalı");
  for (const [ad, src] of [["smc-hesap.js", HESAP], ["ust-hesap.js", UST]]) {
    assert.equal(src.split("deleteDatabase('smc-ek')").length - 1, 1, ad);
    assert.ok(govde(src, "function yerelTemizle(){").includes("try{if(window.indexedDB)window.indexedDB.deleteDatabase('smc-ek')}catch(e){}"), ad);
    assert.ok(govde(src, "function yerelTemizle(){").includes("try{if(window.indexedDB)window.indexedDB.deleteDatabase('smc-aivideo-taslak')}catch(e){}"), ad + ": AI Video taslakları");

    const silinenDb = [];
    let r = temizleKos(src, (w) => { w.indexedDB = { deleteDatabase: (a) => { silinenDb.push(a); return {}; } }; });
    assert.deepEqual(silinenDb, ["smc-ek", "smc-aivideo-taslak"], ad);
    assert.deepEqual(r.l, KALAN, ad + ": localStorage");
    assert.deepEqual(r.s, KALAN, ad + ": sessionStorage (dönüş işareti burada durur)");

    /* IndexedDB yok / kapalı / hata veriyor: çıkış yarıda kalmaz, öteki kayıtlar yine silinir */
    r = temizleKos(src);
    assert.deepEqual([r.l, r.s], [KALAN, KALAN], ad + ": indexedDB yok");
    r = temizleKos(src, (w) => { w.indexedDB = { deleteDatabase() { throw new Error("kapali"); } }; });
    assert.deepEqual([r.l, r.s], [KALAN, KALAN], ad + ": deleteDatabase hata");
    r = temizleKos(src, (w) => { Object.defineProperty(w, "indexedDB", { get() { throw new Error("guvenlik"); } }); });
    assert.deepEqual([r.l, r.s], [KALAN, KALAN], ad + ": indexedDB erişimi hata");
  }
});
