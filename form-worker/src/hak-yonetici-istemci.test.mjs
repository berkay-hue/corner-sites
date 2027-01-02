// node --test src/hak-yonetici-istemci.test.mjs — 23.12 yönetici (sınırsız) + ek hak istemci göstergeleri (TR + EN):
// hak-cip.js hap/balon/form altı (küçük sahte DOM'da çalıştırılır), aivideo-viral.js sinirsizMi, smc-admin.js hücre metinleri ve
// "Hak ekle" diyaloğu, rakip-radar.js limAl, cms.js / smc-hesap.js / studyo-kabuk.js / aivideo.js / ust-hesap.js / studyo-kurgu-ses.js
// metin denetimi, ?v ve /auth/me yonetici alanı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = p => readFileSync(new URL(p, S), "utf8");

/* ---- küçük sahte DOM (yalnız hak-cip.js'in kullandığı yüzey) ---- */
function ogeYap(id) {
  const o = {
    id, hidden: false, children: [], attrs: {}, _text: "", parentNode: null, className: "",
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle(c, on) { if (on ?? !this._s.has(c)) this._s.add(c); else this._s.delete(c); } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener() {}, contains(x) { return x === this; }, querySelector() { return null; }, matches() { return false; },
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; }, insertBefore(c) { return this.appendChild(c); },
    get textContent() { return this._text + this.children.map(c => (c.nodeType === 3 ? c.data : c.tagName === "BR" ? "\n" : c.textContent)).join(""); },
    set textContent(v) { this._text = String(v); this.children = []; },
  };
  return o;
}
function hakCip(lang) {
  const ogeler = { "hak-k": ogeYap("hak-k"), hak: ogeYap("hak"), "hak-yazi": ogeYap("hak-yazi"), "hak-balon": ogeYap("hak-balon") };
  const document = {
    documentElement: { lang }, body: {}, activeElement: null,
    getElementById: id => ogeler[id] || null,
    querySelector: s => (s.includes("studyo-kabuk.js") ? {} : null),
    querySelectorAll: () => [],
    createElement: t => Object.assign(ogeYap(), { tagName: t.toUpperCase() }),
    createTextNode: data => ({ nodeType: 3, data }),
    addEventListener() {}, dispatchEvent() {},
  };
  const window = { document, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } } };
  const ctx = { window, document, location: { hostname: "app.socialmediacorner.co", hash: "" }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: () => null }, setTimeout, Date, Math, JSON, CustomEvent: window.CustomEvent, Intl };
  vm.runInNewContext(oku("assets/hak-cip.js"), ctx);
  return { H: window.smcHak, o: ogeler };
}
const AY = (lb, vg) => ({ linkedin_blog: lb, video_gorsel: vg });

test("hak-cip.js: yönetici (unlimited+yonetici, limit null) → hap 'Sınırsız · yönetici' / 'Unlimited · admin', balon genel kapasite notu, 1e6 sayısı yazılmaz", () => {
  for (const [lang, hap, not, satir] of [["tr", "Sınırsız · yönetici", "genel günlük kapasite yine geçerli", "Video+Görsel: Sınırsız · yönetici"],
    ["en", "Unlimited · admin", "shared daily capacity still applies", "Video+Visual: Unlimited · admin"]]) {
    const { H, o } = hakCip(lang);
    H.yaz({ left: 1e6, cap: 1e6, plan: "enterprise", yonetici: true, tur: "video_gorsel",
      ay: AY({ used: 4, limit: null, ek: 0, sinirsiz: true }, { used: 338, limit: null, ek: 0, sinirsiz: true }),
      ses: { limit: null, used: 0, ek: 0, kalan: 1e6, sinirsiz: true } });
    assert.ok(o["hak-yazi"].textContent.startsWith(hap), o["hak-yazi"].textContent);
    const b = o["hak-balon"].textContent;
    assert.ok(b.includes(not), b);
    assert.ok(b.includes(satir), b);
    assert.ok(!/1000000|1e6|338\/|\/100/.test(o["hak-yazi"].textContent + b), b);
    assert.equal(o.hak.getAttribute("data-hak"), "2");
  }
});

test("hak-cip.js: yönetici + genel tavan dolu (sc global) → yine 'Bugünlük kapalı' (genel tavan istemcide de görünür)", () => {
  const { H, o } = hakCip("tr");
  H.yaz({ left: 0, cap: 1e6, plan: "enterprise", yonetici: true, sc: "global", dv: { global: { b: "Bugünlük kapasite doldu." } }, tur: "linkedin_blog", ay: AY({ used: 1, limit: null, sinirsiz: true }) });
  assert.equal(o["hak-yazi"].textContent, "Bugünlük kapalı");
});

test("hak-cip.js: ek hak → 'Bu ay 0/12 · +5 ek' (EN '0/12 left · +5 extra'), hak kalanı plan + ek, bitti/Planları gör yok", () => {
  for (const [lang, hap, sat] of [["tr", "Bu ay 0/12 · +5 ek", "Video+Görsel: 0/12 kaldı · +5 ek"], ["en", "0/12 left · +5 extra", "Video+Visual: 0/12 left · +5 extra"]]) {
    const { H, o } = hakCip(lang);
    H.yaz({ left: 5, cap: 1000, plan: "pro", tur: "video_gorsel", ay: AY({ used: 3, limit: 40 }, { used: 12, limit: 12, ek: 5 }) });
    assert.ok(o["hak-yazi"].textContent.startsWith(hap), o["hak-yazi"].textContent);
    assert.ok(o["hak-balon"].textContent.includes(sat), o["hak-balon"].textContent);
    assert.equal(o.hak.getAttribute("data-hak"), "2");
  }
  // ek yokken metin eskisiyle aynı
  const { H, o } = hakCip("tr");
  H.yaz({ left: 9, cap: 1000, plan: "pro", tur: "video_gorsel", ay: AY({ used: 3, limit: 40 }, { used: 3, limit: 12 }) });
  assert.ok(o["hak-yazi"].textContent.startsWith("Bu ay 9/12 kaldı"), o["hak-yazi"].textContent);
});

test("hak-cip.js durumAl: yönetici yalnız unlimited ve yonetici birlikte true iken; left 1e6 korunur (month limit null daraltmaz)", () => {
  const src = oku("assets/hak-cip.js");
  assert.ok(src.includes("yonetici:r.yonetici===true&&r.unlimited===true"));
  assert.ok(src.includes("if(a.sinirsiz===true&&a.limit==null)return {kalan:1e6,pk:1e6,ek:0,limit:null,ad:AD[tur],kisa:KISA[tur],yon:true};"));
  assert.ok(!src.includes("generate.js yönetimi muaf tutmaz"), "eski yorum güncellendi");
});

test("aivideo-viral.js sinirsizMi: yalnız kilitsiz + sinirsiz; yöneticide paket kartı ve 'Hak al' yok; kilitli (demo) kural aynı", () => {
  const AV = createRequire(import.meta.url)("../../sites/app.socialmediacorner.co/assets/aivideo-viral.js");
  const q = v => ({ plan: "enterprise", aivideo_kredi: { viral: v } });
  assert.equal(AV.sinirsizMi(q({ dahil_kalan: 0, paket_kalan: 0, sinirsiz: true })), true);
  assert.equal(AV.sinirsizMi(q({ dahil_kalan: 0, paket_kalan: 0, sinirsiz: true, kilitli: true })), false);
  assert.equal(AV.sinirsizMi(q({ dahil_kalan: 0, paket_kalan: 0 })), false);
  assert.equal(AV.gosterilsinMi(q({ dahil_kalan: 0, paket_kalan: 0, sinirsiz: true })), false, "yöneticiye satın alma kartı yok");
  assert.equal(AV.gosterilsinMi(q({ dahil_kalan: 0, paket_kalan: 0 })), true, "yönetici olmayan aynen");
  const src = oku("assets/aivideo-viral.js");
  assert.ok(src.includes("'Viral: Unlimited · admin' : 'Viral: Sınırsız · yönetici'"));
});

/* ---- smc-admin.js: hücre metni (işlevler dosyadan çıkarılıp çalıştırılır) ---- */
const ADM = oku("assets/smc-admin.js");
function admFn() {
  const al = ad => { const i = ADM.indexOf(`function ${ad}(`); assert.ok(i >= 0, ad); let d = 0, j = ADM.indexOf("{", i); for (; j < ADM.length; j++) { if (ADM[j] === "{") d++; else if (ADM[j] === "}" && !--d) break; } return ADM.slice(i, j + 1); };
  return new Function(["sayi", "kota", "ekSay", "kotaU", "sesMetin"].map(al).join("\n") + "\nreturn {kotaU, sesMetin};")();
}

test("smc-admin.js: hücre '338/100 · +5 ek', ek 0'da eski metin, yönetici satırı 'Sınırsız · yönetici · bu ay N', demo 'bu ay' eki kalır", () => {
  const { kotaU, sesMetin } = admFn();
  const u = { plan: "enterprise", limits: { video_gorsel: 100, linkedin_blog: 100 }, month: { video_gorsel: 338, linkedin_blog: 2 }, ek: { video_gorsel: 5, linkedin_blog: 0 } };
  assert.equal(kotaU(u, "video_gorsel"), "338 / 100 · +5 ek");
  assert.equal(kotaU(u, "linkedin_blog"), "2 / 100");
  assert.equal(kotaU({ ...u, ek: undefined }, "video_gorsel"), "338 / 100");
  assert.equal(kotaU({ ...u, yonetici: true }, "video_gorsel"), "Sınırsız · yönetici · bu ay 338");
  assert.equal(kotaU({ ...u, plan: "demo", limits: { video_gorsel: 1 }, month: { video_gorsel: 1 }, ek: { video_gorsel: 2 } }, "video_gorsel"), "1 / 1 · +2 ek · bu ay");
  assert.equal(sesMetin({ yonetici: true, ses: { used_month: 3, extra: 0, limit_month: 6 } }), "Sınırsız · yönetici");
  assert.equal(sesMetin({ ses: { used_month: 2, extra: 6, limit_month: 6 } }), "2/6 · +6 ek");
});

test("smc-admin.js 'Hak ekle': düğme sözleşmesi, uçlar, doğrulama 1..1000, iki basışlı sıfırlama, imza ek/yonetici içerir, yalnız textContent", () => {
  assert.ok(ADM.includes("var b=el('button','btn btn-cizgi btn-kucuk','Hak ekle');"));
  assert.ok(ADM.includes("b.setAttribute('data-hak-ac',String(u.id));b.setAttribute('data-hak-tur',tur);"));
  assert.ok(ADM.includes("'Hak ekle: '+u.email+' — '+TUR_AD[tur]"));
  assert.ok(ADM.includes("var k=TUR_K[tur],m=kotaU(u,k);if(u.yonetici)return m;"), "yönetici satırında düğme yok");
  assert.ok(ADM.includes("istek('/app/admin/'+encodeURIComponent(id)+'/hak-ek','POST',{tur:tur,n:n})"));
  assert.ok(ADM.includes("istek('/app/admin/'+encodeURIComponent(id)+'/hak-ek-sifirla','POST',{tur:tur})"));
  assert.ok(ADM.includes("Number.isInteger(n)&&n>=1&&n<=1000?n:null"));
  assert.ok(ADM.includes("bad_n:'1 ile 1000 arasında tam sayı gir"));
  assert.ok(ADM.includes("bad_tur:'Geçersiz hak türü.'"));
  assert.ok(ADM.includes("hSif.textContent='Emin misin?'"));
  assert.ok(/function imza\(u\)\{return JSON\.stringify\(\[[^\]]*u\.yonetici[^\]]*u\.month,u\.ek,/.test(ADM));
  assert.ok(ADM.includes("j.hak_log||j.ses_log||[]"), "özet: hak_log, eski sunucuda ses_log");
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty|removeProperty)/.test(ADM), "HTML dizgisi / satır içi stil yok");
});

test("admin.html #dlg-hak: kit dialog, ck-seg radyo grubu, 16 px kutu (min 1 max 1000, hata describedby), hızlı +10/+50/+100, aria-live not, role=alert hata, btn-ana birincil, çizgi sıfırla, deneme bitti uyarısı; 'Ek haklar' bölümü", () => {
  const h = oku("hesap/admin.html");
  const i = h.indexOf('<dialog class="ck-modal ck-diyalog adm-dlg" id="dlg-hak" aria-labelledby="hak-baslik">'), j = h.indexOf("</dialog>", i);
  assert.ok(i > 0 && j > i);
  const D = h.slice(i, j);
  assert.ok(D.includes('<div class="ck-seg ck-seg--tam ad-hak-tur" role="radiogroup" aria-labelledby="hak-tur-etiket" id="hak-tur">'));
  assert.ok(D.includes('<button type="button" role="radio" aria-checked="true" data-deger="vg">Kısa video ve görsel</button>'));
  assert.ok(D.includes('<button type="button" role="radio" aria-checked="false" data-deger="lb">LinkedIn ve blog</button>'));
  assert.ok(D.includes('<input class="kutu" id="hak-n" type="number" inputmode="numeric" min="1" max="1000" step="1" value="10" aria-describedby="hak-not hak-hata">'));
  for (const n of [10, 50, 100]) assert.ok(D.includes(`data-hak-n="${n}">+${n}</button>`));
  assert.ok(D.includes('<p class="ince" id="hak-not" aria-live="polite"></p>'));
  assert.ok(D.includes('<p class="ad-hata" id="hak-hata" role="alert"></p>'));
  assert.ok(D.includes('<button type="submit" class="btn btn-ana" data-birincil>Hak ekle</button>'));
  // inceleme UX #8: sıfırlama dolu kırmızı değil (çizgi, tehlike rengi yalnız metinde)
  assert.ok(D.includes('<button type="button" class="btn btn-cizgi btn-kucuk ad-hak-sifir-btn" id="hak-sifir">Ek bakiyeyi sıfırla</button>'));
  assert.ok(!D.includes("btn-tehlike"));
  // inceleme UX #3: deneme bitmiş demo için uyarı + Planı değiştir (kit ck-uyari, role=status)
  assert.ok(D.includes('<div class="ck-uyari ck-uyari--uyari" id="hak-deneme" role="status" hidden>'));
  assert.ok(D.includes('Ek hak, plan değişene kadar kullanılamaz. Önce planı değiştir.'));
  assert.ok(D.includes('<button type="button" class="btn btn-cizgi btn-kucuk" id="hak-plan">Planı değiştir</button>'));
  assert.ok(!/style=/.test(D));
  assert.ok(h.includes('<div class="ad-bolum ad-bolum-tam"><h2>Ek haklar</h2><div id="ad-seslog"></div></div>'));
  assert.ok(!h.includes("Ek seslendirme hakları</h2>"));
  const css = oku("assets/smc-admin.css");
  assert.ok(css.includes(".adm-dlg .ad-hak-tur>[role=\"radio\"]{min-height:var(--hedef,var(--dokunma));"), "radyo 44 px");
  // inceleme UX #2: hak hücreleri 160 px (1280'de "Hak ekle" görünür); kart görünümü yine 0
  assert.ok(css.includes(".ad-hucre.ad-hucre-hak{min-width:var(--s-px160)}"));
  assert.ok(css.includes(".ad-tablo.ck-tablo--kart .ad-hucre{min-width:0}"));
  assert.ok(css.includes(".adm-dlg .ad-hak-sifir-btn{color:var(--danger)}"));
});

test("rakip-radar.js limAl: max null + sinirsiz → 1e6 (dolu sayılmaz) ve sayaç 'Sınırsız · yönetici' / 'Unlimited · admin'", () => {
  const R = oku("assets/rakip-radar.js");
  const i = R.indexOf("function limAl("), j = R.indexOf("\n", i);
  const limAl = new Function(R.slice(i, j) + "\nreturn limAl;")();
  assert.deepEqual(limAl({ limits: { max: null, used: 7, plan: "enterprise", sinirsiz: true } }), { max: 1e6, used: 7, plan: "enterprise", sinirsiz: true });
  assert.deepEqual(limAl({ limits: { max: 5, used: 1 } }), { max: 5, used: 1 });
  assert.ok(R.includes("L(u+' firma takipte · Sınırsız · yönetici',(u===1?'1 company tracked':u+' companies tracked')+' · Unlimited · admin')"));
  assert.ok(R.includes("sinirsiz:x.sinirsiz===true}"));
});

test("cms.js / smc-hesap.js / studyo-kabuk.js / aivideo.js / ust-hesap.js / studyo-kurgu-ses.js: yönetici ve ek hak metinleri (TR + EN)", () => {
  const C = oku("assets/cms.js");
  assert.ok(C.includes("limits:{sites:lim.sinirsiz===true?1e6:+lim.sites||0"));
  assert.ok(C.includes("kilit:lim.sinirsiz!==true&&("));
  // inceleme UX #1: ek iki kez sayılmaz (lb_used toplam üretim, lb_ek kalan bakiye) → kalan = max(0, limit − used) + ek
  assert.ok(C.includes("quota:{lb_used:+kota.lb_used||0,lb_limit:kota.sinirsiz===true?0:+kota.lb_limit||0,lb_ek:+kota.lb_ek>0?+kota.lb_ek:0,sinirsiz:kota.sinirsiz===true}"));
  assert.ok(C.includes("if(q.lb_limit>0&&lbKalan(q)===0){"));
  assert.ok(C.includes("L('Sınırsız · yönetici','Unlimited · admin')"));
  const H = oku("assets/smc-hesap.js");
  assert.ok(H.includes('"Sınırsız · yönetici":"Unlimited · admin"'));
  assert.ok(H.includes("var yon=ay.limit==null&&ay.sinirsiz===true;"));
  assert.ok(H.includes("if(ekA)ust.appendChild(el('span','ince',t('+{e} ek hak',{e:sayi(ekA)})))")); // hsux11: sayı sayi() ile biçimlenir
  const K = oku("assets/studyo-kabuk.js");
  assert.ok(K.includes("D.yonetici=r.yonetici===true&&r.unlimited===true"));
  assert.ok(K.includes("return {kalan:Math.max(0,a.limit-a.used)+ek,limit:a.limit,ek:ek}"));
  assert.ok(K.includes("T('Yönetici hesabı: kullanıcı sınırı yok.','Admin account: no per-user limit.')"));
  const A = oku("assets/aivideo.js");
  assert.ok(A.includes("KALAN={ay:ay,gun:gun,yon:k.sinirsiz===true||!!(KALAN&&KALAN.yon)}"), "inceleme UX #4: yon üretim yanıtından sonra da kalır");
  assert.ok(A.includes("if(KALAN&&KALAN.yon)return '';"), "yöneticide kredi sayısı yazılmaz");
  assert.ok(A.includes("KALAN.yon?T(' · Sınırsız · yönetici',' · Unlimited · admin')"));
  assert.ok(oku("assets/ust-hesap.js").includes("if(u.yonetici===true)m+=' · '+T('Sınırsız · yönetici','Unlimited · admin');"));
  assert.ok(oku("assets/studyo-kurgu-ses.js").includes("T('Seslendirme: Sınırsız · yönetici','Voiceover: Unlimited · admin')"));
});

test("?v: değişen istemci dosyaları tüm sayfalarda yeni sürümde, eski sürüm hiçbir HTML'de yok (TR + EN)", () => {
  const V = { "hak-cip.js": ["f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27"], "studyo-kabuk.js": ["f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34"], "smc-hesap.js": ["f122", "f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", "f112", "f111", "f110", "f109", "f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f98", "f97", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55"], "aivideo.js": ["f105", "f104", "f103", "f102", "f101", "f98", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85"], "aivideo-viral.js": ["f18", "f17", "f16", "f15", "f14", "f13", "f12", "f11"],
    "cms.js": ["f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26", "f25", "f24", "f23", "f22"], "rakip-radar.js": ["f28", "f27", "f26", "f25", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17", "f16", "f15", "f14", "f13", "f12", "f11", "f10", "f9", "f8", "f7", "f6"], "studyo-kurgu-ses.js": ["f21", "f20", "f19", "f18", "f17", "f16", "f15", "f14", "f13", "f12", "f11", "f10", "f9", "f8", "f7", "f6", "f5", "f4"], "ust-hesap.js": ["f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26"], "smc-admin.js": ["a49", "a48", "a47", "a46"], "smc-admin.css": ["f23", "f22"],
    "aivideo-seslendir.js": ["f8", "f7", "f6", "f5"], "editor.js": ["f48", "f47", "f46", "f45", "f44", "f43"], "aivideo-vp-kapi.js": ["p110", "p109", "p108", "p107", "p106", "p105", "p104", "p103", "p102", "p101", "p100", "p99", "p98", "p97", "p96", "p95", "p94", "p93", "p92", "p91", "p90", "p89", "p88", "p87", "p86", "p85", "p84", "p83", "p82", "p81", "p80", "p79", "p78", "p77", "p76", "p75", "p74", "p73", "p72", "p71", "p70", "p69", "p68", "p67", "p66", "p65", "p64", "p63", "p62", "p61", "p60", "p59", "p58", "p57", "p56", "p55", "p54", "p53", "p52", "p51", "p50", "p49", "p48", "p47", "p46", "p45", "p44", "p43", "p42", "p41", "p40", "p39", "p38", "p37", "p36", "p35"] };
  const html = [];
  const gez = d => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [yeni, eski]] of Object.entries(V)) {
      const re = v => new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=${v}"`, "g");
      assert.equal((h.match(re(eski)) || []).length, 0, `${p}: ${f}?v=${eski}`);
      say[f] = (say[f] || 0) + (h.match(re(yeni)) || []).length;
      assert.equal((h.match(new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=`, "g")) || []).length, (h.match(re(yeni)) || []).length, `${p}: ${f} tek sürüm`);
    }
  }
  for (const f of Object.keys(V)) assert.ok(say[f] > 0, f);
  assert.ok(say["hak-cip.js"] >= 40 && say["ust-hesap.js"] >= 40, JSON.stringify(say));
});

// ---- 23.12 inceleme UX #1: cms.js aylık blog kalanı (davranış) ----
test("cms.js lbKalan + yerel sayım: Pro 40/40 + 6 ek → 3 ekten yazı sonrası kalan 3 (uyarı yok), 6 sonrası 0 (uyarı); yönetici null", () => {
  const C = oku("assets/cms.js");
  const i = C.indexOf("function lbKalan("), j = C.indexOf("\n", i);
  const lbKalan = new Function(C.slice(i, j) + "\nreturn lbKalan;")();
  // run sonrası yerel artış (cms.js ile aynı ifade)
  const k = C.indexOf("{var q0=veri.quota;"), m = C.indexOf("q0.lb_used+=1}", k) + "q0.lb_used+=1}".length;
  const artir = new Function("veri", C.slice(k, m));
  const veri = { quota: { lb_used: 40, lb_limit: 40, lb_ek: 6, sinirsiz: false } };
  assert.equal(lbKalan(veri.quota), 6);
  for (let n = 1; n <= 3; n++) artir(veri);
  assert.deepEqual([veri.quota.lb_used, veri.quota.lb_ek, lbKalan(veri.quota)], [43, 3, 3], "ek hak kalmışken uyarı yok");
  for (let n = 1; n <= 3; n++) artir(veri);
  assert.equal(lbKalan(veri.quota), 0, "ek de bitti → uyarı");
  const p = { quota: { lb_used: 10, lb_limit: 40, lb_ek: 2, sinirsiz: false } };
  artir(p);
  assert.deepEqual([p.quota.lb_used, p.quota.lb_ek, lbKalan(p.quota)], [11, 2, 31], "plan hakkı varken ek düşmez");
  assert.equal(lbKalan({ lb_used: 5, lb_limit: 0, lb_ek: 0, sinirsiz: true }), null);
});

// ---- 23.12 inceleme UX #5/#6/#7/#11 ----
test("hak-cip.js demo + ek: deneme dili ('Deneme: 1/4 · +3 ek'), bitiş tarihi kalır; demo dışı ek metni aynen", () => {
  for (const [lang, ust, deneme] of [["tr", "Deneme: 1/4 · +3 ek", "deneme"], ["en", "Trial: 1/4 left · +3 extra", "trial"]]) {
    const { H, o } = hakCip(lang);
    H.yaz({ left: 4, cap: 40, plan: "demo", tur: "linkedin_blog", ay: AY({ used: 3, limit: 4, ek: 3 }, { used: 0, limit: 1 }), dSon: "2026-12-30T00:00:00Z" });
    assert.ok(o["hak-yazi"].textContent.startsWith(ust), o["hak-yazi"].textContent);
    assert.match(o["hak-balon"].textContent, /2026|30/, "bitiş tarihi");
    assert.match(o["hak-balon"].textContent.toLocaleLowerCase(lang), new RegExp(deneme));
    assert.ok(!/ay dönümünde silinmez|don’t expire at month end/.test(o["hak-balon"].textContent), "demo'da aylık ek metni yok");
  }
});

test("Viral Pro / seslendirme / editör: yönetici göstergeleri 'Sınırsız · yönetici' (TR + EN), hak onayı sorulmaz; admin satırında Seslendirme düğmesi yok; demo 'bu ay' sayacı ezilmez", () => {
  const P = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(P.includes("notSinirsiz: 'Günlük Pro video sınırın yok (Sınırsız · yönetici).'") && P.includes("notSinirsiz: 'You have no daily Pro video limit (Unlimited · admin).'"));
  assert.ok(P.includes("B.sinirsiz === true ? mal + ' ' + M.notSinirsiz") && P.includes("B.sinirsiz === true ? h + ' ' + M.maliyetSinirsiz"));
  assert.ok(oku("assets/aivideo-vp-kapi.js").includes("VA = 'p83'"), "Pro arayüz ?v yükleyicide arttı");
  const SL = oku("assets/aivideo-seslendir.js");
  assert.ok(SL.includes("function yonMu(s) { return !!s && s.limit == null && s.sinirsiz === true; }"));
  assert.ok(SL.includes("T('Seslendirme: Sınırsız · yönetici', 'Voiceover: Unlimited · admin')"));
  assert.ok(SL.includes("if (!oturumAcik(M) && yonMu(hakBilgi())) onayli = true;"));
  const KS = oku("assets/studyo-kurgu-ses.js");
  assert.ok(KS.includes("yon?(ctx.st.ses.yeniden?T('Yeniden seslendir','Voice again'):T('Seslendir','Voice it'))"));
  const E = oku("assets/editor.js");
  assert.ok(E.includes("ai_kredi_yon:'AI Video kredisi: Sınırsız · yönetici'") && E.includes("ai_kredi_yon:'AI Video credits: Unlimited · admin'"));
  assert.ok(ADM.includes("{b:'Seslendirme',s:'ad-sayi',v:function(u){if(u.yonetici)return sesMetin(u);"));
  assert.ok(ADM.includes("if(u.plan!=='demo')u.month[TUR_K[t]]=Number(x.used)||0"));
  assert.ok(ADM.includes("TUR_AD={vg:'Kısa video ve görsel',lb:'LinkedIn ve blog'}") && ADM.includes("{b:'Kısa video ve görsel (ay)'"));
  assert.ok(ADM.includes("hn.setAttribute('aria-invalid','true');hh.textContent=HAK_HATA.bad_n"));
  assert.ok(ADM.includes("hakNotZ=setTimeout(yaz,400)"), "canlı not tuş başına değil");
});
