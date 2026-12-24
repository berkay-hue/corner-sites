// AI Video Pro (F19-5 + F19-6, plan ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.1 e, §2.2 d–e, §2.4, §3) — iş durumu ve sahne yazarı.
//   POST /gen/aivideo/pro/is    { is_id }                    → iş durumu (proje, sahneler: sunucunun kurduğu veri + kod/yedek;
//                                                              denetim taslağında sahneler [], proje {baslik, bicim}, denetim_kodlari)
//   POST /gen/aivideo/pro/sahne { is_id, sahne, akis? }      → tek sahnenin kodu (Sonnet; ≤2 yeniden yazım, sonra kütüphane sahnesi)
// Kapı aivideo-pro.js ile aynı (AIVIDEO_F18.pro; "" = yalnız yönetim); kapalıyken generate() 404 verir. Başkasının işi 404 (varlığı sızmaz).
// llmAdim: her LLM adımı (sahne, eleştiri) (is_id, tur_no, adim) üzerinde idempotenttir: aynı adımın ikinci isteği kayıtlı sonucu alır,
// yeniden ücretlenmez. Harcama iki kapıdan geçer: iş başı sert tavan (aivideo_pro_is.usd, µUSD; azami tahmin çağrıdan önce koşullu
// UPDATE ile eklenir, sonra gerçek ölçüme çekilir; yeniden deneme / zaman aşımı / yarıda kalan akış da sayılır) ve günlük Pro havuzu
// (aivideo_pro_rezerv adim = 1). Video tavanı dolunca iş 'taslak'a düşer (iadesiz; 1 ücretsiz deneme hakkı).
// Arıza (ONAY #39): model reddi ya da işte 3. geçici LLM arızası (API hatası, meşgul, zaman aşımı) → iş 'ariza' + iade/inceleme kaydı.

import { json, fail, account } from "./generate.js";
import { yonetimMi } from "./aivideo.js";
import { llmJsonAkis, LlmError } from "./llm.js";
import { kaydet, faturali, siteOf } from "./llm-usage.js";
import { smtpReady } from "./smtp.js";
import {
  proAyar, proGorunur, noTable, nesne, IS_ID_RE, LLM_HATA, rezervTahmin, rezervAdim, rezervKapat, fiyatOf, musdOf, videoTavanMusd,
  turMax, sahneModel, taslakYaz, arizaYaz, PRO_KILIT_MS, ndjson, kaliteEsik, denetimOzeti,
} from "./aivideo-pro.js";
import { proDenetle, proOtoIzinli } from "./aivideo-pro-sema.js";
import { proSahneVeri, sahneIstem, sahneOnar, SAHNE_KOD_SEMA, SAHNE_MAX_TOKENS, SAHNE_DENEME_MAX } from "./aivideo-pro-sahne.js";

const SMC_APP = "app.socialmediacorner.co";
export const HATA_SINIR = 3;                 // işte bu kadar geçici LLM arızası → arıza + iade
export const SAHNE_ID_RE = /^[a-z][a-z0-9_]{0,23}$/;
const yanit = (durum, govde) => ({ durum, govde });
const hataYanit = (kod, durum, ek) => yanit(durum, { ok: false, error: kod, charged: false, ...(ek || {}) });

// Ortak giriş: kapı (generate() zaten denetler; doğrudan çağrıya karşı yine) + oturum + e-posta kapısı. → { a, pro } ya da { yanit: Response }
export async function proOn(c) {
  const { origin, env } = c;
  if (!(await proGorunur(c))) return { yanit: fail("not_found", 404, origin) };
  const a = await account(c);
  if (!a) return { yanit: fail("login_required", 401, origin) };
  if (a.site === SMC_APP && a.user.email_verified === 0 && smtpReady(env)) return { yanit: fail("email_unverified", 403, origin) };
  return { a, pro: proAyar(env) };
}

// Sahibin işi → { is } ya da { yanit }. Başkasının işi ile olmayan iş aynı 404.
export async function isYukle(c, uid, isId) {
  if (typeof isId !== "string" || !IS_ID_RE.test(isId)) return { yanit: fail("bad_input", 400, c.origin, { field: "is_id" }) };
  let is;
  try { is = await c.db.prepare("SELECT * FROM aivideo_pro_is WHERE is_id = ? AND kullanici = ?").bind(isId, uid).first(); }
  catch (e) { if (noTable(e)) return { yanit: fail("migration_pending", 503, c.origin) }; throw e; }
  return is ? { is } : { yanit: fail("not_found", 404, c.origin) };
}

export const projeOku = is => { try { const p = JSON.parse(is?.proje || "null"); return nesne(p) ? p : null; } catch { return null; } };

// Idempotent, tavanlı tek LLM adımı. o: { istem, schema, maxTokens, model, effort, ozellik, durum (işin beklenen durumu), ilerle, redAriza }
// → { obj, tekrar, musd } ya da { hata: [kod, durum, ek?] }
export async function llmAdim(c, a, pro, is, turNo, adim, o) {
  const { istem, schema, maxTokens, model, effort, ozellik, durum, ilerle, redAriza = true } = o;
  const uid = a.user.id, isId = is.is_id, now = Date.now();
  const anahtar = [isId, turNo, adim];
  // 1) sahiplik: sonuc NULL satır = sürüyor (zaman kilidi); dolu satır = kayıtlı sonuç
  const al = await c.db.prepare("INSERT OR IGNORE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, ?, ?, NULL, 0, ?)")
    .bind(...anahtar, now).run();
  if (Number(al?.meta?.changes) !== 1) {
    const r = await c.db.prepare("SELECT sonuc, zaman FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = ?").bind(...anahtar).first();
    if (r && r.sonuc !== null && r.sonuc !== undefined) {
      try { return { obj: JSON.parse(r.sonuc), tekrar: true, musd: 0 }; } catch { return { hata: ["server", 500] }; }
    }
    if (!r || now - Number(r.zaman) < PRO_KILIT_MS) return { hata: ["suruyor", 409] };
    // bayat kilit (worker yarıda öldü): koşullu devralma; öncekinin tahmini usd'de kalır (zaman aşımı sayaca yazılır)
    const d = await c.db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ? AND tur_no = ? AND adim = ? AND sonuc IS NULL AND zaman = ?")
      .bind(now, ...anahtar, r.zaman).run();
    if (Number(d?.meta?.changes) !== 1) return { hata: ["suruyor", 409] };
  }
  const birak = () => c.db.prepare("DELETE FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = ? AND sonuc IS NULL AND zaman = ?")
    .bind(...anahtar, now);
  // 2) iş başı sert tavan: azami tahmin koşullu eklenir
  const F = fiyatOf(model);
  const est = rezervTahmin(istem, maxTokens, F);
  const v = await c.db.prepare("UPDATE aivideo_pro_is SET usd = usd + ? WHERE is_id = ? AND durum = ? AND usd + ? <= ?")
    .bind(est, isId, durum, est, videoTavanMusd(pro)).run();
  if (Number(v?.meta?.changes) !== 1) {
    await birak().run();
    const t = await taslakYaz("tavan", set => c.db.prepare(`UPDATE aivideo_pro_is SET ${set} WHERE is_id = ? AND durum = ?`).bind(now, isId, durum).run());
    return Number(t?.meta?.changes) === 1 ? { hata: ["tavan_video", 409, { taslak: true }] } : { hata: ["durum", 409] };
  }
  const geriAl = () => c.db.batch([c.db.prepare("UPDATE aivideo_pro_is SET usd = usd - ? WHERE is_id = ?").bind(est, isId), birak()]);
  // 3) günlük Pro havuzu (Opus yedek fiyatıyla temkinli)
  let rez;
  try { rez = await rezervAdim(c, pro, uid, rezervTahmin(istem, maxTokens)); }
  catch (e) { await geriAl().catch(() => {}); throw e; }
  if (rez.hata) { await geriAl(); return { hata: rez.hata }; }
  // 4) çağrı
  const olc = { ozellik, kullanici: uid, site: siteOf(c.origin) };
  let kalan = rez.musd;   // beklenmeyen hata: rezerv ve usd tahmini tam kalır (temkinli)
  try {
    let r;
    try {
      r = await llmJsonAkis(c.env, c.io.fetch, { ...istem, schema, maxTokens, model, effort, ilerle });
    } catch (e) {
      if (!(e instanceof LlmError)) { await birak().run().catch(() => {}); throw e; }
      kalan = 0;
      let fatura = 0;
      if (faturali(e)) {
        await kaydet(c.env, null, { ...olc, model: e.model || model }, e.usage, e.ms, false);
        if (e.eksik) kalan = rez.musd - musdOf(e.usage);
        fatura = e.eksik ? est : musdOf(e.usage, F);
      }
      const [kod, st] = LLM_HATA(e);
      const red = e.kind === "refusal";
      const gecici = !red;
      await c.db.batch([
        c.db.prepare("UPDATE aivideo_pro_is SET usd = usd + ? - ?, hata_say = hata_say + ? WHERE is_id = ?").bind(fatura, est, gecici ? 1 : 0, isId),
        birak(),
      ]);
      let ariza = 0;
      if (red ? redAriza : true) {
        const h = red ? null : await c.db.prepare("SELECT hata_say FROM aivideo_pro_is WHERE is_id = ?").bind(isId).first();
        if (red || Number(h?.hata_say) >= HATA_SINIR) ariza = await arizaYaz(c, isId, uid, kod) || -1;
      }
      return { hata: [kod, st, ariza ? { ariza: true, ...(ariza > 0 && { iade: ariza }) } : undefined] };
    }
    await kaydet(c.env, null, { ...olc, model: r.model, dusunme: r.dusunme }, r.usage, r.ms, true);
    kalan = 0;
    const musd = musdOf(r.usage, fiyatOf(r.model));
    await c.db.batch([
      c.db.prepare("UPDATE aivideo_pro_adim SET sonuc = ?, musd = ? WHERE is_id = ? AND tur_no = ? AND adim = ? AND zaman = ?")
        .bind(JSON.stringify(r.obj ?? null), musd, ...anahtar, now),
      c.db.prepare("UPDATE aivideo_pro_is SET usd = usd + ? - ? WHERE is_id = ?").bind(musd, est, isId),
    ]);
    return { obj: r.obj, tekrar: false, musd };
  } finally {
    await rezervKapat(c, rez.id, kalan).catch(e => console.log("avpro rezerv", String(e?.message || e).slice(0, 80)));
  }
}

// ---- /pro/is ----
async function sahneSatir(c, isId) {
  const { results = [] } = await c.db.prepare("SELECT sahne, kod, deneme, yedek FROM aivideo_pro_sahne WHERE is_id = ?").bind(isId).all();
  return new Map(results.map(r => [r.sahne, r]));
}

// Son değerlendirilen turun teslim puanı: yama kaydındaki 'teslim' (erken çıkışta en iyi tur), yoksa eleştiri puanı; tur yoksa null
async function sonPuan(c, is) {
  const tur = Number(is.tur_no);
  if (!(tur >= 1)) return null;
  const { results = [] } = await c.db.prepare("SELECT adim, sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim IN ('yama', 'elestiri')")
    .bind(is.is_id, tur).all();
  const oku = ad => { try { return JSON.parse(results.find(r => r.adim === ad)?.sonuc ?? "null"); } catch { return null; } };
  const p = Number(oku("yama")?.teslim ?? oku("elestiri")?.puan);
  return Number.isFinite(p) ? p : null;
}

export async function proIsRoute(c) {
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a, pro } = on, { body, origin } = c;
  if (!nesne(body)) return fail("bad_input", 400, origin, { field: "json" });
  const y = await isYukle(c, a.user.id, body.is_id);
  if (y.yanit) return y.yanit;
  const is = y.is;
  let proje = projeOku(is), sahneler = [], denetimKod = null;
  if (is.durum === "taslak" && is.taslak_neden === "denetim") {
    // vpux23 (Y4): denetimden geçmeyen proje sahneye hiç geçmedi; metni istemciye gitmez (önizleme/indirme/paylaşım yok). Kaldığı yerden
    // sürmede de insan dili kurulabilsin diye ihlal kodları kayıtlı projeden yeniden hesaplanır (deterministik, doğrusal, ≤ 24 sahne)
    let g = null;
    try { g = JSON.parse(is.girdi || "null"); } catch { g = null; }
    // vpux25: "oto" işinde izinli biçim listesi açılışta girdiyle saklanan listedir (oto_izinli; ayar sonradan değişse de kodlar aynı
    // kalır). Listesiz eski işte (vpux25 öncesi) bugünkü pro.oto_beta ayarıyla kurulur; bicim_izinsiz kodu kaybolmasın
    const izinli = g?.bicim !== "oto" ? null : Array.isArray(g.oto_izinli) ? g.oto_izinli : proOtoIzinli(pro, g.sure_sn);
    const o = denetimOzeti(proje, proje ? proDenetle(proje, { bicim: g?.bicim, dil: g?.dil, ...(izinli && { izinli, sure_sn: g.sure_sn }) }) : null);
    proje = o.proje; denetimKod = o.kodlar;
  } else {
    const satir = await sahneSatir(c, is.is_id);
    sahneler = (Array.isArray(proje?.sahneler) ? proje.sahneler : []).filter(s => s && typeof s.id === "string").map(s => {
      const v = proSahneVeri(proje, s.id), r = satir.get(s.id);
      return { id: s.id, sure: v?.sure ?? 0, veri: v?.veri ?? null, kod: r?.kod ?? null, yedek: Number(r?.yedek) === 1, deneme: Number(r?.deneme) || 0 };
    });
  }
  const govde = {
    ok: true, is_id: is.is_id, durum: is.durum, tur_no: Number(is.tur_no), tur_max: turMax(pro), proje, sahneler,
    deneme_hak: Number(is.deneme_hak), iade: Number(is.iade), ariza: is.ariza || null,
    taslak_neden: is.taslak_neden || null, esik: kaliteEsik(pro), puan: await sonPuan(c, is),
    ...(denetimKod && { denetim_kodlari: denetimKod }),
  };
  if (await yonetimMi(c, a.user.id)) Object.assign(govde, { usd: Number(is.usd) / 1e6, tavan_usd: videoTavanMusd(pro) / 1e6 });
  return json(govde, 200, origin);
}

// ---- /pro/sahne ----
const sahneGovde = (sahne, r, durum, tekrar, hata = null) => ({
  ok: true, sahne, kod: r.kod ?? null, yedek: Number(r.yedek) === 1, deneme: Number(r.deneme) || 0, hata, durum, tekrar,
});

async function sahneYaz(c, a, pro, is, sahneId, ilerle) {
  const isId = is.is_id;
  const r0 = await c.db.prepare("SELECT kod, deneme, yedek FROM aivideo_pro_sahne WHERE is_id = ? AND sahne = ?").bind(isId, sahneId).first();
  if (r0 && (r0.kod !== null || Number(r0.yedek) === 1)) return yanit(200, sahneGovde(sahneId, r0, is.durum, true));
  if (is.durum !== "sahne") return hataYanit("durum", 409, { durum: is.durum });
  const proje = projeOku(is);
  const v = proje && proSahneVeri(proje, sahneId);
  if (!v) return hataYanit("sahne_yok", 404);
  const deneme = Number(r0?.deneme) || 0;
  // yeniden yazımda önceki denemenin denetim hatası istemde (kayıtlı sonuçtan yeniden hesaplanır; ek LLM yok)
  let onceki = "";
  if (deneme > 0) {
    const p = await c.db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 0 AND adim = ?").bind(isId, `sahne:${sahneId}:${deneme - 1}`).first();
    try { const o = JSON.parse(p?.sonuc || "null"); onceki = o?.red ? "model reddi" : sahneOnar(o?.kod).hata || ""; } catch { onceki = ""; }
  }
  const { model, effort } = sahneModel(pro);
  const istem = sahneIstem(proje, sahneId, v.veri, onceki);
  const adim = `sahne:${sahneId}:${deneme}`;
  const r = await llmAdim(c, a, pro, is, 0, adim, { istem, schema: SAHNE_KOD_SEMA, maxTokens: SAHNE_MAX_TOKENS, model, effort,
    ozellik: "avpro_sahne", durum: "sahne", ilerle, redAriza: false });
  let obj;
  if (r.hata) {
    // sahne yazarının reddi işi durdurmaz: başarısız yazım sayılır (≤2 yeniden yazım, sonra kütüphane sahnesi); öteki hatalar döner
    if (r.hata[0] !== "refused") return hataYanit(r.hata[0], r.hata[1], r.hata[2]);
    obj = { red: true };
    await c.db.prepare(`INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, ?, ?, 0, ?)
      ON CONFLICT(is_id, tur_no, adim) DO UPDATE SET sonuc = excluded.sonuc WHERE aivideo_pro_adim.sonuc IS NULL`)
      .bind(isId, adim, JSON.stringify(obj), Date.now()).run();
  } else obj = r.obj;
  // ücretli yeniden yazımdan önce ücretsiz yerel onarım (sahneOnar: denetleOnar + top → ustY)
  const d = obj?.red ? { ok: false, hata: "red" } : sahneOnar(obj?.kod);
  const yeni = deneme + 1, yedek = !d.ok && yeni >= SAHNE_DENEME_MAX ? 1 : 0, now = Date.now();
  await c.db.prepare(`INSERT INTO aivideo_pro_sahne (is_id, sahne, kod, deneme, yedek, guncelleme) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(is_id, sahne) DO UPDATE SET kod = excluded.kod, deneme = excluded.deneme, yedek = excluded.yedek, guncelleme = excluded.guncelleme
    WHERE aivideo_pro_sahne.deneme = ? AND aivideo_pro_sahne.kod IS NULL AND aivideo_pro_sahne.yedek = 0`)
    .bind(isId, sahneId, d.ok ? d.kod : null, yeni, yedek, now, deneme).run();
  // her sahnenin kodu ya da yedeği varsa iş eleştiri turlarına geçer
  const n = proje.sahneler.length;
  await c.db.prepare(`UPDATE aivideo_pro_is SET durum = 'tur' WHERE is_id = ? AND durum = 'sahne'
    AND (SELECT COUNT(*) FROM aivideo_pro_sahne WHERE is_id = ? AND (kod IS NOT NULL OR yedek = 1)) >= ?`).bind(isId, isId, n).run();
  const son = await c.db.prepare("SELECT s.kod, s.deneme, s.yedek, i.durum FROM aivideo_pro_sahne s JOIN aivideo_pro_is i ON i.is_id = s.is_id WHERE s.is_id = ? AND s.sahne = ?")
    .bind(isId, sahneId).first();
  return yanit(200, sahneGovde(sahneId, son || {}, son?.durum || is.durum, r.tekrar === true, d.ok ? null : d.hata));
}

export async function proSahneRoute(c) {
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a, pro } = on, { body, origin } = c;
  if (!nesne(body)) return fail("bad_input", 400, origin, { field: "json" });
  if (typeof body.sahne !== "string" || !SAHNE_ID_RE.test(body.sahne)) return fail("bad_input", 400, origin, { field: "sahne" });
  const y = await isYukle(c, a.user.id, body.is_id);
  if (y.yanit) return y.yanit;
  const calis = ilerle => sahneYaz(c, a, pro, y.is, body.sahne, ilerle);
  if (body.akis === true) return ndjson(c, calis);
  const s = await calis();
  return json(s.govde, s.durum, origin);
}
