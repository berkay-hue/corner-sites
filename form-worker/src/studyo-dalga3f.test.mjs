// dalga3f · Uzun listede tek açık kart (Görsel 8+ slayt, Video 12+ sahne), Görsel'de İndir 390 ilk ekranda, "Yeniden dene · 1 hak" sözcüğü.
// YALNIZ istemci. KU işlevleri vm'de küçük sahte DOM ile çalışır (dalga3e deseni). Gerçek AI/ağ/yayın yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KU = oku("assets/studyo-kurgu.js"), KE = oku("assets/studyo-kurgu-ek.js"), KD = oku("assets/kurgu-degis.js"), KC = oku("assets/studyo-kurgu.css"), GC = oku("assets/studyo-gorsel.css");
class Tx {
  constructor(t) { this.nodeType = 3; this._t = String(t); this.parentNode = null; this.hidden = false; this.cocuk = []; }
  get textContent() { return this._t; }
  set textContent(v) { this._t = String(v); }
  hepsi() { return []; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
}
class E {
  constructor(tag, doc) { this.nodeType = 1; this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.style = {}; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() {
    const e = this;
    return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); },
      remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); },
      toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) };
  }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "class") this.className = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { (this.dinle[ev.type] || []).forEach((f) => f(ev)); return true; }
  click() { (this.dinle.click || []).forEach((f) => f({ type: "click", target: this })); }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  scrollIntoView() { this.kaydi = (this.kaydi || 0) + 1; }
  getContext() { return { fillRect() {}, drawImage() {} }; }
  toBlob(cb, tur) { setTimeout(() => cb({ size: 1000, type: tur }), 0); }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  esles(sel) {
    if (/^#[\w-]+$/.test(sel)) return this.id === sel.slice(1);
    const m = /^([a-z0-9]*)((?:\.[\w-]+)*)(?:\[([\w-]+)(?:="([^"]*)")?\])?$/i.exec(sel.trim()); if (!m) throw new Error("seçici: " + sel);
    if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
    for (const k of m[2].split(".").filter(Boolean)) if (!this.sinifVar(k)) return false;
    if (m[3]) { const v = m[3] in this ? this[m[3]] : this.getAttribute(m[3]); if (v == null || (m[4] != null && String(v) !== m[4])) return false; }
    return true;
  }
  querySelectorAll(sel) { const l = sel.split(",").map((s) => s.trim()); return this.hepsi().filter((x) => x.nodeType === 1 && l.some((s) => x.esles(s))); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  get innerText() { return this.hidden ? "" : [this._t, ...this.cocuk.filter((c) => !c.hidden).map((c) => (c.nodeType === 3 ? c.textContent : c.innerText))].join(""); }
}
const islev = (ad) => { const i = KU.indexOf(`function ${ad}(`); assert.ok(i >= 0, ad); let k = KU.indexOf("{", i), n = 0; for (let j = k; ; j++) { if (KU[j] === "{") n++; else if (KU[j] === "}" && !--n) return KU.slice(i, j + 1); } };
const ISLER = ["katli", "acikYaz", "kartUyari", "satirMetni", "tekMi", "tekil", "kartIsaret", "onizKart", "kartDugme", "satirlarYaz", "kartAc", "kartDegis"];
/* listeCiz'in kart iskeletiyle aynı yapı: üst satır (düğme, süre, araçlar) + gövde */
function kur({ vid = false, n = 10, en = false, secili = 0, tek = false } = {}) {
  const d = { activeElement: null }; d.createElement = (t) => new E(t, d); d.createTextNode = (t) => new Tx(t); d.body = new E("body", d);
  const st = { tek, slayt: secili, oynat: { time: secili }, sahneler: Array.from({ length: n }, (_, i) => ({ text: `*Başlık* ${i + 1}\nikinci satır`, sub: "", secs: 3 })) };
  const R = { liste: new E("ol", d) }; d.body.appendChild(R.liste);
  const log = [], KESILEN = new Map();
  const c = { d, st, R, KESILEN, VID: vid, EN: en, MOD: vid ? "video" : "gorsel", UZ_MET: 70, UZ_ALT: 120, T: (tr, e) => (en ? e : tr),
    el: (t, s, m) => { const x = d.createElement(t); if (s) x.className = s; if (m != null) x.textContent = m; return x; }, ikon: (ad, cl) => { const x = d.createElement("svg"); x.className = cl || ""; return x; },
    sn: (x) => x + (en ? " sec" : " sn"), sahneNo: (t) => t, medyaTur: () => "silik", kutYokMetni: () => (en ? "Deleted from library" : "Kütüphaneden silindi"),
    canliTak() {}, yerTut: (a, f) => { log.push(["yer", a && (a.id || a.className)]); f(); }, sahneyeGit: (i) => log.push(["sahne", i]), slaytGit: (i) => log.push(["slayt", i]) };
  vm.createContext(c); vm.runInContext(ISLER.map(islev).join("\n"), c);
  const ciz = () => {
    R.liste.textContent = ""; const kat = c.katli(); if (kat) c.acikYaz(); R.liste.classList.toggle("kr-katli", kat);
    st.sahneler.forEach((s, i) => {
      const li = c.el("li", "kr-sahne-o"); li.setAttribute("data-i", i); R.liste.appendChild(li);
      const ust = c.el("div", "kr-so-ust"); li.appendChild(ust); if (kat) ust.appendChild(c.kartDugme(i)); ust.appendChild(c.el("span", "kr-so-arac"));
      let g = li; if (kat) { g = c.el("div", "kr-so-govde"); g.id = `kr-${c.MOD}-govde-${i}`; li.appendChild(g); }
      const t = c.el("textarea"); t.id = `kr-${c.MOD}-m-${i}`; t.value = s.text; g.appendChild(t);
    });
    c.satirlarYaz();
  };
  ciz();
  const li = () => R.liste.cocuk, dg = (i) => li()[i].querySelector(".kr-ac");
  return { d, st, R, c, log, KESILEN, ciz, li, dg, acik: () => li().map((x, i) => (x.querySelector(".kr-ac") && !x.sinifVar("kr-kapali") ? i : -1)).filter((i) => i >= 0) };
}

/* ekran okuyucunun okuduğu ad: gizli ve aria-hidden parçalar dışarıda */
const okunan = (b) => { const y = (x) => (x.nodeType === 3 ? x.textContent : x.hidden || x.getAttribute("aria-hidden") === "true" ? "" : [x._t, ...x.cocuk.map(y)].join("")); return y(b).replace(/\s+/g, " ").trim(); };
test("1a) eşik: Görsel 8, Video 12; altında ve tek görselde düzen aynı kalır (düğme yok)", () => {
  for (const [o, bek] of [[{ n: 7 }, false], [{ n: 8 }, true], [{ n: 10, tek: true }, false], [{ vid: true, n: 11 }, false], [{ vid: true, n: 12 }, true]]) {
    const t = kur(o); assert.equal(t.c.katli(), bek, JSON.stringify(o)); assert.equal(t.R.liste.sinifVar("kr-katli"), bek);
    assert.equal(!!t.R.liste.querySelector(".kr-ac"), bek); assert.deepEqual(t.acik(), bek ? [0] : []);
  }
  assert.ok(KU.includes("ust.appendChild(kat?kartDugme(i):el('span','kr-no',tekil(i)));"));
  assert.ok(KU.includes("var gv=li;if(kat){gv=el('div','kr-so-govde')"));
});
test("1b) kapalı satır gerçek düğme: aria-expanded + aria-controls, numara, ilk satır (yıldızsız), süre; TR + EN", () => {
  for (const en of [false, true]) {
    const t = kur({ vid: true, n: 12, en }), b = t.dg(3);
    assert.equal(b.tagName, "BUTTON"); assert.equal(b.type, "button"); assert.equal(b.getAttribute("aria-expanded"), "false"); assert.equal(t.dg(0).getAttribute("aria-expanded"), "true");
    const g = t.R.liste.hepsi().find((x) => x.id === b.getAttribute("aria-controls")); assert.ok(g && g.hidden && t.li()[3].contains(g));
    assert.equal(okunan(b), en ? "Scene 4 Başlık 4 3 sec" : "4. sahne Başlık 4 3 sn");
    t.st.sahneler[3].text = ""; t.c.satirlarYaz(); assert.ok(b.innerText.includes(en ? "No text" : "Metin yok"));
  }
  const g = kur({ n: 10 }).dg(1); assert.equal(okunan(g), "2. slayt Başlık 2");
  assert.equal(g.querySelector(".kr-ac-no").textContent, "2"); assert.equal(g.querySelector(".kr-ac-ad").textContent, "2. slayt", "ad tek parça");
  assert.ok(KC.includes(".kr-sahne-o:not(.kr-kapali) .kr-ac-no{display:none}"), "açıkken rakam iki kez görünmez");
});
test("1c) tık: yalnız o kart açılır, önizleme aynı sıraya gider, tıklanan satır yerinde tutulur; ikinci tık kapatır", () => {
  for (const vid of [false, true]) {
    const t = kur({ vid, n: 12 }); t.dg(5).click();
    assert.deepEqual(t.acik(), [5]); assert.equal(t.d.activeElement, t.dg(5));
    assert.deepEqual(t.log, [["yer", t.dg(5).id], [vid ? "sahne" : "slayt", 5]]);
    t.dg(5).click(); assert.deepEqual(t.acik(), []); assert.equal(t.R.acikS, false); assert.equal(t.log.length, 3);
    t.c.acikYaz(); assert.equal(t.R.acikS, false, "kullanıcının kapattığı kart kendiliğinden açılmaz");
  }
});
test("1d) kapanan kartta metin ve alan DOM'da kalır; odak o kartın satır düğmesine geçer", () => {
  const t = kur({ n: 10 }), a = t.li()[0].querySelector("textarea"); a.value = "yarım kalan"; a.focus();
  t.c.kartAc(4); assert.deepEqual(t.acik(), [4]); assert.equal(t.li()[0].querySelector("textarea"), a); assert.equal(a.value, "yarım kalan");
  assert.equal(t.d.activeElement, t.dg(0)); assert.equal(t.li()[0].querySelector(".kr-so-govde").hidden, true); assert.equal(t.li()[0].querySelector(".kr-so-arac").hidden, true);
});
test("1e) taşıma, silme, ekleme sonrası doğru kart açık; eşik altına inince düz liste", () => {
  const t = kur({ n: 9 }); t.c.kartAc(3); const s = t.st.sahneler[3];
  t.st.sahneler.splice(3, 1); t.st.sahneler.splice(6, 0, s); t.ciz(); assert.deepEqual(t.acik(), [6]);
  t.st.sahneler.shift(); t.ciz(); assert.deepEqual(t.acik(), [5]);
  t.st.sahneler.splice(5, 1); t.st.slayt = 2; t.ciz(); assert.equal(t.R.liste.sinifVar("kr-katli"), false);
  assert.ok(KU.includes("if(katli())R.acikS=st.sahneler[st.sahneler.length-1];listeKur();"));
  assert.equal(KE.split("ctx.kartAc(").length - 1, 2, "sil + silGeriAl"); assert.ok(KD.includes("ctx.kartAc(x.i);"));
});
test("1f) kapalı kartta uyarı metinle okunur; birden çoksa ötekiler de ekran okuyucuya gider", () => {
  const t = kur({ vid: true, n: 12 }); t.st.sahneler[2].text = "x".repeat(71); t.st.sahneler[3].vkisa = true; t.st.sahneler[4].varlikYok = true; t.st.sahneler[4].vkisa = true; t.c.satirlarYaz();
  const u = (i) => t.dg(i).querySelector(".kr-ac-u");
  assert.equal(u(2).innerText, "Metin uzun"); assert.equal(u(3).innerText, "Video sahneden kısa"); assert.equal(u(1).hidden, true);
  assert.equal(u(4).innerText, "Kütüphaneden silindi+1, Video sahneden kısa");
  t.c.kartAc(2); assert.equal(u(2).hidden, true); t.st.sahneler[3].vkisa = false; t.c.satirlarYaz(); assert.equal(u(3).hidden, true);
  const g = kur({ n: 8, en: true }); g.st.sahneler[1].sub = "y".repeat(121); g.c.satirlarYaz(); assert.equal(g.dg(1).querySelector(".kr-ac-u").innerText, "Long text");
  g.KESILEN.set(g.st.sahneler[1], true); g.c.satirlarYaz(); assert.equal(g.dg(1).querySelector(".kr-ac-u").innerText, "Sub line is cut off");
});
test("1g) önizlemeden seçim, 'İlkine git' ve medya odağı kartı açar", () => {
  assert.ok(islev("sahneyeGit").includes("kartAc(i)")); assert.ok(islev("slaytGit").includes("kartAc(st.slayt)"));
  assert.ok(KU.includes("kartAc(i);var t=R.liste.querySelector(")); assert.ok(islev("odakHedef").startsWith("function odakHedef(i){\n  kartAc(i);") || islev("odakHedef").includes("kartAc(i);"));
  assert.ok(islev("guncelle").includes("satirlarYaz();"));
  assert.match(KC, /\.kr-katli \.kr-ac\{[^}]*min-height:var\(--dokunma\)/); assert.match(KC, /\[hidden\]\{display:none\}/);
  assert.match(KC, /\.kr-ac>\.kr-no\{flex:none;overflow:visible/);
});
test("1h) Video: ok tuşu ve kaydırıcı gidilen sahnenin kartını açar; oynarken açılıp kapanmaz", () => {
  const t = kur({ vid: true, n: 12 }); t.st.oynat.time = 6; t.c.onizKart(); assert.deepEqual(t.acik(), [6]);
  t.st.oynat.time = 9; t.st.oynat.playing = true; t.c.onizKart(); assert.deepEqual(t.acik(), [6], "oynarken yerleşim kıpırdamaz");
  const k = kur({ vid: true, n: 11 }); k.st.oynat.time = 4; k.c.onizKart(); assert.deepEqual(k.acik(), []);
  assert.ok(islev("tusla").includes("zamanda(st.oynat.time,st.toplam,true);onizKart()}")); assert.ok(KU.includes("r.addEventListener('change',onizKart);"));
  assert.ok(!islev("zamanda").includes("kartAc"), "oynatma döngüsü kart açmaz");
});
test("1i) Video uzun listede ekrandaki sahnenin satırı aria-current ile işaretli; kısa listede işaret yok", () => {
  const im = (t) => t.li().map((x, i) => (x.getAttribute("aria-current") === "true" ? i : -1)).filter((i) => i >= 0);
  const t = kur({ vid: true, n: 12, secili: 3 }); assert.deepEqual(im(t), [3]); t.st.oynat.time = 7; t.c.kartIsaret(); assert.deepEqual(im(t), [7]);
  t.st.sahneler.pop(); t.c.kartIsaret(); assert.deepEqual(im(t), [], "eşik altında eski işaret kalmaz");
  const g = kur({ n: 5, secili: 2 }); g.c.kartIsaret(); assert.deepEqual(im(g), [2]);
  assert.ok(islev("zamanda").includes("aktifKare(i);kartIsaret();")); assert.ok(KC.includes(':is(body[data-studyo=gorsel],.kr-katli) .kr-sahne-o[aria-current="true"]{border-color:var(--ink)}'));
});
test("1j) uyarısız satırda metin iki ızgara satırını kaplar; zorunlu renklerde satır çerçevesi tek", () => {
  assert.ok(KC.includes(".kr-ac-m:has(+.kr-ac-u[hidden]){grid-row:1/-1}")); assert.ok(KC.includes("@media (forced-colors:active){.kr-kapali .kr-ac{border-color:Canvas}}"));
  const b = kur({ n: 10 }).dg(2), s = b.cocuk.map((x) => x.className).filter(Boolean); assert.equal(s.indexOf("kr-ac-u"), s.findIndex((x) => /^kr-ac-m\b/.test(x)) + 1, "uyarı metnin hemen ardında");
});
test("2) Görsel <1024 (tas5): slayt yüksekliği görünür alandan türetilir, iskelet kapağı aynı ölçüde; Video'ya dokunmaz", () => {
  const i = GC.indexOf("/* ---------- 12 · tas5"), b = GC.slice(i); assert.ok(i > 0 && b.includes("@media (max-width:1023px){"));
  assert.ok(b.includes("--gt-boy:100vh;")); assert.ok(b.includes("@supports (height:1svh){body[data-studyo=gorsel]{--gt-boy:100svh}}")); assert.ok(b.includes("--gt-slayt:max(140px,"));
  assert.ok(b.includes("var(--gt-slayt)*var(--kr-oran)")); assert.ok(b.includes("--bk-en:min(100% - 26px,var(--gt-slayt)*var(--bk-oran))}"));
  assert.ok(b.split("\n").filter((x) => /\{/.test(x) && !/^\s*(@|\/\*)/.test(x)).every((x) => x.includes("data-studyo=gorsel") || /^\s*#d-yuk \.bk-/.test(x))); /* tas8: studyo-gorsel.css yalnız Görsel'de yüklenir */
});
test("3) yeniden deneme düğmesi 'Yeniden dene · 1 hak'; eski sözcük kodda yok, hak notu aynen", () => {
  for (const f of ["studyo-kabuk.js", "hak-cip.js", "smc-app.js", "smc-en.js"]) {
    const s = oku("assets/" + f); assert.ok(/Yeniden dene(?:,| ·) 1 hak/.test(s), f); assert.ok(!/Tekrar dene(?:,| ·) 1 hak|createTextNode\('Tekrar dene/.test(s), f);
  }
  const K = oku("assets/studyo-kabuk.js"); assert.ok(K.includes("Yeniden dene, 1 hak") && K.includes("Try again"));
});
test("4) ?v: değişen dosyalar tüm sayfalarda yeni sürüm", () => {
  for (const [f, v, l] of [["studyo-kurgu.js", "f107", ["video", "gorsel", "en/video", "en/visual"]], ["studyo-kurgu-ek.js", "f54", ["video", "gorsel", "en/video", "en/visual"]], ["studyo-kurgu.css", "f44", ["video", "gorsel", "en/video", "en/visual"]],
    ["studyo-gorsel.css", "f64", ["gorsel", "en/visual"]], ["studyo-kabuk.js", "f82", ["index", "en/index", "video", "en/visual"]], ["hak-cip.js", "f47", ["index", "en/index", "gorsel", "en/video"]], ["smc-en.js", "ak9", ["en/index"]]])
    for (const p of l) { const x = [...oku(p + ".html").matchAll(new RegExp("/" + f.replace(".", "\\.") + "\\?v=([a-z0-9]+)", "g"))].map((m) => m[1]); if (f === "smc-en.js" && !x.length) continue; assert.deepEqual([...new Set(x)], [v], `${p} ${f}`); }
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29',"));
});
