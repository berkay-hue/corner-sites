// AI Video Pro (F19-5 + F19-6, plan ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.1 e, §2.2 d–e, §2.4, §3) — iş durumu ve sahne yazarı.
//   POST /gen/aivideo/pro/is    { is_id }                    → iş durumu (proje, sahneler: sunucunun kurduğu veri + kod/yedek;
//                                                              denetim taslağında sahneler [], proje {baslik, bicim}, denetim_kodlari;
//                                                              vpux213: girdi_bicim ("oto"/biçim, istem dönmez) + kabuk ("kp1?v=2" | null);
//                                                              vpux36: gövdede tur varsa elestiri { tur, acik, sonuc? } — kuyruktaki eleştiri)
//   POST /gen/aivideo/pro/sahne { is_id, sahne, akis? }      → tek sahnenin kodu (Sonnet; ≤2 yeniden yazım, sonra kütüphane sahnesi)
//   POST /gen/aivideo/pro/liste { imlec? }                   → vpux213 Projeler: sahibin son 30 günlük işleri (sayfa 30; vpux34: süren
//                                                              yonetmen/sahne/tur işleri de, satırda tur_no; gövdede tur_max)
//   POST /gen/aivideo/pro/liste { ozet: 1 }                  → vpux38: { suruyor, hazir, hazir_son } (Bekleyenler kartı + kabuk bildirimi; tek ifade)
//   POST /gen/aivideo/pro/sil   { is_id }                    → vpux213: bitti/taslak işi siler (kişisel alanlar boşalır, durum silindi);
//                                                              vpux34: 'tur' işi de (açık adım korkuluğu aynen); vpux36: geçici
//                                                              temas sayfaları (R2 gecici/avpro/<is>/) da silinir
//   (vpux216: /pro/metin aivideo-pro-metin.js'te; /pro/is düzeltilmiş işte duzenlendi + metin_ozgun döner)
// Kapı aivideo-pro.js ile aynı (AIVIDEO_F18.pro; "" = yalnız yönetim); kapalıyken generate() 404 verir. Başkasının işi 404 (varlığı sızmaz).
// llmAdim: her LLM adımı (sahne, eleştiri) (is_id, tur_no, adim) üzerinde idempotenttir: aynı adımın ikinci isteği kayıtlı sonucu alır,
// yeniden ücretlenmez. Harcama iki kapıdan geçer: iş başı sert tavan (aivideo_pro_is.usd, µUSD; azami tahmin çağrıdan önce koşullu
// UPDATE ile eklenir, sonra gerçek ölçüme çekilir; yeniden deneme / zaman aşımı / yarıda kalan akış da sayılır) ve günlük Pro havuzu
// (aivideo_pro_rezerv adim = 1). Video tavanı dolunca iş 'taslak'a düşer (iadesiz; 1 ücretsiz deneme hakkı).
// Arıza (ONAY #39): model reddi ya da işte 3. geçici LLM arızası (API hatası, meşgul, zaman aşımı) → iş 'ariza' + iade/inceleme kaydı.

import { json, fail, account, PRO_SAKLAMA_GUN, proSilIfadeleri } from "./generate.js";
import { yonetimMi } from "./aivideo.js";
import { llmJsonAkis, LlmError } from "./llm.js";
import { kaydet, faturali, siteOf } from "./llm-usage.js";
import { smtpReady } from "./smtp.js";
import {
  proAyar, proGorunur, noTable, nesne, IS_ID_RE, LLM_HATA, rezervTahmin, rezervAdim, rezervKapat, fiyatOf, musdOf, videoTavanMusd,
  turMax, sahneModel, taslakYaz, arizaYaz, PRO_KILIT_MS, ndjson, kaliteEsik, denetimOzeti, isDenetle, markaGirdi, SAHIP_SQL,
  yonetmenBayatKapat, yonetmenBayatMi, PRO_TUR_UST,
} from "./aivideo-pro.js";
import { PRO_BICIM, PRO_SURE_SN, proBaslikGecer } from "./aivideo-pro-sema.js";
import { proSahneVeri, sahneIstem, sahneOnar, SAHNE_KOD_SEMA, SAHNE_MAX_TOKENS, SAHNE_DENEME_MAX } from "./aivideo-pro-sahne.js";
import { kabukNo, isKabukNo, isKabukYeni } from "./aivideo-pro-kutuphane-doc.js";
import { ozgunBoy } from "./aivideo-pro-metin.js";
import { elestiriDurum } from "./aivideo-pro-sayfa.js";
import { geciciSil, geciciAnahtarlar } from "./aivideo-pro-gecici.js";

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
  try { is = await c.db.prepare(SAHIP_SQL).bind(isId, uid).first(); }
  catch (e) { if (noTable(e)) return { yanit: fail("migration_pending", 503, c.origin) }; throw e; }
  return is ? { is } : { yanit: fail("not_found", 404, c.origin) };
}

// ---- vpux34 (YOL vpux34-5): temas ve gorulmedi (göç 0059) ----
// temas = istemcinin süren işe son teması (ms). /pro/is, /pro/sahne ve /pro/sayfa yazar, en sık TEMAS_ARALIK'ta bir (3 sn'lik yoklama her
// seferinde yazmaz): JS ön denetimi okunan satırla yazımı atlar, UPDATE'in kendisi de koşullu (yarış). Bitmiş işe yazılmaz. gorulmedi =
// iş izlenebilir hâle gelip sahibi henüz açmadı (yazımı vpux35b'de sahne → tur geçişinde); sahibi /pro/is ile açınca NULL olur (aynı UPDATE).
// 0059 uygulanmadıysa (sütun yok) yazım "no such column" → uç 503 migration_pending (mevcut desen). Eski satırda temas NULL: hata yok.
export const TEMAS_ARALIK = 30000;
export const ACIK_DURUM = Object.freeze(["yonetmen", "sahne", "tur"]);
const ACIK_SQL = "durum IN ('yonetmen', 'sahne', 'tur')";
const TEMAS_SQL = `UPDATE aivideo_pro_is SET temas = ? WHERE is_id = ? AND ${ACIK_SQL} AND (temas IS NULL OR temas < ?)`;
const TEMAS_GOR_SQL = `UPDATE aivideo_pro_is SET temas = CASE WHEN ${ACIK_SQL} AND (temas IS NULL OR temas < ?) THEN ? ELSE temas END, gorulmedi = NULL
  WHERE is_id = ? AND ((${ACIK_SQL} AND (temas IS NULL OR temas < ?)) OR gorulmedi IS NOT NULL)`;
export const temasGerek = (is, now = Date.now()) => ACIK_DURUM.includes(is?.durum) && !(Number(is.temas) >= now - TEMAS_ARALIK);
// → null (yazıldı ya da gerek yok) | Response (503 migration_pending). gor: sahibin /pro/is okuması (gorulmedi de temizlenir)
export async function temasYaz(c, is, { gor = false, now = Date.now() } = {}) {
  const gorKalk = gor && is?.gorulmedi !== null && is?.gorulmedi !== undefined;
  if (!temasGerek(is, now) && !gorKalk) return null;
  const sinir = now - TEMAS_ARALIK;
  try {
    if (gor) await c.db.prepare(TEMAS_GOR_SQL).bind(sinir, now, is.is_id, sinir).run();
    else await c.db.prepare(TEMAS_SQL).bind(now, is.is_id, sinir).run();
  } catch (e) { if (noTable(e)) return fail("migration_pending", 503, c.origin); throw e; }
  return null;
}

// vpux35b (YOL vpux35b-3): adımlar kuyrukta mı? 'yonetmen'de tüketici yönetmeni sahiplendiyse (0059 arka sayacı > 0), 'sahne'de ayrıca
// yönetmen adımının sonucu sahne: 1 taşıyorsa (tüketici sahneleri kuyruğa attı; aivideo-pro-arka.js). /pro/is bunu arka: true ile söyler,
// istemci sahne istemez, yoklar. Kuyruğa hiç girmemiş işte (arka 0 ya da sütun yok) sorgu yok, alan yok: yanıt bayt bayt eskisi.
export async function arkaAdimda(c, is) {
  if (!(Number(is?.arka) > 0)) return false;
  if (is.durum === "yonetmen") return true;
  if (is.durum !== "sahne") return false;
  const r = await c.db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 0 AND adim = 'yonet'").bind(is.is_id).first();
  try { return JSON.parse(r?.sonuc || "null")?.sahne === 1; } catch { return false; }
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
  let y = await isYukle(c, a.user.id, body.is_id);
  if (y.yanit) return y.yanit;
  // vpux34: sekme kapanınca kesilen yönetmen işi burada zaman aşımı arızasıyla kapanır (iade/inceleme kaydı tek kez); güncel satır okunur
  const now = Date.now();
  try {
    if (await yonetmenBayatKapat(c, y.is, a.user.id, now)) { y = await isYukle(c, a.user.id, body.is_id); if (y.yanit) return y.yanit; }
  } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  const is = y.is;
  const tm = await temasYaz(c, is, { gor: true, now });
  if (tm) return tm;
  let proje = projeOku(is), sahneler = [], denetimKod = null;
  let g = null;
  try { g = JSON.parse(is.girdi || "null"); } catch { g = null; }
  if (is.durum === "taslak" && is.taslak_neden === "denetim") {
    // vpux23 (Y4): denetimden geçmeyen proje sahneye hiç geçmedi; metni istemciye gitmez (önizleme/indirme/paylaşım yok). Kaldığı yerden
    // sürmede de insan dili kurulabilsin diye ihlal kodları kayıtlı projeden yeniden hesaplanır (deterministik, doğrusal, ≤ 24 sahne)
    // vpux25: "oto" işinde izinli biçim listesi açılışta girdiyle saklanan listedir (oto_izinli; ayar sonradan değişse de kodlar aynı
    // kalır). Listesiz eski işte (vpux25 öncesi) bugünkü pro.oto_beta ayarıyla kurulur; bicim_izinsiz kodu kaybolmasın
    // (vpux211: kural aivideo-pro.js isDenetle'de; ücretsiz tekrar da aynısını kullanır). vpux219: marka sesi açık işte yasak kelime
    // kodu da kurulur (profil hesaptan bugünkü hâliyle okunur; kelime yanıta girmez)
    const o = denetimOzeti(proje, proje ? isDenetle(proje, g, pro, await markaGirdi(c, a, g)) : null);
    proje = o.proje; denetimKod = o.kodlar;
  } else {
    const satir = await sahneSatir(c, is.is_id);
    sahneler = (Array.isArray(proje?.sahneler) ? proje.sahneler : []).filter(s => s && typeof s.id === "string").map(s => {
      const v = proSahneVeri(proje, s.id, kabukNo(g?.kabuk)), r = satir.get(s.id);
      return { id: s.id, sure: v?.sure ?? 0, veri: v?.veri ?? null, kod: r?.kod ?? null, yedek: Number(r?.yedek) === 1, deneme: Number(r?.deneme) || 0 };
    });
  }
  const govde = {
    ok: true, is_id: is.is_id, durum: is.durum, tur_no: Number(is.tur_no), tur_max: turMax(pro), proje, sahneler,
    deneme_hak: Number(is.deneme_hak), iade: Number(is.iade), ariza: is.ariza || null,
    taslak_neden: is.taslak_neden || null, esik: kaliteEsik(pro), puan: await sonPuan(c, is),
    // vpux213 (N4.1 kalıcı, Y6): kullanıcının seçtiği biçim ("oto" ya da biçim; istem dönmez) ve işin çizildiği kabuk sürümü
    girdi_bicim: girdiBicim(g?.bicim), kabuk: kabukOku(g?.kabuk),
    ...(denetimKod && { denetim_kodlari: denetimKod }),
    // vpux216: "Metni düzelt" ile düzeltilmiş iş (girdi.metin.ozgun; özgün metin dönmez, yalnız uzunluğu: istemci sınırı aynı kuralla kurar)
    ...(!denetimKod && metinOzgun(g) && { duzenlendi: true, metin_ozgun: metinOzgun(g) }),
  };
  if (await arkaAdimda(c, is)) govde.arka = true;
  // vpux36: istemci kuyruktaki eleştiriyi yokluyor ({ is_id, tur }) → elestiri { tur, acik, sonuc? }; tur yoksa sorgu ve alan yok
  if (Number.isInteger(body.tur) && body.tur >= 1 && body.tur <= PRO_TUR_UST) govde.elestiri = await elestiriDurum(c, pro, is, body.tur);
  if (await yonetimMi(c, a.user.id)) Object.assign(govde, { usd: Number(is.usd) / 1e6, tavan_usd: videoTavanMusd(pro) / 1e6 });
  return json(govde, 200, origin);
}

// ---- vpux213: Projeler listesi ve silme ----
// Girdi alanları yalnız bilinen değerlerle döner (kayıtlı JSON'daki başka bir şey istemciye sızmaz)
const metinOzgun = g => { const o = ozgunBoy(g?.metin?.ozgun); return Object.keys(o).length ? o : null; };
const girdiBicim = b => b === "oto" || PRO_BICIM.includes(b) ? b : null;
const KABUK_RE = /^kp[0-9]{1,2}\?v=[0-9]{1,4}$/;
const kabukOku = k => typeof k === "string" && KABUK_RE.test(k) ? k : null;
export const LISTE_SAYFA = 30;
export const LISTE_BAYAT_UST = 3;   // vpux34 inceleme 2: liste isteği başı en çok 3 bayat yönetmen kapanışı
// İmleç: son satırın "olusturma_isid"i (opak; anahtar kümesi sayfalaması, aynı milisaniyede açılan işler is_id ile ayrılır)
const IMLEC_RE = /^([0-9]{1,16})_([0-9a-f]{32})$/;
// JSON yalnız SQL'de (json_extract; Worker'da JSON.parse yok, CPU küçük). json_valid: bozuk satır tüm sorguyu düşürmesin. Saklama süresi
// vpux22 ile aynı (PRO_SAKLAMA_GUN, açılıştan sayılır): sınırı geçmiş ama saatlik temizliği henüz koşmamış iş de listede görünmez.
// proje_boy yalnız denetim taslağında (başlık kuralı: proBaslikGecer; ham proje.bicim burç işareti kuralı için). Dizin: idx_aivideo_pro_is_kul.
// vpux34: süren işler de (yonetmen/sahne/tur; Projeler rozeti "Hazırlanıyor" / "Kalite turları bekliyor · n/m"); ariza ve silindi yok.
// Yeni sütun okunmaz: liste 0059'dan bağımsız (bayat yönetmen kapanışı da yeni sütun istemez).
export const LISTE_DURUM = Object.freeze(["bitti", "taslak", ...ACIK_DURUM]);
const LISTE_SQL = `SELECT is_id, durum, taslak_neden, olusturma, kaynak_is, tur_no,
    CASE WHEN json_valid(girdi) THEN json_extract(girdi, '$.bicim') END AS bicim,
    CASE WHEN json_valid(girdi) THEN json_extract(girdi, '$.sure_sn') END AS sure,
    CASE WHEN json_valid(girdi) THEN json_extract(girdi, '$.kabuk') END AS kabuk,
    CASE WHEN json_valid(proje) THEN json_extract(proje, '$.baslik') END AS baslik,
    CASE WHEN json_valid(proje) THEN json_extract(proje, '$.bicim') END AS proje_bicim,
    CASE WHEN taslak_neden = 'denetim' THEN length(CAST(proje AS BLOB)) END AS proje_boy,
    proje IS NULL AS projesiz
  FROM aivideo_pro_is
  WHERE kullanici = ? AND durum IN ('bitti', 'taslak', 'yonetmen', 'sahne', 'tur') AND olusturma >= ?
    AND (? IS NULL OR olusturma < ? OR (olusturma = ? AND is_id < ?))
  ORDER BY olusturma DESC, is_id DESC LIMIT ?`;

const listeSatir = r => {
  const denetim = r.durum === "taslak" && r.taslak_neden === "denetim";
  const baslik = typeof r.baslik === "string" && r.baslik && (!denetim || proBaslikGecer(r.baslik, r.proje_boy, r.proje_bicim)) ? r.baslik : null;
  const sure = Number(r.sure);
  return {
    is_id: r.is_id, durum: r.durum, taslak_neden: r.taslak_neden || null, bicim: girdiBicim(r.bicim),
    proje_bicim: PRO_BICIM.includes(r.proje_bicim) ? r.proje_bicim : null, sure: PRO_SURE_SN.includes(sure) ? sure : null,
    baslik, olusturma: Number(r.olusturma), kaynak_is: r.kaynak_is || null, kabuk: kabukOku(r.kabuk), tur_no: Math.max(0, Number(r.tur_no) || 0),
  };
};

// ---- vpux38: özet ({ ozet: 1 }) — Genel bakış "Bekleyenler" kartı ve kabuk bildirimi (aivideo-pro-bildirim.js) ----
// Tek ifade, yalnız sayılar (başlık, istem, proje metni dönmez); dizin idx_aivideo_pro_is_kul (kullanici, olusturma). Yazım yok: bayat yönetmen
// kapanışı (/pro/is ve tam liste yapar) burada çalışmaz; özet onu zaten süren saymaz. Saklama sınırı tam listeyle aynı (PRO_SAKLAMA_GUN).
//   suruyor: kullanıcının beklediği iş — taze yönetmen (yonetmenBayatMi'nin tersi: proje var ya da PRO_KILIT_MS dolmadı); sahnede iş ya
//            kuyrukta (arka > 0, açılıştan OZET_ARKA_MS içinde: bekçi zinciri en çok 3 tur) ya da tarayıcı son OZET_TEMAS_MS'te dokundu
//            (tarayıcı yolu; sekme kapanınca sahneler ilerlemez, "hazırlanıyor" demek yanlış olur). Kalite turunu bekleyen 'tur' işi sayılmaz
//            (izlenebilir; Projeler rozeti söyler).
//   hazir:   izlenebilir hâle gelip sahibinin henüz açmadığı iş (gorulmedi dolu; /pro/is ile açınca NULL olur). hazir_son: en yeni gorulmedi (ms)
//            — kabuk bildirimi aynı işi iki kez duyurmasın diye (yoksa null).
// 0059 uygulanmadıysa (sütun yok) 503 migration_pending (mevcut desen).
export const OZET_TEMAS_MS = 4 * TEMAS_ARALIK;   // 120 sn: tarayıcı yolu en sık 30 sn'de bir temas yazar
export const OZET_ARKA_MS = 30 * 60000;
const OZET_HAZIR = "gorulmedi IS NOT NULL AND durum IN ('tur', 'bitti', 'taslak')";
const OZET_SQL = `SELECT
    COALESCE(SUM(CASE WHEN durum = 'yonetmen' AND (proje IS NOT NULL OR olusturma >= ?) THEN 1
      WHEN durum = 'sahne' AND ((arka > 0 AND olusturma >= ?) OR temas >= ?) THEN 1 ELSE 0 END), 0) AS suruyor,
    COALESCE(SUM(CASE WHEN ${OZET_HAZIR} THEN 1 ELSE 0 END), 0) AS hazir,
    MAX(CASE WHEN ${OZET_HAZIR} THEN gorulmedi END) AS hazir_son
  FROM aivideo_pro_is
  WHERE kullanici = ? AND olusturma >= ? AND durum IN ('yonetmen', 'sahne', 'tur', 'bitti', 'taslak')`;
async function proOzet(c, uid, now = Date.now()) {
  let r;
  try {
    r = await c.db.prepare(OZET_SQL).bind(now - PRO_KILIT_MS, now - OZET_ARKA_MS, now - OZET_TEMAS_MS, uid, now - PRO_SAKLAMA_GUN * 864e5).first();
  } catch (e) { if (noTable(e)) return fail("migration_pending", 503, c.origin); throw e; }
  const son = Number(r?.hazir_son);
  return json({ ok: true, suruyor: Number(r?.suruyor) || 0, hazir: Number(r?.hazir) || 0, hazir_son: son > 0 ? son : null }, 200, c.origin);
}

export async function proListeRoute(c) {
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a, pro } = on, { origin } = c, body = c.body ?? {};
  if (!nesne(body)) return fail("bad_input", 400, origin, { field: "json" });
  if (body.ozet !== undefined) return body.ozet === 1 ? proOzet(c, a.user.id) : fail("bad_input", 400, origin, { field: "ozet" });
  let im = null;
  if (body.imlec !== undefined && body.imlec !== null && body.imlec !== "") {
    const m = typeof body.imlec === "string" && IMLEC_RE.exec(body.imlec);
    if (!m) return fail("bad_input", 400, origin, { field: "imlec" });
    im = { t: Number(m[1]), id: m[2] };
  }
  const sinir = Date.now() - PRO_SAKLAMA_GUN * 864e5;
  let results;
  try {
    ({ results = [] } = await c.db.prepare(LISTE_SQL)
      .bind(a.user.id, sinir, im ? 1 : null, im?.t ?? 0, im?.t ?? 0, im?.id ?? "", LISTE_SAYFA + 1).all());
  } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  const sayfa = results.slice(0, LISTE_SAYFA), kapanan = new Set(), now = Date.now();
  // vpux34 inceleme 2: plan aşamasında sekmesi kapanan iş tarayıcı kaydına hiç girmez (kayıt yönetmen yanıtıyla yazılır), açılıştaki devam
  // onu tetiklemez; liste de onu 30 gün "Hazırlanıyor" göstermesin. Bayat yönetmen satırı /pro/is ile aynı yardımcıyla kapanır (aynı iade,
  // koşullu UPDATE: tek kez) ve listeden düşer (ariza listelenmez). İstek başı en çok LISTE_BAYAT_UST kapanış (CPU/D1 sınırlı; kalanı
  // sonraki listede ya da /pro/is'te). Okuma yolu: kapanış hatası listeyi düşürmez, satır süren olarak kalır, /pro/is yeniden dener.
  let bayatN = 0;
  for (const r of sayfa) {
    if (bayatN >= LISTE_BAYAT_UST) break;
    const is = { is_id: r.is_id, durum: r.durum, proje: Number(r.projesiz) === 1 ? null : true, olusturma: r.olusturma };
    if (!yonetmenBayatMi(is, now)) continue;
    bayatN++;
    try { if (await yonetmenBayatKapat(c, is, a.user.id, now)) kapanan.add(r.is_id); } catch { /* satır kalır */ }
  }
  const isler = sayfa.filter(r => !kapanan.has(r.is_id)).map(listeSatir);
  const son = sayfa[sayfa.length - 1];   // imleç süzülmeden önceki son satırdan: sayfalama kaymaz
  const imlec = results.length > LISTE_SAYFA ? `${son.olusturma}_${son.is_id}` : null;
  return json({ ok: true, isler, imlec, saklama_gun: PRO_SAKLAMA_GUN, tur_max: turMax(pro) }, 200, origin);
}

// Sil: bitmiş iş (bitti/taslak) ve vpux34'ten beri kalite turlarını bekleyen iş (tur; D8: tarayıcı dönmezse 30 gün bekler, kullanıcı
// Projeler'den kaldırabilsin). yonetmen/sahne ve arıza → 409 durum (adımların yazımı ve arıza/iade kaydı korunur); eski sekmeden açık
// kalmış taze adım (ör. süren eleştiri) → 409 suruyor. Silinen iş her uçta 404 (SAHIP_SQL); ikinci silme de 404. Kişisel alanlar vpux22
// saklamasıyla aynı (generate.js PRO_SIL; ilk ifadenin durum listesi bununla eş, test); ölçüm alanları kalır.
export const SIL_DURUM = Object.freeze(["bitti", "taslak", "tur"]);
export async function proSilRoute(c) {
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a } = on, { body, origin } = c;
  if (!nesne(body)) return fail("bad_input", 400, origin, { field: "json" });
  const y = await isYukle(c, a.user.id, body.is_id);
  if (y.yanit) return y.yanit;
  if (!SIL_DURUM.includes(y.is.durum)) return fail("durum", 409, origin, { durum: y.is.durum });
  const isId = y.is.is_id, kilitSinir = Date.now() - PRO_KILIT_MS;
  let r;
  try { r = await c.db.batch(proSilIfadeleri(c.db, isId, a.user.id, kilitSinir)); }
  catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (Number(r?.[0]?.meta?.changes) !== 1) {
    // eski sekmede bir adım hâlâ sürüyorsa (≤ PRO_KILIT_MS) 409 suruyor: istemci biraz sonra yeniden dener; değilse durum değişti
    const acik = await c.db.prepare("SELECT 1 AS x FROM aivideo_pro_adim WHERE is_id = ? AND sonuc IS NULL AND zaman > ? LIMIT 1").bind(isId, kilitSinir).first();
    return acik ? fail("suruyor", 409, origin) : fail("durum", 409, origin);
  }
  // vpux36 (D4): eleştiri kuyruğunun geçici temas sayfaları (R2 gecici/avpro/<is>/<tur>.png) da gider; düşerse cron temizliği (45 dk eşik, 5 dk'da bir) ≤ 1 sa'te siler
  await geciciSil(c.env, geciciAnahtarlar(isId)).catch(e => console.log("avpro sil gecici", String(e?.message || e).slice(0, 80)));
  return json({ ok: true, is_id: isId, silindi: true }, 200, origin);
}

// ---- /pro/sahne ----
const sahneGovde = (sahne, r, durum, tekrar, hata = null) => ({
  ok: true, sahne, kod: r.kod ?? null, yedek: Number(r.yedek) === 1, deneme: Number(r.deneme) || 0, hata, durum, tekrar,
});

// vpux35b (YOL vpux35b-1): kuyruk tüketicisi de çağırır (aivideo-pro-arka.js, mesaj başına bir deneme). o.arka: son sahnenin 'tur' geçişi
// gorulmedi = now da yazar (iş izlenebilir; sahibi /pro/is ile açınca NULL). o.deneme: mesajın denemesi; satırdaki deneme başkaysa (o deneme
// bitti ya da başka mesaj ilerletti) 409 eski_deneme, LLM yok. Tarayıcı yolu (o boş) SQL ve yanıtıyla bayt bayt eskisi.
export const TUR_GECIS_SQL = `UPDATE aivideo_pro_is SET durum = 'tur' WHERE is_id = ? AND durum = 'sahne'
    AND (SELECT COUNT(*) FROM aivideo_pro_sahne WHERE is_id = ? AND (kod IS NOT NULL OR yedek = 1)) >= ?`;
export const TUR_GECIS_ARKA_SQL = `UPDATE aivideo_pro_is SET durum = 'tur', gorulmedi = ? WHERE is_id = ? AND durum = 'sahne'
    AND (SELECT COUNT(*) FROM aivideo_pro_sahne WHERE is_id = ? AND (kod IS NOT NULL OR yedek = 1)) >= ?`;
export const turGecisArka = (c, isId, n, now = Date.now()) => c.db.prepare(TUR_GECIS_ARKA_SQL).bind(now, isId, isId, n).run();
export async function sahneYaz(c, a, pro, is, sahneId, ilerle, o = {}) {
  const isId = is.is_id;
  const r0 = await c.db.prepare("SELECT kod, deneme, yedek FROM aivideo_pro_sahne WHERE is_id = ? AND sahne = ?").bind(isId, sahneId).first();
  if (r0 && (r0.kod !== null || Number(r0.yedek) === 1)) return yanit(200, sahneGovde(sahneId, r0, is.durum, true));
  if (is.durum !== "sahne") return hataYanit("durum", 409, { durum: is.durum });
  if (o.deneme !== undefined && (Number(r0?.deneme) || 0) !== o.deneme) return hataYanit("eski_deneme", 409);
  const proje = projeOku(is);
  const kabukY = isKabukYeni(is), v = proje && proSahneVeri(proje, sahneId, isKabukNo(is));
  if (!v) return hataYanit("sahne_yok", 404);
  const deneme = Number(r0?.deneme) || 0;
  // yeniden yazımda önceki denemenin denetim hatası istemde (kayıtlı sonuçtan yeniden hesaplanır; ek LLM yok)
  let onceki = "";
  if (deneme > 0) {
    const p = await c.db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 0 AND adim = ?").bind(isId, `sahne:${sahneId}:${deneme - 1}`).first();
    try { const o = JSON.parse(p?.sonuc || "null"); onceki = o?.red ? "model reddi" : sahneOnar(o?.kod).hata || ""; } catch { onceki = ""; }
  }
  const { model, effort } = sahneModel(pro);
  const istem = sahneIstem(proje, sahneId, v.veri, onceki, null, kabukY, is.girdi);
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
  // vpux213: iş bu arada silindiyse (/pro/sil) kod yazılmaz (adım sonucu ile bu yazım arasındaki dar aralık; silinen işin içeriği geri gelmez)
  await c.db.prepare(`INSERT INTO aivideo_pro_sahne (is_id, sahne, kod, deneme, yedek, guncelleme) SELECT ?, ?, ?, ?, ?, ?
    WHERE NOT EXISTS (SELECT 1 FROM aivideo_pro_is WHERE is_id = ? AND durum = 'silindi')
    ON CONFLICT(is_id, sahne) DO UPDATE SET kod = excluded.kod, deneme = excluded.deneme, yedek = excluded.yedek, guncelleme = excluded.guncelleme
    WHERE aivideo_pro_sahne.deneme = ? AND aivideo_pro_sahne.kod IS NULL AND aivideo_pro_sahne.yedek = 0`)
    .bind(isId, sahneId, d.ok ? d.kod : null, yeni, yedek, now, isId, deneme).run();
  // her sahnenin kodu ya da yedeği varsa iş eleştiri turlarına geçer
  const n = proje.sahneler.length;
  if (o.arka) await turGecisArka(c, isId, n, now);
  else await c.db.prepare(TUR_GECIS_SQL).bind(isId, isId, n).run();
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
  const tm = await temasYaz(c, y.is);   // vpux34
  if (tm) return tm;
  const calis = ilerle => sahneYaz(c, a, pro, y.is, body.sahne, ilerle);
  if (body.akis === true) return ndjson(c, calis);
  const s = await calis();
  return json(s.govde, s.durum, origin);
}
