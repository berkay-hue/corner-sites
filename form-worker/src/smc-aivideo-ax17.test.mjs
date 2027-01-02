// SMC AX17 (YOL av2ux, kabuk hattı K): hak çipi ve iskelette şerit yeri.
// - A-1 + B-2: hak hapının tür eki (hak-cip.js turEk): .hak-tur-uzun tam ad ("LinkedIn+Blog") + .hak-tur-kisa kısa ek ("LI+Blog") +
//   .hak-tur-acik yalnız ekran okuyucuya " (LinkedIn+Blog)" (Video+Görsel zaten kısa: açıklama yok). studyo.css dar hapta (≤520 ve 861–1180)
//   tam adı gizler, kısa eki gösterir; inceleme (WCAG 2.5.3): görünen kısa ek erişilebilir adda da geçer. Hap metni, sayılar ve yönetici
//   gösterimi (#1033 "Sınırsız · yönetici", L15 bedelYaz) aynı.
// - A 1.2: hak bilinmezken "Hak: belli değil" yok. Yanıt beklenirken #hak aria-busy + ck-iskelet (.hak-isk), yazı "Hak bilgin yükleniyor"
//   yalnız ekran okuyucuda; yanıt geldi ama hak hiç okunamadıysa (av()/bitir() çağrıldı) #hak-k gizli (odak hesap düğmesine geçer);
//   inceleme: hak bir kez bilindiyse sonradan belirsizleşince (üretimde ağ hatası) hap gizlenmez, iskelete döner ("Hak bilgin güncelleniyor").
// - A 1.1 + C02-1: oturum varken derin bağlantı ya da Viral Pro ipucu (smc-viralpro + smc-aivideo; inceleme: bayat smc-viralpro tek başına
//   yetmez) varsa AI Video iskeleti (aivideo.js iskelet) şeridin hemen ardına etiketsiz şerit yeri (.av-isk-serit: iki .av-isk-sekme) koyar; Viral Pro beklemesinin payı smc-aivideo-sekme.test.mjs'te.
//   Satır kökün dışında (kök kaymaz); görünürlüğü aivideo.css :has kuralı (şerit gizli + iskelet/bekleme görünür) belirler.
// ?v: hak-cip.js f27, studyo.css f32, aivideo.js f83→f84, aivideo.css f64→f65 (AX16 üstüne), aivideo-vp-kapi.js p33 (TR + EN, tüm sayfalar).
//   Sonraki hatların artışları (ör. studyo.css) yalnız aşağıdaki V tablosunda izlenir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HAK = oku("assets/hak-cip.js"), CSS = oku("assets/studyo.css"), AVJS = oku("assets/aivideo.js"), AVCSS = oku("assets/aivideo.css");

/* ---- küçük sahte DOM (hak-cip.js yüzeyi) ---- */
function oge(id, tag = "span") {
  const o = {
    id, tagName: tag.toUpperCase(), hidden: false, children: [], attrs: {}, _t: "", parentNode: null, className: "",
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle(c, on) { if (on ?? !this._s.has(c)) this._s.add(c); else this._s.delete(c); } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener() {}, contains(x) { return x === this || this.children.some((c) => c.contains && c.contains(x)); }, matches() { return false; },
    getClientRects() { return this.hidden ? [] : [{}]; }, focus() { if (this._doc) this._doc.activeElement = this; },
    querySelector(s) { const k = s.replace(/^\./, ""); const bul = (n) => { for (const c of n.children || []) { if ((" " + c.className + " ").includes(" " + k + " ")) return c; const r = bul(c); if (r) return r; } return null; }; return bul(this); },
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; }, insertBefore(c) { return this.appendChild(c); },
    get textContent() { return this._t + this.children.map((c) => (c.nodeType === 3 ? c.data : c.tagName === "BR" ? "\n" : c.textContent)).join(""); },
    set textContent(v) { this._t = String(v); this.children = []; },
  };
  return o;
}
/* erişilebilir ad: geniş hapta (.hak-tur-kisa/-acik display:none) ve dar hapta (.hak-tur-uzun display:none) studyo.css'e göre */
const GIZ = { genis: ["hak-tur-kisa", "hak-tur-acik"], dar: ["hak-tur-uzun"] };
const adMetni = (n, g) => n._t + n.children.filter((c) => c.attrs?.["aria-hidden"] !== "true" && !GIZ[g].includes(c.className)).map((c) => adMetni(c, g)).join("");
function hakCip(lang, { kabuk = true, api = "", fetch = null, host = "app.socialmediacorner.co", hash = "" } = {}) {
  const ogeler = { "hak-k": oge("hak-k", "div"), hak: oge("hak", "button"), "hak-yazi": oge("hak-yazi"), "hak-balon": oge("hak-balon"), "hesap-dugme": oge("hesap-dugme", "button") };
  ogeler["hak-k"].appendChild(ogeler.hak);
  ogeler["hak-yazi"]._t = lang === "en" ? "Credits" : "Hak";
  const document = {
    documentElement: { lang }, body: {}, activeElement: null,
    getElementById: (id) => ogeler[id] || null,
    querySelector: (s) => (s.includes("studyo-kabuk.js") ? (kabuk ? {} : null) : s.includes("api-base") && api ? { getAttribute: () => api } : null),
    querySelectorAll: () => [],
    createElement: (t) => oge("", t),
    createTextNode: (data) => ({ nodeType: 3, data }),
    addEventListener() {}, dispatchEvent() {},
  };
  for (const x of Object.values(ogeler)) x._doc = document;
  const window = { document, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } } };
  const ctx = { window, document, location: { hostname: host, hash }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: () => null }, setTimeout, Date, Math, JSON, CustomEvent: window.CustomEvent, Intl, fetch: fetch || (() => new Promise(() => {})), Promise };
  vm.runInNewContext(HAK, ctx);
  return { H: window.smcHak, o: ogeler };
}
const AY = (lb, vg) => ({ linkedin_blog: lb, video_gorsel: vg });
const PRO = { left: 56, cap: 60, plan: "pro", tur: "linkedin_blog", ay: AY({ used: 4, limit: 60 }, { used: 3, limit: 30 }) };

test("A-1/B-2 hak-cip.js: tür eki tam ad + kısa ek 'LI+Blog' + ekran okuyucu açıklaması (TR + EN); ad iki genişlikte de görüneni taşır", () => {
  for (const [lang, ust] of [["tr", "Bu ay 56/60 kaldı"], ["en", "56/60 left this month"]]) {
    const { H, o } = hakCip(lang);
    H.yaz(PRO);
    const y = o["hak-yazi"];
    assert.equal(y._t, ust, lang + ": hap metni değişmez");
    const s = y.children[0];
    assert.equal(s.className, "hak-tur");
    const [u, k, a] = s.children;
    assert.equal(u.className, "hak-tur-uzun"); assert.equal(u.textContent, " · LinkedIn+Blog");
    assert.equal(k.className, "hak-tur-kisa"); assert.equal(k.textContent, " · LI+Blog"); assert.equal(k.attrs["aria-hidden"], undefined, "kısa ek adda");
    assert.equal(a.className, "hak-tur-acik"); assert.equal(a.textContent, " (LinkedIn+Blog)");
    assert.equal(adMetni(y, "genis"), ust + " · LinkedIn+Blog", "geniş hap: görünen tam ad");
    assert.equal(adMetni(y, "dar"), ust + " · LI+Blog (LinkedIn+Blog)", "dar hap: görünen kısa ek adda, tam ad ayraçla (WCAG 2.5.3)");
    assert.equal(o.hak.getAttribute("data-hak"), "2");
    assert.ok(o["hak-balon"].textContent.includes(lang === "en" ? "56 left" : "56 kaldı"), "balon sayısı aynı");
  }
  // Video+Görsel zaten kısa: iki parça aynı metin
  const { H, o } = hakCip("tr");
  H.yaz({ ...PRO, left: 27, tur: "video_gorsel" });
  const vg = o["hak-yazi"].children[0].children;
  assert.equal(vg.length, 2, "Video+Görsel zaten kısa: açıklama parçası yok");
  assert.equal(vg[0].textContent, " · Video+Görsel"); assert.equal(vg[1].textContent, " · Video+Görsel");
  assert.ok(o["hak-yazi"]._t.startsWith("Bu ay 27/30 kaldı"));
});

test("A-1 #1033 + L15: yönetici hapı 'Sınırsız · yönetici' (ek yok), ay alanı sınırsızsa aynı kısa ek mantığı; bedelYaz yine gizler", () => {
  for (const [lang, yon] of [["tr", "Sınırsız · yönetici"], ["en", "Unlimited · admin"]]) {
    const { H, o } = hakCip(lang);
    H.yaz({ left: 1e6, cap: 1e6, plan: "enterprise", yonetici: true, tur: "linkedin_blog", ay: AY({ used: 4, limit: null, sinirsiz: true }, { used: 3, limit: null, sinirsiz: true }) });
    assert.equal(o["hak-yazi"].textContent, yon, lang + ": yönetici hapında tür eki yok (#1033 aynen)");
    assert.equal(o.hak.getAttribute("aria-busy"), "false"); assert.equal(o["hak-k"].hidden, false);
    // yalnız ay alanı sınırsız (yonetici bayrağı yok): ay dalı yönetici yazar, ek iki parça
    H.yaz({ left: 1e6, cap: 1e6, plan: "enterprise", tur: "linkedin_blog", ay: AY({ used: 4, limit: null, sinirsiz: true }, { used: 3, limit: null, sinirsiz: true }) });
    assert.equal(o["hak-yazi"]._t, yon);
    const [u, k, a] = o["hak-yazi"].children[0].children;
    assert.equal(u.textContent, " · LinkedIn+Blog"); assert.equal(k.textContent, " · LI+Blog"); assert.equal(a.textContent, " (LinkedIn+Blog)");
  }
  assert.ok(HAK.includes("var KISA={linkedin_blog:'LI+Blog',video_gorsel:AD.video_gorsel};"));
  assert.ok(HAK.includes("var YON=T('Sınırsız · yönetici','Unlimited · admin');"), "#1033 metni");
  assert.ok(HAK.includes("function bedelYaz(yon){"), "L15 bedelYaz yerinde");
});

test("A 1.2 hak-cip.js: 'belli değil' yok; ilk çizimden yanıta dek ck-iskelet (aria-busy, ad 'Hak bilgin yükleniyor'), yanıt gelince yerine", () => {
  assert.equal(/belli değil|Credits: unknown/.test(HAK.replace(/\/\*[^]*?\*\//g, "")), false, "metin kodda yok");
  for (const [lang, yuk] of [["tr", "Hak bilgin yükleniyor"], ["en", "Loading your credits"]]) {
    const { H, o } = hakCip(lang);
    const b = o.hak, y = o["hak-yazi"];
    assert.equal(b.getAttribute("aria-busy"), "true", lang + ": statik 'Hak' yerine iskelet (betik yüklenir yüklenmez)");
    assert.equal(y.textContent, yuk, "yazı ekran okuyucuda (studyo.css gizler)");
    const isk = b.querySelector(".hak-isk");
    assert.equal(isk.className, "ck-iskelet hak-isk"); assert.equal(isk.attrs["aria-hidden"], "true");
    // kabuk yanıt beklerken bel:true ile çizer → iskelet sürer
    H.yaz({ bel: true, plan: null });
    assert.equal(b.getAttribute("aria-busy"), "true"); assert.equal(y.textContent, yuk); assert.equal(o["hak-k"].hidden, false);
    assert.equal(b.getAttribute("data-hak"), "?");
    // yanıt geldi → gerçek hap; iskelet çubuğu yeniden eklenmez
    H.av({ ok: true }); H.yaz(PRO);
    assert.equal(b.getAttribute("aria-busy"), "false"); assert.equal(o["hak-k"].hidden, false);
    assert.ok(y.textContent.startsWith(lang === "en" ? "56/60 left" : "Bu ay 56/60"));
    assert.equal(b.children.filter((c) => c.className === "ck-iskelet hak-isk").length, 1, "tek iskelet öğesi");
  }
});

test("A 1.2 hak-cip.js: yanıt geldi ama hak okunamadı (kabuk av(null) sonra bel) → hap görünmez (kaux3: yer tutar), odak hesap düğmesine; hak gelince geri döner; açık balon kapanır", () => {
  for (const lang of ["tr", "en"]) {
    const { H, o } = hakCip(lang);
    const doc = o.hak._doc;
    o["hak-k"].classList.add("acik"); o.hak.focus();
    H.av(null);
    H.yaz({ bel: true });
    /* kaux3 (UX-15): hap görünmez ama yerini tutar (data-hak-yok → studyo.css visibility:hidden; kit [hidden]'ı !important ile kaldırırdı) */
    assert.equal(o["hak-k"].getAttribute("data-hak-yok"), "", lang + ": kalıcı 'belli değil' yerine hap görünmez");
    assert.equal(o["hak-k"].hidden, false, lang + ": yer tutulur (hidden değil)");
    assert.equal(o.hak.getAttribute("aria-busy"), "true", "kaux3: görünmez hap iskelet ölçüsünde kalır (390'da arama düğmesi kaymaz)");
    assert.equal(o["hak-k"].classList.contains("acik"), false, "açık balon kapanır");
    assert.equal(o.hak.getAttribute("aria-expanded"), "false");
    assert.equal(doc.activeElement, o["hesap-dugme"], "odak body'ye düşmez (WCAG 2.4.3)");
    H.yaz(PRO);
    assert.equal(o["hak-k"].getAttribute("data-hak-yok"), null, "Yeniden dene / çevrimiçi olma sonrası hap geri gelir");
  }
});

test("A 1.2 inceleme: hak bilindikten sonra belirsizleşirse (üretimde ağ/zaman aşımı → kabuk bel:true) hap gizlenmez; iskelet + 'Hak bilgin güncelleniyor'", () => {
  for (const [lang, gun] of [["tr", "Hak bilgin güncelleniyor"], ["en", "Updating your credits"]]) {
    const { H, o } = hakCip(lang);
    const doc = o.hak._doc;
    H.av({ ok: true }); H.yaz(PRO);
    assert.equal(o.hak.getAttribute("aria-busy"), "false");
    o.hak.focus();
    H.yaz({ ...PRO, bel: true });
    assert.equal(o["hak-k"].hidden, false, lang + ": hap yerinde");
    assert.equal(o.hak.getAttribute("aria-busy"), "true", "iskelet");
    assert.equal(o["hak-yazi"].textContent, gun);
    assert.equal(doc.activeElement, o.hak, "odak hapta kalır");
    assert.equal(o.hak.children.filter((c) => c.className === "ck-iskelet hak-isk").length, 1, "tek iskelet öğesi");
    H.yaz(PRO);
    assert.equal(o.hak.getAttribute("aria-busy"), "false"); assert.ok(o["hak-yazi"].textContent.startsWith(lang === "en" ? "56/60 left" : "Bu ay 56/60"));
  }
  assert.ok(HAK.includes("if(!yuk)BIL=true;bekleCiz(yuk&&(!CEVAP||BIL));if(k){var gz=yuk&&CEVAP&&!BIL;"));
});

test("A 1.2 hak-cip.js kabuksuz sayfa (hesap): /gen/quota düşerse bitir(null) → hap görünmez (kaux3: yer tutar); ORNEK yanıtı → hap görünür", async () => {
  const { o } = hakCip("tr", { kabuk: false, api: "https://api.socialmediacorner.co", fetch: () => Promise.reject(new Error("ag")) });
  assert.equal(o.hak.getAttribute("aria-busy"), "true", "istek yolda: iskelet");
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(o["hak-k"].getAttribute("data-hak-yok"), ""); assert.equal(o["hak-k"].hidden, false, "kaux3: yer tutulur");
  /* kaux4 (VE-9): örnek kip yalnız yerel alan adında hash anahtarıyla; canlıda api-base yoksa hap görünmez (yer tutar) */
  const { o: o3 } = hakCip("tr", { kabuk: false });
  assert.equal(o3["hak-k"].getAttribute("data-hak-yok"), ""); assert.equal(o3["hak-k"].hidden, false);
  const { o: o2 } = hakCip("tr", { kabuk: false, host: "localhost", hash: "#ornek" });
  assert.equal(o2["hak-k"].getAttribute("data-hak-yok"), null); assert.equal(o2.hak.getAttribute("aria-busy"), "false");
  assert.ok(o2["hak-yazi"].textContent.startsWith("Bu ay 7/8 kaldı"));
});

test("studyo.css AX17: dosya sonunda bölüm; kısa ek ≤520 ve 861–1180'de görünür, tam ad ayraçla ekran okuyucuda; iskelet son hap genişliğine yakın", () => {
  const i = CSS.indexOf("/* ---------- AX17 (YOL av2ux A-1 + B-2, A 1.2)");
  assert.ok(i > 0);
  const b = CSS.slice(i);
  assert.ok(!/\n\/\* ---------- /.test(b.slice(10)), "son bölüm");
  for (const x of [".hak-tur-kisa,.hak-tur-acik,.st-hak .hak-isk{display:none}",
    '.st-hak[aria-busy="true"] #hak-yazi{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}',
    '.st-hak[aria-busy="true"] .hak-isk{display:block;flex:none;width:11.5rem;max-width:100%;height:var(--ck-lh-12)}',
    "@media (max-width:520px),(min-width:861px) and (max-width:1180px){",
    "  .hak-tur-uzun{display:none}",
    "  .hak-tur-kisa{display:inline;white-space:nowrap}",
    "  .hak-tur-acik{display:inline;position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}",
    '  .st-hak[aria-busy="true"] .hak-isk{width:9rem}']) assert.ok(b.includes(x), x);
  assert.equal(/\.hak-tur\{display:none\}/.test(CSS), false, "tür eki artık gizlenmiyor");
  assert.equal(/\.hak-tur\{display:inline;position:absolute/.test(CSS), false, "eski ekran-okuyucu kuralı kısa eke taşındı");
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(b.replace(/\/\*[^]*?\*\//g, "")), false, "ham renk yok");
});

/* ---- aivideo.js iskelet: şerit yeri (tek satırlık işlev küçük DOM'la) ---- */
function islev(ad) { const i = AVJS.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); let d = 0, j = AVJS.indexOf("{", i); for (; j < AVJS.length; j++) { if (AVJS[j] === "{") d++; else if (AVJS[j] === "}" && --d === 0) break; } return AVJS.slice(i, j + 1); }
function iskeletKur({ jeton = true, arama = "", ipucu = null, av = "1", serit = true } = {}) {
  const main = oge("icerik", "main"), nav = oge("", "div"), kok = oge("aivideo-kok", "div");
  nav.className = "ck-sekmeler av-serit"; nav.hidden = true;
  main.insertBefore = function (c, ref) { const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; };
  if (serit) main.appendChild(nav);
  main.appendChild(kok);
  Object.defineProperty(nav, "nextSibling", { get() { const i = main.children.indexOf(nav); return main.children[i + 1] || null; } });
  const d = { createElement: (t) => oge("", t), querySelector: (s) => (s === ".av-serit" ? (serit ? nav : null) : main.querySelector(s)) };
  const w = { location: { search: arama }, sessionStorage: { getItem: (k) => (k === "smc-viralpro" ? ipucu : k === "smc-aivideo" ? av : null) } };
  const el = (t, c, x) => { const e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const f = new Function("d", "w", "kok", "el", "oturumJeton", "T", islev("iskelet") + ";iskelet();iskelet();");
  f(d, w, kok, el, () => (jeton ? "x".repeat(43) : null), (a) => a);
  return { main, nav, kok };
}

test("A 1.1 aivideo.js iskelet: oturum + derin bağlantı ya da ipucu (iki anahtar) → şeridin hemen ardına tek etiketsiz şerit yeri (kökün dışında)", () => {
  for (const o of [{ arama: "?sekme=viral-pro" }, { arama: "?tab=viral-pro" }, { arama: "?taslak=a&sekme=viral-pro" }, { ipucu: "1" }]) {
    const { main, nav, kok } = iskeletKur(o);
    const y = main.children[1];
    assert.equal(y.className, "av-isk-serit", JSON.stringify(o));
    assert.deepEqual(y.children.map((c) => c.className), ["ck-iskelet av-isk-sekme", "ck-iskelet av-isk-sekme"], "iki sekme biçimi");
    assert.equal(y.attrs["aria-hidden"], "true"); assert.equal(y.textContent, "", "etiketsiz");
    assert.equal(main.children[0], nav); assert.equal(main.children[2], kok, "kökten önce: kök kaymaz");
    assert.equal(main.children.filter((c) => c.className.includes("av-isk-serit")).length, 1, "iki kez çizilse de tek satır");
    assert.equal(kok.children.some((c) => c.className.includes("av-isk-serit")), false, "kökün içinde değil");
    assert.deepEqual(kok.children.filter((c) => c.className).map((c) => c.className).slice(0, 3), ["ck-gizli", "ck-iskelet av-isk-cip", "ck-kart av-kart av-iskelet"], "AV iskeleti aynı");
  }
  // inceleme: çıkışta smc-aivideo silinir, smc-viralpro kalır → bayat ipucu (yalnız smc-viralpro) satır çizdirmez
  for (const o of [{}, { jeton: false, arama: "?sekme=viral-pro" }, { jeton: false, ipucu: "1" }, { arama: "?sekme=viral" }, { ipucu: "0" }, { ipucu: "1", av: null }, { serit: false, arama: "?sekme=viral-pro" }]) {
    const { main } = iskeletKur(o);
    assert.equal(main.children.some((c) => c.className.includes("av-isk-serit")), false, "Pro'su bilinmeyen hesapta satır yok: " + JSON.stringify(o));
  }
  assert.ok(AVJS.split("\n").length - 1 <= 796, "aivideo.js net satır artmadı (≤796; sınır 889)");
  assert.equal(islev("iskelet").includes("\n"), false, "iskelet tek satır");
});

test("A 1.1 + C02-1 aivideo.css AX17: şerit yeri ölçüsü şeridin kendisi; yalnız şerit gizli + iskelet/bekleme görünürken; panel dolgusu Pro stiliyle eş", () => {
  const i = AVCSS.indexOf("/* ---------- AX17 (YOL av2ux A 1.1 + C02-1)");
  assert.ok(i > 0);
  /* AX16 (rebase): AX16 bölümleri bu bölümün ardından gelir; bölüm bir sonraki başlığa kadar okunur, sonrakiler şerit yerini ezmez */
  const s0 = AVCSS.slice(i), j = s0.indexOf("\n/* ---------- ", 10), b = j < 0 ? s0 : s0.slice(0, j);
  assert.ok(!/\.av-isk-(serit|sekme)|#avp-panel/.test(j < 0 ? "" : s0.slice(j)), "sonraki bölümler şerit yerini ezmez");
  assert.ok(b.includes(".av-isk-serit{display:none;gap:var(--ck-s24);max-width:var(--olcu);height:calc(var(--ck-s8) * 2 + var(--ck-s2) + var(--ck-lh-14) * 2 + 3px);margin-bottom:var(--g2);padding:var(--ck-s8) var(--ck-s12);border-bottom:thin solid var(--line)}"));
  assert.ok(b.includes('#icerik:has(>#aivideo-kok[data-durum="bekle"]:not([hidden]),>#avp-panel:not([hidden])>[data-vp-yukle])>.av-serit[hidden]+.av-isk-serit{display:flex}'));
  assert.ok(b.includes(".av-isk-sekme{flex:0 1 8rem;min-width:0;height:calc(var(--ck-lh-14) * 2 + var(--ck-s2))}") && b.includes("@media (max-width:560px){.av-isk-sekme{flex:1 1 0}}"), "iki sekme biçimi");
  assert.ok(b.includes("#avp-panel{padding-block:var(--s2)}"));
  assert.ok(oku("assets/aivideo-pro.css").includes(".avp-panel{display:grid;justify-items:start;gap:var(--s3);min-width:0;padding-block:var(--s2)}"), "Pro stilindeki dolgu aynı ölçü");
  assert.ok(AVCSS.includes(".av-serit{min-width:0;max-width:var(--olcu);margin-bottom:var(--g2)}"), "şeridin alt boşluğu --g2");
  assert.equal(/amber|brand|accent|#[0-9a-fA-F]{3,8}\b/i.test(b.replace(/\/\*[^]*?\*\//g, "")), false, "amber/ham renk yok");
});

test("?v: hak-cip.js, studyo.css tüm sayfalarda; aivideo.js, aivideo.css, aivideo-vp-kapi.js TR + EN güncel (V tablosu); eski sürüm yok", () => {
  const V = { "hak-cip.js": ["f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26", "f25"], "studyo.css": ["f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30"], "aivideo.js": ["f105", "f104", "f103", "f102", "f101", "f98", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81"], "aivideo.css": ["f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f62"], "aivideo-vp-kapi.js": ["p110", "p109", "p108", "p107", "p106", "p105", "p104", "p103", "p102", "p101", "p99", "p98", "p97", "p96", "p95", "p94", "p93", "p92", "p91", "p90", "p89", "p88", "p87", "p86", "p85", "p84", "p83", "p82", "p81", "p80", "p79", "p78", "p77", "p76", "p75", "p74", "p73", "p72", "p71", "p70", "p69", "p68", "p67", "p66", "p65", "p64", "p63", "p62", "p61", "p60", "p59", "p58", "p57", "p56", "p55", "p54", "p53", "p52", "p51", "p50", "p49", "p48", "p47", "p46", "p45", "p44", "p43", "p42", "p41", "p40", "p39", "p38", "p37", "p36", "p35", "p34", "p33"] };
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [yeni, ...eskiler]] of Object.entries(V)) {
      const re = (v) => new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=${v}"`, "g");
      for (const eski of eskiler) assert.equal((h.match(re(eski)) || []).length, 0, `${p}: ${f}?v=${eski}`);
      say[f] = (say[f] || 0) + (h.match(re(yeni)) || []).length;
    }
  }
  assert.ok(say["hak-cip.js"] >= 40, JSON.stringify(say)); assert.ok(say["studyo.css"] >= 50, JSON.stringify(say));
  for (const f of ["aivideo.js", "aivideo.css", "aivideo-vp-kapi.js"]) assert.equal(say[f], 2, f + " yalnız ai-video TR + EN");
});
