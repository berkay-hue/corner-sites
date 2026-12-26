// node --test src/aivideo-platform.test.mjs — AI Video F18-6 platform uyarlaması: tek kaynak tablo (src/aivideo-platform.js),
// istemci kopyası eşliği (assets/aivideo-platform.js), DB CHECK sınırları (0033), platformsuz istem/temizlik bayt bayt aynı,
// AIVIDEO_F18.platform bayrağı, etkileşim yemi, güvenli alan, paylaş kartı bağlantısı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { registerHooks } from "node:module";
import vm from "node:vm";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const S = await import("./aivideo-platform.js");
const I = await import("./aivideo-istem.js");
const A = await import("./aivideo.js");
const require = createRequire(import.meta.url);
const ISTEMCI_YOL = new URL("../../sites/app.socialmediacorner.co/assets/aivideo-platform.js", import.meta.url);
const C = require(ISTEMCI_YOL.pathname);
const SUNUCU_KAYNAK = readFileSync(new URL("./aivideo-platform.js", import.meta.url), "utf8");
const ISTEMCI_KAYNAK = readFileSync(ISTEMCI_YOL, "utf8");
const APP = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = f => readFileSync(new URL(f, APP), "utf8");
const kopya = o => JSON.parse(JSON.stringify(o));

test("tablo: dört platform, donuk, beklenen alanlar", () => {
  assert.deepEqual([...S.PLATFORM], ["instagram", "tiktok", "youtube", "linkedin"]);
  assert.ok(Object.isFrozen(S.TABLO));
  for (const k of S.PLATFORM) {
    const t = S.TABLO[k];
    assert.ok(Object.isFrozen(t), k);
    for (const a of ["ad", "sure_hedef", "sure_max_sn", "oran", "oran_kabul", "cozunurluk", "guvenli", "altyazi", "aciklama_max", "baslik_max", "hashtag_max", "hashtag_api_max", "ai_etiket", "kapak", "ab"])
      assert.ok(a in t, `${k}.${a}`);
    assert.ok(t.oran_kabul.includes(t.oran), `${k} oranı kabul listesinde`);
    assert.ok(t.hashtag_max >= 1 && t.hashtag_max <= S.ETIKET_VARSAYILAN, k);
    assert.ok(t.sure_hedef[0] < t.sure_hedef[1] && t.sure_hedef[1] <= t.sure_max_sn, k);
  }
});

test("DB CHECK (0033) açıklama sınırları tabloyla aynı; YouTube başlık ≤100", () => {
  const goc = readFileSync(new URL("../migrations/0033_publish_youtube.sql", import.meta.url), "utf8");
  assert.match(goc, /length\(body\) <= CASE platform WHEN 'linkedin' THEN 3000 WHEN 'youtube' THEN 5000 ELSE 2200 END/);
  assert.deepEqual(Object.fromEntries(S.PLATFORM.map(k => [k, S.TABLO[k].aciklama_max])), { instagram: 2200, tiktok: 2200, youtube: 5000, linkedin: 3000 });
  assert.equal(S.TABLO.youtube.baslik_max, 100);
  assert.equal(S.TABLO.instagram.hashtag_api_max, 30);
});

test("kaynak bloğu: her platformun URL'si ve kontrol tarihi; doğrulanamayanlar işaretli", () => {
  assert.match(SUNUCU_KAYNAK, /2026-12-19/);
  for (const h of ["developers.facebook.com", "developers.tiktok.com", "developers.google.com/youtube", "learn.microsoft.com/en-us/linkedin"])
    assert.ok(SUNUCU_KAYNAK.includes(h), h);
  assert.ok((SUNUCU_KAYNAK.match(/doğrulanamadı/g) || []).length >= 3);
  assert.doesNotMatch(SUNUCU_KAYNAK, /^import /m, "yaprak modül");
});

test("sunucu ve istemci tabloları eşit; yardımcılar aynı sonucu verir", () => {
  assert.equal(JSON.stringify(C.TABLO), JSON.stringify(S.TABLO));
  assert.deepEqual([...C.PLATFORM], [...S.PLATFORM]);
  assert.equal(C.ETIKET_VARSAYILAN, S.ETIKET_VARSAYILAN);
  const girdiler = ["", "ig", "Reels", "tiktok", " YT ", "shorts", "li", "linkedin", "facebook", null, 3];
  for (const p of girdiler) {
    assert.equal(C.platformKod(p), S.platformKod(p), String(p));
    assert.equal(C.etiketSiniri(p), S.etiketSiniri(p), String(p));
    assert.equal(C.platformSatiri(p), S.platformSatiri(p), String(p));
    assert.deepEqual(C.guvenliAlan(p, 720, 1280), S.guvenliAlan(p, 720, 1280), String(p));
    assert.equal(C.altyaziY(p), S.altyaziY(p), String(p));
  }
  for (const m of ["Beğen ve paylaş!", "SUBSCRIBE now", "Tag a friend who needs this", "Paylaşım takvimi", ""])
    assert.deepEqual(C.yemBul(m), S.yemBul(m), m);
  // yem listesi örnek cümlelerle değil desenin kendisiyle eşlenir: bir kopyaya eklenen/silinen ifade testi düşürür
  assert.equal(typeof S.YEM_KAYNAK, "string");
  assert.ok(S.YEM_KAYNAK.length > 200);
  assert.equal(C.YEM_KAYNAK, S.YEM_KAYNAK);
  // istemci gövdesi sunucudan üretilir: bayrak okuyucu ve export yok, geriye bakış yok (eski Safari)
  assert.doesNotMatch(ISTEMCI_KAYNAK, /\bexport\b|\(\?<[!=]/);
  assert.doesNotMatch(SUNUCU_KAYNAK, /\(\?<[!=]/);
  // tarayıcıda window.SmcAvPlatform olarak kurulur
  const win = {};
  vm.runInNewContext(ISTEMCI_KAYNAK, { globalThis: win, window: win });
  assert.equal(JSON.stringify(win.SmcAvPlatform.TABLO), JSON.stringify(S.TABLO));
});

test("platformKod / etiketSiniri", () => {
  assert.equal(S.platformKod("IG"), "instagram");
  assert.equal(S.platformKod("tt"), "tiktok");
  assert.equal(S.platformKod("Shorts"), "youtube");
  assert.equal(S.platformKod("li"), "linkedin");
  for (const x of ["", "x", "facebook", "__proto__", "constructor", undefined, {}, []]) assert.equal(S.platformKod(x), "", String(x));
  assert.equal(S.etiketSiniri(""), 8);
  assert.equal(S.etiketSiniri("yt"), 3);
  assert.equal(S.etiketSiniri("instagram"), 5);
  assert.equal(S.etiketSiniri("linkedin"), 3);
});

const BRIF = {
  konu: "Muhasebe yazılımımızın yeni e-fatura özelliği", kitle: "KOBİ sahipleri", amac: "tanitim", ton: "samimi", kaynakli_rakam: "",
  sablon: "otomatik", sure: 30, oran: "9:16", dil: "tr", palet: "smc-amber", tarz: "oto", kacin: [],
};

test("istem: platform yoksa planMesaji/planMesajiYar bayt bayt aynı; varsa <brif> dışında tek satır", () => {
  for (const f of [I.planMesaji, I.planMesajiYar]) {
    const yok = f(BRIF);
    assert.equal(f({ ...BRIF, platform: "" }), yok);
    assert.equal(f({ ...BRIF, platform: undefined }), yok);
    assert.equal(f({ ...BRIF, platform: "myspace" }), yok);
    assert.doesNotMatch(yok, /Hedef platform/);
    const var_ = f({ ...BRIF, platform: "youtube" });
    assert.equal(var_, yok.replace(/\nSMC-AV v1 (film )?JSON'u üret\.$/, m => S.platformSatiri("youtube") + m));
    assert.match(var_, /<\/brif>[\s\S]*\nHedef platform: YouTube Shorts\. Etiketler en çok 3 /);
  }
  assert.equal(S.platformSatiri(""), "");
  assert.match(S.platformSatiri("tt"), /^\nHedef platform: TikTok\. Etiketler en çok 5 \(# işaretsiz, konuya özgü\)\. Açıklamada etkileşim yemi yok/);
});

test("aivideoTemizle: platformsuz etiket tavanı 8 (eski çıktı); platformla tablo tavanı", () => {
  const ham = kopya(I.ORNEK_FILM_1);
  ham.etiketler = Array.from({ length: 12 }, (_, i) => `#etiket${i}`);
  const yok = A.aivideoTemizle(kopya(ham), { sure: 30, dil: "tr" });
  assert.ok(yok.ok);
  assert.equal(yok.film.etiketler.length, 8);
  assert.deepEqual(A.aivideoTemizle(kopya(ham), { sure: 30, dil: "tr", platform: "" }), yok, "boş platform = eski çıktı");
  assert.deepEqual(A.aivideoTemizle(kopya(ham), { sure: 30, dil: "tr", platform: "orkut" }), yok, "geçersiz platform = eski çıktı");
  for (const [p, n] of [["instagram", 5], ["tiktok", 5], ["youtube", 3], ["linkedin", 3]]) {
    const r = A.aivideoTemizle(kopya(ham), { sure: 30, dil: "tr", platform: p });
    assert.deepEqual(r.film.etiketler, yok.film.etiketler.slice(0, n), p);
    assert.deepEqual({ ...r.film, etiketler: null }, { ...yok.film, etiketler: null }, `${p}: yalnız etiketler değişir`);
  }
});

test("plan girdisi: platform isteğe bağlı, geçersiz sessizce düşer, kanona yalnız varsa girer; bayrak kapalıysa silinir", () => {
  const K = readFileSync(new URL("./aivideo.js", import.meta.url), "utf8");
  assert.ok(K.includes("...(platformKod(b.platform) ? { platform: platformKod(b.platform) } : {}),"));
  assert.ok(K.includes("...(v.platform ? [{ p: v.platform }] : [])]);"));
  assert.ok(K.includes(`if (v.platform && !(await f18Acik(c, uid, "platform"))) { v = { ...v }; delete v.platform; }`));
  assert.equal((K.match(/platform: v\.platform \}\)/g) || []).length, 2, "iki aivideoTemizle çağrısı da platformu taşır");
});

test("bayrak: AIVIDEO_F18.platform — F18-2 okuyucusu (f18Deger/f18Acik) ile aynı anlam; bozuk JSON kapalı; wrangler '1'", async () => {
  const P = await import("./aivideo-posttan.js");
  assert.equal(P.f18Deger({}, "platform"), "");
  assert.equal(P.f18Deger({ AIVIDEO_F18: "{bozuk" }, "platform"), "");
  assert.equal(P.f18Deger({ AIVIDEO_F18: '{"posttan":"1"}' }, "platform"), "");
  assert.equal(P.f18Deger({ AIVIDEO_F18: '{"platform":"1","posttan":""}' }, "platform"), "1");
  assert.equal(await P.f18Acik({ env: { AIVIDEO_F18: '{"platform":"1"}' } }, 42, "platform"), true);
  assert.equal(await P.f18Acik({ env: { AIVIDEO_F18: '{"platform":"7, 42"}' } }, 42, "platform"), true);
  assert.ok(!/\b(platformBayrak|platformAcik)\b/.test(SUNUCU_KAYNAK), "ikinci bayrak okuyucusu yok");
  const W = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
  const m = W.match(/^AIVIDEO_F18\s*=\s*'([^']*)'/m);
  assert.ok(m, "wrangler.toml AIVIDEO_F18");
  assert.equal(JSON.parse(m[1]).platform, "1");
});

test("etkileşim yemi: TR/EN çağrılar bulunur, sıradan kelimeler bulunmaz", () => {
  assert.deepEqual(S.yemBul("Beğen, yorum yap ve arkadaşını etiketle!"), ["beğen", "yorum yap", "arkadaşını etiketle"]);
  assert.deepEqual(S.yemBul("KAYDETMEYİ UNUTMA"), ["kaydetmeyi unutma"]);
  assert.deepEqual(S.yemBul("beğen,paylaşmayı unutma"), ["beğen", "paylaşmayı unutma"]);
  assert.deepEqual(S.yemBul("Beğen ve paylaş!"), ["beğen ve paylaş"]);
  assert.deepEqual(S.yemBul("Abone olmayı unutmayın"), ["abone olmayı unutmayın"]);
  assert.deepEqual(S.yemBul("Kanalımıza abone olun, bizi takip edin"), ["kanalımıza abone olun", "bizi takip edin"]);
  assert.deepEqual(S.yemBul("Bu videoyu kaydedin, arkadaşlarınla paylaş"), ["bu videoyu kaydedin", "arkadaşlarınla paylaş"]);
  assert.ok(S.yemBul("SUBSCRIBE for more").includes("subscribe for more"));
  assert.ok(S.yemBul("Drop a comment below").includes("drop a comment"));
  assert.ok(S.yemBul("Tag a friend").includes("tag a friend"));
  assert.ok(S.yemBul("follow for part 2").includes("follow for part"));
  assert.deepEqual(S.yemBul("Like this post if you agree"), ["like this post"]);
  assert.deepEqual(S.yemBul("Don’t forget to subscribe"), ["don’t forget to subscribe"]);
  // yanlış pozitif yok: ürün/B2B dilinde aynı kelimeler emir kalıbı olmadan geçer (F18-6 inceleme bulgusu)
  for (const m of ["Paylaşım takvimini planlayın; beğendiğiniz şablonu seçin. Save time, share of voice.", "Yorumlar ve beğeniler raporda.",
    "Kaydedilen içerik oranı arttı.", "Takipçi sayısı", "Likely to subscribers", "", null,
    "E-faturanızı tek tıkla kaydedin.", "Things like this happen", "Here is what it looks like this year", "Raporu paylaş, ekibin görsün",
    "Subscribe-based pricing for SaaS", "Tag your products in posts", "Siparişlerinizi anlık takip edin.", "Siparişi takip et",
    "Planlara abone olun", "Ürünlerini etiketle", "Follow us on LinkedIn", "I would like for you to see the report", "Share of wallet rose"])
    assert.deepEqual(S.yemBul(m), [], String(m));
});

test("güvenli alan: platform çözünürlüğüne göre ölçeklenir; altyazı alt kenarı", () => {
  assert.deepEqual(S.guvenliAlan("tt"), { ...S.TABLO.tiktok.guvenli });
  assert.deepEqual(S.guvenliAlan("tt", 720, 1280), { ust: 100, alt: 320, sag: 93, sol: 40 });
  assert.deepEqual(S.guvenliAlan("li"), { ...S.TABLO.linkedin.guvenli }, "LinkedIn 1080×1350 tabanı");
  // LinkedIn "kenar %5" kendi tuvalinde (1080×1350): üst/alt 1350'nin, sağ/sol 1080'in %5'i; 1080×1920'ye ölçeklenince de %5 kalır
  const li = S.guvenliAlan("li");
  for (const [k, taban] of [["ust", 1350], ["alt", 1350], ["sag", 1080], ["sol", 1080]]) assert.ok(Math.abs(li[k] / taban - 0.05) < 0.002, `li.${k}`);
  const li9 = S.guvenliAlan("li", 1080, 1920);
  assert.ok(Math.abs(li9.ust / 1920 - 0.05) < 0.002 && Math.abs(li9.alt / 1920 - 0.05) < 0.002, "li 1080×1920");
  assert.equal(S.guvenliAlan("", 1080, 1920), null);
  assert.equal(S.guvenliAlan("ig", 0, 1920), null);
  assert.equal(S.altyaziY("yt"), 1920 - S.TABLO.youtube.guvenli.alt);
  assert.equal(S.altyaziY("li"), Math.round(1350 * 0.9));
  assert.equal(S.altyaziY("li", 1080, 1920), Math.round(1920 * 0.9));
  assert.equal(S.altyaziY("x"), null);
});

test("paylaş kartı: tablo istemci kopyası kart betiğinden hemen önce (6 sayfa), sınır/uyarı/AI hatırlatması bağlı", () => {
  for (const f of ["gorsel.html", "video.html", "ai-video.html", "en/ai-video.html", "en/video.html", "en/visual.html"]) {
    const h = oku(f);
    assert.ok(h.includes('<script src="/assets/aivideo-platform.js?v=f2" defer></script>\n<script src="/assets/studyo-kurgu-yayin.js?v=f16" defer></script>'), f);
    assert.equal((h.match(/aivideo-platform\.js/g) || []).length, 1, f);
  }
  const Y = oku("assets/studyo-kurgu-yayin.js");
  assert.ok(Y.includes("function plt(){var P=window.SmcAvPlatform;return P&&P.TABLO?P:null}"));
  assert.ok(Y.includes("if(t&&t.aciklama_max)x.lim=t.aciklama_max"));
  assert.ok(Y.includes("var y=P.yemBul(ta.value);"));
  assert.ok(Y.includes("(p.p!=='tiktok'||p.elle)"), "TikTok doğrudan kanal is_aigc gönderir; diğerleri hatırlatma");
  for (const s of ["için en çok", "are recommended for", "Etkileşim yemi gibi görünen ifade", "Looks like engagement bait",
    "bu etiketi API açmaz", "the API does not set this label"]) assert.ok(Y.includes(s), s);
  // tablo sınırları karttaki sabitlerle zaten aynı (tablo yüklenmese de aynı sınır)
  assert.match(Y, /\{k:'youtube',p:'youtube',f:null,ad:'YouTube Shorts',lim:5000\}/);
  assert.match(Y, /var MAX=25000000,UZ=2200,/);
});
