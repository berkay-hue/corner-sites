// node --test src/studyo-l16.test.mjs — 23.12 Stüdyo L16 [ortak] marka sesi tek kontrol (liux YOL §1 L16) + L15 eki (kabuk köprü işareti).
// A4-1 (smc-ses.js, index TR/EN): tek "Marka sesi" select (kit .ck-secim); sonda "Yeni marka sesi ekle…" (dialog#ses'i açar, select önceki
//       değere döner; tarayıcı profili zaten varsa yok: tek profil yuvası, satırdaki "Düzenle" kullanılır); "Tarayıcı profili: <ad> · Düzenle"
//       satırı yalnız profil varken (btn-metin, bağlantı görünümü); hiç anlamlı seçenek yokken select gizli, #ses-ac tek btn-cizgi
//       "Marka sesi ekle". IG/Reels (#ses-sec yok) eski satırla kalır.
// A4-2 (studyo-linkedin.css): etiket üstte (.st-alan/.st-etiket), select tam genişlik, 16 px (.st-girdi; 14 px kısmı atıldı).
// L15 eki (studyo-kabuk.js): üretim sürerken "Eklemeden dön" çıkış onayından geçer; "Onayla" → 'studyo-li-donus' silinir, "Vazgeç" → kalır.
// Ses verisi/istem (stilAl, kaynak, stilMetni, etkin, voice) DEĞİŞMEZ: kaynak parmak izleriyle kilitli.
// smc-ses.js fonksiyonları kaynaktan kesilip küçük sahte DOM'da çalıştırılır (studyo-l15.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const SES = oku("assets/smc-ses.js");
const KABUK = oku("assets/studyo-kabuk.js");
const LICSS = oku("assets/studyo-linkedin.css");
const TR = oku("index.html"), EN = oku("en/index.html");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- küçük sahte DOM ---- */
function oge(tag, o = {}) {
  const e = {
    tagName: tag.toUpperCase(), id: o.id || "", className: o.cls || "", hidden: !!o.hidden, children: [], parentNode: null, attrs: {}, _t: "", odak: 0,
    get firstChild() { return this.children[0] || null; },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._t = String(v); this.children = []; },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) { this.children.splice(this.children.indexOf(c), 1); c.parentNode = null; return c; },
    closest(sel) { let x = this; while (x) { if (eslesir(x, sel)) return x; x = x.parentNode; } return null; },
    focus() { this.odak++; dok.activeElement = this; }
  };
  return e;
}
function eslesir(x, sel) {
  return sel.split(",").some((s) => { s = s.trim(); if (s === "[hidden]") return !!x.hidden; if (s[0] === "#") return x.id === s.slice(1); if (s[0] === ".") return (" " + x.className + " ").includes(" " + s.slice(1) + " "); return x.tagName === s.toUpperCase(); });
}
const dok = { activeElement: null, createElement: (t) => oge(t) };
/* select: value yalnız var olan seçeneğe ayarlanır (tarayıcı gibi) */
function secici() {
  const s = oge("select", { id: "ses-sec" }); let v = "";
  const tum = () => s.children.flatMap((c) => (c.tagName === "OPTGROUP" ? c.children : [c]));
  Object.defineProperty(s, "value", { get: () => v, set: (x) => { v = tum().some((o) => o.value === x) ? x : ""; } });
  s.secenekler = () => tum().map((o) => o.value + "=" + o.textContent);
  return s;
}
function satirKur(profilSatiri) {
  const sat = oge("div", { id: "ses-satir", cls: "ses-satir" });
  const sc = sat.appendChild(oge("div", { cls: "st-alan ses-secim" }));
  const ck = sc.appendChild(oge("span", { cls: "ck-secim" }));
  const sel = ck.appendChild(secici());
  const dr = sat.appendChild(oge("p", { cls: "ses-durum", hidden: !profilSatiri }));
  const et = dr.appendChild(oge("span", { id: "ses-etiket" })), ad = dr.appendChild(oge("span", { id: "ses-ad", cls: "ses-ad" })), nk = dr.appendChild(oge("span"));
  const ac = dr.appendChild(oge("button", { id: "ses-ac", cls: "btn btn-cizgi btn-kucuk" }));
  ac.setAttribute("aria-describedby", "ses-etiket ses-ad");
  return { sat, sc, sel, dr, et, ad, nk, ac };
}
const HAZIR = [{ id: "kurumsal-b2b", ad: { tr: "Kurumsal B2B", en: "Corporate B2B" } }, { id: "samimi-kobi", ad: { tr: "Samimi KOBİ", en: "Friendly SMB" } }];
function ortam({ en = false, yerel = false, hesap = false, hesapAcik = hesap, hazir = HAZIR, secim = null } = {}) {
  const u = satirKur(true);
  const ozet = oge("span", { id: "ses-sec-ozet" });
  const ctx = {
    d: dok, EN: en, secEl: u.sel, secOzet: ozet, hesap: { durum: hesapAcik ? "acik" : "bilinmez", voice: hesap ? { sector: "tech", tones: ["net"], samples: [], banned: [] } : null },
    T: (a, b) => (en ? b : a), $: (s) => (s === "#ses-ac" ? u.ac : null),
    hesapDolu: (v) => !!(v && (v.sector || v.tones.length)), yerelVar: () => yerel, hazirlar: () => hazir,
    dil: (o) => (o && typeof o === "object" ? (en ? o.en : o.tr) : o), oku: () => (yerel ? { name: "Ada Yazılım" } : null),
    etkin: () => secim || (yerel ? { tur: "yerel", id: null } : hesap ? { tur: "hesap", id: null } : { tur: "yok", id: null }), Array
  };
  vm.createContext(ctx);
  vm.runInContext([kes(SES, "function secAnahtar("), kes(SES, "function secenek("), kes(SES, "function secDoldur("), kes(SES, "function yeniEtiket("),
    kes(SES, "function secDeger("), "var acTarif=null;", kes(SES, "function kipYaz("), kes(SES, "function odakHedef("),
    kes(SES, "var tusAn="), kes(SES, "function yeniAc("), kes(SES, "function yeniBekle("), kes(SES, "function ozetGeri(")].join("\n"), ctx);
  return { ctx, u, ozet };
}

test("A4-1 secDoldur: hazır sesler varken select görünür; sonda 'Yeni marka sesi ekle…'; profil satırı gizli (TR + EN)", () => {
  for (const en of [false, true]) {
    const { ctx, u } = ortam({ en });
    ctx.secDoldur();
    const s = u.sel.secenekler();
    assert.equal(s.at(-1), en ? "yeni:=Add a new brand voice…" : "yeni:=Yeni marka sesi ekle…");
    assert.equal(s.at(-2), en ? "yok:=None" : "yok:=Yok");
    assert.ok(s.includes("hazir:kurumsal-b2b=" + (en ? "Corporate B2B" : "Kurumsal B2B")));
    assert.equal(u.sel.value, "yok:");
    assert.equal(u.sc.hidden, false, "select görünür");
    assert.equal(u.dr.hidden, true, "profil yokken 'Tarayıcı profili' satırı yok");
  }
});

test("A4-1 tarayıcı profili varken: 'Yeni…' seçeneği yok (tek yuva), satır görünür, #ses-ac btn-metin 'Düzenle' + aria-describedby korunur", () => {
  for (const en of [false, true]) {
    const { ctx, u } = ortam({ en, yerel: true });
    ctx.secDoldur();
    assert.ok(!u.sel.secenekler().some((x) => x.startsWith("yeni:")));
    assert.equal(u.sel.value, "yerel:");
    assert.equal(u.sc.hidden, false);
    assert.equal(u.dr.hidden, false);
    for (const x of [u.et, u.ad, u.nk]) assert.equal(x.hidden, false);
    assert.equal(u.ac.className, "btn btn-metin btn-kucuk");
    assert.equal(u.ac.textContent, en ? "Edit" : "Düzenle");
    assert.equal(u.ac.getAttribute("aria-describedby"), "ses-etiket ses-ad");
    assert.ok(u.ac.hasAttribute("data-sabit"), "metin sayfa dilinde; smc-en.js çevirmez");
  }
});

test("A4-1 hesap sesi varken (profil yok): select'te 'Hesabımdaki marka sesi' + 'Yeni…'; profil satırı gizli", () => {
  const { ctx, u } = ortam({ hesap: true });
  ctx.secDoldur();
  const s = u.sel.secenekler();
  assert.equal(s[0], "hesap:=Hesabımdaki marka sesi");
  assert.equal(s.at(-1), "yeni:=Yeni marka sesi ekle… (hesabındaki sesi de günceller)");
  assert.equal(u.sel.value, "hesap:");
  assert.equal(u.dr.hidden, true);
});

test("İnceleme 1: 'Yeni…' etiketi kaydın hesaba da yazıldığını söyler (hesabaYaz PUT /app/voice); hesap kapalıysa düz (TR + EN)", () => {
  for (const [en, hesap, hesapAcik, ek] of [
    [false, true, true, " (hesabındaki sesi de günceller)"], [true, true, true, " (also updates your account voice)"],
    [false, false, true, " (hesabına da kaydedilir)"], [true, false, true, " (also saved to your account)"],
    [false, false, false, ""], [true, false, false, ""]]) {
    const { ctx, u } = ortam({ en, hesap, hesapAcik });
    ctx.secDoldur();
    assert.equal(u.sel.secenekler().at(-1), "yeni:=" + (en ? "Add a new brand voice…" : "Yeni marka sesi ekle…") + ek, JSON.stringify({ en, hesap, hesapAcik }));
  }
  // davranış aynı: kayıt hesap açıkken hesaba yazılır (etiket bunu söyler, akış değişmez)
  assert.ok(kes(SES, "function hesabaYaz(").startsWith("function hesabaYaz(p){\n  if(hesap.durum!=='acik'||!p)return Promise.resolve(false);"));
});

test("A4-1 hiç anlamlı seçenek yokken: select gizli, tek btn-cizgi 'Marka sesi ekle' (etiket/ad/nokta gizli, aria-describedby yok); ses gelince select'e döner", () => {
  for (const en of [false, true]) {
    const { ctx, u } = ortam({ en, hazir: [] });
    ctx.secDoldur();
    assert.equal(u.sc.hidden, true);
    assert.equal(u.dr.hidden, false);
    for (const x of [u.et, u.ad, u.nk]) assert.equal(x.hidden, true);
    assert.equal(u.ac.hidden, false);
    assert.equal(u.ac.className, "btn btn-cizgi");
    assert.equal(u.ac.textContent, en ? "Add brand voice" : "Marka sesi ekle");
    assert.equal(u.ac.getAttribute("aria-describedby"), null);
    // hesap sesi sonradan yüklendi (GET /app/voice): select geri gelir, satır gizlenir; tarif geri yazılır
    ctx.hesap.voice = { sector: "tech", tones: ["net"], samples: [], banned: [] };
    ctx.secDoldur();
    assert.equal(u.sc.hidden, false);
    assert.equal(u.dr.hidden, true);
    assert.equal(u.ac.getAttribute("aria-describedby"), "ses-etiket ses-ad");
  }
});

test("A4-1 profil silinirken odak 'Düzenle'deyse select'e taşınır; odakHedef gizli açana değil görünür kontrole döner", () => {
  const o = ortam({ yerel: true });
  o.ctx.secDoldur();
  o.u.ac.focus();
  o.ctx.yerelVar = () => false; o.ctx.oku = () => null; o.ctx.etkin = () => ({ tur: "yok", id: null });
  o.ctx.kipYaz();
  assert.equal(o.u.dr.hidden, true);
  assert.equal(dok.activeElement, o.u.sel, "odak kaybolmaz");
  assert.equal(o.ctx.odakHedef(o.u.ac), o.u.sel);
  assert.equal(o.ctx.odakHedef(o.u.sel), o.u.sel);
  // tek düğme kipinde select gizli: hedef #ses-ac
  const b = ortam({ hazir: [] });
  b.ctx.secDoldur();
  assert.equal(b.ctx.odakHedef(b.u.sel), b.u.ac);
});

test("A4-1 change 'yeni:': seçim yazılmaz, select önceki değere döner, dialog#ses açılır (açan = select)", () => {
  const i = SES.indexOf("secEl.addEventListener('change',function(){");
  const j = SES.indexOf("\n  });", i);
  const govde = SES.slice(SES.indexOf("{", i) + 1, j);
  for (const [deger, onceki, beklenen] of [["yeni:", { tur: "hazir", id: "kurumsal-b2b" }, "hazir:kurumsal-b2b"], ["yeni:", { tur: "yok", id: null }, "yok:"]]) {
    const { ctx, u } = ortam({ secim: onceki });
    ctx.secDoldur();
    let yazildi = 0, uygulandi = 0, acan = null;
    ctx.tusAn = 0; // fare / açık listeden seçim
    Object.assign(ctx, { TURLER: ["hesap", "yerel", "hazir", "yok"], secimYaz: () => yazildi++, secUygula: () => uygulandi++, API: { ac: (b) => { acan = b; } } });
    u.sel.value = deger; assert.equal(u.sel.value, "yeni:");
    vm.runInContext("(function(){" + govde + "})()", ctx);
    assert.equal(u.sel.value, beklenen, "select önceki değere döner");
    assert.equal(yazildi, 0); assert.equal(uygulandi, 0);
    assert.equal(acan, u.sel, "odak kapanınca select'e döner");
  }
  // sıradan seçim eskisi gibi yazılır
  const { ctx, u } = ortam();
  ctx.secDoldur();
  let yaz = null;
  Object.assign(ctx, { TURLER: ["hesap", "yerel", "hazir", "yok"], secimYaz: (s) => { yaz = s; }, secUygula: () => {}, API: { ac: () => assert.fail("dialog açılmamalı") } });
  u.sel.value = "hazir:samimi-kobi";
  vm.runInContext("(function(){" + govde + "})()", ctx);
  assert.deepEqual({ ...yaz }, { tur: "hazir", id: "samimi-kobi" });
});

test("İnceleme 2 (WCAG 3.2.2): klavyeyle kapalı select'te 'Yeni…'ye gelinince dialog açılmaz; Enter/Boşluk açar, odak çıkınca önceki sese döner", () => {
  const govde = (bas) => { const i = SES.indexOf(bas); assert.ok(i >= 0, bas); return SES.slice(i + bas.length, SES.indexOf("\n  });", i)); };
  const degis = govde("secEl.addEventListener('change',function(){");
  const tus = govde("secEl.addEventListener('keydown',function(e){");
  const bulanik = SES.slice(SES.indexOf("secEl.addEventListener('blur',function(){") + "secEl.addEventListener('blur',function(){".length, SES.indexOf("});", SES.indexOf("secEl.addEventListener('blur'")));
  for (const en of [false, true]) {
    const { ctx, u, ozet } = ortam({ en, secim: { tur: "hazir", id: "kurumsal-b2b" } });
    ctx.secDoldur();
    ozet.textContent = "Sektör: Teknoloji";
    let acildi = 0, yazildi = 0;
    Object.assign(ctx, { TURLER: ["hesap", "yerel", "hazir", "yok"], secimYaz: () => yazildi++, secUygula: () => {}, API: { ac: (b) => { acildi++; assert.equal(b, u.sel); } } });
    const calis = (g, e) => { ctx.__e = e; vm.runInContext("(function(e){" + g + "})(__e)", ctx); };
    const tusa = (key, o = {}) => { const e = { key, altKey: false, ctrlKey: false, metaKey: false, onlendi: false, preventDefault() { this.onlendi = true; }, ...o }; calis(tus, e); return e; };
    // ok tuşu: kapalı select'te seçim son seçeneğe geçer, change aynı tuşla gelir
    tusa("ArrowDown"); u.sel.value = "yeni:"; calis(degis);
    assert.equal(acildi, 0, "ok tuşuyla dialog açılmaz");
    assert.equal(u.sel.value, "yeni:", "seçenek bekler");
    assert.equal(yazildi, 0);
    assert.equal(ozet.textContent, en ? "Press Enter to open the form." : "Pencereyi açmak için Enter’a bas.");
    // Enter: dialog açılır, select önceki sese döner, özet geri gelir
    const e1 = tusa("Enter");
    assert.ok(e1.onlendi); assert.equal(acildi, 1);
    assert.equal(u.sel.value, "hazir:kurumsal-b2b");
    assert.equal(ozet.textContent, "Sektör: Teknoloji");
    // yeniden ok + harfle arama ile gelip odak çıkınca: dialog yok, önceki ses, özet geri
    tusa("y"); u.sel.value = "yeni:"; calis(degis);
    assert.equal(acildi, 1);
    calis(bulanik);
    assert.equal(u.sel.value, "hazir:kurumsal-b2b"); assert.equal(ozet.textContent, "Sektör: Teknoloji");
    // ok ile gelip yukarı dönünce: bekleme biter, sıradan seçim yazılır
    tusa("End"); u.sel.value = "yeni:"; calis(degis);
    tusa("ArrowUp"); u.sel.value = "yok:"; calis(degis);
    assert.equal(yazildi, 1); assert.equal(acildi, 1);
    // Boşluk da açar; bekleme yokken Enter hiçbir şey yapmaz
    tusa("PageDown"); u.sel.value = "yeni:"; calis(degis);
    const e2 = tusa(" "); assert.ok(e2.onlendi); assert.equal(acildi, 2);
    const e3 = tusa("Enter"); assert.ok(!e3.onlendi); assert.equal(acildi, 2);
    // fare / açık listeden (macOS) seçim: Enter'dan sonra gelen change hemen açar
    u.sel.value = "yeni:"; calis(degis);
    assert.equal(acildi, 3); assert.equal(u.sel.value, "hazir:kurumsal-b2b");
    // değiştirici tuşlar (Alt+↓ listeyi açar) bekleme başlatmaz
    ctx.tusAn = 0; tusa("ArrowDown", { altKey: true }); assert.equal(ctx.tusAn, 0);
  }
});

test("A4-1 kaynak: satirYaz stüdyo sayfalarında kipYaz'ı çağırır; dialog kapanınca odakHedef; IG/Reels eski satır (kipYaz yalnız secEl varken)", () => {
  assert.ok(SES.includes("if(secEl)kipYaz();"));
  assert.ok(SES.includes("function kapandi(){adim(false);var h=odakHedef(acan);if(h&&h.focus)h.focus()}"));
  assert.ok(kes(SES, "function kipYaz(").includes("if(!secEl||!ac)return;"));
  assert.ok(kes(SES, "function secDoldur(").includes("secDeger(e);kipYaz();"));
  // HTML dizesi / satır içi stil yok
  for (const f of ["function kipYaz(", "function odakHedef(", "function secDoldur(", "function secDeger("]) assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|setAttribute\('style'/.test(kes(SES, f)), f);
  // IG/Reels sayfalarında #ses-sec yok: secimKur false döner, satır eski davranışla kalır
  for (const p of ["instagram-aciklama-uretici.html", "reels-kanca-uretici.html", "en/instagram-caption-generator.html", "en/reels-hook-generator.html"]) {
    const h = oku(p);
    assert.ok(!h.includes('id="ses-sec"'), p);
    assert.ok(h.includes('id="ses-ac"'), p);
  }
});

test("A4-1/A4-2 index TR + EN: etiket üstte (.st-alan + .st-etiket), select kit .ck-secim + .st-girdi (16 px), profil satırı başta gizli, #ses-ac btn-metin; satır içi stil yok", () => {
  for (const [h, lab, yok, ed] of [[TR, "Marka sesi", "Yok", "Düzenle"], [EN, "Brand voice", "None", "Edit"]]) {
    const i = h.indexOf('<div class="ses-satir" id="ses-satir">'), j = h.indexOf("</div>", h.indexOf('id="ses-not"', i));
    const s = h.slice(i, j);
    assert.ok(s.includes(`<div class="st-alan ses-secim"><label class="st-etiket" for="ses-sec">${lab}</label><span class="ck-secim"><select class="ck-girdi st-girdi" id="ses-sec" aria-describedby="ses-sec-ozet"><option value="yok:">${yok}</option></select></span><span class="ses-sec-ozet" id="ses-sec-ozet" aria-live="polite"></span></div>`), lab);
    assert.ok(s.includes('<p class="ses-durum" hidden>'));
    assert.ok(s.includes(`<button type="button" class="btn btn-metin btn-kucuk" id="ses-ac" aria-haspopup="dialog" aria-describedby="ses-etiket ses-ad">${ed}</button>`));
    assert.ok(!/ style="/.test(s));
    assert.equal(h.split('id="ses"').length - 1, 1, "dialog#ses tek ve aynı yerde");
  }
});

test("A4-2 studyo-linkedin.css: sütun düzeni, tam genişlik, ok için dolgu; 14 px yok, 16 px .st-girdi'den (studyo.css)", () => {
  assert.ok(LICSS.includes("#ses-satir .ses-secim{flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:var(--etiket-ara)}"));
  assert.ok(LICSS.includes("#ses-satir .ck-secim>select{width:100%;padding-inline-end:var(--s8)}"));
  assert.ok(!LICSS.includes("#ses-satir .ses-secim label{"), "eski satır içi etiket kuralı kalktı");
  assert.ok(!LICSS.includes("#ses-satir #ses-ac{flex:none;margin-left:auto}"), "tek düğme sola hizalı, sağa itilmez");
  assert.ok(!LICSS.includes('#ses-satir .ses-durum>[aria-hidden="true"]{display:none}'), "İnceleme 6: '·' ayracı öteki Stüdyo sayfalarıyla aynı, görünür");
  assert.ok(LICSS.includes("#ses-satir #ses-ac.btn-metin{margin-inline-start:calc(0px - var(--s2b) - 1px)}"), "bağlantı görünümünde metin ayraçtan bir boşluk sonra; btn-cizgi tek düğme kaymaz");
  const blok = LICSS.slice(LICSS.indexOf("/* L16 A4-1/A4-2"), LICSS.indexOf("#ses-satir #ses-ac{flex:none}"));
  assert.ok(!/font-size|--ck-fs-1[34]|--fs-1[34]/.test(blok), "select/etiket için 13–14 px yazılmaz");
  const ST = oku("assets/studyo.css");
  assert.match(ST, /\.st-girdi,\.alan-k input:not\(\[type="radio"\]\):not\(\[type="checkbox"\]\),\.alan-k select,\.alan-k textarea,\.st-yaz select\{min-height:var\(--kontrol\);padding:0 var\(--s2b\);border-radius:var\(--r-girdi\);font:var\(--t-16\)\}/);
});

test("İnceleme 3: Blog/Görsel/Video TR + EN profil satırı başta gizli, #ses-ac btn-metin 'Düzenle' (yüklemede eski satır yanıp sönmez)", () => {
  for (const [p, ed] of [["blog.html", "Düzenle"], ["gorsel.html", "Düzenle"], ["video.html", "Düzenle"], ["en/blog.html", "Edit"], ["en/visual.html", "Edit"], ["en/video.html", "Edit"]]) {
    const h = oku(p);
    assert.ok(h.includes('id="ses-sec"'), p);
    assert.ok(h.includes('<p class="ses-durum" hidden><span id="ses-etiket">'), p);
    assert.ok(h.includes(`<button type="button" class="btn btn-metin btn-kucuk" id="ses-ac" aria-haspopup="dialog" aria-describedby="ses-etiket ses-ad">${ed}</button>`), p);
    assert.ok(!h.includes('class="btn btn-cizgi btn-kucuk" id="ses-ac"'), p);
  }
});

test("İnceleme 7: köprü işaretinin anahtarı kabuk, kurgu ve LinkedIn'de aynı ('studyo-li-donus')", () => {
  const K = "studyo-li-donus";
  assert.ok(kes(KABUK, "function liKopruBitir(").includes("sessionStorage.removeItem('" + K + "')"));
  assert.match(oku("assets/studyo-kurgu.js"), new RegExp("var LI_DONUS='" + K + "',"));
  assert.match(oku("assets/studyo-linkedin.js"), new RegExp(",DONUS='" + K + "',"));
});

test("Değişmeyen: ses verisi/istem fonksiyonları (stilAl, kaynak, stilMetni, etkin, voice) kaynak olarak aynı", () => {
  // tas2-ses: kaynak() yalnız gösterim için tonAd (seçili tonların hepsinin adı) üretir; satirlar ve gönderilen tone aynı (davranışı smc-tas2-ses.test.mjs sınar)
  const iz = { stilAl: "d0941b18f6f445bd", kaynak: "f106fff794a48fb2", stilMetni: "a4be29e373d3109c", etkin: "0917c68d7b0eb354", voice: "2a3af135f52a4f34" };
  for (const [f, h] of Object.entries(iz)) assert.equal(createHash("sha256").update(kes(SES, "function " + f + "(")).digest("hex").slice(0, 16), h, f);
  assert.ok(KABUK.includes("if(window.SMCSes&&SMCSes.stilAl){var sv=SMCSes.stilAl(STIL_MAX-(q['style']?q['style'].length+2:0));if(sv&&sv['style'])q['style']=(q['style']?q['style']+'\\n\\n':'')+sv['style']}"));
});

test("L15 eki kabuk: çıkış onayında 'Onayla' → köprü işareti silinir (yalnız .kr-li-serit bağlantısı); 'Vazgeç' → dokunulmaz", () => {
  const ctx = { depo: { "studyo-li-donus": "{}" } };
  ctx.sessionStorage = { removeItem: (k) => { delete ctx.depo[k]; } };
  vm.createContext(ctx);
  vm.runInContext(kes(KABUK, "function liKopruBitir("), ctx);
  const a = (serit) => ({ closest: (s) => (s === ".kr-li-serit" && serit ? {} : null) });
  ctx.liKopruBitir(a(false));
  assert.ok("studyo-li-donus" in ctx.depo, "menü bağlantısı: işaret kalır");
  ctx.liKopruBitir(null);
  assert.ok("studyo-li-donus" in ctx.depo);
  ctx.liKopruBitir(a(true));
  assert.ok(!("studyo-li-donus" in ctx.depo), "şeritteki 'Eklemeden dön' onaylandı: işaret silinir");
  // depo erişilemezse hata atmaz
  ctx.sessionStorage = { removeItem: () => { throw new Error("SecurityError"); } };
  assert.doesNotThrow(() => ctx.liKopruBitir(a(true)));
  // çağrı yalnız ok dalında, gitmeden önce; iptal dalı yalnız bayrağı indirir
  assert.ok(KABUK.includes(".then(function(ok){cikisSoruluyor=false;if(ok){cikisOnay=Date.now()+3000;liKopruBitir(a);location.href=hedef}},function(){cikisSoruluyor=false})},true);"));
  assert.equal(KABUK.split("liKopruBitir(").length - 1, 2, "tanım + tek çağrı");
  // kurgu dinleyicisi defaultPrevented'da işareti silmez (L15): işi kabuk onayı devralır
  assert.ok(oku("assets/studyo-kurgu.js").includes("if(v.defaultPrevented||v.button||v.metaKey||v.ctrlKey||v.shiftKey||v.altKey)return;try{sessionStorage.removeItem(LI_DONUS)}catch(x){}"));
});

test("?v: smc-ses.js f12 (12 sayfa), studyo-kabuk.js f46 her HTML'de, studyo-linkedin.css f64 (TR + EN); eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { ses: 0, kabuk: 0, licss: 0 };
  for (const p of html) {
    const h = oku(p);
    for (const x of h.match(/\/assets\/smc-ses\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/smc-ses.js?v=f15", p); say.ses++; }
    for (const x of h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kabuk.js?v=f82", p); say.kabuk++; }
    for (const x of h.match(/\/assets\/studyo-linkedin\.css\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-linkedin.css?v=f77", p); say.licss++; }
  }
  assert.equal(say.ses, 12);
  assert.equal(say.licss, 2);
  assert.ok(say.kabuk >= 20, JSON.stringify(say));
});
