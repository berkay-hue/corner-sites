// node --test src/plans.test.mjs — A9b: worker PLANS sayıları sitedeki assets/plans.js (window.SMC_PLANS) ile aynı mı.
// plans.js metin olarak okunur, ağ/DOM olmadan yalnız sahte window ile node:vm içinde değerlendirilir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { PLANS, MONTH_KIND, KIND_NAME, planOf, planLimits, ENTERPRISE_CMS_SITES, CMS_FREQS, ENTERPRISE_CMS_PER_WEEK, SES_EK, ENTERPRISE_RAKIP_RADAR, VIRAL_DAHIL, VIRAL_PAKET, ENTERPRISE_VIRAL, ENTERPRISE_VIRAL_PRO, viralHak, VIRAL_EK } from "./plans.js";

const SRC = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/plans.js", import.meta.url), "utf8");
const site = () => { const window = {}; vm.runInNewContext(SRC, { window }); return window.SMC_PLANS; };

test("plans.js ↔ PLANS: basic/pro aylık sayılar ve Pexels erişimi aynı", () => {
  const S = site();
  for (const p of ["basic", "pro"]) {
    assert.equal(S[p].linkedin_blog, PLANS[p].linkedin_blog, `${p} linkedin_blog`);
    assert.equal(S[p].video_gorsel, PLANS[p].video_gorsel, `${p} video_gorsel`);
    assert.equal(S[p].pexels, PLANS[p].stock, `${p} pexels`);
  }
  // enterprise: Pro dahil + sözleşme → worker'da plan_limits yoksa pro sayıları, stock açık
  assert.equal(S.enterprise.pro_dahil, true);
  assert.equal(S.enterprise.sozlesme, true);
  assert.equal(PLANS.enterprise.stock, true);
  // seslendirme_ek plan değil, ek paket bilgisi (SES_EK); viral (F18-8) Viral hakları/paketleri (VIRAL_DAHIL/VIRAL_PAKET)
  assert.deepEqual(Object.keys(S).filter(k => k !== "seslendirme_ek" && k !== "viral").sort(), Object.keys(PLANS).sort());
});

test("26.11: Enterprise'da içeriği kullanıcı hazırlar — ekip_hazirlar false (worker ve site aynı), planLimits'e girmez", () => {
  const S = site();
  assert.equal(S.enterprise.ekip_hazirlar, false);
  assert.equal(PLANS.enterprise.ekip_hazirlar, false);
  assert.equal(S.enterprise.ekip_hazirlar, PLANS.enterprise.ekip_hazirlar);
  assert.ok(!("ekip_hazirlar" in planLimits({ plan: "enterprise" })));
  for (const p of ["demo", "basic", "pro"]) assert.ok(!("ekip_hazirlar" in S[p]) && !("ekip_hazirlar" in PLANS[p]), p);
});

test("plans.js metnindeki sayılar regex ile de aynı (değerlendirme dışı yedek denetim)", () => {
  for (const p of ["basic", "pro"]) {
    const m = SRC.match(new RegExp(`\\b${p}:\\{linkedin_blog:(\\d+),video_gorsel:(\\d+)[^}]*pexels:(true|false)`));
    assert.ok(m, `${p} satırı bulunamadı`);
    assert.deepEqual([Number(m[1]), Number(m[2]), m[3] === "true"], [PLANS[p].linkedin_blog, PLANS[p].video_gorsel, PLANS[p].stock]);
  }
});

test("A13: kotalar ÷5 — basic 8/2, pro 40/12 (worker ve site)", () => {
  const S = site();
  assert.deepEqual([PLANS.basic.linkedin_blog, PLANS.basic.video_gorsel, PLANS.pro.linkedin_blog, PLANS.pro.video_gorsel], [8, 2, 40, 12]);
  assert.deepEqual([S.basic.linkedin_blog, S.basic.video_gorsel, S.pro.linkedin_blog, S.pro.video_gorsel], [8, 2, 40, 12]);
  assert.deepEqual([S.basic.marka_sesi, S.pro.marka_sesi], [1, 3]);
});

test("planOf / planLimits: 0018 yok → null, bilinmeyen → basic, enterprise plan_limits ya da pro sayıları", () => {
  assert.equal(planOf(null), null);
  assert.equal(planOf({ id: 1 }), null);
  assert.equal(planOf({ plan: null }), null);
  assert.equal(planOf({ plan: "gold" }), "basic");
  assert.equal(planOf({ plan: "toString" }), "basic");
  assert.equal(planLimits({ id: 1 }), null);
  assert.deepEqual(planLimits({ plan: "basic" }), { plan: "basic", linkedin_blog: 8, video_gorsel: 2, stock: false, stock_trial: 1, cms_sites: 0, cms_per_week: 0, seslendirme: 1, rakip_radar: 1, kutuphane: false, editor: false });
  assert.deepEqual(planLimits({ plan: "pro" }), { plan: "pro", linkedin_blog: 40, video_gorsel: 12, stock: true, stock_trial: 0, cms_sites: 1, cms_per_week: 3, seslendirme: 6, rakip_radar: 5, kutuphane: true, editor: true });
  assert.deepEqual(planLimits({ plan: "enterprise", plan_limits: '{"linkedin_blog":500,"video_gorsel":120}' }), { plan: "enterprise", linkedin_blog: 500, video_gorsel: 120, stock: true, stock_trial: 0, cms_sites: 1, cms_per_week: 7, seslendirme: 6, rakip_radar: 5, kutuphane: true, editor: true });
  assert.deepEqual(planLimits({ plan: "enterprise", plan_limits: '{"linkedin_blog":0,"video_gorsel":"9"}' }), { plan: "enterprise", linkedin_blog: 40, video_gorsel: 12, stock: true, stock_trial: 0, cms_sites: 1, cms_per_week: 7, seslendirme: 6, rakip_radar: 5, kutuphane: true, editor: true });
  assert.deepEqual(planLimits({ plan: "enterprise", plan_limits: "{bozuk" }), { plan: "enterprise", linkedin_blog: 40, video_gorsel: 12, stock: true, stock_trial: 0, cms_sites: 1, cms_per_week: 7, seslendirme: 6, rakip_radar: 5, kutuphane: true, editor: true });
  assert.deepEqual(planLimits({ plan: "enterprise", plan_limits: null }), { plan: "enterprise", linkedin_blog: 40, video_gorsel: 12, stock: true, stock_trial: 0, cms_sites: 1, cms_per_week: 7, seslendirme: 6, rakip_radar: 5, kutuphane: true, editor: true });
  assert.equal(planLimits({ plan: "enterprise", plan_limits: '{"linkedin_blog":5,"video_gorsel":5,"cms_sites":25}' }).cms_sites, 25);
  assert.deepEqual(MONTH_KIND, { linkedin: "lb", blog: "lb", video: "vg", instagram: "vg" });
  assert.deepEqual(KIND_NAME, { lb: "linkedin_blog", vg: "video_gorsel" });
});

test("A14 cms_sites: demo/basic 0 (C1 blog otomatiği Pro'dan), pro 1, enterprise plan_limits ya da 1 (worker ve site)", () => {
  const S = site();
  assert.deepEqual([PLANS.demo.cms_sites, PLANS.basic.cms_sites, PLANS.pro.cms_sites, PLANS.enterprise.cms_sites, ENTERPRISE_CMS_SITES], [0, 0, 1, null, 1]);
  assert.deepEqual([S.demo.cms_sites, S.basic.cms_sites, S.pro.cms_sites, S.enterprise.cms_sites], [0, 0, 1, ENTERPRISE_CMS_SITES]);
  assert.equal(planLimits({ plan: "demo", created_at: "2026-11-01 00:00:00" }).cms_sites, 0);
});

test("cms_per_week: demo/basic 0, pro 3, enterprise 7 ya da plan_limits (1/2/3/7); worker ve site aynı", () => {
  const S = site();
  for (const p of Object.keys(PLANS)) assert.equal(S[p].cms_per_week, PLANS[p].cms_per_week, `${p} cms_per_week`);
  assert.deepEqual([PLANS.demo.cms_per_week, PLANS.basic.cms_per_week, PLANS.pro.cms_per_week, PLANS.enterprise.cms_per_week], [0, 0, 3, 7]);
  assert.deepEqual(CMS_FREQS, [1, 2, 3, 7]);
  assert.equal(ENTERPRISE_CMS_PER_WEEK, 7);
  assert.equal(planLimits({ plan: "demo", created_at: "2026-11-01 00:00:00" }).cms_per_week, 0);
  assert.equal(planLimits({ plan: "enterprise" }).cms_per_week, 7);
  assert.equal(planLimits({ plan: "enterprise", plan_limits: '{"cms_per_week":2}' }).cms_per_week, 2);
  assert.equal(planLimits({ plan: "enterprise", plan_limits: '{"cms_per_week":5}' }).cms_per_week, 7);
  assert.equal(planLimits({ plan: "enterprise", plan_limits: '{"cms_per_week":"3"}' }).cms_per_week, 7);
});

test("Pexels deneme (25.11): demo/basic 1 ömür boyu deneme görseli, pro/enterprise sınırsız (stock) ve deneme 0; worker ve site aynı", () => {
  const S = site();
  assert.deepEqual([PLANS.demo.stock_trial, PLANS.basic.stock_trial, PLANS.pro.stock_trial, PLANS.enterprise.stock_trial], [1, 1, 0, 0]);
  for (const p of ["demo", "basic", "pro"]) {
    assert.equal(S[p].pexels, PLANS[p].stock, `${p} pexels`);
    assert.equal(S[p].pexels_deneme, PLANS[p].stock_trial, `${p} pexels_deneme`);
  }
  for (const p of ["demo", "basic"]) {
    const m = SRC.match(new RegExp(`\\b${p}:\\{[^}]*pexels:false,pexels_deneme:(\\d+)`));
    assert.ok(m, `${p} pexels_deneme satırı bulunamadı`);
    assert.equal(Number(m[1]), PLANS[p].stock_trial);
  }
  const d = planLimits({ plan: "demo", created_at: "2026-11-01 00:00:00" });
  assert.deepEqual([d.stock, d.stock_trial], [false, 1]);
  assert.equal(planLimits({ plan: "enterprise" }).stock_trial, 0);
});

test("seslendirme (27.11): demo 0, basic 1, pro 6; enterprise plan_limits (0 geçerli, eksik/geçersiz → 6); ek paket 6 hak 299 TL / $7; worker ve site aynı", () => {
  const S = site();
  assert.deepEqual([PLANS.demo.seslendirme, PLANS.basic.seslendirme, PLANS.pro.seslendirme, PLANS.enterprise.seslendirme], [0, 1, 6, null]);
  for (const p of ["demo", "basic", "pro"]) assert.equal(S[p].seslendirme, PLANS[p].seslendirme, `${p} seslendirme`);
  assert.equal(S.enterprise.seslendirme, "teklif");
  assert.deepEqual({ ...S.seslendirme_ek }, { ...SES_EK });
  assert.deepEqual(SES_EK, { adet: 6, tl: 299, usd: 7 });
  assert.ok(Object.isFrozen(SES_EK));
  assert.equal(planLimits({ plan: "demo", created_at: "2026-11-01 00:00:00" }).seslendirme, 0);
  const e = v => planLimits({ plan: "enterprise", plan_limits: v }).seslendirme;
  assert.equal(e('{"seslendirme":0}'), 0);
  assert.equal(e('{"seslendirme":10}'), 10);
  assert.equal(e('{"linkedin_blog":5}'), 6);
  assert.equal(e(null), 6);
  for (const bad of ['{"seslendirme":-1}', '{"seslendirme":"3"}', '{"seslendirme":1.5}', '{"seslendirme":1001}', "{bozuk"]) assert.equal(e(bad), 6, bad);
  for (const p of ["basic", "pro"]) {
    const m = SRC.match(new RegExp(`\\b${p}:\\{[^}]*seslendirme:(\\d+)`));
    assert.ok(m, `${p} seslendirme satırı bulunamadı`);
    assert.equal(Number(m[1]), PLANS[p].seslendirme);
  }
});

test("rakip_radar (Faz 13): demo/basic 1, pro 5, enterprise plan_limits ya da 5; worker ve site aynı", () => {
  const S = site();
  assert.deepEqual([PLANS.demo.rakip_radar, PLANS.basic.rakip_radar, PLANS.pro.rakip_radar, PLANS.enterprise.rakip_radar], [1, 1, 5, null]);
  assert.equal(ENTERPRISE_RAKIP_RADAR, 5);
  for (const p of ["demo", "basic", "pro"]) assert.equal(S[p].rakip_radar, PLANS[p].rakip_radar, `${p} rakip_radar`);
  assert.equal(S.enterprise.rakip_radar, ENTERPRISE_RAKIP_RADAR);
  assert.equal(planLimits({ plan: "demo", created_at: "2026-11-01 00:00:00" }).rakip_radar, 1);
  const e = v => planLimits({ plan: "enterprise", plan_limits: v }).rakip_radar;
  assert.equal(e(null), 5);
  assert.equal(e('{"rakip_radar":12}'), 12);
  for (const bad of ['{"rakip_radar":0}', '{"rakip_radar":"9"}', '{"rakip_radar":-2}', "{bozuk"]) assert.equal(e(bad), 5, bad);
  // regex yedeği: alan nesnenin içinde (S fazından beri ardından kutuphane/editor gelir)
  for (const p of ["demo", "basic", "pro", "enterprise"]) {
    const m = SRC.match(new RegExp(`\\b${p}:\\{[^}]*,rakip_radar:(\\d+)[,}]`));
    assert.ok(m, `${p} rakip_radar bulunamadı`);
    assert.equal(Number(m[1]), p === "enterprise" ? ENTERPRISE_RAKIP_RADAR : PLANS[p].rakip_radar);
  }
});

test("F18-8: Viral hakları ve paket fiyatları worker ile site aynı; Pro 1 Viral, hiçbir planda Viral Pro yok", () => {
  const S = site();
  for (const p of ["demo", "basic", "pro"]) {
    assert.equal(S.viral.dahil[p], VIRAL_DAHIL[p].vr, `${p} vr`);
    assert.equal(S.viral.pro_dahil[p], VIRAL_DAHIL[p].vp, `${p} vp`);
  }
  assert.equal(S.viral.dahil.enterprise, ENTERPRISE_VIRAL);
  assert.equal(S.viral.pro_dahil.enterprise, ENTERPRISE_VIRAL_PRO);
  assert.deepEqual([VIRAL_DAHIL.demo.vr, VIRAL_DAHIL.basic.vr, VIRAL_DAHIL.pro.vr, ENTERPRISE_VIRAL], [0, 0, 1, 2]);
  assert.deepEqual([VIRAL_DAHIL.demo.vp, VIRAL_DAHIL.basic.vp, VIRAL_DAHIL.pro.vp, ENTERPRISE_VIRAL_PRO], [0, 0, 0, 0]);
  assert.deepEqual(JSON.parse(JSON.stringify(S.viral.paket)), JSON.parse(JSON.stringify({ vr: VIRAL_PAKET.vr, vp: VIRAL_PAKET.vp })));
  assert.deepEqual(VIRAL_PAKET.vr, { tekli: { adet: 1, tl: 299, usd: 7 }, besli: { adet: 5, tl: 1099, usd: 25 } });
  assert.deepEqual(VIRAL_PAKET.vp, { tekli: { adet: 1, tl: 899, usd: 19 }, uclu: { adet: 3, tl: 2299, usd: 49 } });
  assert.equal(S.viral.gecerlilik_ay, 12);
  assert.equal(VIRAL_PAKET.gecerlilik_ay, 12);
  // F18-14: aylık Viral ek paketi worker VIRAL_EK ile aynı (5 Viral, 1.099 TL / $25)
  assert.deepEqual({ ...S.viral.ek }, { ...VIRAL_EK });
  assert.deepEqual({ ...VIRAL_EK }, { adet: 5, tl: 1099, usd: 25 });
  // planLimits (ve /gen/quota limits) değişmez: viral alanı girmez
  for (const p of ["demo", "basic", "pro", "enterprise"]) assert.ok(!("viral" in planLimits({ plan: p })), p);
});

test("F18-8: viralHak — demo/basic 0, pro 1/0, enterprise plan_limits.viral/viral_pro (0 geçerli), geçersizse 2/0", () => {
  assert.deepEqual(viralHak(null), { vr: 0, vp: 0 });
  assert.deepEqual(viralHak({ id: 1 }), { vr: 0, vp: 0 });
  assert.deepEqual(viralHak({ plan: "demo" }), { vr: 0, vp: 0 });
  assert.deepEqual(viralHak({ plan: "basic" }), { vr: 0, vp: 0 });
  assert.deepEqual(viralHak({ plan: "pro" }), { vr: 1, vp: 0 });
  assert.deepEqual(viralHak({ plan: "gold" }), { vr: 0, vp: 0 });
  assert.deepEqual(viralHak({ plan: "enterprise" }), { vr: 2, vp: 0 });
  assert.deepEqual(viralHak({ plan: "enterprise", plan_limits: '{"viral":5,"viral_pro":2}' }), { vr: 5, vp: 2 });
  assert.deepEqual(viralHak({ plan: "enterprise", plan_limits: '{"viral":0}' }), { vr: 0, vp: 0 });
  assert.deepEqual(viralHak({ plan: "enterprise", plan_limits: '{"viral":-1,"viral_pro":1.5}' }), { vr: 2, vp: 0 });
  assert.deepEqual(viralHak({ plan: "enterprise", plan_limits: '{"viral":"3","viral_pro":99999}' }), { vr: 2, vp: 0 });
  assert.deepEqual(viralHak({ plan: "enterprise", plan_limits: "bozuk" }), { vr: 2, vp: 0 });
  // dönen nesne paylaşılan sabit değil
  const h = viralHak({ plan: "pro" }); h.vr = 9; assert.equal(VIRAL_DAHIL.pro.vr, 1);
});

test("S fazı kutuphane/editor: demo/basic false, pro/enterprise true; worker ve site aynı; ozellikPlanda plan yok → false", async () => {
  const { ozellikPlanda, PLAN_OZELLIK } = await import("./plans.js");
  const S = site();
  assert.deepEqual([...PLAN_OZELLIK], ["kutuphane", "editor"]);
  for (const ad of PLAN_OZELLIK) {
    assert.deepEqual(["demo", "basic", "pro", "enterprise"].map(p => PLANS[p][ad]), [false, false, true, true], `worker ${ad}`);
    assert.deepEqual(["demo", "basic", "pro", "enterprise"].map(p => S[p][ad]), [false, false, true, true], `site ${ad}`);
    assert.deepEqual(["demo", "basic", "pro", "enterprise", "gold"].map(plan => ozellikPlanda({ plan }, ad)), [false, false, true, true, false], `ozellikPlanda ${ad} (bilinmeyen = basic)`);
    assert.equal(ozellikPlanda({ id: 1 }, ad), false, "0018 yok → kilit");
    assert.equal(ozellikPlanda(null, ad), false);
    assert.equal(planLimits({ plan: "demo", created_at: "2026-11-01 00:00:00" })[ad], false);
  }
  assert.equal(ozellikPlanda({ plan: "pro" }, "stock"), false, "yalnız PLAN_OZELLIK anahtarları");
});
