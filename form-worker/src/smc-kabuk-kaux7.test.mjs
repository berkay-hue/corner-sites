// node --test src/smc-kabuk-kaux7.test.mjs — kaux7 (kaux/YOL.md '### kaux7'; OZ-3, OZ-1.2, OZ-1.3). Ağ yok, sahte DOM.
// 1) Metin: kabukta (studyo-kabuk.js, smc-hesap.js, ust-hesap.js) "Hesap sayfası" / "Account page" yok; cümle "Ayarlar sayfasından" / "from Settings",
//    bağlantı metni var olan UH dizesi "Ayarlar sayfasına git" / "Go to Settings". Başlarken doğrulama satırı (K3) eklenmedi.
// 2) ust-hesap.js dogrulaUyari: bağlantı /hesap/ayarlar#a-dogrula (EN /en/hesap/settings#a-dogrula); uyarı metni ve rolü aynı.
// 3) smc-hesap.js: dogrulaUyar bağlantısı Ayarlar#a-dogrula; dogrulaOdak Ayarlar'da #a-dogrula ile gelince görünür kutuya bir kez odak verir
//    (hash yoksa, kutu gizliyse, başka sayfada ya da ikinci çizimde vermez); iki çağrı yeri (oturumKur → ayarDogrula, modül geç gelirse MOD_HAZIR).
// 4) studyo-kabuk.js: doğrulanmamış üyede Üret'in altında not (#st-dogrula-not) baştan görünür ve #uret aria-describedby'ında; düğme pasif olmaz;
//    403 email_unverified (#form-not, role=alert) gelince not gizlenir, bağ #form-not'a geçer; yeni denemede not geri gelir; doğrulanınca kalkar;
//    doğrulanmış / misafir üyede not yok; öteki describedby kimlikleri korunur.
// 5) Değişmeyenler: sunucu 403 email_unverified, Ayarlar doğrulama kutusu metni, hak/ödeme/yasal dizeleri (özet tabanla aynı).
// 6) ?v: studyo-kabuk.js f68 (20), smc-hesap.js f111 (33), ust-hesap.js f47 (43) TR + EN; eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const UH = oku("assets/ust-hesap.js"), K = oku("assets/studyo-kabuk.js"), J = oku("assets/smc-hesap.js"), HA = oku("assets/hesap-ayar.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };

const YENI_TR = "Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.";
const YENI_EN = "Please verify your email first. You can resend the verification email from Settings.";

/* ---------- sahte DOM (yalnız kullanılan yüzey) ---------- */
function el(tag, ozel = {}) {
  const at = new Map();
  const e = {
    tagName: tag.toUpperCase(), children: [], parentNode: null, hidden: false, className: "", id: "", _text: "", odak: 0,
    get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._text = String(v); this.children = []; },
    setAttribute(a, v) { at.set(a, String(v)); if (a === "id") this.id = String(v); }, getAttribute: (a) => (at.has(a) ? at.get(a) : null),
    hasAttribute: (a) => at.has(a), removeAttribute: (a) => { at.delete(a); },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    insertBefore(c, ref) { c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; },
    get firstChild() { return this.children[0] || null; },
    getClientRects() { return this.hidden ? [] : [1]; }, closest: () => null, contains: () => false, focus() { this.odak++; },
    ...ozel,
  };
  return e;
}

/* ---------- 1) metin ---------- */
test("1) Kabukta 'Hesap sayfası' / 'Account page' yok; yeni cümle ve var olan bağlantı dizesi TR/EN eş", () => {
  for (const [ad, src] of [["studyo-kabuk.js", K], ["smc-hesap.js", J], ["ust-hesap.js", UH]]) {
    assert.ok(!/Hesap sayfa|Account page/.test(src), ad + ": eski terim kaldı");
  }
  /* K: cümle tek yerde (DOGRULA_SOZ), 403 üretim ve stok yolları onu kullanır */
  assert.ok(K.includes(`var DOGRULA_SOZ=T('${YENI_TR}','${YENI_EN}');`));
  assert.ok(K.includes("if(k==='email_unverified'){goster(D.kartVar?'sonuc':'bos',false);durum('');formNot(DOGRULA_SOZ,'uyari');return}"), "403 üretim davranışı aynı");
  assert.ok(K.includes("if(k==='email_unverified')return DOGRULA_SOZ;"), "stok 403 aynı cümle");
  /* J: sözlük çifti ve bağlantı dizesi; eski anahtar yok */
  assert.ok(J.includes(`"${YENI_TR}":"${YENI_EN}",`));
  assert.ok(J.includes('"Ayarlar sayfasına git":"Go to Settings",'));
  assert.ok(!J.includes('"Hesap sayfasına git"'));
  assert.ok(J.includes(`function dogrulaUyar(){bildir('${YENI_TR}','uyari');`));
  /* UH: bağlantı metni ve uyarı cümlesi değişmedi */
  assert.ok(UH.includes("a.textContent=T('Ayarlar sayfasına git','Go to Settings');"));
  assert.ok(UH.includes("T('E-posta adresin henüz doğrulanmadı; içerik üretmeden önce e-postandaki bağlantıya tıkla. ','Your email isn’t verified yet; click the link in your email before creating content. ')"));
  /* K3: Başlarken'e doğrulama satırı eklenmedi (genel-bakis TR/EN: dört adım, "doğrula" yok) */
  for (const p of ["genel-bakis.html", "en/overview.html"]) { const ol = kes(oku(p), '<ol class="rows gb-basla-adimlar">', "</ol>");
    assert.equal((ol.match(/data-adim="/g) || []).length, 4, p); assert.ok(!/dogrula|doğrula|verify/i.test(ol), p); }
});

/* ---------- 2) ust-hesap.js dogrulaUyari ---------- */
const UYARI = kes(UH, "function dogrulaUyari(u){", "  ic.insertBefore(n,ic.firstChild);\n}");
function uyariKur(en) {
  const ic = el("main"), d = { createElement: (t) => el(t), createTextNode: (s) => ({ textContent: s }), activeElement: null };
  ic.querySelector = (s) => ic.children.find((c) => /st-dogrula/.test(c.className)) || null;
  const ctx = Object.assign(Object.create(null), { d, EN: en, T: (tr, e) => (en ? e : tr), odakVer: () => {}, $: (s, r) => (r ? r.querySelector(s) : s === "main#icerik" ? ic : null) });
  vm.runInNewContext(UYARI + "\nthis.dogrulaUyari=dogrulaUyari;", ctx);
  return { ic, f: ctx.dogrulaUyari };
}
test("2) UH dogrulaUyari: bağlantı Ayarlar#a-dogrula (TR/EN), metin ve rol aynı; doğrulanmışta uyarı yok", () => {
  for (const [en, href, metin] of [[false, "/hesap/ayarlar#a-dogrula", "Ayarlar sayfasına git"], [true, "/en/hesap/settings#a-dogrula", "Go to Settings"]]) {
    const x = uyariKur(en);
    x.f({ email_verified: false });
    const n = x.ic.children[0];
    assert.ok(n && /st-dogrula/.test(n.className) && n.getAttribute("role") === "status");
    const a = n.children.find((c) => c.tagName === "A");
    assert.equal(a.href, href); assert.equal(a.textContent, metin);
    const y = uyariKur(en); y.f({ email_verified: true }); assert.equal(y.ic.children.length, 0);
  }
});

/* ---------- 3) smc-hesap.js: dogrulaUyar + dogrulaOdak ---------- */
test("3a) J dogrulaUyar: bildirimde Ayarlar bağlantısı #a-dogrula ile; Ayarlar'da bağlantı yok", () => {
  const F = kes(J, "function dogrulaUyar(){", "}}}");
  for (const [sayfa, dil, beklenen] of [["genel-bakis", "tr", "/hesap/ayarlar#a-dogrula"], ["genel-bakis", "en", "/en/hesap/settings#a-dogrula"], ["ayarlar", "tr", null]]) {
    const p = el("p"), b = [];
    const ctx = Object.assign(Object.create(null), { SAYFA: sayfa, d: { createTextNode: (s) => ({ textContent: s }) }, bildir: (m, tur) => b.push([m, tur]), $: (s) => (s === "#not p" ? p : null),
      t: (s) => s, yol: (k) => (k === "ayarlar" ? (dil === "en" ? "/en/hesap/settings" : "/hesap/ayarlar") : "/"),
      el: (tag, cls, txt, at) => { const e = el(tag); e.className = cls; e.textContent = txt; for (const k in at) e[k] = at[k]; return e; } });
    vm.runInNewContext(F + "\ndogrulaUyar();", ctx);
    assert.deepEqual(b, [[YENI_TR, "uyari"]]);
    const a = p.children.find((c) => c.tagName === "A");
    if (beklenen == null) assert.equal(a, undefined); else { assert.equal(a.href, beklenen); assert.equal(a.textContent, "Ayarlar sayfasına git"); }
  }
});

const ODAK = kes(J, "var DOGRULA_ODAK=false;", "try{k.focus()}catch(e){}\n}");
function odakKur({ sayfa = "ayarlar", hash = "#a-dogrula", gizli = false, kutu = true } = {}) {
  const k = el("div", { id: "a-dogrula" }); k.hidden = gizli;
  const ctx = Object.assign(Object.create(null), { SAYFA: sayfa, location: { hash }, $: (s) => (s === "#a-dogrula" && kutu ? k : null) });
  vm.runInNewContext(ODAK + "\nthis.dogrulaOdak=dogrulaOdak;", ctx);
  return { k, f: ctx.dogrulaOdak };
}
test("3b) J dogrulaOdak: #a-dogrula ile gelince görünür kutuya bir kez odak (tabindex=-1); öteki durumlarda odak yerinde", () => {
  const x = odakKur(); x.f(); assert.equal(x.k.odak, 1); assert.equal(x.k.getAttribute("tabindex"), "-1");
  x.f(); assert.equal(x.k.odak, 1, "ikinci çizim (sekme dönüşü tazelemesi) odağı çekmez");
  const h = odakKur({ hash: "#ornek&a-dogrula" }); h.f(); assert.equal(h.k.odak, 1, "örnek kip hash'iyle birlikte");
  for (const o of [{ hash: "" }, { hash: "#sil" }, { gizli: true }, { sayfa: "genel-bakis" }, { kutu: false }]) {
    const y = odakKur(o); y.f(); assert.equal(y.k.odak, 0, JSON.stringify(o));
  }
  /* gizli kutu (doğrulanmış): ilk çizimden sonra doğrulama düşse bile sonradan odak çalınmaz */
  const g = odakKur({ gizli: true }); g.f(); g.k.hidden = false; g.f(); assert.equal(g.k.odak, 0);
  /* iki çağrı yeri: kutu çizildikten hemen sonra */
  assert.ok(J.includes("function ayarDogrula(){var m=MODS['hesap-ayar.js'];if(m){var k=$('#a-dogrula'),kOdak=!!k&&d.activeElement===k;m.dogrulaDurum();\n  if(kOdak&&k.hidden){var y=$('#eposta-degis-ac');if(y)y.focus()}dogrulaOdak();ayUstHazir()}}"));
  assert.ok(J.includes("'hesap-ayar.js':function(m){if(KULLANICI){m.dogrulaDurum();dogrulaOdak();ayUstHazir()}}"));
});

/* inceleme #1: odak kutunun kendisindeyken adres doğrulanıp kutu gizlenirse odak "E-postayı değiştir"e döner (kutudaki düğme kuralıyla aynı) */
const AYAR = kes(J, "function ayarDogrula(){", "ayUstHazir()}}");
function ayarKur({ odakKutuda = true, gizlenir = true, degisVar = true } = {}) {
  const k = el("div", { id: "a-dogrula" }), y = el("button", { id: "eposta-degis-ac" }), c = [];
  const d = { activeElement: odakKutuda ? k : null };
  const ctx = Object.assign(Object.create(null), { d, $: (s) => (s === "#a-dogrula" ? k : s === "#eposta-degis-ac" && degisVar ? y : null),
    MODS: { "hesap-ayar.js": { dogrulaDurum: () => { c.push("durum"); if (gizlenir) k.hidden = true; } } },
    dogrulaOdak: () => c.push("odak"), ayUstHazir: () => c.push("ust") });
  vm.runInNewContext(AYAR + "\nthis.ayarDogrula=ayarDogrula;", ctx);
  ctx.ayarDogrula();
  return { k, y, c };
}
test("3c) J ayarDogrula (inceleme #1): kutu odaktayken gizlenirse odak 'E-postayı değiştir'e; öteki durumlarda odağa dokunulmaz", () => {
  const a = ayarKur(); assert.equal(a.y.odak, 1); assert.deepEqual(a.c, ["durum", "odak", "ust"]);
  for (const o of [{ odakKutuda: false }, { gizlenir: false }]) { const b = ayarKur(o); assert.equal(b.y.odak, 0, JSON.stringify(o)); assert.deepEqual(b.c, ["durum", "odak", "ust"]); }
  const n = ayarKur({ degisVar: false }); assert.equal(n.y.odak, 0, "düğme yoksa hata yok");
});

/* ---------- 4) studyo-kabuk.js: form notu ---------- */
const NOT = kes(K, "function formNot(m,tur){", "{formNot('');return}\n  dogrulaNotEsitle()}");
function formKur(en = false, ilkDesc = null) {
  const kap = el("div"), uret = el("button", { id: "uret" }), alt = el("p", { id: "st-form-alt" }), fn = el("p", { id: "form-not" });
  kap.appendChild(uret); kap.appendChild(alt); kap.appendChild(fn);
  if (ilkDesc) uret.setAttribute("aria-describedby", ilkDesc);
  const ctx = Object.assign(Object.create(null), { d: { createElement: (t) => el(t) }, T: (tr, e) => (en ? e : tr), uretB: uret, formNotEl: fn });
  vm.runInNewContext(NOT + "\nthis.formNot=formNot;this.dogrulaUye=dogrulaUye;this.SOZ=DOGRULA_SOZ;", ctx);
  const not = () => kap.children.find((c) => c.id === "st-dogrula-not") || null;
  return { kap, uret, alt, fn, not, ctx, desc: () => uret.getAttribute("aria-describedby") };
}
/* li2ux10: üretimden önceki not kısa cümle + "Ayarlar’ı aç" bağlantısı; 403 cümlesi aynen kalır, sonuna aynı bağlantı eklenir */
const KISA_TR = "Üretmeden önce e-postanı doğrula.", KISA_EN = "Verify your email before generating.";
const BAG_TR = " Ayarlar’ı aç", BAG_EN = " Open Settings";
const bagDogru = (p, en) => { assert.equal(p.children.length, 1); assert.equal(p.children[0].tagName, "A"); assert.equal(p.children[0].href, en ? "/en/hesap/settings#a-dogrula" : "/hesap/ayarlar#a-dogrula"); };
test("4a) K: doğrulanmamış üye → not Üret'in altında baştan görünür, #uret aria-describedby'ında; düğme pasif değil; hak satırı aynı", () => {
  for (const en of [false, true]) {
    const x = formKur(en, "st-form-alt");
    x.ctx.dogrulaUye({ id: 7, email_verified: false });
    const n = x.not();
    assert.ok(n, "not oluştu");
    assert.equal(n.tagName, "P"); assert.equal(n.className, "not not-uyari st-dogrula-not"); assert.equal(n.hidden, false);
    assert.equal(n.textContent, en ? KISA_EN + BAG_EN : KISA_TR + BAG_TR); bagDogru(n, en);
    assert.equal(n.getAttribute("role"), null, "canlı bölge değil (açılışta okunmaz)");
    assert.deepEqual(x.kap.children.map((c) => c.id), ["uret", "st-form-alt", "st-dogrula-not", "form-not"], "Üret'in altında, #form-not'tan önce");
    assert.equal(x.desc(), "st-form-alt st-dogrula-not", "öteki kimlik korunur");
    assert.equal(x.uret.getAttribute("aria-disabled"), null, "düğme pasif olmaz");
    assert.equal(x.alt.textContent, ""); assert.equal(x.alt.children.length, 0);
    /* ikinci olay: çift not yok */
    x.ctx.dogrulaUye({ id: 7, email_verified: false });
    assert.equal(x.kap.children.filter((c) => c.id === "st-dogrula-not").length, 1);
    assert.equal(x.desc(), "st-form-alt st-dogrula-not");
  }
});
test("4b) K: Üret → 403 email_unverified → not gizlenir, bağ #form-not'a; yeni deneme → not geri; doğrulanınca not ve bağ kalkar", () => {
  const x = formKur(false);
  x.ctx.dogrulaUye({ email_verified: false });
  assert.equal(x.desc(), "st-dogrula-not");
  x.ctx.formNot(""); /* dogrula() başta temizler */
  assert.equal(x.not().hidden, false);
  x.ctx.formNot(x.ctx.SOZ, "uyari"); /* 403 yolu (bugünkü gibi role=alert'te) */
  assert.equal(x.fn.textContent, YENI_TR + BAG_TR); bagDogru(x.fn, false); assert.equal(x.fn.className, "not not-uyari");
  assert.equal(x.not().hidden, true, "aynı cümle iki kez görünmez");
  assert.equal(x.desc(), "form-not");
  x.ctx.formNot("Başka bir hata.", "hata");
  assert.equal(x.not().hidden, false); assert.equal(x.desc(), "st-dogrula-not");
  x.ctx.dogrulaUye({ email_verified: true });
  assert.equal(x.not().hidden, true); assert.equal(x.desc(), null);
});
test("4d) K (inceleme #2): 403 cümlesi dururken doğrulanınca #form-not temizlenir; eski sunucu/misafir olayında ve başka hatada kalır", () => {
  for (const en of [false, true]) {
    const x = formKur(en);
    x.ctx.dogrulaUye({ email_verified: false }); x.ctx.formNot(x.ctx.SOZ, "uyari");
    x.ctx.dogrulaUye({ email_verified: true });
    assert.equal(x.fn.textContent, ""); assert.equal(x.fn.className, "not"); assert.equal(x.not().hidden, true); assert.equal(x.desc(), null);
  }
  for (const u of [{ id: 7 }, null]) {
    const x = formKur(false);
    x.ctx.dogrulaUye({ email_verified: false }); x.ctx.formNot(x.ctx.SOZ, "uyari"); x.ctx.dogrulaUye(u);
    assert.equal(x.fn.textContent, YENI_TR + BAG_TR, JSON.stringify(u) + ": 403 cümlesi kalır");
  }
  const z = formKur(false);
  z.ctx.dogrulaUye({ email_verified: false }); z.ctx.formNot("Başka bir hata.", "hata"); z.ctx.dogrulaUye({ email_verified: true });
  assert.equal(z.fn.textContent, "Başka bir hata.", "başka hata silinmez");
});
test("4c) K: doğrulanmış üye, alanı olmayan eski sunucu ve misafir → not yok, describedby dokunulmaz", () => {
  for (const u of [{ email_verified: true }, { id: 7 }, null, undefined]) {
    const x = formKur(false, "st-form-alt");
    x.ctx.dogrulaUye(u); x.ctx.formNot("x", "hata"); x.ctx.formNot("");
    assert.equal(x.not(), null, JSON.stringify(u)); assert.equal(x.desc(), "st-form-alt");
  }
  /* kurulum: açılışta smcUye (UH önce çözdüyse) ve sonraki 'smc-uye' olayı */
  assert.ok(K.includes("if(uretB){dogrulaUye(window.smcUye);d.addEventListener('smc-uye',function(e){dogrulaUye(e.detail)})}"));
  /* uretAciklama'nın kimlik listesi aynı (hak satırı, duvar, kota uyarısı) */
  assert.ok(K.includes("var IDS=['st-form-alt','duvar-baslik','st-kota-uyari-b'];"));
});

/* ---------- 5) değişmeyenler ---------- */
const HAK_ODEME_YASAL = /hak|kald|plan|ödem|öde|fiyat|abonel|fatura|iade|yasal|gizlilik|koşul|sözleşme|kvkk|çerez|credit|quota|payment|pay |price|pricing|billing|subscri|invoice|refund|legal|privacy|terms|cookie|remaining|left/i;
const metinOzet = (src) => { const out = []; for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g)) { const t = m[0], i = t.slice(1, -1); if (/ |[^\x00-\x7f]/.test(i) && HAK_ODEME_YASAL.test(i)) out.push(t); } return createHash("sha256").update(out.join("\n")).digest("hex").slice(0, 16); };
test("5) Sunucu 403 email_unverified, Ayarlar doğrulama kutusu metni ve hak/ödeme/yasal dizeleri aynı", () => {
  const W = readFileSync(new URL("./index.js", import.meta.url), "utf8");
  assert.ok(W.includes('return json({ ok: false, error: "email_unverified" }, 403, origin);'));
  assert.ok(HA.includes("t('E-posta adresin henüz doğrulanmadı. İçerik üretmek için e-postandaki bağlantıya tıkla; bağlantı 24 saat geçerli.')"));
  assert.ok(HA.includes("t('Doğrulama e-postasını yeniden gönder')"));
  for (const p of ["hesap/ayarlar.html", "en/hesap/settings.html"]) assert.ok(oku(p).includes('<div class="bildirim bildirim-uyari" id="a-dogrula" role="status" hidden></div>'), p);
  /* kv2ux9: üretim hatası gövdesi geldi ("Yapay zekâ yanıt vermedi…"). Süzgeç "Yapay " içindeki "pay " parçasını yakaladığı için özet değişti;
     hak, ödeme ve yasal cümleler bayt bayt aynı (eklenen tek dize bu, silinen yok). */
  // dalga1d: studyo-kabuk.js özeti yalnız "…tekrar deneyebilirsin." → "…yeniden deneyebilirsin." için yenilendi; hak, ödeme ve yasal cümleler bayt bayt aynı
  // dalga3f: özet yalnız düğme sözü "Tekrar dene · 1 hak" → "Yeniden dene · 1 hak" (ve aria adı) için yenilendi; hak sayısı ve öteki hak, ödeme, yasal cümleler bayt bayt aynı
  const BEK = { "ust-hesap.js": ["9a8ed0b4defd24f7", UH], "studyo-kabuk.js": ["8860e213cbbf33c7", K], "smc-hesap.js": ["878965080635a8b5", J] };
  for (const [ad, [oz, src]] of Object.entries(BEK)) assert.equal(metinOzet(src), oz, ad);
});

/* ---------- 6) ?v ---------- */
test("6) ?v: studyo-kabuk.js f68 (20), smc-hesap.js f111 (33), ust-hesap.js f47 (43) TR + EN; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const V = { "studyo-kabuk.js": ["f82", 20], "smc-hesap.js": ["f122", 35], "ust-hesap.js": ["f59", 45] };
  for (const [f, [v, n]] of Object.entries(V)) {
    const re = new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g");
    let say = 0;
    for (const p of html) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + f); say++; }
    assert.equal(say, n, f);
  }
  for (const [p, en] of [["index.html", "en/index.html"], ["video.html", "en/video.html"], ["gorsel.html", "en/visual.html"], ["hesap/ayarlar.html", "en/hesap/settings.html"]])
    for (const x of [p, en]) assert.ok(oku(x).includes('/assets/ust-hesap.js?v=f59" defer'), x);
});
