// SMC Kütüphane K1 (Dalga 2, 21.12): istemci sadeleşmesi — yalnız ön yüz (varlik-cop.js f1 + varlik-sayfa.js f6 + varlik.css f3 +
// kutuphane.html / en/library.html). Sunucu kodu değişmez (sözleşme form-worker/src/varlik.js #953, göç 0055).
// a) varlik-cop.js: jsonIstek varlik.js'tekinin aynısı; uçlar /sil /geri /kalici-sil /cop-bosalt ?cop=1; destek üç durumlu
//    (null/true/false); cop_kota'sız 200 = eski worker → destek false; cop'suz silme → kalıcı; boşaltma en çok 10 tur.
// b) varlik-sayfa.js: ⋯ aria-label TR+EN, Geri al toast'ı 8 sn, eski worker'da onaylı kalıcı silme (silSor), ck-seg süzgeç sırası.
// c) Sayfalar: ?v sabitleri, betik sırası, çöp diyaloğu kimlikleri tek; innerHTML/confirm/alert yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const COP = oku("assets/varlik-cop.js");
const SAYFA = oku("assets/varlik-sayfa.js");
const VJS = oku("assets/varlik.js");
const CSS = oku("assets/varlik.css");
const TR = oku("kutuphane.html");
const EN = oku("en/library.html");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const duz = (s) => s.split("\n").map((x) => x.trim()).join("\n");
const bekle = (ms = 5) => new Promise((r) => setTimeout(r, ms));

/* ---------- a) varlik-cop.js ---------- */
test("a1: jsonIstek/apiTaban/tok varlik.js'tekiyle aynı", () => {
  for (const ad of ["function jsonIstek(", "function apiTaban(", "function tok("]) {
    assert.equal(duz(kes(COP, ad)), duz(kes(VJS, ad)), ad);
  }
});

test("a2: uçlar ve tur sınırı", () => {
  for (const s of ["'/geri'", "'/kalici-sil'", "'/cop-bosalt'", "'?cop=1'", "['cop=1']", "tur<10", "'/sil'"]) {
    assert.ok(COP.includes(s), s);
  }
  assert.ok(!/innerHTML|confirm\(|alert\(/.test(COP), "cop: innerHTML/confirm/alert yok");
});

function copKur(yanit) {
  const cagri = [];
  const fetch = (url, o) => {
    cagri.push({ url, method: o.method, body: o.body, auth: o.headers.Authorization });
    const r = yanit(url, o, cagri.length);
    return Promise.resolve({ ok: r.s >= 200 && r.s < 300, status: r.s, json: () => Promise.resolve(r.j) });
  };
  const depo = { getItem: (k) => (k === "smc-oturum" ? "A".repeat(43) : null) };
  const ctx = {
    window: {},
    document: { querySelector: (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.ornek.test/" } : null) },
    sessionStorage: depo, localStorage: depo, fetch, AbortController, setTimeout, clearTimeout, Promise, JSON, encodeURIComponent, String, Array,
  };
  vm.createContext(ctx);
  vm.runInContext(COP, ctx);
  return { VC: ctx.window.smcVarlikCop, cagri, ctx };
}

test("a3: cop_kota'sız 200 (eski worker) → destek false", async () => {
  const { VC, cagri } = copKur(() => ({ s: 200, j: { varliklar: [{ id: "a" }], sonraki: null, kota: {} } }));
  assert.equal(VC.destek(), null);
  const r = await VC.durumAl();
  assert.equal(r.destek, false);
  assert.equal(VC.destek(), false);
  assert.equal(cagri[0].url, "https://api.ornek.test/app/varlik?cop=1");
  assert.equal(cagri[0].auth, "Bearer " + "A".repeat(43));
});

test("a4: cop_kota'lı 200 → destek true, adet", async () => {
  const { VC } = copKur(() => ({ s: 200, j: { varliklar: [], sonraki: null, kota: {}, cop_kota: { adet: 3, adet_max: 100 } } }));
  const r = await VC.durumAl();
  assert.equal(r.destek, true);
  assert.equal(VC.adet(), 3);
});

test("a5: 503 not_ready → destek false; 403 plan → değişmez", async () => {
  let s = 403;
  const { VC } = copKur(() => ({ s, j: { error: s === 503 ? "not_ready" : "plan_required" } }));
  await VC.durumAl();
  assert.equal(VC.destek(), null);
  s = 503;
  await VC.durumAl();
  assert.equal(VC.destek(), false);
});

test("a6: cop'suz silme → kalıcı (destek false); cop:true → çöpe (destek true)", async () => {
  let cop = false;
  const { VC, cagri } = copKur(() => ({ s: 200, j: cop ? { ok: true, id: "x", silindi: true, cop: true, kalan_gun: 30 } : { ok: true, id: "x", silindi: true } }));
  let j = await VC.copeTasi("x");
  assert.equal(j.kalici, true);
  assert.equal(VC.destek(), false);
  assert.equal(cagri[0].url, "https://api.ornek.test/app/varlik/x/sil");
  assert.equal(cagri[0].method, "POST");
  cop = true;
  j = await VC.copeTasi("x");
  assert.equal(j.kalici, false);
  assert.equal(VC.destek(), true);
  assert.equal(VC.adet(), 1);
});

test("a7: geri al ve kalıcı sil uçları; 409 kota döner", async () => {
  const { VC, cagri } = copKur((url) => (url.endsWith("/geri") ? { s: 409, j: { error: "kota", neden: "adet", max: 100 } } : { s: 200, j: { ok: true, id: "y", silindi: true, kalici: true } }));
  const g = await VC.geriAl("y z");
  assert.equal(g.ok, false);
  assert.equal(g.error, "kota");
  assert.equal(g._s, 409);
  assert.equal(cagri[0].url, "https://api.ornek.test/app/varlik/y%20z/geri");
  const k = await VC.kaliciSil("y");
  assert.equal(k.silindi, true);
  assert.equal(cagri[1].url, "https://api.ornek.test/app/varlik/y/kalici-sil");
});

test("a8: boşaltma kalan true iken sürer, en çok 10 tur", async () => {
  let n = 0;
  const { VC, cagri } = copKur(() => { n++; return { s: 200, j: { ok: true, silinen: 200, kalan: n < 3 } }; });
  let r = await VC.bosalt();
  assert.equal(r.ok, true);
  assert.equal(r.silinen, 600);
  assert.equal(r.kalan, false);
  assert.equal(cagri.length, 3);
  assert.ok(cagri.every((c) => c.url === "https://api.ornek.test/app/varlik/cop-bosalt" && c.method === "POST"));
  const b = copKur(() => ({ s: 200, j: { ok: true, silinen: 200, kalan: true } }));
  r = await b.VC.bosalt();
  assert.equal(b.cagri.length, 10);
  assert.equal(r.kalan, true);
  assert.equal(r.silinen, 2000);
});

test("a9: api-base yoksa ağ hatası (istek atılmaz)", async () => {
  const { VC, cagri, ctx } = copKur(() => ({ s: 200, j: {} }));
  ctx.document.querySelector = () => null;
  const j = await VC.geriAl("q");
  assert.equal(j.error, "network");
  assert.equal(cagri.length, 0);
  await bekle();
});

/* ---------- b) varlik-sayfa.js ---------- */
test("b1: ⋯ menü aria-label TR+EN; menü öğeleri", () => {
  assert.ok(SAYFA.includes("L(ad+' için işlemler','Actions for '+ad)"));
  for (const s of ["'Düzenle','Edit'", "'Çöp kutusuna taşı','Move to trash'", "'Geri al','Undo'"]) assert.ok(SAYFA.includes(s), s);
  assert.ok(/'İndir'\s*,\s*'Download'/.test(SAYFA), "İndir");
});

test("b2: Geri al toast'ı süresiz (puan turu 2 inceleme: kit varsayılanı, eylemli toast kapatılana kadar kalır; WCAG 2.2.1)", () => {
  assert.ok(!SAYFA.includes("GERI_SURE"));
  /* ktux12: Geri al yalnız geri alınabilen (tasinan − kalici) dosyalar varken; sure verilmez (kit varsayılanı) */
  assert.ok(SAYFA.includes("if(geri.length){o.eylem=L('Geri al','Undo');o.eylemFn=function(){geriAlCalis(geri,geri.map(function(id){return kayit.get(id).v}))}}"));
});

test("b3: eski worker → onaylı kalıcı silme (silSor)", () => {
  assert.ok(SAYFA.includes("if(!VC||VC.destek()===false){silSor(ids,tetik);return}"));
  const s = kes(SAYFA, "function silSor(");
  assert.ok(s.includes("a.dlgAc(dSil,tetik)"), "silSor onay diyaloğunu açar");
  assert.ok(SAYFA.includes("var dSil=$('#dlg-vk-sil')"));
  assert.ok(s.includes("kalıcı olarak silinecek") && s.includes("permanently deleted"));
});

test("b4: süzgeç sırası Tümü | Görsel | Video | Logo | PDF (ck-seg; ktux1: Belge → kartla aynı PDF)", () => {
  const i = SAYFA.indexOf("var SUZ=");
  assert.ok(i >= 0);
  const satir = SAYFA.slice(i, SAYFA.indexOf(";", i));
  const sira = [...satir.matchAll(/\['(\w+)'/g)].map((m) => m[1]);
  assert.deepEqual(sira, ["tumu", "gorsel", "video", "logo", "pdf"]);
  assert.ok(satir.includes("['pdf',TUR_AD.pdf]") && !satir.includes("'Belge'") && !satir.includes("'Document'"));
  assert.ok(SAYFA.includes("ck-seg"));
  assert.ok(SAYFA.includes("'ck-secim'"));
});

test("b5: innerHTML/confirm/alert yok; metin textContent ile", () => {
  assert.ok(!/innerHTML|insertAdjacentHTML|confirm\(|alert\(/.test(SAYFA));
  assert.ok(SAYFA.includes("textContent"));
});

/* ---------- c) sayfalar ---------- */
for (const [ad, html] of [["kutuphane.html", TR], ["en/library.html", EN]]) {
  test("c1: " + ad + " ?v sabitleri ve betik sırası", () => {
    assert.ok(html.includes('/assets/varlik.css?v=f46"'));
    assert.ok(html.includes('/assets/varlik-cop.js?v=f10"'));
    assert.ok(html.includes('/assets/varlik-sayfa.js?v=f55"'));
    const yay = html.indexOf("/assets/varlik-yayin.js"), cop = html.indexOf("/assets/varlik-cop.js"), say = html.indexOf("/assets/varlik-sayfa.js");
    assert.ok(yay > 0 && yay < cop && cop < say, "varlik-yayin < varlik-cop < varlik-sayfa");
  });
  test("c2: " + ad + " çöp diyaloğu K2'de sayfa içi görünüme taşındı; silme diyaloğu tek", () => {
    assert.equal(html.split('id="dlg-vk-cop"').length - 1, 0, "dlg-vk-cop kalktı (K2 görünümü)");
    assert.equal(html.split('id="dlg-vk-sil"').length - 1, 1, "dlg-vk-sil");
    for (const id of ["vk-cop-b", "vk-cop-liste", "vk-cop-bos", "vk-cop-bosalt"]) {
      assert.ok(!html.includes('id="' + id + '"'), id + " HTML'de değil");
      assert.ok(SAYFA.includes("id:'" + id + "'"), id + " varlik-sayfa.js'te kurulur");
    }
  });
}

test("c3: CSS z-index yalnız kit belirteci; eski sınıflar kalktı", () => {
  for (const m of CSS.matchAll(/z-index:([^;}]+)/g)) assert.match(m[1].trim(), /^var\(--ck-z-[a-z-]+\)$/);
  for (const s of [".vk-ust", ".vk-suzgec", ".vk-toplu", ".vk-eylem"]) assert.ok(!CSS.includes(s + "{") && !CSS.includes(s + " "), s);
  assert.ok(CSS.includes(".vk-secbar"));
});

/* ---------- d) inceleme düzeltmeleri ---------- */
test("d1: arama açıkken devam sayfaları sırayla, en çok ARA_MAX kez yüklenir; boş metin 'yüklenenler arasında'", () => {
  assert.ok(SAYFA.includes("var ARA_MAX=10,araSayfa=0;"));
  assert.ok(kes(SAYFA, "function araDevam(").includes("if(S.ara&&S.sonraki&&araSayfa<ARA_MAX&&!a.ORNEK){araSayfa++;yukleListe(true)}"));
  const y = kes(SAYFA, "function yukleListe(");
  assert.ok(y.includes("if(!devam){S.ogeler=[];araSayfa=0}") && y.includes("araDevam();"));
  assert.ok(kes(SAYFA, "function araUygula(").includes("araDevam();"));
  const c = kes(SAYFA, "function ciz(") + kes(SAYFA, "function izgaraSonra("), bc = kes(SAYFA, "function bosCiz("); /* ktux5: boş metinler bosCiz'de (ck-durum kartı); ktux11: ciz'in sonu izgaraSonra */
  assert.ok(bc.includes("Yüklenen dosyalar arasında eşleşme yok") && bc.includes("No match among the loaded files"));
  assert.ok(c.includes("dahaB.hidden=!S.sonraki;"));
});

test("d2: Yayınla meşguliyeti görünür düğmede (menü kapanınca ⋯); boş <li> kalmaz", () => {
  assert.ok(SAYFA.includes("yayinla(id,b,tetik)}"));
  const y = kes(SAYFA, "function yayinla(");
  assert.ok(y.includes("m=m||b;") && y.includes("a.bosMu(m)") && y.includes("a.mesgul(m,"));
  assert.ok(y.includes("b.getAttribute('data-pasif')==='1'"), "pasif bilgisi menü öğesinde");
  const k = kes(SAYFA, "function yayinKaldir(");
  assert.ok(k.includes("'ck-acilir__liste'") && k.includes("tagName==='LI'"));
});

test("d3: çöp desteği bilinmiyorken silme metni kesin 'kalıcı' demez; yanıt cop:true ise Geri al", () => {
  const s = kes(SAYFA, "function silSor(");
  assert.ok(s.includes("VC.destek()===null"));
  assert.ok(s.includes("Çöp kutusuna ulaşılamadı") && s.includes("The trash could not be reached"));
  assert.ok(SAYFA.includes("var silFn=VC?VC.copeTasi:V.sil;"));
  assert.ok(SAYFA.includes("eylemFn:function(){geriAlCalis(copa)},odakGeri:h}"));
});

test("d4: çöpe taşıma tümüyle başarısızsa da liste (yerinde; ktux11) ve sayaç yenilenir", () => {
  const s = kes(SAYFA, "function copeTasiCalis(");
  /* ktux11 (HI-2): liste ilk 50'ye dönmez — kalmayanlar yerinde çıkar, kota arkada */
  assert.ok(s.includes("if(hata&&!geri.length&&!yarim.length&&!budanan){tasiHataYaz(hata);ogeCikar(giden);if(S.secKip&&!S.secili.size)secKipAyarla(false);copSayac();if(!kotaYeni(sonKota))kotaTazele();odakDon();return}"));
});

test("d5: kit onayı yoksa sessiz kalınmaz (onaySiz); kart kimlikleri sayaçla benzersiz", () => {
  assert.ok(!SAYFA.includes("Promise.resolve(false);\n      onay"));
  assert.equal(SAYFA.split("tehlike:true}):onaySiz();").length - 1, 2);
  assert.ok(kes(SAYFA, "function onaySiz(").includes("Onay penceresi açılamadı") );
  assert.ok(SAYFA.includes("var gid=String(++gidNo);"));
  assert.ok(!/id\.replace\(\/\[\^A-Za-z0-9_-\]\/g/.test(SAYFA), "kimlik id'den türetilmez");
});

test("d6: 360 px'te tür süzgeci sarar; Marka kiti özetinde ipucu + açılır işareti", () => {
  assert.ok(CSS.includes("#vk-kok .ck-seg.vk-tur{display:inline-flex;flex-wrap:wrap;max-width:100%"));
  assert.ok(CSS.includes(".vk-kit-ac__ozet::-webkit-details-marker{display:none}"));
  assert.ok(CSS.includes(".vk-kit-ac[open]>.vk-kit-ac__ozet::after{"));
  assert.ok(/prefers-reduced-motion:reduce\)\{[^}]*\.vk-kit-ac__ozet::after\{transition:none\}/.test(CSS));
  assert.ok(SAYFA.includes("L('logo, renk, yazı tipi','logo, colors, fonts')"), "ktux1: EN colors (VK ile aynı)");
});
