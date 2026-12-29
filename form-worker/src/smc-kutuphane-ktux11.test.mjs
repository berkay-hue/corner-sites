// node --test src/smc-kutuphane-ktux11.test.mjs — Kütüphane ktux11 (28.12): çok öğe — yerinde güncelleme, eklemeli çizim, doğru sayılar.
// Yalnız istemci (varlik-sayfa.js f42, varlik-cop.js f10; içerik f9). Sunucu (W), varlik.js (V), varlik.css (C), varlik-kit.js değişmez.
// 1 HI-2 çöpe taşıma / geri al / yükleme sonu yerinde · 2 HI-8 Düzenle replaceWith · 3 VE-10 Daha fazla yalnız yeni kartlar
// · 4 HI-8 Seç kipi ciz() yok + geç smc:kutuphane yalnız Yayınla · 5 HI-6a küçük resim sınırı 200 · 6 VE-5 doğru sayılar (TR/EN)
// · 7 HI-12 liste isteği iptali (VC signal) · değişmeyenler + ?v
// ktux11b (Seç geçişi < 100 ms): kartSec artık onay kutusu eklemez / ⋯ satırını DOM'dan almaz — onay kutusu kartla kurulur, ikisinin
// görünürlüğü C'de kök sınıfla (visibility) değişir; aşağıdaki 4 HI-8 ve inceleme #2/#5 testleri bu davranışa göre (smc-kutuphane-ktux11b.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js"), COP = oku("assets/varlik-cop.js"), VSRC = oku("assets/varlik.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
const Lf = (en) => (tr, e) => (en ? e : tr);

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

/* ---------- sahte ızgara: firstElementChild / nextElementSibling / insertBefore / remove / replaceWith ---------- */
function kartO(id) {
  const o = { id: String(id), ozn: { "data-id": String(id) }, ust: null, yeniden: 0,
    getAttribute(k) { return k in this.ozn ? this.ozn[k] : null; },
    remove() { if (this.ust) this.ust.cikar(this); },
    replaceWith(y) { const u = this.ust; const i = u.cocuk.indexOf(this); u.cocuk[i] = y; y.ust = u; this.ust = null; } };
  Object.defineProperty(o, "nextElementSibling", { get() { const u = this.ust; if (!u) return null; const i = u.cocuk.indexOf(this); return u.cocuk[i + 1] || null; } });
  return o;
}
function izgaraKur() {
  const z = { cocuk: [], baslat: 0,
    cikar(x) { this.cocuk = this.cocuk.filter((c) => c !== x); x.ust = null; },
    insertBefore(x, ref) { if (x.ust) x.ust.cikar(x); x.ust = this; const i = ref ? this.cocuk.indexOf(ref) : -1; this.cocuk.splice(i < 0 ? this.cocuk.length : i, 0, x); return x; },
    appendChild(x) { return this.insertBefore(x, null); } };
  Object.defineProperty(z, "firstElementChild", { get() { return this.cocuk[0] || null; } });
  return z;
}
const ids = (z) => z.cocuk.map((c) => c.id);
const KUR_KOD = "var islem=new Map(),imlec=null,ozetLogo=null;" + ["function imlecEski(", "function gizliMi(", "function kalir(", "function sonrakiKart(", "function yerinde(", "function kartBul(", "function kartTak(", "function ogeCikar(", "function siraKarsilastir(", "function yerBul(", "function ogeEkle(",
  "function ogeDegistir(", "function kotaTazele("].map((b) => kes(KOD, b)).join("\n").replace("function kotaTazele(", "var kotaNo=0;function kotaTazele(");
function yerKur({ n = 100, sirala = "yeni", sonraki = null, tur = "", ara = "", sunucu = true, boyut = (i) => 1000 - i } = {}) {
  const ogeler = Array.from({ length: n }, (_, i) => ({ id: String(1000 - i), ad: "d" + i, tur: "gorsel", boyut: boyut(i) }));
  const izgara = izgaraKur(); ogeler.forEach((v) => izgara.appendChild(kartO(v.id)));
  const ilk = izgara.cocuk.slice();
  const k = { ciz: 0, liste: [], sonra: 0, kotaCiz: 0, kart: 0, vliste: [], durum: 0 };
  const S = { ogeler, secili: new Set(), sonraki, sirala, tur, ara, araHam: ara, kota: { adet: n }, gorunum: "ana" };
  const ctx = vm.createContext({ S, izgara, a: { ORNEK: false }, DIL: "tr", str: (x) => (x == null ? "" : String(x)), Set, Number, kucukIz: new Map(),
    CK: { baslat: () => { izgara.baslat++; } }, listeYuklendi: true, sunucuSuzdu: () => sunucu,
    bul: (id) => S.ogeler.find((v) => String(v.id) === String(id)) || null,
    kart: (v) => { k.kart++; const o = kartO(v.id); o.yeniden = 1; o.v = v; return o; },
    ciz: () => { k.ciz++; }, izgaraSonra: () => { k.sonra++; }, barIsitPlanla: () => { k.isit = (k.isit || 0) + 1; }, kotaCiz: () => { k.kotaCiz++; }, durumSessiz: () => { k.durum++; },
    yukleListe: (...x) => { k.liste.push(x); return Promise.resolve(true); },
    V: { liste: (f) => { k.vliste.push(["V", f]); return Promise.resolve({ ok: true, varliklar: [], kota: { adet: 99 } }); } },
    VC: { liste: (f) => { k.vliste.push(["VC", f]); return Promise.resolve({ ok: true, varliklar: [{ id: "x" }], kota: { adet: 99, bayt: 5 } }); } } });
  vm.runInContext(KUR_KOD + ";this.f={ogeCikar,ogeEkle,ogeDegistir,kotaTazele,siraKarsilastir,yerBul}", ctx);
  return { ctx, f: ctx.f, S, izgara, ilk, k };
}

/* ---------- 1 HI-2 ---------- */
test("1 HI-2: 100 dosyada 75. çöpe → yalnız o kart kalkar (99 kart, öbür 99 kart aynı düğüm, yeniden kurulum 0, liste isteği 0)", () => {
  const t = yerKur();
  const hedef = t.S.ogeler[74].id, sonraki = t.izgara.cocuk[75];
  t.S.secili.add(hedef);
  t.f.ogeCikar([hedef]);
  assert.equal(t.izgara.cocuk.length, 99); assert.equal(t.S.ogeler.length, 99);
  assert.ok(!ids(t.izgara).includes(hedef));
  assert.ok(t.izgara.cocuk.every((c) => t.ilk.includes(c)), "kalan kartlar aynı düğüm");
  assert.equal(t.izgara.cocuk[74], sonraki, "eski 76. kart 75. sırada (odak buraya)");
  assert.equal(t.k.kart, 0); assert.equal(t.k.ciz, 0); assert.equal(t.k.liste.length, 0); assert.equal(t.k.sonra, 1);
  assert.equal(t.S.secili.size, 0, "seçimden de düşer");
  assert.deepEqual(ids(t.izgara), t.S.ogeler.map((v) => v.id), "DOM sırası = liste sırası");
});
test("1 HI-2: liste boşaldı ama sonraki sayfa var → ilk sayfa yeniden; sunucu süzmüyorsa (eski worker / ÖRNEK) tam çizim; boş id listesi bir şey yapmaz", () => {
  const b = yerKur({ n: 2, sonraki: "c" }); b.f.ogeCikar(["1000", "999"]);
  assert.deepEqual(b.k.liste, [[false]]); assert.equal(b.k.ciz, 0);
  const e = yerKur({ n: 5, sunucu: false }); e.f.ogeCikar(["998"]);
  assert.equal(e.k.ciz, 1); assert.equal(e.S.ogeler.length, 4);
  const z = yerKur({ n: 3 }); z.f.ogeCikar([]); assert.equal(z.k.sonra, 0); assert.equal(z.S.ogeler.length, 3);
});
test("1 HI-2: Geri al — dönen varlık sıradaki yerine (yeni/eski/boyut), sona düşen sonraki sayfa varsa eklenmez; Ada göre / arama / süzgece uymayan", () => {
  const t = yerKur({ n: 99 });
  /* 1000..902; 925 dönüyor → 75. sıraya */
  const ilk = yerKur({ n: 100 }).S.ogeler.map((v) => v.id);
  t.ctx.S.ogeler = t.S.ogeler.filter((v) => v.id !== "926"); t.izgara.cocuk.find((c) => c.id === "926").remove();
  assert.equal(t.f.ogeEkle([{ id: "926", tur: "gorsel", ad: "x" }]), true);
  assert.equal(t.izgara.cocuk.length, 99); assert.equal(t.izgara.cocuk[74].id, "926");
  assert.deepEqual(ids(t.izgara), t.ctx.S.ogeler.map((v) => v.id)); assert.equal(t.k.kart, 1); assert.equal(t.k.liste.length, 0);
  assert.ok(ilk.slice(0, 99).every((x, i) => x === ids(t.izgara)[i]), "sayfa eski hâline döner");
  /* eski sırada küçük id başa */
  const e = yerKur({ n: 3, sirala: "eski" }); e.S.ogeler.reverse(); e.izgara.cocuk.reverse();
  e.f.ogeEkle([{ id: "500", tur: "gorsel" }]); assert.equal(ids(e.izgara)[0], "500");
  /* boyut: büyük boyut önce, eşitse büyük id */
  const b = yerKur({ n: 3, sirala: "boyut", boyut: (i) => [30, 20, 10][i] });
  b.f.ogeEkle([{ id: "1", tur: "gorsel", boyut: 25 }]); assert.deepEqual(ids(b.izgara), ["1000", "1", "999", "998"]);
  /* sonraki sayfa varken listenin sonuna düşen eklenmez (o sayfayla gelir) */
  const s = yerKur({ n: 3, sonraki: "c" }); s.f.ogeEkle([{ id: "5", tur: "gorsel" }]); assert.equal(s.izgara.cocuk.length, 3);
  const s2 = yerKur({ n: 3, sonraki: null }); s2.f.ogeEkle([{ id: "5", tur: "gorsel" }]); assert.deepEqual(ids(s2.izgara).at(-1), "5");
  /* tür süzgecine uymayan eklenmez; zaten listede olan ikinci kez eklenmez */
  const tt = yerKur({ n: 3, tur: "video" }); tt.f.ogeEkle([{ id: "2000", tur: "gorsel" }, { id: "1000", tur: "video" }]); assert.equal(tt.izgara.cocuk.length, 3);
  /* yer hesaplanamıyor → false (çağıran listeyi yeniden ister) */
  for (const o of [{ sirala: "ad" }, { ara: "kamp" }, { sunucu: false }]) { const x = yerKur({ n: 3, ...o }); assert.equal(x.f.ogeEkle([{ id: "2000", tur: "gorsel" }]), false, JSON.stringify(o)); assert.equal(x.izgara.cocuk.length, 3); }
  assert.ok(KOD.includes("if(ogeEkle(donenV))donusOdak(donenV);else{istendi=true;yukleListe(false)}}\n      if(!istendi&&donenV.length&&!kotaYeni(sonKota))kotaTazele();"), "geri al: yerinde ya da liste yeniden");
});
test("1 HI-2: kotaTazele yalnız kotayı alır (öğeler birleşmez, kart kurulmaz); eski yanıt yenisini ezmez; ÖRNEK kipte istek yok", async () => {
  const t = yerKur({ n: 3 });
  await t.f.kotaTazele();
  assert.deepEqual(t.S.kota, { adet: 99, bayt: 5 }); assert.equal(t.S.ogeler.length, 3); assert.equal(t.k.kotaCiz, 1); assert.equal(t.k.kart, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(t.k.vliste)), [["VC", { cop: false, dil: "tr" }]]);
  t.ctx.VC = null; await t.f.kotaTazele(); assert.equal(t.k.vliste.at(-1)[0], "V");
  t.ctx.a.ORNEK = true; const n = t.k.vliste.length; await t.f.kotaTazele(); assert.equal(t.k.vliste.length, n);
  /* yarış: ilk istek geç döner */
  const y = yerKur({ n: 1 }); let coz; y.ctx.VC = { liste: () => new Promise((r) => { coz = coz || r; if (coz !== r) r({ ok: true, kota: { adet: 2 } }); }) };
  const p1 = y.f.kotaTazele(); await y.f.kotaTazele(); coz({ ok: true, kota: { adet: 1 } }); await p1;
  assert.equal(y.S.kota.adet, 2, "geç gelen eski yanıt atılır");
});
test("1 HI-2: çöpe taşıma sonu listeyi yeniden istemez — ogeCikar + kotaTazele; odak aynı sıradaki karta (yoksa öncekine)", () => {
  const f = kes(KOD, "function copeTasiCalis(");
  assert.ok(f.includes("var giden=ids.filter(function(id){return basarisizIds.indexOf(id)<0});"));
  assert.ok(f.includes("ogeCikar(giden);"));
  assert.ok(f.includes("copSayac();kitTazele(tasinan);if(!kotaYeni(sonKota))kotaTazele();"));
  assert.ok(f.includes("Math.min(sira,"), "odak eski sıradaki karta, son kart silindiyse öncekine");
  const yol = f.slice(f.indexOf("var geri=tasinan.filter"));
  assert.ok(!yol.includes("yukleListe("), "eylem sonrası liste isteği yok (kota arkada)");
});

/* ---------- 1 HI-2: yükleme sonu ---------- */
function yukKur({ gelen, p = { ok: ["1003", "1002"] }, ogeler = ["1001", "1000"], kos = {} } = {}) {
  const S = { ogeler: ogeler.map((id) => ({ id, ad: id, durum: "hazir" })), gorunum: "ana", sirala: "yeni", tur: "", ara: "", araHam: "", ...kos };
  const izgara = izgaraKur(); S.ogeler.forEach((v) => izgara.appendChild(kartO(v.id)));
  const k = { liste: [], degis: [], ciz: 0, sonra: 0 };
  const ctx = vm.createContext({ S, izgara, VC: {}, DIL: "tr", istekNo: 1, kotaNo: 0, str: (x) => (x == null ? "" : String(x)), Number,
    yerinde: () => true, bul: (id) => S.ogeler.find((v) => v.id === id) || null, kart: (v) => kartO(v.id), kartBul: (id) => izgara.cocuk.find((c) => c.id === id) || null,
    kartTak: (li, once) => izgara.insertBefore(li, once || null), ogeDegistir: (v) => k.degis.push(v.id), ciz: () => k.ciz++, izgaraSonra: () => k.sonra++, durumSessiz: () => {},
    yukleListe: (...x) => { k.liste.push(x); return Promise.resolve(true); },
    listeIste: (f) => { k.istek = f; return Promise.resolve({ j: gelen }); } });
  vm.runInContext("var islem=new Map();" + ["function gizliMi(", "function kalir(", "function sonrakiKart(", "function listeUzlas("].map((b) => kes(KOD, b)).join("\n") + "var imlec=null;" + kes(KOD, "function imlecEski(") + kes(KOD, "function yukSonuTazele(") + ";this.f=yukSonuTazele", ctx);
  return { ctx, S, izgara, k, f: (x = p) => ctx.f(x) };
}
test("1 HI-2: yükleme bitince (En yeni, süzgeçsiz) yeni dosyalar başa eklenir; süren satır güncel hâliyle değişir; kota alınır; yüklenen sayfalar yerinde", async () => {
  const t = yukKur({ gelen: { ok: true, varliklar: [{ id: "1003" }, { id: "1002" }, { id: "1001", durum: "hazir" }], kota: { adet: 4 } }, ogeler: ["1001", "1000"] });
  assert.equal(await t.f({ ok: ["1003", "1002", "1001"] }), true);
  assert.deepEqual(ids(t.izgara), ["1003", "1002", "1001", "1000"]); assert.deepEqual([...t.S.ogeler.map((v) => v.id)], ["1003", "1002", "1001", "1000"]);
  assert.deepEqual(t.k.degis, ["1001"], "listede olan yüklenen dosya yerinde güncellenir"); assert.equal(t.S.kota.adet, 4);
  assert.equal(t.k.liste.length, 0); assert.equal(t.k.ciz, 0); assert.equal(t.k.sonra, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(t.k.istek)), { cop: false, tur: "", q: "", sirala: "yeni", dil: "tr", once: "" });
});
test("1 HI-2: yükleme sonu başka durumlarda ilk sayfa yeniden (ktux6 notu): sıra/süzgeç/arama, ilk sayfada yok, araya istek girdi, hata, parti yok", async () => {
  for (const kos of [{ sirala: "ad" }, { tur: "video" }, { ara: "x" }, { araHam: "x" }, { gorunum: "cop" }]) {
    const t = yukKur({ gelen: { ok: true, varliklar: [] }, kos }); await t.f(); assert.deepEqual(t.k.liste, [[false, true]], JSON.stringify(kos));
  }
  const yok = yukKur({ gelen: { ok: true, varliklar: [{ id: "1003" }] } }); await yok.f(); assert.deepEqual(yok.k.liste, [[false, true]], "1002 ilk sayfada yok");
  const h = yukKur({ gelen: { ok: false, _s: 500 } }); await h.f(); assert.deepEqual(h.k.liste, [[false, true]]);
  const p0 = yukKur({ gelen: {} }); await p0.ctx.f(null); assert.deepEqual(p0.k.liste, [[false, false]], "parti yok (kilit kalktı vb.) → bugünkü yol");
  const z = yukKur({ gelen: { ok: true, varliklar: [{ id: "1003" }, { id: "1002" }] } });
  const pr = z.f(); z.ctx.istekNo = 2; assert.equal(await pr, false, "araya yeni liste isteği girdi → dokunmaz"); assert.equal(z.izgara.cocuk.length, 2);
  const b = yukKur({ gelen: { ok: true, varliklar: [{ id: "1003" }, { id: "1002" }], sonraki: "c" }, ogeler: [] }); await b.f();
  assert.equal(b.k.ciz, 1); assert.equal(b.S.sonraki, "c"); assert.equal(b.S.ogeler.length, 2);
  assert.ok(KOD.includes("if(!S.kilit)yukSonuTazele(p).then(function(ok){partiSonu(p,ok)},function(){partiSonu(p)});return}"));
});

/* ---------- 2 HI-8 Düzenle ---------- */
test("2 HI-8: Düzenle — kart replaceWith (aynı yer, CK.baslat yalnız yeni kart); Ada göre / aramada liste yeniden, öbür sıralarda istek 0", () => {
  const t = yerKur({ n: 5 });
  const eski = t.izgara.cocuk[2];
  t.f.ogeDegistir({ id: "998", ad: "yeni ad" });
  assert.equal(t.izgara.cocuk[2].id, "998"); assert.notEqual(t.izgara.cocuk[2], eski); assert.equal(eski.ust, null);
  assert.equal(t.S.ogeler[2].ad, "yeni ad"); assert.equal(t.k.kart, 1); assert.equal(t.izgara.baslat, 1); assert.equal(t.k.liste.length, 0); assert.equal(t.k.ciz, 0);
  t.f.ogeDegistir({ id: "nope" }); assert.equal(t.k.kart, 1, "listede yoksa bir şey yapmaz");
  const e = yerKur({ n: 2, sunucu: false }); e.f.ogeDegistir({ id: "999", ad: "z" }); assert.equal(e.k.ciz, 1);
  const f = kes(KOD, "if(duzForm)duzForm.addEventListener('submit'");
  assert.ok(f.includes("if(S.sirala==='ad'||S.ara||S.araHam)"), "Ada göre ve aramada yer değişebilir → liste yeniden");
  assert.ok(f.includes("yukleListe(false,true).then("), "inceleme #6: yeniden istek sessiz (tek duyuru: Değişiklikler kaydedildi.)");
  assert.ok(f.includes("else{ogeDegistir(j.varlik);menuOdak(id)}"));
  assert.ok(!/\bciz\(\)/.test(f), "Düzenle tam çizim yapmaz");
});

/* ---------- 3 VE-10 Daha fazla ---------- */
test("3 VE-10: Daha fazla yalnız yeni kartları sona ekler (var olan kartlar yeniden kurulmaz); ilk/yeniden yüklemede tam çizim", () => {
  const f = kes(KOD, "function yukleListe(");
  assert.ok(f.includes("var var_=new Set(S.ogeler.map(function(v){return str(v.id)})),yeni=[];"));
  assert.ok(f.includes("listeUzlas(no,j.varliklar).forEach(function(v){if(!var_.has(str(v.id))){S.ogeler.push(v);yeni.push(v)}});"));
  assert.ok(f.includes("if(devam&&yerinde()){yeni.filter(kalir).forEach(function(v){kartTak(kart(v))});izgaraSonra()}\n      else ciz();"));
  /* izgaraSonra = ciz'in kart dışı sonu */
  const c = kes(KOD, "function ciz("), s = kes(KOD, "function izgaraSonra(");
  assert.ok(c.includes("izgaraSonra();"));
  for (const x of ["kucukKoru();", "dahaB.hidden=!S.sonraki;", "seciliGuncelle();kotaCiz();", "S.secili.forEach(function(id){if(!var_.has(id))S.secili.delete(id)});"]) assert.ok(s.includes(x), x);
});

/* ---------- 4 HI-8 Seç kipi ---------- */
function secOge(ad) {
  const o = { ad, ozn: {}, sinif: new Set(), cocuk: [], ust: null, vkAlt: undefined,
    classList: { add: (k) => o.sinif.add(k), remove: (k) => o.sinif.delete(k), contains: (k) => o.sinif.has(k), toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); } },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; },
    appendChild(x) { x.ust = o; o.cocuk.push(x); return x; },
    insertBefore(x, ref) { x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; },
    remove() { if (o.ust) { o.ust.cocuk = o.ust.cocuk.filter((c) => c !== o); o.ust = null; } } };
  Object.defineProperty(o, "parentNode", { get() { return o.ust; } });
  return o;
}
test("4 HI-8 (ktux11b): Seç kipi ciz() çağırmaz — kartSec düğüm eklemez/çıkarmaz; yalnız onay durumu, seçili sınıfı, küçük resim ve etiket öznitelikleri", () => {
  const f = kes(KOD, "function secKipAyarla(");
  assert.ok(!/\bciz\(\)/.test(f)); assert.ok(f.includes("for(var c=izgara.firstElementChild;c;c=c.nextElementSibling)kartSec(c,S.secKip);"));
  const li = secOge("li"); li.ozn["data-id"] = "7";
  const kk = secOge("button"); kk.sinif.add("vk-kucuk"); const cs = secOge("span"); cs.sinif.add("vk-sec"); const cb = secOge("input"); cb.ozn["data-vk"] = "sec"; cb.checked = false; cs.appendChild(cb);
  const govde = secOge("govde"); govde.sinif.add("vk-govde"); const et = secOge("ul"); et.sinif.add("vk-etiketler"); govde.appendChild(et);
  const alt = secOge("div"); alt.sinif.add("vk-kart-alt");
  li.appendChild(kk); li.appendChild(cs); li.appendChild(govde); li.appendChild(alt);
  et.hasAttribute = (k) => k in et.ozn; et.removeAttribute = (k) => { delete et.ozn[k]; };
  const cagri = [];
  const bulS = (s, k) => { const g = (x) => { for (const c of x.cocuk) { const t = s === '[data-vk="sec"]' ? c.ozn["data-vk"] === "sec" : s === "button.vk-kucuk" ? c.sinif.has("vk-kucuk") : s === ".vk-etiketler" ? c.sinif.has("vk-etiketler") : false; if (t) return c; const r = g(c); if (r) return r; } return null; }; return g(k); };
  const ctx = vm.createContext({ S: { secili: new Set(["7"]) }, $: bulS, str: (x) => String(x), kucukErisim: (b, gizle) => cagri.push([b, gizle]) });
  vm.runInContext(kes(KOD, "function kartSec(") + ";this.f=kartSec", ctx);
  const once = li.cocuk.slice();
  ctx.f(li, true);
  assert.deepEqual(li.cocuk, once, "düğüm eklenmez/çıkarılmaz (⋯ satırı DOM'da, C gizler)");
  assert.equal(cb.checked, true); assert.ok(li.sinif.has("vk-kart--secili")); assert.equal(et.ozn["aria-hidden"], "true");
  assert.deepEqual(cagri.at(-1), [kk, true], "küçük resim kipte sekme dışı");
  ctx.f(li, false);
  assert.deepEqual(li.cocuk, once); assert.equal(cb.checked, false); assert.ok(!li.sinif.has("vk-kart--secili")); assert.ok(!("aria-hidden" in et.ozn));
  assert.deepEqual(cagri.at(-1), [kk, false]);
  const sur = secOge("li"); sur.sinif.add("vk-kart--suren"); ctx.f(sur, true); assert.equal(sur.cocuk.length, 0, "süren yükleme seçilmez");
  assert.ok(KOD.includes("if(S.secKip)kartSec(li,true);"), "kipte kurulan kart (Daha fazla, geri al) kipe uyar");
  assert.ok(KOD.includes("ekle(li,kk,kr,cs,g,alt);"), "onay kutusu kartla kurulur (gövdeden önce)");
});

test("4 HI-8: geç smc:kutuphane ızgarayı yeniden çizmez — yalnız Yayınla öğeleri eklenir (ayraçtan önce; ktux11b: Seç kipinde de ⋯ satırı DOM'da)", () => {
  const h = KOD.slice(KOD.indexOf("d.addEventListener('smc:kutuphane'"));
  const g = h.slice(0, h.indexOf("});") + 3);
  assert.ok(!/\bciz\(\)/.test(g), "smc:kutuphane işleyicisinde ciz yok");
  assert.equal((g.match(/yayinGuncelle\(\)/g) || []).length, 3);
  const y = kes(KOD, "function yayinGuncelle(");
  for (const s of ["if(!VY||VY.kutDurum()!==true){yayinKaldir();return}", "alt=$('.vk-kart-alt',li);", "$('[data-vk=\"yayin\"]',alt))continue;",
    "ayr.parentNode.insertBefore(ekle(el('li'),yd.b,yd.p),ayr);", "if(!v||v.durum!=='hazir'"]) assert.ok(y.includes(s), s);
});

/* ---------- 5 HI-6a küçük resim ---------- */
test("5 HI-6a: ızgara değişiminde bırakma yok — sınırın (200) altında kucukBirakHaric çağrılmaz; aşınca liste + en son kullanılanlar korunur", () => {
  const cagri = [];
  const kur = (n, ogeler) => { const c = vm.createContext({ S: { gorunum: "ana", ogeler }, a: { ORNEK: false }, str: String, V: { kucukBirakHaric: (l) => cagri.push([...l]) }, copOgeler: [],
    KUCUK_SINIR: 200, kucukIz: new Map(Array.from({ length: n }, (_, i) => [String(i), 1])), Array, Set });
    vm.runInContext(kes(KOD, "function copIdler(") + kes(KOD, "function kucukKoru(") + ";this.f=kucukKoru;this.iz=kucukIz", c); return c; };
  const a = kur(200, [{ id: "0" }]); a.f(); assert.equal(cagri.length, 0, "200'de bırakma yok (Video → Tümü dönüşünde yeniden istek 0)");
  const b = kur(260, Array.from({ length: 50 }, (_, i) => ({ id: String(i) }))); b.f();
  assert.equal(cagri.length, 1); const kor = cagri[0];
  assert.equal(kor.length, 200); assert.ok(kor.slice(0, 50).every((x, i) => x === String(i)), "ızgaradakiler");
  assert.ok(kor.includes("259") && !kor.includes("50"), "en eski izlenen bırakılır, en yeni kalır"); assert.equal(b.iz.size, 200);
  assert.ok(KOD.includes("kucukIz.delete(id);kucukIz.set(id,1);if(kucukIz.size>KUCUK_SINIR)kucukKoru();"), "resimYukle LRU izler");
  assert.ok(KOD.includes("var KUCUK_SINIR=200,kucukIz=new Map();"));
  assert.ok(!/sessionStorage\.setItem\([^)]*kucuk|localStorage\.setItem\([^)]*kucuk/i.test(KOD), "ziyaretler arası küçük resim önbelleği yok (K9)");
});

/* ---------- 6 VE-5 doğru sayılar ---------- */
function sayKur({ en = false, gorunum = "ana", ara = "", tur = "", sonraki = "c", copSonraki = null, kota = { adet: 70 }, sunucu = true } = {}) {
  const ctx = vm.createContext({ L: Lf(en), S: { gorunum, ara, tur, sonraki, kota }, bosDuyuru: "", copBos: { textContent: "" }, copSonraki, sunucuSuzdu: () => sunucu, Number });
  vm.runInContext(kes(KOD, "function sonucMetni(") + ";this.f=sonucMetni", ctx);
  return ctx.f;
}
test("6 VE-5: sonraki sayfa varken süzgeçsiz '50 / 70 dosya gösteriliyor.' (kota.adet); aramada/süzgeçte 'İlk 50 sonuç gösteriliyor.' (TR+EN)", () => {
  assert.equal(sayKur()(50), "50 / 70 dosya gösteriliyor.");
  assert.equal(sayKur({ en: true })(50), "Showing 50 of 70 files.");
  assert.equal(sayKur({ ara: "kamp" })(50), "İlk 50 sonuç gösteriliyor.");
  assert.equal(sayKur({ en: true, ara: "kamp" })(50), "Showing the first 50 results.");
  assert.equal(sayKur({ tur: "video" })(50), "İlk 50 sonuç gösteriliyor.", "tür süzgecinde toplam bilinmez");
  /* son sayfa / eski worker / kota yok: bugünkü metin */
  assert.equal(sayKur({ sonraki: null })(70), "70 dosya gösteriliyor.");
  assert.equal(sayKur({ sunucu: false })(50), "50 dosya gösteriliyor.");
  assert.equal(sayKur({ kota: null })(50), "50 dosya gösteriliyor.");
  assert.equal(sayKur({ en: true, sonraki: null, ara: "a" })(2), "2 files match your search.");
  /* çöpte arama */
  assert.equal(sayKur({ gorunum: "cop", ara: "a", copSonraki: "c" })(50), "İlk 50 sonuç gösteriliyor.");
  assert.equal(sayKur({ gorunum: "cop", ara: "a", copSonraki: null })(3), "Aramaya uyan 3 dosya.");
});
test("6 VE-5: çöpte sonraki sayfa varken 'Çöp kutusunda 50 / 70 dosya.' (cop_kota.adet; EN '50 of 70 files in the trash.'); yoksa bugünkü metin", () => {
  const f = kes(KOD, "function copCiz(");
  assert.ok(f.includes("copSonraki&&ct>cn?L('Çöp kutusunda '+cn+' / '+ct+' dosya.',cn+' of '+ct+' files in the trash.')"));
  assert.ok(f.includes(":L('Çöp kutusunda '+cn+' dosya.',cn===1?'1 file in the trash.':cn+' files in the trash.');"));
});

/* ---------- 7 HI-12 iptal ---------- */
test("7 HI-12: yeni liste isteği öncekini keser (ana + çöp); yanıt gelince denetleyici bırakılır", () => {
  const ctx = vm.createContext({ AbortController });
  vm.runInContext(kes(KOD, "function yeniAc(") + ";this.f=yeniAc", ctx);
  const a1 = ctx.f(null); const a2 = ctx.f(a1);
  assert.equal(a1.signal.aborted, true); assert.equal(a2.signal.aborted, false);
  const y = kes(KOD, "function yukleListe("), c = kes(KOD, "function copYukle(");
  assert.ok(y.includes("listeAc=yeniAc(listeAc);") && y.includes("signal:listeAc?listeAc.signal:null") && y.includes("if(no!==istekNo)return false;\n      listeAc=null;"));
  assert.ok(c.includes("copAc=yeniAc(copAc);") && c.includes("signal:copAc?copAc.signal:null"));
  const ctx2 = vm.createContext({}); vm.runInContext(kes(KOD, "function yeniAc(") + ";this.f=yeniAc", ctx2);
  assert.equal(ctx2.f(null), null, "AbortController yoksa sinyalsiz (eski tarayıcı)");
});
function vcKur(fetchF) {
  const depo = { getItem: (k) => (k === "smc-oturum" ? "A".repeat(43) : null) };
  const ctx = { window: {}, document: { querySelector: (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.ornek.test" } : null) },
    sessionStorage: depo, localStorage: depo, AbortController, setTimeout, clearTimeout, Promise, JSON, encodeURIComponent, String, Array, fetch: fetchF };
  vm.createContext(ctx); vm.runInContext(COP, ctx);
  return ctx.window.smcVarlikCop;
}
test("7 HI-12: VC.liste signal — kesilen istek {iptal:true} döner (destek/sayaç öğrenmez), fetch'e iç sinyal gider; sinyalsiz istek eskisi gibi", async () => {
  const gelen = [];
  let VC = vcKur((url, o) => { gelen.push({ url, o }); return new Promise((coz, red) => { o.signal.addEventListener("abort", () => red(new Error("AbortError"))); }); });
  const ac = new AbortController();
  const p = VC.liste({ cop: false, q: "kam", sirala: "yeni", signal: ac.signal });
  ac.abort();
  const j = await p;
  assert.equal(j.iptal, true); assert.equal(j._s, 0); assert.equal(gelen.length, 1); assert.ok(gelen[0].o.signal, "fetch iptal edilebilir");
  assert.equal(gelen[0].o.headers.Authorization, "Bearer " + "A".repeat(43)); assert.equal(gelen[0].o.cache, "no-store"); assert.equal(gelen[0].o.credentials, "omit");
  assert.equal(VC.arama(), null, "iptal yanıtından arama desteği öğrenilmez");
  /* önceden kesilmişse istek hiç gitmez */
  const ac2 = new AbortController(); ac2.abort(); const n = gelen.length;
  assert.equal((await VC.liste({ cop: false, signal: ac2.signal })).iptal, true); assert.equal(gelen.length, n);
  /* sinyalsiz ve kesilmeyen sinyalli istek aynı yanıt */
  VC = vcKur((url) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ varliklar: [], sirala: "yeni", cop_kota: { adet: 3 } }) }));
  const a = await VC.liste({ cop: true }), b = await VC.liste({ cop: true, signal: new AbortController().signal });
  assert.equal(a._s, 200); assert.equal(b._s, 200); assert.equal(b.iptal, undefined); assert.equal(VC.adet(), 3);
  /* jsonIstek V'nin aynen kopyası kalır (k1 a1) */
  const jv = kes(VSRC, "function jsonIstek("), jc = kes(COP, "function jsonIstek(");
  assert.equal(jc.replace(/\s+/g, ""), jv.replace(/\s+/g, ""));
});

/* ---------- değişmeyenler ---------- */
test("değişmeyenler: hak/kota/kilit metinleri bayt bayt aynı; yeni görünür dizeler yalnız plandakiler; HTML dizesi / satır içi stil yok", () => {
  for (const s of [
    "L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',\n    'Storage is full: delete files you no longer use to make room. Deleted files do not count toward storage.')",
    "L('Kütüphane Pro ve Enterprise planlarında','The library is on the Pro and Enterprise plans')",
    "el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:EN?'/en/pricing':'/fiyatlar','data-ck-yukselt':'','data-birincil-yedek':''})",
    "L('Kota dolu: geri yüklemek için önce kütüphaneden dosya silerek yer aç.','Storage is full: delete files from the library first to make room.')",
    "kotaMetin.textContent=V.kotaYaz(k,DIL);",
  ]) assert.ok(SAYFA.includes(s), s.slice(0, 60));
  for (const s of ["L(n+' / '+t+' dosya gösteriliyor.','Showing '+n+' of '+t+' files.')", "L('İlk '+n+' sonuç gösteriliyor.','Showing the first '+n+' results.')",
    "L('Çöp kutusunda '+cn+' / '+ct+' dosya.',cn+' of '+ct+' files in the trash.')"]) assert.ok(KOD.includes(s), s);
  assert.doesNotMatch(SAYFA, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
  assert.doesNotMatch(COP, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
  assert.ok(!/kilitliMi|viral/i.test(kes(KOD, "function yukSonuTazele(") + kes(KOD, "function ogeEkle(") + kes(KOD, "function kotaTazele(")));
});
test("?v: varlik-sayfa.js f42, varlik-cop.js f10 (TR+EN); varlik.js / varlik.css / varlik-kit.js ?v'si bu fazda değişmez", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes("/assets/varlik-sayfa.js?v=f49"), p); assert.ok(h.includes("/assets/varlik-cop.js?v=f10"), p);
  }
  assert.ok(SAYFA.slice(0, SAYFA.indexOf("*/")).includes("f42 (ktux11 inceleme"), "başlıkta f42 notu (ktux11b: üstte f43 notu)");
  assert.ok(COP.startsWith("/* varlik-cop.js?v=f10 "));
});

/* ---------- ktux11 inceleme bulguları ---------- */
test("inceleme #1/#6: Düzenle Ada göre/aramada odak kartın ⋯ düğmesine ve kart görünür alana (scrollIntoView nearest); öbür sıralarda kaydırma yok", () => {
  const m = kes(KOD, "function menuOdak(");
  assert.ok(m.includes("function menuOdak(id,kaydir)"));
  assert.ok(m.includes("m.focus({preventScroll:true});if(kaydir)(m.closest('.vk-kart')||m).scrollIntoView({block:'nearest'});"));
  const f = kes(KOD, "if(duzForm)duzForm.addEventListener('submit'");
  assert.ok(f.includes("if(ok!==true)return;durumSessiz();if(!menuOdak(id,true)){"));
  assert.ok(f.includes("else{ogeDegistir(j.varlik);menuOdak(id)}"), "yerinde değişimde kart yerinde, kaydırma yok");
});
test("inceleme #2 (ktux11b): yayinKaldir belgeyi tarar — Seç kipinde de ⋯ satırı DOM'da; kip kapanınca menüde Yayınla ve neden satırı kalmaz", () => {
  const mk = (ad) => { const o = { ad, cocuk: [], ust: null, ozn: {}, tagName: ad.toUpperCase(), sinif: new Set(),
      classList: { contains: (k) => o.sinif.has(k) }, getAttribute: (k) => (k in o.ozn ? o.ozn[k] : null),
      appendChild(x) { x.ust = o; o.cocuk.push(x); return x; }, removeChild(x) { o.cocuk = o.cocuk.filter((c) => c !== x); x.ust = null; return x; } };
    Object.defineProperty(o, "parentNode", { get() { return o.ust; } }); return o; };
  const doc = mk("doc");
  const tum = (sec) => { const r = []; const g = (x) => x.cocuk.forEach((c) => { if (sec(c)) r.push(c); g(c); }); g(doc); return r; };
  doc.querySelectorAll = (sel) => (sel === '[data-vk="yayin"]' ? tum((c) => c.ozn["data-vk"] === "yayin") : []);
  doc.getElementById = (id) => tum((c) => c.ozn.id === id)[0] || null;
  const altKur = (n) => { const alt = mk("div"), ul = mk("ul"); ul.sinif.add("ck-acilir__liste"); alt.appendChild(ul);
    const li = mk("li"), b = mk("button"), p = mk("p"); b.ozn["data-vk"] = "yayin"; b.ozn["aria-describedby"] = "vk-yn-" + n; p.ozn.id = "vk-yn-" + n;
    li.appendChild(b); li.appendChild(p); ul.appendChild(li); doc.appendChild(alt); return { alt, ul }; };
  const a1 = altKur(1), a2 = altKur(2);
  const ctx = vm.createContext({ d: doc });
  vm.runInContext(kes(KOD, "function yayinKaldir(") + ";this.f=yayinKaldir", ctx);
  ctx.f();
  assert.equal(a1.ul.cocuk.length, 0); assert.equal(a2.ul.cocuk.length, 0);
  assert.ok(!kes(KOD, "function yayinKaldir(").includes("vkAlt") && !KOD.includes("vkAlt"), "saklı satır (li.vkAlt) kalmadı");
});

test("inceleme #4: yerinde güncellemeden sonra durum satırındaki eski sayı sessizce boşalır (çöpe taşıma, geri al, yükleme sonu başa ekleme)", () => {
  const t = yerKur(); t.f.ogeCikar([t.S.ogeler[3].id]); assert.equal(t.k.durum, 1);
  const g = yerKur({ n: 3 }); g.ctx.S.ogeler = g.S.ogeler.filter((v) => v.id !== "999"); g.izgara.cocuk.find((c) => c.id === "999").remove();
  assert.equal(g.f.ogeEkle([{ id: "999", tur: "gorsel" }]), true); assert.equal(g.k.durum, 1);
  assert.ok(kes(KOD, "function yukSonuTazele(").includes("izgaraSonra();durumSessiz();"));
  assert.equal(kes(KOD, "function durumSessiz("), "function durumSessiz(){if(S.gorunum==='ana')durum.textContent=''}");
});
test("inceleme #5: Seç kipinde etiket listesi aria-hidden (düğme rolü yanıltmaz); kip kapanınca kalkar (ktux11b: yalnız değişince yazılır)", () => {
  const f = kes(KOD, "function kartSec(");
  assert.ok(f.includes("et=$('.vk-etiketler',li)"));
  assert.ok(f.includes("if(et){if(ac){if(et.getAttribute('aria-hidden')!=='true')et.setAttribute('aria-hidden','true')}else if(et.hasAttribute('aria-hidden'))et.removeAttribute('aria-hidden')}"));
});

test("inceleme #7: tek dosya geri alınınca odak onun kartına (kullanıcı odağı başka yere taşıdıysa dokunulmaz); liste yeniden istenince yok", () => {
  const g = kes(KOD, "function geriAlCalis(");
  assert.ok(g.includes("if(ogeEkle(donenV))donusOdak(donenV);else{istendi=true;yukleListe(false)}}\n      if(!istendi&&donenV.length&&!kotaYeni(sonKota))kotaTazele();"));
  const o = kes(KOD, "function donusOdak(");
  for (const s of ["if(vs.length!==1)return;", "if(ae&&ae!==d.body&&ae!==h&&!izgara.contains(ae))return;", "b=li&&(birincil(li)||$('.vk-menu',li));", "if(b&&gorunurMu(b))b.focus();"]) assert.ok(o.includes(s), s);
});
test("inceleme #8: yüklenen son kart silinip sonraki sayfa varken kartlar önce kalkar (odak hedefi silinen kart olmaz → başlık)", () => {
  const b = yerKur({ n: 2, sonraki: "c" }); b.f.ogeCikar(["1000", "999"]);
  assert.equal(b.izgara.cocuk.length, 0); assert.deepEqual(b.k.liste, [[false]]);
});
test("inceleme #9: çöp görünümünde ogeEkle false döner (eski toast'tan Geri al ana ızgarayı yeni sırayla güncellemez)", () => {
  const t = yerKur({ n: 3 }); t.S.gorunum = "cop";
  assert.equal(t.f.ogeEkle([{ id: "5000", tur: "gorsel" }]), false); assert.equal(t.izgara.cocuk.length, 3); assert.equal(t.k.durum, 0);
});
