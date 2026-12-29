// node --test src/chatbot-ux-c19.test.mjs — C19 Ortak: durum ekranları ailesi (cbux YOL §1 C19). Ağ yok; hata kodu biçimi ve hata
// bölümü sunumu smc-hesap.js'ten çıkarılan gerçek fonksiyonlarla vm'de (küçük sahte DOM) çalıştırılır, gerisi dosya okur.
// A-12/1: 5 sayfa (chatbot, kutuphane, genel-bakis, editor, rakip-radari; TR + EN) hata bölümü kit ck-durum--hata kartı,
// "{Bölüm} şu an yüklenemedi", ayrı satırda ck-durum__kod "Kod: 500 · internal", tek birincil "Yeniden dene", ikincil Genel bakış
// (genel-bakis'te kendine değil Stüdyo'ya), sayfa h1'i bölümde görünür. Sınır kodları plan kilidi tonu (ck-durum--kilit), "Yeniden dene"
// yok, tek birincil var olan "Planları gör"; yeni cümle yazılmaz.
// A-12/3: yakında bölümünde göz başlığı (ust-etiket) ve "Bu bölüm henüz açılmadı" tekrarı yok. Değişmeyenler: chatbot.js/css.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const HESAP = oku("assets/smc-hesap.js");
const SAYFA = [
  ["chatbot.html", "tr", "Chatbot", "/genel-bakis", "Genel bakış"], ["kutuphane.html", "tr", "Kütüphane", "/genel-bakis", "Genel bakış"],
  ["genel-bakis.html", "tr", "Genel bakış", "/", "Stüdyo’yu aç"], ["editor.html", "tr", "Editör", "/genel-bakis", "Genel bakış"],
  ["rakip-radari.html", "tr", "Rakip Radarı", "/genel-bakis", "Genel bakış"],
  ["en/chatbot.html", "en", "Chatbot", "/en/overview", "Overview"], ["en/library.html", "en", "Library", "/en/overview", "Overview"],
  ["en/overview.html", "en", "Overview", "/en/", "Open Studio"], ["en/editor.html", "en", "Editor", "/en/overview", "Overview"],
  ["en/competitor-radar.html", "en", "Competitor Radar", "/en/overview", "Overview"],
];
const bolum = (h, ad) => { const m = h.match(new RegExp(`<section data-ekran="${ad}"[\\s\\S]*?</section>`)); assert.ok(m, ad + " bölümü yok"); return m[0]; };
const anaH1 = (h) => { const m = bolum(h, "ana").match(/<h1 id="h-[a-z]+" tabindex="-1">([^<]+)<\/h1>/); assert.ok(m, "ana h1"); return m[1]; };

test("A-12/1 hata bölümü: ck-durum--hata kartı, bölüm adlı başlık, kod ayrı satırda, tek birincil + ikincil, h1 görünür (5 sayfa TR + EN)", () => {
  for (const [p, dil, ad, ikHref, ikAd] of SAYFA) {
    const h = oku(p), s = bolum(h, "hata");
    assert.equal(anaH1(h), ad, p + " ana h1");
    /* sayfa başlığı bölümde görünür; kaynakta tek h1 (lint h1-tek) — bölüm açılınca durumH1 bunu h1 yapar */
    assert.ok(s.includes(`<div class="ekran-bas"><h2>${ad}</h2></div>`), p + ": sayfa başlığı hata bölümünde");
    assert.equal((h.match(/<h1\b/g) || []).length, 1, p + " kaynakta tek h1");
    assert.ok(s.includes('<div class="sheet ck-durum ck-durum--hata" role="alert">'), p + " kart");
    assert.ok(s.includes('<span class="ck-durum__ikon" aria-hidden="true"><svg class="ikon"'), p + " ikon");
    const bas = dil === "tr" ? `${ad} şu an yüklenemedi` : `${ad} couldn’t load right now`;
    assert.ok(s.includes(`<h2 class="ck-durum__baslik" id="h-hata" tabindex="-1">${bas}</h2>`), p + " başlık");
    /* mevcut gövde metni aynen; Kütüphane'de ktux4 (OZ-9.3, K12): "Dosyaların yerinde" / "Your files are safe" */
    const kut = /(kutuphane|library)\.html$/.test(p);
    assert.ok(s.includes(dil === "tr" ? `<p class="ck-durum__metin">Sunucu yanıt vermedi. ${kut ? "Dosyaların yerinde" : "Taslakların ve bağlantıların yerinde"}; birkaç dakika sonra yeniden dene.</p>`
      : `<p class="ck-durum__metin">The server did not respond. ${kut ? "Your files are safe" : "Your drafts and connections are safe"}; try again in a few minutes.</p>`), p + " gövde");
    assert.ok(s.includes(`<button type="button" class="btn btn-ana" id="hata-tekrar">${dil === "tr" ? "Yeniden dene" : "Try again"}</button>`), p + " birincil");
    assert.equal((s.match(/btn-ana/g) || []).length, 1, p + " tek btn-ana");
    assert.ok(s.includes(`<a class="btn btn-cizgi" href="${ikHref}" data-birincil-yedek>${ikAd}</a>`), p + " ikincil");
    /* kod eylemden sonra, ayrı satırda; eski parçalar yok */
    assert.ok(s.indexOf('<p class="ck-durum__kod" id="hata-kod"></p>') > s.indexOf("ck-durum__eylem"), p + " kod ayrı satır");
    assert.doesNotMatch(s, /ust-etiket|sheet-hata|class="kod"|Ana siteye dön|Back to the main site|socialmediacorner\.co\/|Hesabına şu an|reach your account/, p);
    assert.doesNotMatch(s, /style=|on[a-z]+=/, p + " satır içi stil/olay yok");
  }
  /* genel-bakis kendine bağlantı vermez */
  assert.doesNotMatch(bolum(oku("genel-bakis.html"), "hata"), /href="\/genel-bakis"/);
  assert.doesNotMatch(bolum(oku("en/overview.html"), "hata"), /href="\/en\/overview"/);
});

test("A-12/3 yakında bölümü: göz başlığı ve 'henüz açılmadı' tekrarı yok, aynı ck-durum ailesi, h1 görünür (5 sayfa TR + EN)", () => {
  for (const [p, dil, ad] of SAYFA) {
    const h = oku(p), s = bolum(h, "yakinda");
    assert.doesNotMatch(s, /ust-etiket|Yakında<\/p>|Coming soon<\/p>|henüz açılmadı|hasn’t opened yet/, p);
    assert.ok(s.includes(`<div class="ekran-bas"><h2>${ad}</h2></div>`), p + " sayfa başlığı");
    assert.ok(s.includes('<div class="sheet ck-durum">'), p + " kart");
    assert.ok(s.includes(`<h2 class="ck-durum__baslik" id="h-yakinda" tabindex="-1">${dil === "tr" ? ad + " yakında" : ad + " is coming soon"}</h2>`), p + " başlık");
    assert.ok(s.includes(dil === "tr" ? '<p class="ck-durum__metin">Hesabın hazır; şimdilik Stüdyo’yu kullanmaya devam edebilirsin.</p>'
      : '<p class="ck-durum__metin">Your account is ready; for now you can keep using Studio.</p>'), p + " metin");
    assert.ok(s.includes(`<a class="btn btn-ana" href="${dil === "tr" ? "/" : "/en/"}">${dil === "tr" ? "Stüdyo’yu aç" : "Open Studio"}</a>`), p + " eylem");
  }
  /* Genel bakış yakında: bağlı hesaplar ikincil olarak kalır */
  assert.ok(bolum(oku("genel-bakis.html"), "yakinda").includes('<a class="btn btn-cizgi" href="/hesap/baglantilar">Bağlı hesaplara git</a>'));
  assert.ok(bolum(oku("en/overview.html"), "yakinda").includes('<a class="btn btn-cizgi" href="/en/hesap/connections">Go to connected accounts</a>'));
});

test("kapalı (A14) bölümü bu fazda değişmez", () => {
  /* gbux6: Genel bakış kapalı ekranı ck-durum ailesine geçti (smc-genel-gbux6); öteki sayfalar aynı */
  for (const [p] of SAYFA.filter(([p]) => !/genel-bakis|overview/.test(p))) assert.match(bolum(oku(p), "kapali"), /<div class="sheet hata acilis">\s*<p class="ust-etiket">(Hesap|Account)<\/p>\s*<h2 id="h-kapali" tabindex="-1">/, p);
});

/* ---- smc-hesap.js: gerçek fonksiyonlar vm'de ---- */
const parca = HESAP.slice(HESAP.indexOf("var SON_HATA=null"), HESAP.indexOf("function hataGoster("));
assert.ok(parca.length > 200, "hata sunumu parçası bulunamadı");
const EN = { "Kod: {k}": "Code: {k}", "Bağlantını kontrol edip yeniden dene.": "Check your connection and try again.", "Planları gör": "See plans" };
/* küçük sahte DOM: yalnız hataSun'un kullandığı seçiciler (#id, .sınıf, .a:not(.b):not(.c)) */
function sahteDom() {
  const yeni = (tag, cls, id) => {
    const e = { tag, id: id || "", cocuk: [], parentNode: null, hidden: false, ozn: {}, textContent: "",
      classList: { s: new Set((cls || "").split(" ").filter(Boolean)), contains(c) { return this.s.has(c); }, toggle(c, v) { if (v) this.s.add(c); else this.s.delete(c); } },
      setAttribute(k, v) { this.ozn[k] = String(v); }, getAttribute(k) { return this.ozn[k] ?? null; },
      appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; },
      insertBefore(c, ref) { c.parentNode = this; const i = ref ? this.cocuk.indexOf(ref) : -1; if (i < 0) this.cocuk.push(c); else this.cocuk.splice(i, 0, c); return c; },
      remove() { if (this.parentNode) this.parentNode.cocuk.splice(this.parentNode.cocuk.indexOf(this), 1); this.parentNode = null; },
      closest(sec) { for (let x = this; x; x = x.parentNode) if (uyar(x, sec)) return x; return null; },
      get firstChild() { return this.cocuk[0] || null; },
      get nextSibling() { const p = this.parentNode; return p ? p.cocuk[p.cocuk.indexOf(this) + 1] || null : null; },
      get className() { return [...this.classList.s].join(" "); } };
    return e;
  };
  const uyar = (e, sec) => { const [bas, ...degil] = sec.split(":not("); const d = degil.map(x => x.replace(/[).]/g, ""));
    const ok = bas[0] === "#" ? e.id === bas.slice(1) : e.classList.contains(bas.slice(1)); return ok && d.every(c => !e.classList.contains(c)); };
  const hepsi = (kok) => [kok, ...kok.cocuk.flatMap(hepsi)];
  const govde = yeni("body");
  const kart = govde.appendChild(yeni("div", "sheet ck-durum ck-durum--hata")); kart.setAttribute("role", "alert");
  const metin = kart.appendChild(yeni("p", "ck-durum__metin")); metin.textContent = "Sunucu yanıt vermedi.";
  const eylem = kart.appendChild(yeni("div", "ck-durum__eylem")); const tekrar = eylem.appendChild(yeni("button", "btn btn-ana", "hata-tekrar"));
  const kod = kart.appendChild(yeni("p", "ck-durum__kod", "hata-kod"));
  const $ = (sec, k) => hepsi(k || govde).find(x => x !== (k || govde) && uyar(x, sec)) || null;
  return { govde, kart, metin, tekrar, kod, $, el: (tag, cls, txt) => { const e = yeni(tag, cls); e.textContent = txt; return e; } };
}
function calistir(dil, son) {
  const D = sahteDom();
  const ctx = { dil, $: D.$, el: (tag, cls, txt, ozn) => { const e = D.el(tag, cls, txt); for (const k in ozn || {}) e.setAttribute(k, ozn[k]); return e; }, t: (s, p) => { let r = dil === "en" && EN[s] ? EN[s] : s; if (p) r = r.replace(/\{(\w+)\}/g, (m, k) => p[k] != null ? String(p[k]) : m); return r; } };
  vm.runInNewContext(parca + "\nthis.hataKodu=hataKodu;this.hataSun=hataSun;this.kur=function(v){SON_HATA=v};", ctx);
  ctx.kur(son || null);
  return { D, ...ctx };
}

test("kod satırı: 'Kod: {HTTP} · {iç kod}'; HTTP son başarısız istekten; ağda yalnız network; ham sunucu metni çıkmaz (TR + EN)", () => {
  const k = (kod, s, son, dil = "tr") => calistir(dil, son).hataKodu(kod, s).metin;
  assert.equal(k("internal", 500), "Kod: 500 · internal");
  assert.equal(k("internal", undefined, { s: 500, e: "internal" }), "Kod: 500 · internal");   // chatbot.js yalnız iç kodu yazar
  assert.equal(k("internal", undefined, { s: 502, e: "baska" }), "Kod: internal");            // farklı istek → HTTP uydurulmaz
  assert.equal(k("500", undefined, { s: 500, e: "internal" }), "Kod: 500 · internal");
  assert.equal(k("500", undefined, null), "Kod: 500");
  assert.equal(k("network", 0), "Kod: network");
  assert.equal(k("0"), "Kod: network");
  assert.equal(k(""), "Kod: network");
  assert.equal(k("modul"), "Kod: modul");
  assert.equal(k("KIRMIZI-GOVDE-123", undefined, { s: 500, e: "KIRMIZI-GOVDE-123" }), "Kod: 500");
  /* güvenli olmayan ad, HTTP yok, son hata başka: ağ sanılmaz */
  assert.equal(k("KIRMIZI GOVDE", undefined, { s: 500, e: "internal" }), "Kod: unknown");
  assert.equal(calistir("tr", null).hataKodu("KIRMIZI GOVDE").ic, "unknown");
  assert.equal(k("internal", 500, null, "en"), "Code: 500 · internal");
});

test("hata bölümü sunumu: ağ satırı, sınır kodlarında plan kilidi tonu + Yeniden dene yok + Planları gör, sonra yeniden hata tonu (vm)", () => {
  const { D, hataSun } = calistir("tr", { s: 500, e: "internal" });
  hataSun("internal", 500);
  assert.equal(D.kod.textContent, "Kod: 500 · internal");
  assert.ok(D.kart.classList.contains("ck-durum--hata") && !D.kart.classList.contains("ck-durum--kilit"));
  assert.equal(D.kart.getAttribute("role"), "alert");
  assert.equal(D.tekrar.hidden, false);
  assert.equal(D.$(".hata-ag"), null);
  /* ağ: tek satır, gövde metninin hemen altında; iki kez çağrılınca çoğalmaz */
  hataSun("network"); hataSun("network");
  const ag = D.kart.cocuk.filter(x => x.classList.contains("hata-ag"));
  assert.equal(ag.length, 1);
  assert.equal(ag[0].className, "ck-durum__metin hata-ag");
  assert.equal(D.kart.cocuk.indexOf(ag[0]), D.kart.cocuk.indexOf(D.metin) + 1);
  /* sınır kodları: kit plan kilidi tonu (ck-durum--kilit), role=status, Yeniden dene ve "sunucu yanıt vermedi" cümlesi gizli, yeni cümle yok,
     tek birincil "Planları gör" (/fiyatlar) eylem satırının başında; iki kez çağrılınca çoğalmaz; kod korunur */
  for (const [kod, s] of [["plan_required", 402], ["trial_ended", 403], ["limit", 429]]) {
    hataSun(kod, s);
    assert.equal(D.kod.textContent, `Kod: ${s} · ${kod}`);
    assert.ok(!D.kart.classList.contains("ck-durum--hata") && D.kart.classList.contains("ck-durum--kilit"), kod);
    assert.equal(D.kart.getAttribute("role"), "status");
    assert.equal(D.tekrar.hidden, true);
    assert.equal(D.metin.hidden, true);
    assert.equal(D.$(".hata-sinir"), null);
    const pl = D.kart.cocuk.flatMap(x => x.cocuk).filter(x => x.classList.contains("hata-plan"));
    assert.equal(pl.length, 1, kod);
    assert.equal(pl[0].className, "btn btn-ana hata-plan");
    assert.equal(pl[0].getAttribute("href"), "/fiyatlar");
    assert.equal(pl[0].textContent, "Planları gör");
    assert.equal(pl[0].parentNode.cocuk[0], pl[0]);
    assert.equal(D.$(".hata-ag"), null);
  }
  assert.equal(D.kart.cocuk.filter(x => x.classList.contains("ck-durum__metin")).length, 1);
  hataSun("internal", 500);
  assert.ok(D.kart.classList.contains("ck-durum--hata") && !D.kart.classList.contains("ck-durum--kilit"));
  assert.equal(D.kart.getAttribute("role"), "alert");
  assert.equal(D.tekrar.hidden, false);
  assert.equal(D.metin.hidden, false);
  assert.equal(D.$(".hata-plan"), null);
  /* EN */
  const en = calistir("en", null); en.hataSun("plan_required", 402);
  assert.equal(en.D.kod.textContent, "Code: 402 · plan_required");
  assert.equal(en.D.$(".hata-plan").getAttribute("href"), "/en/pricing");
  assert.equal(en.D.$(".hata-plan").textContent, "See plans");
});

test("smc-hesap.js bağlantıları: istek son başarısız yanıtı tutar, çağıranlar HTTP durumunu verir, chatbot için bölüm izlenir, odak kart başlığında", () => {
  assert.ok(HESAP.includes(".then(function(j){if(z)clearTimeout(z);if(!(j._s>=200&&j._s<300))SON_HATA={s:j._s,e:typeof j.error==='string'?j.error:''};return j});"));
  assert.ok(HESAP.includes("return {d:'hata',kod:j.error||String(j._s),s:j._s};"));
  /* hsux3: açık sayfalar (acikBasla) 'hata'da formu bırakır, tam sayfa hata ekranı yalnız korumaliBasla'da */
  /* kaux3: hata dalı ağ/zaman aşımında online toparlanmasını (AG_DENE) işaretler ve hesap menüsünü açar (menuAc); ekran aynı hataGoster */
  assert.equal(HESAP.split("if(r.d==='hata'){TEKRAR=dene;if(r.kod==='network'||r.kod==='timeout')AG_DENE=dene;hataGoster(r.kod,0,r.s);menuAc();return}").length - 1, 1);
  /* gbux1: Genel bakış taslak 5xx/ağ hatası artık kart içi (gbKartHata); tam sayfa yalnız sınır kodunda hataGoster(j.error,o,j._s)
     (açılışta o=0; kart içi Yeniden dene'den gelirse o=1, odak yeni ekranın başlığına) */
  /* igux2: İçerik geçmişi de taslak 5xx/ağ hatasında kart içi uyarıya geçti (listeHata); tam sayfa yalnız tamSayfa'daki sınır kodu yolu */
  assert.equal(HESAP.split("hataGoster(j.error||String(j._s),0,j._s)").length - 1, 1);
  assert.ok(HESAP.includes("if(SINIR_KOD.test(j.error||'')){gcAcik=true;hataGoster(j.error,o,j._s);return true}"));
  assert.ok(HESAP.includes("if(SINIR_KOD.test(j.error||'')){hataGoster(j.error,o,j._s);return}"));
  assert.doesNotMatch(HESAP, /hataGoster\(j\.error\|\|String\(j\._s\)\)/);
  assert.ok(HESAP.includes("function hataGoster(kod,odak,s){hataSun(kod,s);ekran('hata',odak)}"));
  /* yalnız ck-durum kartlı yakında/hata bölümlerinin hidden özniteliği; görünür olunca sayfa başlığı h1, kod satırı biçimli */
  assert.ok(HESAP.includes(`function durumIzle(){if(!window.MutationObserver)return;$$('[data-ekran="yakinda"],[data-ekran="hata"]').forEach(function(s){if(!$('.ck-durum',s))return;`));
  assert.ok(HESAP.includes("new MutationObserver(function(){if(s.hidden)return;durumH1(s);var hk=$('#hata-kod',s),m=hk&&/^(?:Kod|Code):\\s*(\\S+)$/.exec(hk.textContent.trim());if(m)hataSun(m[1])}).observe(s,{attributes:true,attributeFilter:['hidden']})"));
  assert.ok(HESAP.includes("dilKur();dlgKur();formOrtak();hataTekrarKur();durumIzle();"));
  /* durumH1: ck-durum bölümünde sayfa başlığı (.ekran-bas>h2) h1 olur; eski bölümlerde aria-labelledby başlığı (kapalı) */
  assert.ok(HESAP.includes("if($('h1',s))return;var id=s.getAttribute('aria-labelledby'),h=$('.ekran-bas>h2',s)||(id&&d.getElementById(id));"));
  assert.ok(HESAP.includes(`if(odak){var h=s&&($('.ck-durum__baslik[tabindex="-1"]',s)||$('h1',s)||$('h2[tabindex="-1"]',s));if(h)h.focus({focusVisible:false})}`));
  /* Yeniden dene: TEKRAR (yokla yeniden) ya da sayfa yenileme — ağ yeniden çağrılır */
  assert.ok(HESAP.includes("var bitir=mesgul(b,'Deneniyor…');if(TEKRAR){var f=TEKRAR;TEKRAR=null;f(bitir);return}location.reload()"));
  /* EN sözlük: sınır kipi var olan "Planları gör"ü kullanır, yeni cümle yok; kit yetki tonu (--izin) kullanılmaz */
  assert.ok(HESAP.includes('"Planları gör":"See plans",'));
  assert.doesNotMatch(HESAP, /hesap sınırı; yeniden denemek|ck-durum--izin|hata-sinir/);
});

test("değişmeyenler: chatbot.js hata yolu aynı biçimde yazar (izleyicinin çözdüğü kalıp), chatbot.js/css ?v aynı", () => {
  const JS = oku("assets/chatbot.js");
  assert.ok(JS.includes("function hataEkrani(kod){var k=d.getElementById('hata-kod');if(k)k.textContent=f(T('Kod: {k}','Code: {k}'),{k:kod||'network'});ekranGoster('hata')}"));
  for (const p of ["chatbot.html", "en/chatbot.html"]) {
    const h = oku(p);
    assert.ok(h.includes('/assets/chatbot.js?v=f63"') && h.includes('/assets/chatbot.css?v=f50"'), p);
    assert.ok(h.includes('/assets/smc-hesap.js?v=f116" defer'), p);
  }
});
