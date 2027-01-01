// node --test src/chatbot-ux-c6.test.mjs — Chatbot UX C6 geri bildirim kanalı ve geri alma (cbux YOL §1 C6): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: Y6 geriBildir (kit toast'u, yoksa #not) ve eylem sonuçlarının taşınması, B-3/2 paket metni (sıfır parça yok),
// B-5/1 cevap silme onaysız + Geri al (taslak JSON birebir aynı), C1 notu (geri alınamaz silmede nesneli düğme adı),
// toast'un yapışkan alt çubuğu / test önizlemesini örtmemesi ve ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
// chatbot.js içinden tek fonksiyon (2 boşluk girintili, sonraki "\n  function " ya da "\n  /*"a kadar) — c1/c3/c4 deseni
const fonk = (ad) => {
  const m = JS.match(new RegExp(`function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.|var )`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const SN = new Function(JS.match(/var SN=\{[\s\S]*?\};/)[0] + " return SN;")();
const fF = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));
const TRf = (tr) => tr, ENf = (tr, en) => en;

/* ---------- Y6: geriBildir ---------- */
function geriKur(ck) {
  const cagri = { bildir: [], toast: [], pay: 0 };
  const win = ck ? { ck } : {};
  const geriBildir = new Function("window", "bildir", "altPayYaz", "geriToastlar",
    `let hataToast=null; ${fonk("geriBildir")}; return geriBildir;`)(win, (m, t) => cagri.bildir.push([m, t]), () => { cagri.pay++; }, []);
  return { geriBildir, cagri };
}

test("Y6: geriBildir kit varsa ck.toast — ok → basari, hata → hata, uyari/bilgi → bilgi; #not'a yazmaz", () => {
  const verilen = [];
  const { geriBildir, cagri } = geriKur({ toast: (o) => { verilen.push(o); return { kapat() {}, el: { isConnected: true } }; } });
  geriBildir("Bot hazır.", "ok");
  geriBildir("Kopyalanamadı.", "hata");
  geriBildir("Liste dolu.", "uyari");
  geriBildir("Kod seçildi.", "bilgi");
  assert.deepEqual(verilen.map((o) => o.tur), ["basari", "hata", "bilgi", "bilgi"]);
  assert.deepEqual(verilen.map((o) => o.metin), ["Bot hazır.", "Kopyalanamadı.", "Liste dolu.", "Kod seçildi."]);
  assert.ok(verilen.every((o) => !("eylem" in o) && !("sure" in o)), "eylemsiz toast kit süresini kullanır (6 sn; hata kalıcı)");
  assert.equal(cagri.bildir.length, 0, "sayfa tepesindeki #not bandı kullanılmaz (h1 kaymaz)");
  assert.equal(cagri.pay, 4, "her toast'tan sonra alt çubuk payı ölçülür");
});

test("Y6: eylemli toast — eylem adı, eylemFn ve odakGeri kite geçer (süre verilmez: kit eylemliyi kendiliğinden kapatmaz)", () => {
  const verilen = [];
  const { geriBildir } = geriKur({ toast: (o) => { verilen.push(o); return { kapat() {}, el: { isConnected: true } }; } });
  const odak = { ad: "sonraki satır" };
  let geri = 0;
  geriBildir("“Fiyatlar” silindi.", "ok", { ad: "Geri al", odak, fn: () => { geri++; } });
  assert.equal(verilen[0].eylem, "Geri al");
  assert.equal(verilen[0].odakGeri, odak);
  assert.equal(verilen[0].sure, undefined);
  verilen[0].eylemFn();
  assert.equal(geri, 1);
});

test("inceleme 2: ekranda tek hata toast'u — yeni hata eskisini kapatır (kitin 3 kalıcı sınırı Geri al'ı sessizce düşürmez)", () => {
  const verilen = [];
  const { geriBildir } = geriKur({ toast: (o) => { const t = { o, kapali: false, kapat() { t.kapali = true; }, el: { isConnected: true } }; verilen.push(t); return t; } });
  geriBildir("“Fiyatlar” silindi.", "ok", { ad: "Geri al", fn() {} });
  geriBildir("Kaydedilemedi.", "hata");
  geriBildir("Biraz yavaşla.", "hata");
  geriBildir("Kod seçildi.", "bilgi");
  assert.deepEqual(verilen.map((t) => t.kapali), [false, true, false, false], "yalnız önceki hata kapandı; Geri al açık");
  assert.match(fonk("geriBildir"), /if\(o\.tur==='hata'&&hataToast\)\{try\{hataToast\.kapat\(\)\}catch\(e\)\{\}hataToast=null\}\n\s*var t=ck\.toast\(o\)\|\|null;if\(o\.tur==='hata'\)hataToast=t;/);
});

test("Y6: kit yoksa (ck.toast yok) bildir yedeği — metin ve tür aynen #not'a", () => {
  const { geriBildir, cagri } = geriKur(null);
  assert.equal(geriBildir("Lead silindi.", "ok"), null);
  geriBildir("Kopyalanamadı.", "hata", { ad: "Geri al", fn() {} });
  assert.deepEqual(cagri.bildir, [["Lead silindi.", "ok"], ["Kopyalanamadı.", "hata"]]);
});

test("Y6: yerel eylem sonuçları geriBildir'e taşındı; bildir yalnız yedek ve sayfa düzeyi hata (hataBildir) için kaldı", () => {
  const ham = JS.match(/[^A-Za-z.]bildir\(/g) || [];
  // tanım + geriBildir yedeği; hataBildir içindeki seçim (eylem?geriBildir:bildir) çağrı değil, değer
  assert.equal(ham.length, 2, "bildir( çağrısı yalnız tanım ve yedekte: " + ham.length);
  assert.match(JS, /function bildir\(m,tur\)\{api\.bildir\(m,tur\)\}/);
  assert.match(JS, /if\(!ck\|\|typeof ck\.toast!=='function'\)\{bildir\(m,tur\);return null\}/);
  for (const m of ["Bot hazır. Önizlemeden hemen deneyebilirsin.", "Bot silindi.", "Yeni anahtar hazır. Sitendeki kodu güncelle.", "Konuşma silindi.",
    "Lead silindi.", "Cevabın gönderildi.", "Kopyalanamadı.", "Kod seçildi;", "Önce botu kaydet;", "Konuşma bulunamadı.", "Bot adını kontrol et.",
    "Kaydedilemedi: {a} — {n}", "Paketteki cevapların hepsi zaten listede.", "Cevap kaydedildi ama iletilemedi"]) {
    // hata3: "Cevabın gönderildi." açık konuşmada canlı bölgeden de duyurulur (canliDuyur); burada bakılan, konuşma değişmişken çıkan tost
    const i = JS.indexOf(m, m === "Cevabın gönderildi." ? JS.indexOf("if(!burada){") : 0);
    assert.ok(i > 0, m + " metni yerinde");
    const once = JS.slice(Math.max(0, i - 300), i), k = once.lastIndexOf("ildir(");
    assert.ok(k > 0 && once.slice(k - 5, k) === "geriB", m + " en yakın çağrı geriBildir");
  }
  assert.match(fonk("niyetEkle"), /if\(l\.length>=SN\.NIYET\)\{geriBildir\(f\(T\('En çok \{n\} hazır cevap ekleyebilirsin\.'/);
  // kısmi oluşturma hatası kalıcı (hata), uyarı tonu değil
  assert.match(JS, /some settings were not saved; finish them in the Channels and AI tabs\.'\),'hata'\);/);
});

test("Y6: hataBildir — eylem hatası toast'a (eylemHata); bölüm yüklemesinde yalnız 401/origin/doğrulama genel yolda (C7: öteki hatalar yerinde)", () => {
  assert.match(JS, /function hataBildir\(j,eylem\)\{if\(j&&j\._s===403&&j\.error==='email_unverified'\)\{api\.genelHata\(j\);return\}var m=hataMetni\(j\);if\(m&&j\._s!==401\)\{\(eylem\?geriBildir:bildir\)\(m,'hata'\);return\}api\.genelHata\(j\)\}/);
  assert.match(JS, /function eylemHata\(j\)\{hataBildir\(j,true\)\}/);
  const eylem = (JS.match(/eylemHata\([jr]\)/g) || []).length;
  const sayfa = (JS.match(/[^A-Za-z]hataBildir\([jr]\)/g) || []).length;
  assert.ok(eylem >= 13, "eylem hatası yerleri: " + eylem);
  assert.equal(sayfa, 5, "sayfa/bölüm yüklemesinin genel yolu (liste, ayrıntı, lead'ler, istatistik) ve doğrulama: " + sayfa);
  // C7: bölüm yüklemesinde hataBildir yalnız genel yol (401/origin/doğrulama); öteki hatalar yerinde (chatbot-ux-c7)
  assert.match(JS, /R\.leadKap\.removeAttribute\('aria-busy'\);\n\s*if\(!j\.ok\)\{if\(genelYol\(j\)\)\{hataBildir\(j\);return\}/);
  assert.match(JS, /if\(!j\.ok\)\{if\(genelYol\(j\)\)\{hataBildir\(j\);return\}\n\s*yuklemeHatasi\(R\.ist,/);
  // silme / kaydetme / gönderme hataları
  assert.match(JS, /istek\('\/gen\/bot\/'\+id\+'\/sil','POST',\{\}\)\.then\(function\(j\)\{\n\s*geri\(\);\n\s*if\(!j\.ok\)\{eylemHata\(j\);return\}/);
  assert.match(JS, /if\(elle\|\|j\._s===401\|\|\(j\._s===403&&j\.error==='origin'\)\)eylemHata\(j\);/);
});

test("Y6: bot değişince önceki botun Geri al toast'ları kapanır (yükleme, Son hâlini yükle, oluşturma, silme)", () => {
  assert.match(fonk("geriToastKapat"), /l\.forEach\(function\(t\)\{try\{t\.kapat\(\)\}catch\(e\)\{\}\}\)/);
  assert.match(JS, /geriToastKapat\(\);S\.bot=kopyala\(j\.bot\);S\.tas=kopyala\(j\.bot\);/);
  assert.match(fonk("botYukleHazir"), /geriToastKapat\(\);S\.bot=kopyala\(b\);/);
  assert.match(fonk("botSil"), /geriToastKapat\(\);geriBildir\(T\('Bot silindi\.'/);
  // kapanmış toast listede birikmez
  assert.match(fonk("geriBildir"), /geriToastlar=geriToastlar\.filter\(function\(x\)\{return x\.el&&x\.el\.isConnected\}\)/);
});

/* ---------- B-3/2: paket metni ---------- */
function paketMetniKur(dil) {
  const loc = dil === "en" ? "en-US" : "tr-TR";
  return new Function("T", "f", "sayi", `${fonk("paketMetni")}; return paketMetni;`)(dil === "en" ? ENf : TRf, fF, (n) => Number(n).toLocaleString(loc));
}

test("B-3/2: paket sonucu sıfır parçaları yazmaz — örnek metin birebir", () => {
  const pm = paketMetniKur("tr");
  assert.equal(pm({ e: 0, d: 15, v: 2, s: 0, menu: false, kars: false, y: 0 }), "Paket eklendi: 15 cevap güncellendi, 2 cevap zaten vardı.");
  assert.equal(pm({ e: 15, d: 0, v: 2, s: 0, menu: true, kars: true, y: 0 }), "Paket eklendi: 15 yeni cevap geldi, 2 cevap zaten vardı, menü kuruldu, karşılama mesajı yazıldı.");
  assert.equal(pm({ e: 3, d: 0, v: 0, s: 4, menu: false, kars: false, y: 0 }), "Paket eklendi: 3 yeni cevap geldi, 4 cevap liste dolu olduğu için eklenmedi.");
  const m = pm({ e: 15, d: 0, v: 2, s: 0, menu: false, kars: false, y: 9 });
  assert.equal(m, "Paket eklendi: 15 yeni cevap geldi, 2 cevap zaten vardı; 9 cevapta doldurman gereken yer var.");
  assert.doesNotMatch(m, /\b0 /, "sıfır parça yok");
  assert.equal((m.match(/\./g) || []).length, 1, "tek cümle (kit: toast tek cümle, nokta ile biter)");
  assert.equal(pm({ e: 1200, d: 0, v: 0, s: 0, menu: false, kars: false, y: 0 }), "Paket eklendi: 1.200 yeni cevap geldi.", "sayı dile göre");
});

test("B-3/2: EN tekil/çoğul ve sıfır parça yok", () => {
  const pm = paketMetniKur("en");
  assert.equal(pm({ e: 0, d: 15, v: 2, s: 0, menu: false, kars: false, y: 0 }), "Pack added: 15 updated, 2 already there.");
  assert.equal(pm({ e: 1, d: 0, v: 0, s: 1, menu: true, kars: false, y: 1 }), "Pack added: 1 new reply, 1 skipped (list full), menu set up; 1 reply has parts left to fill in.");
  // inceleme 8: "filled in … fill in" tekrarı yok
  assert.equal(pm({ e: 15, d: 0, v: 0, s: 0, menu: false, kars: true, y: 15 }), "Pack added: 15 new replies, welcome message filled in; 15 replies have parts left to fill in.");
});

test("B-3/2: paketEkle 'zaten vardı' ile 'liste dolu'yu ayırır; yer tutucu sayımı paket regex'iyle aynı; sonuç toast'a", () => {
  const pe = fonk("paketEkle");
  assert.match(pe, /var once=\{\};l\.forEach\(function\(n\)\{if\(n&&n\.k\)once\[n\.k\]=1\}\);\n\s*var sn=PK\(\)\.birlestir/, "birlestir listeyi değiştirmeden önce");
  assert.match(pe, /var vardi=Math\.max\(0,Math\.min\(atlanan,pk\.niyetler\.filter\(function\(n\)\{return once\[n\.k\]\}\)\.length-degisen\.length\)\);/);
  assert.match(pe, /geriBildir\(paketMetni\(\{e:eklenen\.length,d:degisen\.length,v:vardi,s:atlanan-vardi,menu:menuDoldu,kars:karsDoldu,y:yeniY\}\)/);
  assert.doesNotMatch(pe, /Köşeli parantezli yerleri kontrol et/);
  const paket = oku("assets/chatbot-paket.js");
  // C15: chatbot.js kendi kopyasını tutmaz; paketin dışa açtığı YER_TUTUCU_RE kullanılır (yerVar), sayım filter(yerVar) ile
  const yerPaket = paket.match(/var YER_TUTUCU_RE = (\/[^\n]*\/i);/)[1];
  assert.doesNotMatch(JS, /var YER_RE=/, "panelde regex kopyası yok");
  assert.match(paket, /YER_TUTUCU_RE: YER_TUTUCU_RE,/, "paket dışa açar");
  assert.match(JS, /function yerVar\(n\)\{var p=PK\(\),re=p&&p\.YER_TUTUCU_RE;/);
  assert.match(pe, /var yeniY=eklenen\.concat\(degisen\)\.filter\(yerVar\)\.length;/);
  const RE = new Function("return " + yerPaket)();
  assert.ok(RE.test("Kargo [buraya yaz] gün") && RE.test("[telefon / e-posta yaz]") && RE.test("[write here]") && !RE.test("[Kargo]"));
});

/* ---------- B-5/1: cevap silme + Geri al ---------- */
function silKur(tas, o = {}) {
  const S = { tas, acik: { fiyat: true }, sekme: o.sekme || "cevaplar" };
  const toast = [], duyuru = [], cizim = { liste: 0, menu: 0, kars: 0, degisti: 0, sekme: [] };
  let odak = null;
  const ac = (k) => ({ k, focus() { odak = "kart:" + k; } });
  const kart = (k) => ({ k, querySelector: () => ac(k) });
  const R = {
    niyetListe: {
      get children() { return S.tas.niyetler.map((n) => kart(n.k)); },
      querySelector: (q) => { const m = q.match(/^\[data-k="([^"]+)"\] \.cb-niyet-ac$/); return m && S.tas.niyetler.some((n) => n.k === m[1]) ? ac(m[1]) : null; },
    },
    yeniNiyet: { focus() { odak = "yeni"; } },
    menuEd: { ciz() { cizim.menu++; } },
  };
  // kit toast'u gibi: kapat() sonrası el data-cikis taşır
  const geriBildir = (m, tur, eylem) => { const t = { m, tur, eylem, kapali: false, kapat() { t.kapali = true; }, el: { isConnected: true, hasAttribute: (a) => a === "data-cikis" && t.kapali } }; toast.push(t); return t; };
  const kaynak = fonk("niyetSil") + fonk("niyetGeriAl");
  const { niyetSil, niyetGeriAl } = new Function("S", "R", "SN", "T", "f", "sayi", "css", "geriBildir", "niyetListeCiz", "karsilamaOnizle", "degisti", "canliDuyur", "sekmeBirak", "sekmeSec",
    `let silYigin=null; ${kaynak}; return {niyetSil, niyetGeriAl};`)(S, R, SN, o.en ? ENf : TRf, fF, (n) => String(n), (x) => x, geriBildir,
    () => { cizim.liste++; }, () => { cizim.kars++; }, () => { cizim.degisti++; }, (m) => duyuru.push(m),
    () => o.birak !== false, (s2) => { cizim.sekme.push(s2); S.sekme = s2; });
  return { S, R, niyetSil, niyetGeriAl, toast, duyuru, cizim, odak: () => odak, acikToast: () => toast.filter((t) => t.eylem && !t.kapali) };
}
const ornekTaslak = () => ({
  id: 1, ad: "Mağaza asistanı", surum: 3, karsilama: "Merhaba!",
  menu: [{ etiket: "Kargo", hedef: "n:kargo" }, { etiket: "Fiyatlar", hedef: "n:fiyat" }, { etiket: "İletişim", hedef: "n:iletisim" }],
  niyetler: [
    { k: "kargo", ad: "Kargo", ornekler: ["kargom nerede"], anahtarlar: ["kargo"], cevap: "1-3 gün.", butonlar: [{ etiket: "İade", hedef: "n:iade" }], aktif: true },
    { k: "fiyat", ad: "Fiyatlar", ornekler: ["fiyat listesi"], anahtarlar: ["fiyat"], cevap: "299 TL'den başlar.", butonlar: [{ etiket: "Sayfa", hedef: "url:https://ornek.com/fiyat" }, { etiket: "Bu", hedef: "n:fiyat" }], aktif: true },
    { k: "iletisim", ad: "İletişim", ornekler: [], anahtarlar: ["telefon"], cevap: "0212 000 00 00", butonlar: [{ etiket: "Ekip", hedef: "insan" }, { etiket: "Fiyat", hedef: "n:fiyat" }, { etiket: "Kargo", hedef: "n:kargo" }], aktif: false },
    { k: "iade", ad: "İade", ornekler: ["iade"], anahtarlar: ["iade"], cevap: "14 gün.", butonlar: [], aktif: true }],
  ai: { persona: "", ton: 50, bilgi: "" }, web: { aktif: true, alanlar: ["ornek.com"] },
});

test("B-5/1: cevap silme onaysız — tıklayınca niyetSil (kit toast'u varken onay diyaloğu yok); kit yoksa eski onay", () => {
  const i = JS.indexOf("T('Bu cevabı sil','Delete this reply')");
  const blok = JS.slice(i, i + 700);
  assert.match(blok, /if\(window\.ck&&typeof window\.ck\.toast==='function'\)\{niyetSil\(i\);return\}\n\s*onayla\(/);
  assert.match(blok, /T\('Cevabı sil','Delete reply'\),function\(\)\{niyetSil\(i\)\},btn\)/, "yedek onayda nesneli ad");
  // bot silme geri alınamaz: ck.onayla kalır
  assert.match(JS, /onayla\(f\(T\('“\{a\}” botunu sil\?','Delete “\{a\}”\?'\),\{a:botAdi\(S\.tas\)\}\),[^\n]*T\('Botu sil','Delete bot'\),function\(\)\{botSil\(btn\)\},btn\);/);
});

test("B-5/1: silince menü ve öteki cevaplardaki butonlar kalkar; toast '“Fiyatlar” silindi; 2 buton da kaldırıldı.' + Geri al, odak sonraki satırda", () => {
  const t = silKur(ornekTaslak());
  t.niyetSil(1);
  assert.deepEqual(t.S.tas.niyetler.map((n) => n.k), ["kargo", "iletisim", "iade"]);
  assert.deepEqual(t.S.tas.menu.map((b) => b.hedef), ["n:kargo", "n:iletisim"]);
  assert.deepEqual(t.S.tas.niyetler[1].butonlar.map((b) => b.hedef), ["insan", "n:kargo"]);
  assert.equal(t.S.acik.fiyat, undefined);
  assert.equal(t.toast.length, 1);
  assert.equal(t.toast[0].m, "“Fiyatlar” silindi; 2 buton da kaldırıldı.");
  assert.equal(t.toast[0].tur, "ok");
  assert.equal(t.toast[0].eylem.ad, "Geri al");
  assert.equal(t.odak(), "kart:iletisim", "odak listede bir sonraki satır");
  assert.ok(t.cizim.liste === 1 && t.cizim.menu === 1 && t.cizim.kars === 1 && t.cizim.degisti === 1);
});

test("B-5/1 ölçüt: Geri al sonrası taslak silme öncesiyle JSON olarak birebir aynı (niyet sırası, menü ve buton yerleri, açık kart)", () => {
  for (const i of [0, 1, 2, 3]) {
    const tas = ornekTaslak();
    const once = JSON.stringify(tas);
    const t = silKur(tas);
    const acikOnce = !!t.S.acik[tas.niyetler[i].k];
    t.niyetSil(i);
    assert.notEqual(JSON.stringify(t.S.tas), once);
    t.toast[0].eylem.fn();
    assert.equal(JSON.stringify(t.S.tas), once, "cevap " + i);
    assert.equal(!!t.S.acik[tas.niyetler[i].k], acikOnce);
    assert.equal(t.odak(), "kart:" + tas.niyetler[i].k, "odak geri gelen kartta");
    assert.match(t.duyuru.at(-1), /geri geldi\.$/);
    assert.equal(t.cizim.liste, 2); assert.equal(t.cizim.menu, 2); assert.equal(t.cizim.degisti, 2);
  }
});

test("B-5/1: silme ile Geri al arasında yapılan başka değişiklik korunur; geri gelen kayıtlar eski sırasına girer", () => {
  const t = silKur(ornekTaslak());
  t.niyetSil(1);
  t.S.tas.niyetler[2].cevap = "15 gün."; // iade düzenlendi
  t.S.tas.karsilama = "Selam!";
  t.toast[0].eylem.fn();
  assert.deepEqual(t.S.tas.niyetler.map((n) => n.k), ["kargo", "fiyat", "iletisim", "iade"]);
  assert.deepEqual(t.S.tas.menu.map((b) => b.hedef), ["n:kargo", "n:fiyat", "n:iletisim"]);
  assert.deepEqual(t.S.tas.niyetler[2].butonlar.map((b) => b.hedef), ["insan", "n:fiyat", "n:kargo"]);
  assert.equal(t.S.tas.niyetler[3].cevap, "15 gün.");
  assert.equal(t.S.tas.karsilama, "Selam!");
});

test("B-5/1: bot değiştiyse, aynı cevap yeniden eklendiyse ya da liste dolduysa Geri al taslağa dokunmaz ve nedenini söyler", () => {
  let t = silKur(ornekTaslak());
  t.niyetSil(1);
  const eski = t.S.tas;
  t.S.tas = ornekTaslak(); // Son hâlini yükle / bot değişti
  const yeni = JSON.stringify(t.S.tas);
  t.toast[0].eylem.fn();
  assert.equal(JSON.stringify(t.S.tas), yeni);
  assert.equal(eski.niyetler.length, 3);
  assert.equal(t.toast.at(-1).m, "Bot değiştiği için bu silme geri alınamadı.");
  assert.equal(t.toast.at(-1).tur, "uyari");

  t = silKur(ornekTaslak());
  t.niyetSil(1);
  t.S.tas.niyetler.push({ k: "fiyat", ad: "Fiyatlar 2", butonlar: [] });
  t.toast[0].eylem.fn();
  assert.equal(t.S.tas.niyetler.filter((n) => n.k === "fiyat").length, 1);
  assert.equal(t.toast.at(-1).m, "“Fiyatlar” zaten listede.");

  t = silKur(ornekTaslak());
  t.niyetSil(1);
  while (t.S.tas.niyetler.length < SN.NIYET) t.S.tas.niyetler.push({ k: "x" + t.S.tas.niyetler.length, butonlar: [] });
  t.toast[0].eylem.fn();
  assert.equal(t.S.tas.niyetler.length, SN.NIYET);
  assert.match(t.toast.at(-1).m, /^Liste dolu: en çok 100 hazır cevap olabilir\.$/);
});

test("B-5/1: butonsuz cevap kısa metin; EN tekil/çoğul doğru", () => {
  const t = silKur(ornekTaslak());
  t.niyetSil(3);
  assert.equal(t.toast[0].m, "“İade” silindi; 1 buton da kaldırıldı.");
  const tas = ornekTaslak(); tas.niyetler[1].butonlar = []; tas.menu = []; tas.niyetler[2].butonlar = [];
  const t2 = silKur(tas);
  t2.niyetSil(1);
  assert.equal(t2.toast[0].m, "“Fiyatlar” silindi.");
  const e1 = silKur(ornekTaslak(), { en: true });
  e1.niyetSil(3);
  assert.equal(e1.toast[0].m, "“İade” deleted; 1 button pointing to it was removed too.");
  e1.niyetSil(1);
  assert.equal(e1.toast[1].m, "2 replies deleted; 3 buttons pointing to them were removed too.");
  assert.match(fonk("niyetSil"), /\{ad:T\('Geri al','Undo'\),odak:odak,fn:function\(\)\{niyetGeriAl\(y,tok\)\}\}/);
});

/* ---------- inceleme 2: art arda silmeler tek Geri al toast'unda ---------- */
test("inceleme 2: art arda iki silme tek toast — '2 cevap silindi; 4 buton da kaldırıldı.'; eski toast kapanır, Geri al ikisini de geri koyar (JSON birebir)", () => {
  const tas = ornekTaslak(), once = JSON.stringify(tas);
  const t = silKur(tas);
  t.niyetSil(1); // Fiyatlar
  t.niyetSil(0); // Kargo
  assert.equal(t.toast.length, 2);
  assert.ok(t.toast[0].kapali, "ilk toast kapandı");
  assert.equal(t.acikToast().length, 1, "ekranda tek Geri al");
  assert.equal(t.toast[1].m, "2 cevap silindi; 4 buton da kaldırıldı.");
  t.toast[0].eylem.fn(); // çıkış animasyonundaki eski düğme: etkisiz
  assert.deepEqual(t.S.tas.niyetler.map((n) => n.k), ["iletisim", "iade"]);
  t.toast[1].eylem.fn();
  assert.equal(JSON.stringify(t.S.tas), once, "sırasız geri alma yok: taslak ilk silmeden önceki hâliyle aynı");
  assert.equal(t.odak(), "kart:kargo", "odak en son silinen kartta");
  assert.equal(t.duyuru.at(-1), "2 cevap geri geldi.");
  t.toast[1].eylem.fn(); // ikinci basış etkisiz
  assert.equal(JSON.stringify(t.S.tas), once);
});

test("inceleme 2: 4 silme sessizce düşmez — her an tek Geri al, hepsi geri gelir; toast kapandıysa sonraki silme yeni toast açar", () => {
  const tas = ornekTaslak(), once = JSON.stringify(tas);
  const t = silKur(tas);
  for (let k = 0; k < 4; k++) { t.niyetSil(0); assert.equal(t.acikToast().length, 1); }
  assert.equal(t.S.tas.niyetler.length, 0);
  assert.match(t.toast.at(-1).m, /^4 cevap silindi; /);
  t.toast.at(-1).eylem.fn();
  assert.equal(JSON.stringify(t.S.tas), once);

  const t2 = silKur(ornekTaslak());
  t2.niyetSil(3);
  t2.toast[0].kapat(); // × ya da Esc
  t2.niyetSil(0);
  assert.equal(t2.toast[1].m, "“Kargo” silindi; 2 buton da kaldırıldı.", "kapanan toast'un yığını bitti");
  t2.toast[1].eylem.fn();
  assert.deepEqual(t2.S.tas.niyetler.map((n) => n.k), ["kargo", "fiyat", "iletisim"], "yalnız açık toast'un silmesi geri gelir");
});

test("inceleme 2: yer, silindiği anda önündeki cevaba bağlı — araya sıralama girse de önceki komşusunun arkasına döner", () => {
  const t = silKur(ornekTaslak());
  t.niyetSil(2); // İletişim (önünde Fiyatlar)
  const l = t.S.tas.niyetler; l.push(l.splice(1, 1)[0]); // Fiyatlar sona taşındı: kargo, iade, fiyat
  t.toast[0].eylem.fn();
  assert.deepEqual(t.S.tas.niyetler.map((n) => n.k), ["kargo", "iade", "fiyat", "iletisim"]);
});

test("inceleme 2: kısmi geri alma — paketle geri eklenen cevap atlanır, öteki gelir ve neden toast'ta", () => {
  const t = silKur(ornekTaslak());
  t.niyetSil(1); t.niyetSil(0);
  t.S.tas.niyetler.push({ k: "kargo", ad: "Kargo", butonlar: [] }); // paket kargo'yu yeniden ekledi
  t.toast[1].eylem.fn();
  assert.deepEqual(t.S.tas.niyetler.map((n) => n.k), ["iletisim", "iade", "kargo", "fiyat"], "Fiyatlar önceki komşusu Kargo'nun arkasına; Kargo tek");
  assert.equal(t.duyuru.at(-1), "“Fiyatlar” geri geldi.");
  assert.equal(t.toast.at(-1).m, "1 cevap geri alınamadı: “Kargo” zaten listede.");
  assert.equal(t.toast.at(-1).tur, "uyari");
});

/* ---------- inceleme 4: başka sekmede Geri al ---------- */
test("inceleme 4: Geri al başka sekmedeyken basılırsa Cevaplar sekmesine geçer, odak geri gelen kartta; geçilemezse veri yine gelir", () => {
  const tas = ornekTaslak(), once = JSON.stringify(tas);
  const t = silKur(tas);
  t.niyetSil(1);
  t.S.sekme = "ai";
  t.toast[0].eylem.fn();
  assert.deepEqual(t.cizim.sekme, ["cevaplar"]);
  assert.equal(t.odak(), "kart:fiyat");
  assert.equal(JSON.stringify(t.S.tas), once);
  assert.equal(t.cizim.degisti, 2);

  const t2 = silKur(ornekTaslak(), { birak: false });
  t2.niyetSil(1);
  t2.S.sekme = "ai";
  t2.toast[0].eylem.fn();
  assert.deepEqual(t2.cizim.sekme, [], "sekmede geçersiz çip yazısı varsa sekme değişmez (odak o alanda)");
  assert.ok(t2.S.tas.niyetler.some((n) => n.k === "fiyat"));
  assert.equal(t2.duyuru.at(-1), "“Fiyatlar” geri geldi.");
});

/* ---------- inceleme 3: sihirbazda çelişen iki toast yok ---------- */
test("inceleme 3: oluşturma sonrası ayar kaydı başarısızsa 'Bot hazır' toast'u çıkmaz, yalnız 'Bot oluştu ama …'", () => {
  /* C17 A-10/1: başarıda odak "Botun hazır" kartının başlığına; kart çizilemediyse eski toast. Sessizde (ayar kaydı başarısız) ikisi de yok */
  assert.match(JS, /var son=function\(b2,sessiz\)\{geri\(\);listeGuncelle\(b2\);S\.sekme='cevaplar';lsYaz\('smc-cb-sekme','cevaplar'\);\n[^\n]*history\.replaceState\(null,'','#cevaplar'\)[^\n]*\n\s*lsYaz\(ILK_LS\+b2\.id,'ac'\);botYukleHazir\(b2\);\n\s*if\(!sessiz\)\{if\(R\.adimBas&&gorunur\(R\.adimBas\)\)R\.adimBas\.focus\(\);else geriBildir\(T\('Bot hazır\./);
  assert.match(JS, /if\(j2\.ok\)\{son\(j2\.bot\);return\}\n\s*son\(bot,true\);geriBildir\(eti\?/);
  assert.doesNotMatch(JS, /son\(bot\);geriBildir/);
});

/* ---------- C1 notu: geri alınamaz silmede nesneli düğme adı ---------- */
test("C1 notu: konuşma ve lead silme onayında 'Sil' yerine nesneli ad; çıplak 'Sil' onayı kalmadı", () => {
  assert.match(JS, /T\('Konuşmayı sil\?','Delete conversation\?'\),[^\n]*T\('Konuşmayı sil','Delete conversation'\),function\(\)\{/);
  assert.match(JS, /T\('Lead\\'i sil\?','Delete lead\?'\),[^\n]*T\('Lead\\'i sil','Delete lead'\),function\(\)\{/);
  assert.doesNotMatch(JS, /T\('Sil','Delete'\)/);
});

/* ---------- toast yeri: yapışkan alt çubuk ve test önizlemesi örtülmez ---------- */
test("toast yeri: ≤1023 alt çubuğun / cevap kutusunun üstünde, ≥1024 sağdaki panelin içinde ve çubuğunun üstünde; değişkenler yalnız setProperty", () => {
  assert.match(KURAL, /@media \(max-width:560px\)\{html:has\(#cb-kok\)\{--cb-toast-alt:max\(calc\(var\(--ck-alt-bar\) \+ var\(--ck-s8\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\)\),calc\(var\(--cb-alt-ust,0px\) \+ var\(--ck-s8\)\)\)\}\}/);
  assert.match(KURAL, /@media \(min-width:561px\) and \(max-width:1023px\)\{html:has\(#cb-kok\)\{--cb-toast-alt:max\(calc\(var\(--ck-s16\) \+ var\(--cerez-h,0px\)\),calc\(var\(--cb-alt-ust,0px\) \+ var\(--ck-s8\)\)\)\}\}/);
  assert.match(KURAL, /@media \(min-width:1024px\)\{html:has\(#cb-kok\)\{--cb-toast-alt:max\(calc\(var\(--ck-s16\) \+ var\(--cerez-h,0px\)\),calc\(var\(--cb-alt-ust,0px\) \+ var\(--ck-s8\)\)\)\}body:has\(#cb-kok\) \.ck-toast-bolge\{inset-inline-end:max\(var\(--ck-s16\),calc\(var\(--cb-yan-sag,0px\) \+ var\(--ck-s16\)\)\);width:min\(420px,calc\(var\(--cb-yan-gen,452px\) - 2\*var\(--ck-s16\)\)\)\}\}/);
  assert.match(KURAL, /\nbody:has\(#cb-kok\) \.ck-toast-bolge\{bottom:var\(--cb-toast-alt,var\(--ck-s16\)\)\}/);
  const ap = fonk("altPayYaz");
  assert.match(ap, /if\(d\.querySelector\('\.ck-toast-bolge \.ck-toast'\)\)/, "toast yokken ölçüm yok, özellikler silinir");
  assert.match(ap, /\[R\.altCubuk,R\.cevapKap,R\.sihAlt\]/); // C9: yapışkan sihirbaz çubuğu da sayılır
  assert.match(ap, /!mqGenis\.matches&&getComputedStyle\(e\)\.position!=='sticky'/);
  assert.match(ap, /altOzellik\('--cb-alt-ust',[^;]*\);altOzellik\('--cb-yan-sag',sag\);altOzellik\('--cb-yan-gen',gen\)/);
  assert.match(fonk("altOzellik"), /st\.setProperty\(ad,v\);else st\.removeProperty\(ad\)/);
  assert.match(JS, /window\.addEventListener\('scroll',altPayIste,\{passive:true\}\);window\.addEventListener\('resize',altPayIste\);/);
  assert.match(fonk("altPayIste"), /requestAnimationFrame\(altPayYaz\)/);
});

test("inceleme 1 (WCAG 2.4.11): kalıcı toast açıkken odak payı toastın yeri + yüksekliği + 8 px; kabuk değeriyle büyüğü", () => {
  const pay = "calc(var(--cb-toast-alt,var(--ck-s16)) + var(--ck-toast-pay,0px) + var(--ck-s8))";
  const kosul = "html:has(#cb-kok):has(.ck-toast-bolge .ck-toast:not([data-cikis]))";
  assert.ok(KURAL.includes(`\n${kosul}{scroll-padding-bottom:max(calc(var(--cerez-h,0px) + var(--s2)),${pay})}`), "geniş: studyo.css:12 kabuk değeri");
  assert.ok(KURAL.includes(`@media (max-width:860px){${kosul}{scroll-padding-bottom:max(calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--s4)),${pay})}}`), "≤860: studyo.css alt çubuk değeri");
  // sayfa sonu: son öğeler için toast boyu kadar kaydırma payı (≤1023 yapışkan öğenin üstünde boşluk, ≥1024 kayan panelin altında; tas2-chatbot: belge kaymaz)
  assert.ok(KURAL.includes(`@media (max-width:1023px){${kosul} :is(.cb-alt-cubuk,.cb-cevap-kap){margin-top:calc(var(--ck-toast-pay,0px) + var(--ck-s8))}}`));
  assert.ok(KURAL.includes(`@media (min-width:1024px){${kosul} .cb-panel{padding-bottom:calc(var(--ck-toast-pay,0px) + var(--ck-s8));scroll-padding-bottom:calc(var(--ck-toast-pay,0px) + var(--ck-s8))}}`));
  // kabuk kuralı html'de tek seçici (0,0,1); bu kural :has ile daha özgül → kitin --ck-toast-pay ekini ezen kabuk kuralını geçer
  const kabuk = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/studyo.css", import.meta.url), "utf8");
  assert.match(kabuk, /html\{[^}]*scroll-padding-bottom:calc\(var\(--cerez-h,0px\) \+ var\(--s2\)\)\}/);
  assert.match(kabuk, /html\{scroll-padding-bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom\) \+ var\(--cerez-h,0px\) \+ var\(--s4\)\)\}/);
});

test("toast yeri: altPayYaz davranışı — çubuk ekranda yapışkansa uzaklık yazılır, toast yokken silinir, test sütununda hizalama", () => {
  const st = {};
  const doc = {
    toast: true,
    querySelector: (s) => (s === ".ck-toast-bolge .ck-toast" && doc.toast ? {} : null),
    documentElement: { clientWidth: 1280, style: { setProperty: (k, v) => { st[k] = v; }, removeProperty: (k) => { delete st[k]; } } },
  };
  const el = (r, poz = "sticky") => ({ isConnected: true, getClientRects: () => [r], getBoundingClientRect: () => r, poz });
  const DAR = { matches: false }, GENIS = { matches: true }; // tas2-chatbot: ≥1024'te belge kaymaz, çubuk panelin altında durağan
  const R = { altCubuk: el({ top: 690, bottom: 755, left: 16, right: 374, width: 358 }), cevapKap: null, testYan: null };
  const kaynak = fonk("altOzellik") + fonk("altPayYaz");
  const calis = new Function("d", "R", "window", "getComputedStyle", "altRaf", "altSon", "mqGenis", `${kaynak}; return altPayYaz;`);
  let yaz = calis(doc, R, { innerHeight: 844 }, (e) => ({ position: e.poz }), 0, "", DAR);
  yaz();
  assert.equal(st["--cb-alt-ust"], "154px", "844 - 690");
  assert.equal(st["--cb-yan-sag"], undefined);
  doc.toast = false;
  yaz = calis(doc, R, { innerHeight: 844 }, (e) => ({ position: e.poz }), 0, "", DAR);
  yaz();
  assert.deepEqual(st, {}, "toast yok → özellik yok");
  // tas2-chatbot: ≥1024'te toast sağdaki panelin içine hizalanır ve panelin altındaki durağan çubuğu da sayar
  doc.toast = true;
  const panel = { getBoundingClientRect: () => ({ right: 872, width: 592 }) };
  const R2 = { altCubuk: el({ top: 727, bottom: 800 }, "static"), cevapKap: null, panel, testYan: { isConnected: true, getClientRects: () => [1] } };
  yaz = calis(doc, R2, { innerHeight: 800 }, (e) => ({ position: e.poz }), 0, "", GENIS);
  yaz();
  assert.equal(st["--cb-yan-sag"], "408px");
  assert.equal(st["--cb-yan-gen"], "592px");
  assert.equal(st["--cb-alt-ust"], "73px", "panelin altındaki çubuk örtülmez");
  // dar ekranda durağan (yapışkan olmayan) çubuk sayılmaz
  yaz = calis(doc, { ...R2, testYan: null }, { innerHeight: 800 }, (e) => ({ position: e.poz }), 0, "", DAR);
  yaz();
  assert.equal(st["--cb-alt-ust"], undefined);
});

test("?v: chatbot.js f45 ve chatbot.css f42 (C14 ile arttı), TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('src="/assets/chatbot.js?v=f69"'));
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(!/chatbot\.js\?v=f(29|3\d|4[0-4])"/.test(h) && !/chatbot\.css\?v=f(2[6789]|3\d|4[01])"/.test(h));
  }
});
