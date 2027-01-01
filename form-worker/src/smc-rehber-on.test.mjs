// rehber1: Kullanım rehberi (/rehber, /en/guide). Menü, giriş sonrası aynı konuya dönüş, TR/EN eşliği, ekran adlarının gerçekliği, video tablosu
// ve rehber.js davranışı (küçük sahte DOM). Sayfa iki dilde elle eş tutulur; i18n-parity SMC'yi denetlemez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const KOK = join(dirname(fileURLToPath(import.meta.url)), "../../sites/app.socialmediacorner.co");
const oku = (p) => readFileSync(join(KOK, p), "utf8");
const SAYFA = { tr: "rehber.html", en: "en/guide.html" };
const H = { tr: oku(SAYFA.tr), en: oku(SAYFA.en) };
const JS = oku("assets/rehber.js"), CSS = oku("assets/rehber.css"), HESAP = oku("assets/smc-hesap.js"), KAPI = oku("assets/giris-kapisi.js"), UST = oku("assets/ust-hesap.js");
const ID = ["kurulum", "baglama", "linkedin", "yayinlama", "gorsel", "kisa-video", "blog", "ai-video", "kutuphane", "editor", "radar", "chatbot", "plan"];
const html = [];
(function gez(d) { for (const f of readdirSync(join(KOK, d), { withFileTypes: true })) { const p = d ? d + "/" + f.name : f.name; if (f.isDirectory()) { if (!/^(assets|kit|node_modules)$/.test(f.name)) gez(p); } else if (/\.html$/.test(f.name)) html.push(p); } })("");
const menulu = html.filter((p) => oku(p).includes('id="st-rail"'));
const ana = (h) => h.slice(h.indexOf('data-ekran="ana"'), h.indexOf("</section>", h.indexOf('data-ekran="ana"')));
const dersler = (h) => [...h.matchAll(/<article\b[^>]*\bdata-ders="([^"]+)"[\s\S]*?<\/article>/g)].map((m) => ({ id: m[1], h: m[0] }));
const duz = (s) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").replace(/\s+/g, " ").trim();

test("RH1 menü: 43 sayfada bir kez, doğru dilde, İçerik geçmişinin hemen ardında; aria-current yalnız kendi sayfasında", () => {
  assert.equal(menulu.length, 43);
  for (const p of menulu) {
    const h = oku(p), en = p.startsWith("en/"), yer = en ? "/en/guide" : "/rehber", ray = h.slice(h.indexOf('id="st-rail"'), h.indexOf("</nav>", h.indexOf('id="st-rail"')));
    const bag = [...ray.matchAll(/<a\b[^>]*class="st-link[^"]*"[^>]*>/g)].map((m) => ({ t: m[0], href: /href="([^"]+)"/.exec(m[0])[1] }));
    const i = bag.findIndex((b) => b.href === yer);
    assert.equal(bag.filter((b) => /\/(rehber|guide)$/.test(b.href)).length, 1, p);
    assert.match(bag[i - 1].href, en ? /history/ : /gecmis/, p);
    assert.equal(/aria-current="page"/.test(bag[i].t), p === SAYFA.tr || p === SAYFA.en, p);
  }
});

test("RH2 dönüş: hesap ve giriş kapısı rehberin adresini ve konusunu taşır, benzer adresi taşımaz", () => {
  const al = (ad) => new RegExp(eval(new RegExp("\\b" + ad + "=(\\/(?:\\\\.|\\[[^\\]]*\\]|[^/\\n])+\\/)").exec(HESAP)[1]));
  const R = al("R_RE"), RR = al("R_REHBER");
  for (const y of ["/rehber", "/en/guide"]) assert.ok(R.test(y), y);
  for (const y of ["/rehberx", "/en/guidex", "//rehber", "https://kotu.example/rehber"]) assert.ok(!R.test(y), y);
  for (const y of ["/rehber#linkedin", "/en/guide#kisa-video"]) assert.ok(RR.test(y), y);
  for (const y of ["/rehber#", "/rehber#a&b=1", "/linkedin#linkedin", "/rehber#<x>", "//kotu.example/rehber#linkedin"]) assert.ok(!RR.test(y), y);
  for (const id of ID) assert.ok(RR.test("/rehber#" + id), id);
  assert.match(KAPI, /rehber/); assert.match(KAPI, /(?:L|location)\.hash/);
  assert.match(UST, /rehber/); assert.match(UST, /(?:L|location)\.hash/);
  for (const [ad, s] of [["smc-hesap", HESAP], ["ust-hesap", UST]]) assert.match(/YEREL_TAM=\[[^\]]*\]/.exec(s)[0], /'smc-rehber'/, ad);
});

test("RH3 eşlik: iki dilde aynı 13 konu aynı sırada; başlık, en az 3 adım, git düğmesi, liste bağı ve gezinme", () => {
  for (const dil of ["tr", "en"]) {
    const h = H[dil], D = dersler(h);
    assert.deepEqual(D.map((d) => d.id), ID, dil);
    assert.deepEqual([...h.matchAll(/data-konu="([^"]+)"/g)].map((m) => m[1]), ID, dil);
    D.forEach((d, i) => {
      assert.match(d.h, new RegExp(`id="${d.id}"`)); assert.match(d.h, new RegExp(`<h2 id="d-${d.id}" tabindex="-1">[^<]+</h2>`), d.id);
      const adim = [...d.h.matchAll(/<li><p>([\s\S]*?)<\/p><\/li>/g)].map((m) => duz(m[1]));
      assert.ok(adim.length >= 3 && adim.every((a) => a.length > 8 && a.length < 220), dil + " " + d.id);
      const git = /<a class="btn btn-ana rh-git" href="([^"]+)"/.exec(d.h)[1].split(/[#?]/)[0];
      assert.equal(git.startsWith("/en/"), dil === "en", git);
      assert.ok(existsSync(join(KOK, git + ".html")) || existsSync(join(KOK, git, "index.html")), git);
      const gecis = [...d.h.slice(d.h.indexOf("rh-gecis")).matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
      assert.deepEqual(gecis, [ID[i - 1], ID[i + 1]].filter(Boolean), d.id);
      assert.equal((d.h.match(/data-tamamla\b/g) || []).length, 1);
    });
  }
  const say = (h) => dersler(h).map((d) => [(d.h.match(/<li>/g) || []).length, (d.h.match(/<b>/g) || []).length > 0]);
  assert.deepEqual(say(H.tr).map((x) => x[0]), say(H.en).map((x) => x[0]), "adım sayıları eş");
});

test("RH4 ekran adları: koyu yazılan her ad panelin başka bir sayfasında ya da betiğinde gerçekten var", () => {
  const js = readdirSync(join(KOK, "assets")).filter((f) => /\.js$/.test(f) && f !== "rehber.js").map((f) => oku("assets/" + f)).join("\n");
  const temiz = (s) => s.replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|\\'|\\u2019|['’]/g, "’").replace(/\s+/g, " ");
  const havuz = { tr: "", en: "" };
  for (const p of html) if (p !== SAYFA.tr && p !== SAYFA.en) havuz[p.startsWith("en/") ? "en" : "tr"] += "\n" + oku(p);
  for (const dil of ["tr", "en"]) {
    const h = temiz(havuz[dil].replace(/<[^>]+>/g, " ")) + temiz(js), yok = [];
    for (const m of ana(H[dil]).matchAll(/<b>([\s\S]*?)<\/b>/g)) { const ad = temiz(m[1]).trim(); if (!h.includes(ad)) yok.push(ad); }
    assert.deepEqual(yok, [], dil);
  }
});

test("RH5 sayfa: satır içi stil/betik/on* yok, noindex ve dil bağları doğru; fiyat ve video vaadi yok, kilit işareti yalnız menüde", () => {
  for (const dil of ["tr", "en"]) {
    const h = H[dil], g = ana(h);
    assert.ok(!/\sstyle=|\son[a-z]+="|<style\b/i.test(h), dil);
    for (const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) assert.ok(/\bsrc="\/(?:assets|kit\/js)\//.test(m[1]) && !m[2].trim(), m[0]);
    assert.match(h, new RegExp(`<html lang="${dil}"`)); assert.match(h, /name="robots" content="[^"]*noindex/);
    assert.match(h, new RegExp(`rel="canonical" href="${dil === "tr" ? "/rehber" : "/en/guide"}"`));
    for (const [d, y] of [["tr", "/rehber"], ["en", "/en/guide"]]) assert.match(h, new RegExp(`hreflang="${d}" href="${y}"`));
    assert.ok(!/₺|\$\s?\d|\d\s?(TL|USD|EUR)\b|€/.test(duz(g)), dil + " fiyat");
    assert.ok(!/yakında|coming soon|çok yakın/i.test(duz(g)), dil + " vaat");
    assert.ok(!/<video|data-aivideo|data-kutuphane|data-editor/.test(g), dil);
    assert.ok(!/viral pro/i.test(g), dil);
    assert.match(h, /data-korumali/);
    for (const [v, s] of [["rehber.css", "f1"], ["rehber.js", "f12"]]) assert.equal((h.match(new RegExp(`/assets/${v.replace(".", "\\.")}\\?v=${s}"`, "g")) || []).length, 1, v);
  }
  assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML|document\.write/.test(JS));
  assert.match(CSS, /forced-colors:active/); assert.ok(!/linear-gradient|backdrop-filter|--accent\b/.test(CSS));
});

// ---- video tablosu
const TABLO = vm.runInNewContext("(" + /var VIDEO=(\{[\s\S]*?\n\});/.exec(JS)[1] + ")");
const ozet = (p) => createHash("sha256").update(readFileSync(join(KOK, p))).digest("hex").slice(0, 8);
test("RH6 video tablosu: her satırın mp4 + vtt + jpg üçlüsü var, ?v içerikle uyumlu, boyut sınırda; sahipsiz dosya yok", () => {
  const bekle = new Set(); let toplam = 0;
  for (const [id, diller] of Object.entries(TABLO)) {
    assert.ok(ID.includes(id), id);
    for (const [dil, s] of Object.entries(diller)) {
      assert.ok(["tr", "en"].includes(dil)); assert.match(s, /^[0-9a-f]{8} [0-9a-f]{8} [0-9a-f]{8} \d:[0-5]\d$/, id);
      const k = s.split(" ");
      ["mp4", "vtt", "jpg"].forEach((u, i) => { const p = `assets/rehber/${dil}/${id}.${u}`; assert.ok(existsSync(join(KOK, p)), p); assert.equal(ozet(p), k[i], p); bekle.add(p); });
      const mp4 = readFileSync(join(KOK, `assets/rehber/${dil}/${id}.mp4`));
      assert.equal(mp4.subarray(4, 8).toString("latin1"), "ftyp"); assert.ok(mp4.length <= 10 * 1024 * 1024, id + " 10 MB üstü"); toplam += mp4.length;
      assert.match(oku(`assets/rehber/${dil}/${id}.vtt`), /^\uFEFF?WEBVTT/);
    }
  }
  assert.ok(toplam <= 26 * 10 * 1024 * 1024);
  for (const dil of ["tr", "en"]) { const d = join(KOK, "assets/rehber", dil); if (existsSync(d)) for (const f of readdirSync(d)) if (statSync(join(d, f)).isFile()) assert.ok(bekle.has(`assets/rehber/${dil}/${f}`), "sahipsiz " + f); }
});

// ---- davranış: rehber.js'in kullandığı kadar DOM
class Oge {
  constructor(ad) { this.ad = ad; this.oz = {}; this.cocuk = []; this.din = {}; this.hidden = false; this._m = ""; this.parentNode = null; const o = this; this.classList = { toggle(k, v) { const s = new Set((o.className || "").split(" ").filter(Boolean)); v ? s.add(k) : s.delete(k); o.className = [...s].join(" "); } }; this.className = ""; }
  setAttribute(k, v) { this.oz[k] = String(v); if (k === "hidden") this.hidden = true; } getAttribute(k) { return k in this.oz ? this.oz[k] : null; } removeAttribute(k) { delete this.oz[k]; }
  get textContent() { return this._m + this.cocuk.map((c) => c.textContent).join(""); } set textContent(v) { this._m = v; this.cocuk = []; }
  appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; } insertBefore(c, r) { c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(r), 0, c); return c; }
  addEventListener(t, f) { (this.din[t] = this.din[t] || []).push(f); } ates(t, e = {}) { const o = { target: this, preventDefault() { this.durdu = true; }, ...e }; (this.din[t] || []).forEach((f) => f(o)); return o; }
  uyar(s) { return s.split(/(?=[.[])|(?<=^[a-z0-9]+)(?=[.[])/).every((p) => p[0] === "." ? this.className.split(" ").includes(p.slice(1)) : p[0] === "[" ? (([, k, v]) => k in this.oz && (v === undefined || this.oz[k] === v))(/^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(p)) : this.ad === p); }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(s) { const p = s.split(" ").pop().replace(/^#([\w-]+)/, '[id="$1"]'); return this.hepsi().filter((c) => c.uyar(p)); } querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  closest(s) { let o = this; while (o && !o.uyar(s)) o = o.parentNode; return o; }
  focus() { Oge.odak = this; } scrollIntoView() { this.kaydi = (this.kaydi || 0) + 1; } pause() { this.durdu = (this.durdu || 0) + 1; } load() { this.yuk = 1; } play() { this.oynadi = 1; }
}
function kur({ dil = "tr", hash = "", depo = null, video = "", depoHata = false } = {}) {
  Oge.odak = null;
  const y = (ad, oz = {}, m = "", ...c) => { const o = new Oge(ad); for (const k in oz) k === "class" ? (o.className = oz[k]) : o.setAttribute(k, oz[k]); o._m = m; c.forEach((x) => o.appendChild(x)); return o; };
  const D = dersler(H[dil]).map((d) => y("article", { "data-ders": d.id, id: d.id }, "", y("h2", { id: "d-" + d.id }, duz(/<h2[^>]*>([^<]+)/.exec(d.h)[1])), y("h3"), y("button", { "data-tamamla": "", hidden: "" })));
  const K = ID.map((id) => y("a", { "data-konu": id }, "", y("span", { class: "rh-konu-ad" }, id), y("span", { "data-tamam": "", hidden: "" })));
  const ac = y("button", { id: "rh-ac", "aria-expanded": "false", hidden: "" }, "", y("span", { class: "rh-ac-simdi" }));
  const rh = y("div", { class: "rh" }, "", y("nav", {}, "", ac, y("div", { id: "rh-ilerleme", hidden: "" }, "", y("p", { id: "rh-ilerleme-metin" }), y("progress")), ...K), ...D);
  const dilBag = y("a", { hreflang: dil === "tr" ? "en" : "tr", "data-sabit": "", href: dil === "tr" ? "/en/guide" : "/rehber" }), kok = y("body", {}, "", rh, dilBag);
  const din = {}, saklanan = { "smc-rehber": depo }, location = { hash };
  const localStorage = { getItem(k) { if (depoHata) throw Error("kapalı"); return saklanan[k] ?? null; }, setItem(k, v) { if (depoHata) throw Error("kapalı"); saklanan[k] = v; } };
  const document = { documentElement: { lang: dil }, querySelector: (s) => kok.querySelector(s), querySelectorAll: (s) => kok.querySelectorAll(s), getElementById: (i) => kok.hepsi().find((o) => o.oz.id === i) || null, createElement: (a) => new Oge(a) };
  vm.runInNewContext(JS.replace(/var VIDEO=\{[\s\S]*?\n\};/, () => "var VIDEO={" + video + "\n};"), { document, location, localStorage, window: { addEventListener(t, f) { din[t] = f; } } });
  return { D, K, ac, rh, dilBag, saklanan, git(h) { location.hash = h; din.hashchange(); }, acik: () => D.filter((d) => !d.hidden).map((d) => d.oz.id), simdi: () => K.filter((k) => k.oz["aria-current"]).map((k) => k.oz["data-konu"]), ders: (i) => D[ID.indexOf(i)], ilerleme: () => document.getElementById("rh-ilerleme-metin").textContent };
}

test("RH7 konu: adresteki konu açılır, tanınmayan ilk konuya düşer; atla bağı konuyu değiştirmez, geri dönünce ilk konu açılır", () => {
  let s = kur({ hash: "#radar&ornek" });
  assert.deepEqual(s.acik(), ["radar"]); assert.deepEqual(s.simdi(), ["radar"]); assert.equal(s.dilBag.oz.href, "/en/guide#radar");
  assert.equal(Oge.odak, null, "açılışta odak taşınmaz"); assert.equal(s.ac.hidden, false);
  for (const h of ["", "#yok", "#%E0%A4%A", "#<b>"]) assert.deepEqual(kur({ hash: h }).acik(), ["kurulum"], h);
  s = kur({ hash: "#blog" }); s.git("#icerik"); assert.deepEqual(s.acik(), ["blog"]);
  s.ac.ates("click"); assert.equal(s.ac.oz["aria-expanded"], "true");
  s.git("#plan"); assert.deepEqual(s.acik(), ["plan"]); assert.equal(s.ac.oz["aria-expanded"], "false"); assert.equal(Oge.odak.oz.id, "d-plan"); assert.equal(s.ders("plan").kaydi, 1);
  s.git(""); assert.deepEqual(s.acik(), ["kurulum"]);
  s.ac.ates("click"); const e = s.rh.ates("click", { target: s.K[0].cocuk[0] }); assert.ok(e.durdu); assert.equal(s.ac.oz["aria-expanded"], "false", "seçili konuya basınca da kapanır");
});

test("RH8 tamamlandı: yalnız düğmeyle işaretlenir, cihazda saklanır; bozuk ya da kapalı depo sayfayı durdurmaz", () => {
  let s = kur({ depo: '["linkedin","yok",3]' });
  assert.equal(s.ilerleme(), "13 konudan 1 tanesi tamam"); assert.equal(s.K[2].cocuk[1].hidden, false);
  const b = s.ders("kurulum").querySelector("[data-tamamla]"); assert.equal(b.hidden, false); assert.equal(b.oz["aria-pressed"], "false");
  s.rh.ates("click", { target: b }); assert.equal(b.oz["aria-pressed"], "true"); assert.deepEqual(JSON.parse(s.saklanan["smc-rehber"]), ["linkedin", "kurulum"]);
  s.rh.ates("click", { target: b }); assert.deepEqual(JSON.parse(s.saklanan["smc-rehber"]), ["linkedin"]);
  s.git("#plan"); assert.equal(s.ilerleme(), "13 konudan 1 tanesi tamam", "gezmek tamamlamaz");
  for (const depo of ["{bozuk", '{"a":1}', "null", "7"]) assert.equal(kur({ depo, dil: "en" }).ilerleme(), "0 of 13 topics done");
  s = kur({ depoHata: true }); s.rh.ates("click", { target: s.ders("kurulum").querySelector("[data-tamamla]") }); assert.equal(s.ilerleme(), "13 konudan 1 tanesi tamam");
});

test("RH9 video: satırı olmayan derste hiçbir kutu yok; satır eklenince o dilde açılır, konu değişince durur, hata yazıyla söylenir", () => {
  const video = 'linkedin:{tr:"aaaaaaaa bbbbbbbb cccccccc 1:12"},';
  assert.equal(kur({ video }).rh.querySelector("video"), null, "açılmayan dersin videosu kurulmaz");
  assert.equal(kur({ hash: "#linkedin", video, dil: "en" }).rh.querySelector("video"), null, "öteki dilin videosu gösterilmez");
  for (const id of ID) assert.equal(kur({ hash: "#" + id }).rh.querySelector("figure"), null, id);
  const s = kur({ hash: "#linkedin", video }), v = s.rh.querySelector("video"), t = s.rh.querySelector("track");
  assert.equal(v.controls, true); assert.equal(v.preload, "none"); assert.ok("playsinline" in v.oz); assert.ok(!v.autoplay && !("autoplay" in v.oz));
  assert.equal(v.src, "/assets/rehber/tr/linkedin.mp4?v=aaaaaaaa"); assert.equal(v.poster, "/assets/rehber/tr/linkedin.jpg?v=cccccccc"); assert.equal(v.oz["aria-label"], "LinkedIn gönderisi videosu");
  assert.equal(t.kind, "captions"); assert.equal(t.srclang, "tr"); assert.equal(t.src, "/assets/rehber/tr/linkedin.vtt?v=bbbbbbbb");
  s.git("#blog"); assert.equal(v.durdu, 1);
  s.git("#linkedin"); assert.equal(s.rh.querySelectorAll("video").length, 1, "yeniden açınca ikinci oynatıcı kurulmaz");
  v.ates("error"); const h = s.rh.querySelector(".rh-video-hata"); assert.equal(v.hidden, true); assert.equal(h.hidden, false); assert.match(h.textContent, /Video yüklenemedi\. Adımları aşağıdan izleyebilirsin\./);
  h.querySelector("button").ates("click"); assert.equal(v.hidden, false); assert.equal(h.hidden, true); assert.equal(v.yuk, 1); assert.equal(v.oynadi, 1);
});

// RH4 ekran adını panelin herhangi bir yerinde arar; burada ad, dersin açtığı sayfanın kendi HTML'inde ya da o sayfanın yüklediği js'te olmalı.
test("RH10 ekran adları dersin kendi sayfasından gelir; adım listesi liste olarak okunur, JS kapalıyken metin doğruyu söyler", () => {
  const norm = (s) => s.replace(/\\u([0-9a-f]{4})/gi, (_, k) => String.fromCharCode(parseInt(k, 16))).replace(/&amp;/g, "&").replace(/&nbsp;|\u00a0/g, " ").replace(/&#39;|&rsquo;|\\'|’/g, "'");
  const jsler = (s) => [...s.matchAll(/\/assets\/([\w-]+\.js)/g)].map((m) => m[1]).filter((a) => a !== "rehber.js" && existsSync(join(KOK, "assets", a)));
  const yok = [];
  for (const dil of ["tr", "en"]) {
    for (const d of dersler(H[dil])) {
      const git = /<a class="btn btn-ana rh-git" href="([^"]+)"/.exec(d.h)[1].split(/[#?]/)[0];
      const sayfa = oku(existsSync(join(KOK, git + ".html")) ? git + ".html" : join(git, "index.html"));
      const kume = new Set(jsler(sayfa)); if (d.id === "kurulum") kume.add("hesap-kurulum.js"); // smc-hesap.js adı parçalı kurup yükler for (const a of kume) jsler(oku("assets/" + a)).forEach((x) => kume.add(x));
      const kaynak = norm(sayfa + [...kume].map((a) => oku("assets/" + a)).join("\n"));
      for (const m of d.h.matchAll(/<b>([^<]+)<\/b>/g)) if (!kaynak.includes(norm(m[1]))) yok.push(`${dil} ${d.id}: ${m[1]}`);
      assert.match(d.h, /<ol class="rh-adimlar" role="list">/, "list-style:none Safari'de liste bilgisini siler");
    }
    const ns = /<noscript>([\s\S]*?)<\/noscript>/.exec(H[dil].slice(H[dil].indexOf('id="icerik"')))[1];
    assert.match(ns, dil === "tr" ? /Adımları okuyabilirsin/ : /You can read the steps/);
  }
  assert.deepEqual(yok, []);
});
