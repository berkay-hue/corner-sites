// node --test src/yerel-temizlik.test.mjs — 29.11 smc denetimi, yalnız ön yüz; statik denetim.
// a) smc-hesap.js ve ust-hesap.js YEREL_ON/YEREL_TAM listeleri birebir aynı; kullanıcıya ait kayıtlar listede, tema/anonim kimlik değil.
// b) Oturum bitince (oturumBitti, /auth/me 401) yerel kayıtlar da silinir; sahip etiketi 'smc-yerel-sahip' hesap değişince temizletir.
// c) Verilerimi indir: this_browser yalnız izin listesinden; oturum jetonu, notlar, biletler asla.
// d) Başka sekmede çıkış/temizlik/hesap değişimi için 'storage' dinleyicisi; 30 sn sekme kilidi.
// e) Stüdyo login_required körlemesine jeton silmez: bir kez /auth/me sorar, 401'de siler.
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
    "smc-konu", "studyo-konu", "studyo-kanca", "smc-yerel-sahip", "studyo-son-linkedin", "studyo-bekleyen-blog", "studyo-medya-12"])
    assert.ok(silinir(h, a), a + " silinmeli");
  for (const a of ["smc-anon", "smc-tema", "smc-dil", "smc-ray", "smc-cerez", "smc-acik", "smc-son", "smc-onz-sessiz",
    "smc-kelime-hizi", "smc-alakasiz-not", "smc-cb-acik", "smc-oturum", "smc-hesap-not"])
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
  assert.match(KABUK, /c==='login_required'\|\|c==='invalid'\)\{oturumSina\(\);aktarimNot\(/);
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
