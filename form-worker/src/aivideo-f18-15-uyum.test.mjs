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
    assert.ok(h.indexOf("/assets/aivideo-platform.js?v=f2") < h.indexOf("/assets/aivideo.js?v=f30"), f);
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
