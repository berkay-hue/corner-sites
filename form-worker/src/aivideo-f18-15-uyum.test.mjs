// node --test src/aivideo-f18-15-uyum.test.mjs — AI Video F18-15 uyum: aiUretimMi (bugün her film false; sunucu/istemci eşliği),
// aivideo.js → paylaş kartı aiUretim bağlantısı, kartta Instagram/LinkedIn zorunlu hatırlatması (yalnız ai_uretim true iken),
// TikTok/YouTube ayar gövdesine ai_uretim. Sağlayıcı gövdeleri (is_aigc / containsSyntheticMedia) publish.test.mjs'te.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const S = await import("./aivideo-platform.js");
const require = createRequire(import.meta.url);
const APP = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const C = require(new URL("assets/aivideo-platform.js", APP).pathname);
const oku = f => readFileSync(new URL(f, APP), "utf8");
const KART = oku("assets/studyo-kurgu-yayin.js");
const AV = oku("assets/aivideo.js");

const FILMLER = [
  null, undefined, 3, "film", [], {},
  { sahneler: [] },
  { sahneler: [{ tip: "baslik", metin: "Merhaba" }, { tip: "ozel", kod: "..." }] },
  // Pexels klipleri gerçek çekim stok videodur: AI üretimi sayılmaz
  { sahneler: [{ tip: "klip", klip: { id: 1, yazar: "x", pexels_url: "https://www.pexels.com/video/1/" } }] },
  // gelecekteki üretken kaynak adları bugün listede yok (karar 28/29/30/32 HAYIR) → yine false
  { sahneler: [{ uretim: "fal" }, { uretim: "veo" }, { uretim: "kling" }, { uretim: "flux" }, { uretim: "heygen" }] },
  { film: { sahneler: [{ uretim: "fal" }] } },
  { sahneler: [null, 5, { uretim: 1 }] },
];

test("aiUretimMi: bugün hiçbir film (standart/yaratıcı/viral/Pexels) AI üretimi değil; kaynak listesi boş ve dondurulmuş", () => {
  for (const f of FILMLER) assert.equal(S.aiUretimMi(f), false, JSON.stringify(f));
  assert.deepEqual([...S.AI_URETIM_KAYNAKLARI], []);
  assert.ok(Object.isFrozen(S.AI_URETIM_KAYNAKLARI));
  assert.throws(() => S.AI_URETIM_KAYNAKLARI.push("fal"));
});

test("aiUretimMi: sunucu ve istemci kopyası eşit", () => {
  assert.equal(JSON.stringify(C.AI_URETIM_KAYNAKLARI), JSON.stringify(S.AI_URETIM_KAYNAKLARI));
  assert.ok(Object.isFrozen(C.AI_URETIM_KAYNAKLARI));
  for (const f of FILMLER) assert.equal(C.aiUretimMi(f), S.aiUretimMi(f), JSON.stringify(f));
  // gelecekte listeye bir kaynak eklenince mantık doğru çalışır (liste yerine geçici dizi ile aynı gövde)
  const govde = S.aiUretimMi.toString().replace(/^function aiUretimMi\(proje\) \{|\}$/g, "");
  const dene = new Function("AI_URETIM_KAYNAKLARI", "proje", govde);
  assert.equal(dene(["fal"], { sahneler: [{ tip: "klip" }, { uretim: "fal" }] }), true);
  assert.equal(dene(["fal"], { film: { sahneler: [{ uretim: "fal" }] } }), true);
  assert.equal(dene(["fal"], { sahneler: [{ uretim: "pexels" }] }), false);
});

test("aivideo.js: paylaş kartına aiUretim filmden (SmcAvPlatform.aiUretimMi) gider; tablo yüklenmese false", () => {
  assert.ok(AV.includes("kaynak:'aivideo',aiEtiketi:true,aiUretim:!!(w.SmcAvPlatform&&typeof w.SmcAvPlatform.aiUretimMi==='function'&&w.SmcAvPlatform.aiUretimMi(f)),"));
  assert.ok(KART.includes("c.AI=!!o.aiEtiketi;c.AIU=o.aiUretim===true;"));
  for (const f of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(f);
    assert.ok(h.indexOf("/assets/aivideo-platform.js?v=f2") < h.indexOf("/assets/aivideo.js?v=f101"), f);
  }
});

// Karttaki F18-15 dalı (plUyar içinde) sahte seçimle çalıştırılır
function hatirlatma(secilenler, en = false) {
  const bas = KART.indexOf("if(aiP&&c.AIU){"), son = KART.indexOf("}else if(aiP){", bas);
  assert.ok(bas > 0 && son > bas, "F18-15 dalı bulunamadı");
  const kod = KART.slice(bas, son + 1);
  const aiP = { hidden: true, textContent: "" };
  const ctx = {
    aiP, c: { AIU: true },
    secili: () => secilenler,
    PL_AD: { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube Shorts", linkedin: "LinkedIn" },
    T: (tr, en_) => (en ? en_ : tr),
  };
  vm.runInNewContext(kod, ctx);
  return aiP;
}

test("kart: ai_uretim true iken Instagram/LinkedIn (ve hızlı paylaş) için zorunlu hatırlatma; TikTok/YouTube doğrudan kanalda API beyan eder", () => {
  let p = hatirlatma([{ p: "instagram", f: "reels" }, { p: "instagram", f: "story" }, { p: "linkedin" }, { p: "tiktok" }, { p: "youtube" }]);
  assert.equal(p.hidden, false);
  assert.equal(p.textContent, "Zorunlu: bu video gerçekçi AI görüntü içeriyor. Instagram, LinkedIn: API bu etiketi açmaz; paylaşırken platform uygulamasında “AI ile oluşturuldu” etiketini açın.");
  p = hatirlatma([{ p: "linkedin" }], true);
  assert.equal(p.textContent, "Required: this video contains realistic AI imagery. LinkedIn: the API does not set this label; turn on the “Made with AI” label in the platform app when posting.");
  p = hatirlatma([{ p: "tiktok" }, { p: "youtube" }]);
  assert.deepEqual([p.hidden, p.textContent], [true, ""]);
  p = hatirlatma([{ p: "tiktok", elle: true }, { p: "youtube", elle: true }]);
  assert.equal(p.hidden, false);
  assert.ok(p.textContent.includes("TikTok, YouTube Shorts:"));
  assert.deepEqual([hatirlatma([]).hidden, hatirlatma([]).textContent], [true, ""]);
});

test("kart: ai_uretim false iken F18-6 genel hatırlatma aynen kalır; true iken etiket kutuları kilitli, ayar gövdelerine ai_uretim", () => {
  // F18-6 dalı tekrarlanmaz: aynı aiP öğesi, else dalında eski koşul
  assert.equal((KART.match(/aiP=el\('p','ipucu kr-yy-ai-pl'\)/g) || []).length, 1);
  assert.ok(KART.includes("}else if(aiP){"));
  assert.ok(KART.includes("(p.p!=='tiktok'||p.elle)"));
  assert.ok(KART.includes("aiK=onay(T('“AI ile üretildi” etiketini açıklamaya ekle','Add the “Made with AI” label to the caption'),c.AI||c.AIU);"));
  assert.ok(KART.includes("if(c.AIU)aiK.k.disabled=true;"));
  assert.ok(KART.includes("if(c.AIU){ttYz.k.checked=true;ttYz.k.disabled=true}"));
  assert.ok(KART.includes("if(c.AIU)o.ai_uretim=true;"));
  assert.ok(KART.includes("if(c.AIU){o.ai_uretim=true;o.is_aigc=true}"));
  assert.ok(KART.includes("AI:false,AIU:false,"));
  // CSP/DOM kuralları korunur
  const kod = KART.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(kod, /innerHTML|insertAdjacentHTML|outerHTML/);
});

// İnceleme düzeltmeleri (F18-15): kartta IG/LinkedIn doğrudan kanal gizli, kuyrukta TikTok etiketi kilitli + beyan korunur
const KUYRUK = oku("assets/studyo-kuyruk.js");
test("kart: ai_uretim true iken Instagram/LinkedIn doğrudan kanalı yok (yalnız hızlı paylaş), sunucu hatası eşlenmiş", () => {
  assert.ok(KART.includes("if(c.AIU&&(p.p==='instagram'||p.p==='linkedin'))return;"));
  assert.ok(KART.includes("aiuP.hidden=!c.AIU;kf.appendChild(aiuP);"));
  assert.match(KART, /ai_uretim_dogrudan:T\('Gerçekçi AI görüntü[^']*','A video with realistic AI imagery[^']*'\)/);
});

test("kuyruk: TikTok/YouTube işinde ai_uretim varsa etiket kilitli, not görünür, ayar gövdesinde beyan korunur; ?v f28", () => {
  assert.ok(KUYRUK.includes("var ttAiU = ttOn.ai_uretim === true;"));
  assert.ok(KUYRUK.includes("!!ttOn.is_aigc || ttAiU);"));
  assert.ok(KUYRUK.includes("if (ttAiU) { ttYz.k.disabled = true; ttYz.k.setAttribute('aria-describedby', 'kq-tt-yz-i'); }"));
  assert.ok(KUYRUK.includes("ttYz.el, ttYzNot]"));
  assert.ok(KUYRUK.includes("is_aigc: ttYz.k.checked || ttAiU"));
  assert.ok(KUYRUK.includes("if (ttAiU) o.ai_uretim = true;"));
  assert.ok(KUYRUK.includes("if (ytOn.ai_uretim === true) o.ai_uretim = true;"));
  assert.ok(KUYRUK.includes("ytOn.ai_uretim === true ? h('p', { class: 'ipucu kq-yt-aiu'"));
  for (const f of ["yayin-kuyrugu.html", "en/publish-queue.html"]) {
    const html = oku(f);
    assert.ok(html.includes("assets/studyo-kuyruk.js?v=f54"), f);
    assert.ok(!html.includes("studyo-kuyruk.js?v=f51"), f);
  }
  const kod = KUYRUK.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(kod, /innerHTML|insertAdjacentHTML|outerHTML/);
});

// Viral olmayan istemler bu pakette değişmez: sürüm aynı kaldıkça baytları origin/main (6c191472) ile aynı.
test("viral olmayan istem baytları değişmedi (standart/yaratıcı SISTEM, sahne istem aileleri)", async () => {
  const { createHash } = await import("node:crypto");
  const h = t => createHash("sha256").update(t).digest("hex");
  const I = await import("./aivideo-istem.js");
  const SI = await import("./aivideo-sahne-istem.js");
  if (I.ISTEM_SURUM === "av1.4") {
    assert.equal(h(I.SISTEM), "dfcbc5ac47b2cd98684d36360bb48824b7516ab1790502895602b9aa056411a8");
    assert.equal(h(I.SISTEM_YAR), "61d1b2b57c1069e394d5115bd4dabaf9626418f2ffb4b5a8209dfe2c728541ed");
  }
  if (SI.SAHNE_YAR_SURUM === "av-sahne14-y" || SI.SAHNE_YAR_SURUM === "av-sahne15-y") { // F12-7g yalnız B1 kullanıcı bloğunu değiştirir; sistem blokları aynı
    assert.equal(h(SI.SAHNE_SISTEM_BLOK), "a92abfef3424c1b93ce27db691fcc71ad442a3c4fe087bc31efd6aaedabd8ea2");
    assert.equal(h(SI.SAHNE_SISTEM_YAR_BLOK), "61960b7ec2983d95307558cede191705a81661a817776bd5d4f05c1ef3ebc01e");
    assert.equal(h(SI.SAHNE_SISTEM_YAR3_BLOK), "708281afc41ff6ae1afff9c9d5d18691dcb8110b564de194eafd192d3694d387");
    assert.equal(h(SI.SAHNE_SISTEM_YARK_BLOK), "bd54fce1570b5687154adece428c3a8167409de6560a911322508ffcc8648031");
  }
});
