// node --test src/smc-terim1.test.mjs — terim1: araç sayfaları metin eşliği (kaux7 kalanı). Ağ yok.
// hsux terim sözlüğü: "Hesap sayfası" kalkar, yerine ray adı Ayarlar. kaux7 kabukta yaptı; bu iş kabuk dışı 13 dosyada.
// Her geçişin bağlantısı /hesap/ayarlar (EN /en/hesap/settings) sayfasına gidiyor; Bağlantılar ya da Planlar'a giden geçiş yoktu.
// 1) Görünen dizelerde "Hesap sayfa" / "Account page" 0; kalan tek geçiş gerekçeli istisna listesinde (tarihçe yorumu).
// 2) Doğrulama cümlesi kabuktaki DOGRULA_SOZ ile birebir (TR + EN eş); Viral Pro kısa sürümü aynı yer adıyla.
// 3) Bağlantı metni var olan UH/J dizesi "Ayarlar sayfasına git" / "Go to Settings" (satır içi bağlantı da; inceleme nit 2: doğrulama cümlesinin
//    hemen ardından "…from Settings. Settings" tekrarı okunmasın);
//    hedef her yerde Ayarlar; düğme sınıfı ve birincil bayrağı aynı.
// 4) Değişmeyenler: hak/ödeme/yasal dizelerin özeti tabanla (origin/main b8462340) aynı; yorumlarda da eski ad yok (tarihçe hariç).
// 5) ?v: değişen 12 JS'nin sürümü onu yükleyen tüm HTML'lerde (TR + EN) ya da yükleyici sabitinde; eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const A = (f) => oku("assets/" + f);

const DOSYALAR = ["aivideo-brif.js", "aivideo-pro-arayuz.js", "aivideo-pro-surucu.js", "aivideo-vp-kapi.js", "chatbot.js", "cms.js", "seo-analiz.js",
  "smc-app.js", "studyo-blog-yayin.js", "studyo-kurgu-ses.js", "studyo-kurgu-yayin.js", "studyo-kurgu.js", "studyo-linkedin-yayin.js"];
const ESKI = /Hesap sayfa|Account page/g;
const YENI_TR = "Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.";
const YENI_EN = "Please verify your email first. You can resend the verification email from Settings.";
const AYAR = "EN?'/en/hesap/settings':'/hesap/ayarlar'";

/* Dokunulmayan geçişler (gerekçeli). Görünen dize değil; tarihçe satırı o günkü sürümü anlatır, değiştirilmez. */
const ISTISNA = [
  { dosya: "aivideo-vp-kapi.js", satir: "vpux24 (p38→p39): VA p30→p31 (hata/sınır: koda göre başlık, çare eylemleri — Süren videoya dön, Hesap sayfasına git, İstemi düzenle;",
    neden: "yorum, ?v tarihçesi (vpux24'te yazılan eylem adı); görünen dize değil" },
];

/* yorumları atar, dizgileri korur (yalnız görünen dize sayımı için) */
function yorumsuz(s) {
  let o = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "/" && s[i + 1] === "/") { const e = s.indexOf("\n", i); if (e < 0) break; i = e - 1; continue; }
    if (c === "/" && s[i + 1] === "*") { const e = s.indexOf("*/", i + 2); if (e < 0) break; i = e + 1; o += " "; continue; }
    if (c === '"' || c === "'" || c === "`") { let j = i + 1; for (; j < s.length && s[j] !== c; j++) if (s[j] === "\\") j++; o += s.slice(i, j + 1); i = j; continue; }
    o += c;
  }
  return o;
}

/* ---------- 1) görünen dizelerde eski ad yok ---------- */
test("1a) 13 dosyada görünen dizelerde 'Hesap sayfa' / 'Account page' 0", () => {
  for (const f of DOSYALAR) assert.equal((yorumsuz(A(f)).match(ESKI) || []).length, 0, f);
});

test("1b) site genelinde (assets JS + HTML) eski ad yalnız istisna listesinde; her istisnanın gerekçesi var", () => {
  const bul = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|\.)/.test(a)) gez(p + "/"); } else if (/\.(js|html)$/.test(a)) {
    oku(p).split("\n").forEach((l) => { if (/Hesap sayfa|Account page/.test(l)) bul.push([p.replace(/^assets\//, ""), l.trim()]); }); } } };
  gez("");
  assert.equal(bul.length, ISTISNA.length, JSON.stringify(bul));
  for (const x of ISTISNA) {
    assert.ok(x.neden && x.neden.length > 10, x.dosya);
    assert.ok(bul.some(([d, l]) => d === x.dosya && l.includes(x.satir)), x.dosya);
    assert.ok(!yorumsuz(A(x.dosya)).includes(x.satir), x.dosya + ": istisna görünen dize olmamalı");
  }
});

/* ---------- 2) doğrulama cümlesi ---------- */
test("2) doğrulama cümlesi kabuktaki DOGRULA_SOZ ile birebir, TR + EN eş", () => {
  assert.ok(A("studyo-kabuk.js").includes(`var DOGRULA_SOZ=T('${YENI_TR}','${YENI_EN}');`), "kabuk kaynağı");
  for (const f of ["seo-analiz.js", "studyo-blog-yayin.js", "studyo-kurgu.js", "studyo-linkedin-yayin.js"]) assert.equal(A(f).split(`var DOGRULA=T('${YENI_TR}','${YENI_EN}');`).length - 1, 1, f);
  assert.ok(A("chatbot.js").includes(`  var DOGRULA=T('${YENI_TR}','${YENI_EN}');`), "chatbot.js");
  assert.ok(A("studyo-kurgu-yayin.js").includes(`DOGRULA:t('${YENI_TR}','${YENI_EN}'),`), "studyo-kurgu-yayin.js");
  assert.ok(A("cms.js").includes(`email_unverified:['${YENI_TR}','${YENI_EN}'],`), "cms.js");
  assert.ok(A("aivideo-brif.js").includes(`email_unverified:['${YENI_TR}','${YENI_EN}'],`), "aivideo-brif.js");
  assert.ok(A("smc-app.js").includes(`formNot('${YENI_TR}');return}`), "smc-app.js (yalnız TR, hiçbir HTML yüklemez)");
  /* Viral Pro: başlık koda göre arayüzde, metin yalnız ikinci cümle */
  const P = A("aivideo-pro-surucu.js");
  assert.ok(P.includes("      email_unverified: 'Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.',"));
  assert.ok(P.includes("      email_unverified: 'You can resend the verification email from Settings.',"));
});

/* ---------- 3) bağlantılar: ad ve hedef ---------- */
test("3a) bağlantı adı var olan dize ('Ayarlar sayfasına git' / 'Go to Settings'), hedef Ayarlar", () => {
  const H = (f) => A(f);
  for (const f of ["cms.js", "chatbot.js", "seo-analiz.js", "studyo-blog-yayin.js"]) assert.ok(new RegExp("HESAP=" + AYAR.replace(/[?'/]/g, (m) => "\\" + m)).test(H(f)), f + " HESAP");
  for (const f of ["studyo-kurgu.js", "studyo-linkedin-yayin.js"]) assert.ok(H(f).includes(`function hesapYolu(){return ${AYAR}}`), f + " hesapYolu");
  assert.ok(H("studyo-kurgu-ses.js").includes("hesapYolu=ctx.hesapYolu"), "kurgu-ses hesapYolu kurgudan");
  const BAG = [
    ["cms.js", "var bag=k==='email_unverified'?[L('Ayarlar sayfasına git','Go to Settings'),HESAP]:"],
    ["cms.js", "if(sr0.eylem==='hesap')birincil=el('a',bk,L('Ayarlar sayfasına git','Go to Settings'),bo({href:HESAP,'data-eylem':'hesap'}));"],
    ["chatbot.js", "ikincil:{ad:T('Ayarlar sayfasına git','Go to Settings'),href:HESAP}});"],
    ["seo-analiz.js", "m=DOGRULA;aks.push(['a',T('Ayarlar sayfasına git','Go to Settings'),HESAP,true]);tekrar=false}"],
    ["studyo-blog-yayin.js", "if(kod==='email_unverified')return bag(HESAP,T('Ayarlar sayfasına git','Go to Settings'));"],
    ["studyo-linkedin-yayin.js", "else if(kod==='email_unverified'){h=hesapYolu();m=T('Ayarlar sayfasına git','Go to Settings')}"],
    ["studyo-kurgu-yayin.js", "else if(kod==='email_unverified'){h=c.hesapYolu();m=T('Ayarlar sayfasına git','Go to Settings')}"],
    ["studyo-kurgu.js", "else if(k==='email_unverified'){m=DOGRULA;ek=el('a','st-gorsel-bag',T('Ayarlar sayfasına git','Go to Settings'));ek.href=hesapYolu()}"],
    ["studyo-kurgu-ses.js", "a=el('a',null,hs?T('Ayarlar sayfasına git','Go to Settings'):T('Giriş yap','Sign in'));a.href=hs?hesapYolu():girisYol();"],
    ["aivideo-pro-arayuz.js", "hesabaGit: 'Ayarlar sayfasına git'"],
    ["aivideo-pro-arayuz.js", "hesabaGit: 'Go to Settings'"],
    ["aivideo-pro-arayuz.js", "if (h.kod === 'email_unverified') ey.push({ x: M.hesabaGit, sinif: 'btn-ana', href: EN ? '/en/hesap/settings' : '/hesap/ayarlar', birincil: true });"],
  ];
  for (const [f, s] of BAG) assert.equal(H(f).split(s).length - 1, 1, f + ": " + s.slice(0, 60));
  /* kurgu-yayin hesapYolu kurgu bağlamından (c.hesapYolu) */
  assert.ok(H("studyo-kurgu.js").includes("hesapYolu:hesapYolu") || /hesapYolu\s*:\s*hesapYolu/.test(H("studyo-kurgu.js")), "kurgu ctx hesapYolu");
});

test("3c) inceleme nit 2: çıplak 'Ayarlar sayfası' / 'Settings' bağlantı adı yok (cümleden sonra ad tekrarı okunmaz)", () => {
  for (const f of DOSYALAR) assert.ok(!A(f).includes("T('Ayarlar sayfası','Settings')"), f);
});

test("3b) eski ve sözlük dışı ad yok: 'Hesabına git', 'Account settings', 'Go to your Settings' eklenmedi; kabuk/J dizeleriyle aynı yazım", () => {
  for (const f of DOSYALAR) {
    const s = A(f);
    for (const k of ["Go to your Settings", "Account settings", "Hesap ayarları sayfası", "your Settings page", "Ayarlar’dan yeniden"]) assert.ok(!s.includes(k), f + ": " + k);
  }
  const J = A("smc-hesap.js"), UH = A("ust-hesap.js");
  assert.ok(J.includes('"Ayarlar sayfasına git":"Go to Settings",') && UH.includes("T('Ayarlar sayfasına git','Go to Settings')"), "kaynak dize kabukta");
});

/* ---------- 4) değişmeyenler ---------- */
const HAK_ODEME_YASAL = /hak|kald|plan|ödem|öde|fiyat|abonel|fatura|iade|yasal|gizlilik|koşul|sözleşme|kvkk|çerez|credit|quota|payment|pay |price|pricing|billing|subscri|invoice|refund|legal|privacy|terms|cookie|remaining|left/i;
const metinOzet = (src) => { const out = []; for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g)) { const t = m[0], i = t.slice(1, -1); if (/ |[^\x00-\x7f]/.test(i) && HAK_ODEME_YASAL.test(i)) out.push(t); } return createHash("sha256").update(out.join("\n")).digest("hex").slice(0, 16); };
test("4) hak/ödeme/yasal dizelerin özeti tabanla aynı (13 dosya)", () => {
  // kv2ux8: studyo-kurgu-ses.js özeti yalnız "Yeniden dene" onay penceresinin eklenen 8 dizesiyle yenilendi; tabandaki hak dizelerinin hepsi aynen duruyor
  // li2ux2: studyo-linkedin-yayin.js özeti yalnız yorum satırındaki "Planlandı · <tarih>" örneği değiştiği için yenilendi; hak/ödeme/yasal dize değişmedi
  /* gk2ux1: studyo-kurgu.js özeti yalnız Görsel notunun tekil biçimiyle değişti ("kaldırırsın", "left"/"sınırsız" geçen iki cümle);
     çoğul cümleler ve hak/plan metinleri aynen (studyo-gk2ux1.test.mjs) */
  // li2ux4: studyo-linkedin-yayin.js özeti yalnız yeni medyalı plan sınırı cümlesi ("… gün sonrasına planlanabilir") eklendiği için yenilendi; hak/ödeme/yasal dize değişmedi
  // li2ux4 inceleme: aynı özet yalnız iki yeni kuyruk durumu cümlesi ("Gönderi onay bekliyor / taslak olarak kuyrukta kaldı.") eklendiği için yenilendi; hak/ödeme/yasal dize değişmedi
  // kv2ux5: studyo-kurgu-yayin.js özeti yalnız kuyruk düğmesinin sınıf adı ('btn-cizgi kr-yy-planla' → 'btn-metin kr-yy-planla') değiştiği için yenilendi; hak/ödeme/yasal dize değişmedi
  // kv2ux6: studyo-kurgu.js özeti yalnız iki yeni Vurgula duyurusu ('No room left for the highlight…' ve '… vurgusu kaldırıldı.') eklendiği için yenilendi; tabandaki 36 dize aynen duruyor
  // dalga1d: aivideo-pro-arayuz.js (1 cümle) ve studyo-linkedin-yayin.js ("Medyayı kaldırıp ekle, sonra yeniden dene" iki cümle; süzgeç "kald" yakalar) özetleri yalnız "Yeniden dene" sözü için yenilendi; hak/ödeme/yasal dize değişmedi
  // dalga3f: özet yalnız düğme sözü "Tekrar dene · 1 hak" → "Yeniden dene · 1 hak" (ve aria adı) için yenilendi; hak sayısı ve öteki hak, ödeme, yasal cümleler bayt bayt aynı
  // tas2-chatbot: chatbot.js özeti yalnız beş yeni yerleşim cümlesi ("Son cevaplananlar", boş Gelen başlığı, "Son soruların hepsi cevaplandı.", "Your bot left these to you…", "…preview on the left."; süzgeç "left" ve "plan" parçalarını yakalar) eklendiği için yenilendi; tabandaki dizelerin hepsi aynen duruyor
  /* tas2-otoblog: cms.js özeti yalnız iki YENİ sahne cümlesi ("Yazının metni şu an açılamadı. Gönderim planı değişmedi.", "Zamanı hesaplanıyor";
     süzgeç "plan" ve "hesaplanıyor"u yakalar) için yenilendi; tabandaki hak, ödeme ve yasal dizelerin hepsi aynen duruyor */
  // video3 F1: aivideo-pro-arayuz.js özeti yalnız yeni "önce ve sonra" örnek istemi (TR/EN; "yerleşim planı" / "layout plan", süzgeç "plan" yakalar) eklendiği için yenilendi; tabandaki 139 dizenin hepsi aynen duruyor
  const BEK = { "aivideo-brif.js": "63e652ae6ef5b396", "aivideo-pro-arayuz.js": "455ec83dcbd78c86", "aivideo-pro-surucu.js": "76ca2f3c4af894b2", "aivideo-vp-kapi.js": "79c7e3f4523174e9",
    "chatbot.js": "1f1c851041ceca9a", "cms.js": "32e064b581e768ec", "seo-analiz.js": "bedc6d59ca4c6076", "smc-app.js": "14eec2b6391afbc2", "studyo-blog-yayin.js": "dbffcde2e2996062",
    "studyo-kurgu-ses.js": "cb416001b20cedc1", "studyo-kurgu-yayin.js": "1e3b4e9a56382a8b", "studyo-kurgu.js": "febf26829710c600", "studyo-linkedin-yayin.js": "95f14261dca08908" };
  for (const f of DOSYALAR) assert.equal(metinOzet(A(f)), BEK[f], f);
});

/* ---------- 5) ?v ---------- */
test("5) ?v: değişen JS'ler tüm HTML'lerde (TR + EN) yeni sürümde; Viral Pro yükleyici sabitleri; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const V = { "aivideo-brif.js": ["f14", 2], "chatbot.js": ["f69", 2], "cms.js": ["f48", 2], "seo-analiz.js": ["f27", 2], "studyo-blog-yayin.js": ["f23", 2], "studyo-kurgu-ses.js": ["f21", 4],
    "studyo-kurgu-yayin.js": ["f55", 8], "studyo-kurgu.js": ["f108", 4], "studyo-linkedin-yayin.js": ["f36", 2], "aivideo-vp-kapi.js": ["p110", 2] };
  for (const [f, [v, n]] of Object.entries(V)) {
    const re = new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g");
    let say = 0;
    for (const p of html) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + f); say++; }
    assert.equal(say, n, f);
  }
  for (const [tr, en] of [["video.html", "en/video.html"], ["gorsel.html", "en/visual.html"], ["editor.html", "en/editor.html"], ["ai-video.html", "en/ai-video.html"]])
    for (const x of [tr, en]) assert.ok(oku(x).includes('/assets/studyo-kurgu-yayin.js?v=f55" defer'), x);
  const K = A("aivideo-vp-kapi.js");
  assert.ok(K.includes("var V = 'p56', VC = 'p59', VA = 'p83', VK = 'p23', VJ = 'p14', VD = 'p14', VS = 'p4'"), "surucu V p56, arayuz VA p83");
  assert.ok(K.includes("ON + '-surucu.js?v=' + V") && K.includes("ON + '-arayuz.js?v=' + VA"));
  assert.ok(K.includes("terim1 (p94→p95): V p50→p51") && K.includes("terim1 inceleme (p95→p96): V p51→p52, VA p76→p77"), "tarihçe satırı");
});
