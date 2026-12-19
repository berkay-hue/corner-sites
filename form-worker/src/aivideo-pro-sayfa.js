// AI Video Pro (F19-6 + F19-7, plan ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.2 d–e, §2.4, §3) — temas sayfası yükleme + eleştiri/yama döngüsü.
//   POST /gen/aivideo/pro/imza  { is_id, tur_no, sha256, kurallar? } → { imza }   (yalnız sıradaki tur; kurallar = tarayıcının ölçümü)
//   POST /gen/aivideo/pro/sayfa?is=&tur=&imza=[&akis=1]  gövde: ham PNG (≤1,5 MB)  → eleştiri + sunucuda uygulanmış yamalar
// İmza: HMAC-SHA256(is_id|tur_no|sha256), anahtar mevcut GEN_SALT'tan HKDF ile türetilir (yeni secret yok; genEnabled zaten GEN_SALT'ı
// şart koşar). Yükleme yolu ikili gövdeyi JSON'a çevirmez; imza gövdenin gerçek SHA-256'sına bağlıdır (başka/değiştirilmiş PNG 403).
// PNG çözülmez (10 ms CPU): yalnız 8 baytlık imza denetlenir, bayt dizisi base64'e çevrilip Opus'a görsel blok olarak gider.
// Kalite kapısı ve tur sayısı sunucudadır (AIVIDEO_F18.pro esik/tur); istemci yalnız sıradaki turu gönderebilir.

import { json, fail } from "./generate.js";
import { nesne, IS_ID_RE, turMax, kaliteEsik, elestiriModel, TASLAK_SET, ndjson, PRO_TUR_UST } from "./aivideo-pro.js";
import { proOn, isYukle, llmAdim, projeOku } from "./aivideo-pro-is.js";
import { yamaUygula, utf8 } from "./aivideo-pro-yama.js";
import { elestiriIstem, elestiriTemizle, ELESTIRI_SEMA, ELESTIRI_MAX_TOKENS, KURAL_MAX, PRO_ELESTIRI_SURUM } from "./aivideo-pro-elestir.js";

export const SAYFA_MAX = 1572864;   // 1,5 MB (generate.js BODY_MAX.aivideo_pro_sayfa ile eş)
export const PNG_IMZA = Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const HEX64 = /^[0-9a-f]{64}$/, TUR_RE = /^[1-9]$/;
const enc = new TextEncoder();
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
const hexBayt = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16));

// HKDF(GEN_SALT) → HMAC anahtarı; izolat başına önbellek (GEN_SALT değişirse yeniden türetilir)
let anahtarOnb = null;
export async function imzaAnahtar(env) {
  const salt = String(env.GEN_SALT || "");
  if (!salt) throw new Error("GEN_SALT yok");
  if (anahtarOnb?.salt === salt) return anahtarOnb.key;
  const ham = await crypto.subtle.importKey("raw", enc.encode(salt), "HKDF", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: enc.encode("smc-avpro"), info: enc.encode("avpro-sayfa-v1") },
    ham, { name: "HMAC", hash: "SHA-256", length: 256 }, false, ["sign", "verify"]);
  anahtarOnb = { salt, key };
  return key;
}
export const imzaMetni = (isId, tur, sha) => enc.encode(`${isId}|${tur}|${sha}`);
export async function imzala(env, isId, tur, sha) { return hex(await crypto.subtle.sign("HMAC", await imzaAnahtar(env), imzaMetni(isId, tur, sha))); }

export const pngMi = u8 => u8 instanceof Uint8Array && u8.length >= PNG_IMZA.length && PNG_IMZA.every((b, i) => u8[i] === b);

// Bayt → base64 (çözmeden). Uint8Array.prototype.toBase64 varsa yerel; yoksa 32 KB'lık parçalarla btoa.
export function b64(u8, yerelKullan = true) {
  if (yerelKullan && typeof u8.toBase64 === "function") return u8.toBase64();
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

const sahneKodlari = async (c, isId, proje) => {
  const { results = [] } = await c.db.prepare("SELECT sahne, kod, yedek FROM aivideo_pro_sahne WHERE is_id = ?").bind(isId).all();
  const m = new Map(results.map(r => [r.sahne, r]));
  return (Array.isArray(proje?.sahneler) ? proje.sahneler : []).filter(s => s && typeof s.id === "string")
    .map(s => ({ id: s.id, kod: m.get(s.id)?.kod ?? null, yedek: Number(m.get(s.id)?.yedek) === 1 }));
};
const adimOku = async (c, isId, tur, adim) => {
  const r = await c.db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = ?").bind(isId, tur, adim).first();
  try { return JSON.parse(r?.sonuc ?? "null"); } catch { return null; }
};

// ---- /pro/imza ----
export async function proImzaRoute(c) {
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a, pro } = on, { body, origin } = c;
  if (!nesne(body)) return fail("bad_input", 400, origin, { field: "json" });
  const { tur_no: tur, sha256: sha, kurallar } = body;
  if (!Number.isInteger(tur) || tur < 1 || tur > PRO_TUR_UST) return fail("bad_input", 400, origin, { field: "tur_no" });
  if (typeof sha !== "string" || !HEX64.test(sha)) return fail("bad_input", 400, origin, { field: "sha256" });
  let kural = null;
  if (kurallar !== undefined && kurallar !== null) {
    if (!nesne(kurallar)) return fail("bad_input", 400, origin, { field: "kurallar" });
    kural = JSON.stringify(kurallar);
    if (utf8(kural) > KURAL_MAX) return fail("bad_input", 400, origin, { field: "kurallar", max: KURAL_MAX });
  }
  const y = await isYukle(c, a.user.id, body.is_id);
  if (y.yanit) return y.yanit;
  const is = y.is;
  if (is.durum !== "tur") return fail("durum", 409, origin, { durum: is.durum });
  if (tur !== Number(is.tur_no) + 1 || tur > turMax(pro)) return fail("tur_sira", 409, origin, { tur_no: Number(is.tur_no), tur_max: turMax(pro) });
  if (kural !== null) {
    await c.db.prepare("INSERT OR REPLACE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, ?, 'kurallar', ?, 0, ?)")
      .bind(is.is_id, tur, kural, Date.now()).run();
  }
  return json({ ok: true, is_id: is.is_id, tur_no: tur, imza: await imzala(c.env, is.is_id, tur, sha) }, 200, origin);
}

// ---- /pro/sayfa ----
const sayfaGovde = (is, pro, tur, durum, e, yama, sahneler, tekrar) => ({
  ok: true, is_id: is.is_id, tur, tur_max: turMax(pro), durum, surum: PRO_ELESTIRI_SURUM,
  puan: e?.puan ?? 0, esik: kaliteEsik(pro), bitti: e?.bitti === true, notlar: e?.notlar ?? "", yamalar: e?.yamalar ?? [],
  uygulanan: yama?.uygulanan ?? [], hatalar: yama?.hatalar ?? [], sahneler, deneme_hak: Number(is.deneme_hak) || 0, tekrar,
});

async function tekrarYanit(c, pro, isId, uid, tur) {
  const { is } = await isYukle(c, uid, isId);
  const e = elestiriTemizle(await adimOku(c, isId, tur, "elestiri"));
  const yama = await adimOku(c, isId, tur, "yama");
  return { durum: 200, govde: sayfaGovde(is, pro, tur, is.durum, e, yama, await sahneKodlari(c, isId, projeOku(is)), true) };
}

async function sayfaIsle(c, a, pro, is, tur, sha, png, ilerle) {
  const isId = is.is_id, uid = a.user.id;
  if (Number(is.tur_no) === tur && is.son_hash === sha) return tekrarYanit(c, pro, isId, uid, tur);
  const tm = turMax(pro);
  if (is.durum !== "tur") return { durum: 409, govde: { ok: false, error: "durum", charged: false, durum: is.durum } };
  if (Number(is.tur_no) !== tur - 1 || tur > tm) return { durum: 409, govde: { ok: false, error: "tur_sira", charged: false, tur_no: Number(is.tur_no), tur_max: tm } };
  const proje = projeOku(is);
  const sahneler = await sahneKodlari(c, isId, proje);
  const kurallar = await adimOku(c, isId, tur, "kurallar");
  const istem = elestiriIstem({ proje, sahneler, kurallar, png64: b64(png), tur, turMax: tm });
  const { model, effort } = elestiriModel(pro);
  const r = await llmAdim(c, a, pro, is, tur, "elestiri", { istem, schema: ELESTIRI_SEMA, maxTokens: ELESTIRI_MAX_TOKENS, model, effort,
    ozellik: "avpro_elestiri", durum: "tur", ilerle });
  if (r.hata) return { durum: r.hata[1], govde: { ok: false, error: r.hata[0], charged: false, ...(r.hata[2] || {}) } };
  const e = elestiriTemizle(r.obj);
  const y = yamaUygula(sahneler, e.yamalar);
  const son = tur >= tm, now = Date.now();
  // kalite kapısı sunucuda: eşik + (model bitti dedi ya da son tur) → bitti; kapı geçilmeden döngü biterse taslak (iadesiz, 1 ücretsiz deneme)
  const yeni = e.puan >= kaliteEsik(pro) && (e.bitti || son) ? "bitti" : e.bitti || son ? "taslak" : "tur";
  const set = yeni === "bitti" ? ["durum = 'bitti', bitis = ?", [now]] : yeni === "taslak" ? [TASLAK_SET, [now]] : ["durum = 'tur'", []];
  const yamaKayit = { uygulanan: y.uygulanan, hatalar: y.hatalar };
  const degisen = new Set(y.uygulanan.map(i => e.yamalar[i]?.sahne));
  // bekçi: istek başına rastgele yazım işareti. Sahne/yama yazımları yalnız BU istekte ana UPDATE uygulandıysa geçer; aynı (tur, sha)
  // eşzamanlı ikinci istek (eski is okuyup erken tekrar denetimini geçen) zaten yamalı kodu bir kez daha yamalayamaz.
  const yazim = hex(crypto.getRandomValues(new Uint8Array(16)));
  const bekci = "EXISTS (SELECT 1 FROM aivideo_pro_is WHERE is_id = ? AND yazim = ?)";
  const sorgular = [
    c.db.prepare(`UPDATE aivideo_pro_is SET tur_no = ?, son_hash = ?, yazim = ?, ${set[0]} WHERE is_id = ? AND durum = 'tur' AND tur_no = ?`)
      .bind(tur, sha, yazim, ...set[1], isId, tur - 1),
    ...y.sahneler.filter(s => degisen.has(s.id)).map(s =>
      c.db.prepare(`UPDATE aivideo_pro_sahne SET kod = ?, guncelleme = ? WHERE is_id = ? AND sahne = ? AND ${bekci}`)
        .bind(s.kod, now, isId, s.id, isId, yazim)),
    c.db.prepare(`INSERT OR REPLACE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) SELECT ?, ?, 'yama', ?, 0, ? WHERE ${bekci}`)
      .bind(isId, tur, JSON.stringify(yamaKayit), now, isId, yazim),
  ];
  const sonuc = await c.db.batch(sorgular);
  if (Number(sonuc?.[0]?.meta?.changes) !== 1) {
    // yarış: aynı PNG başka istekle işlendiyse kayıtlı sonuç; başka bir tur işlendiyse sıra hatası
    const s = await c.db.prepare("SELECT tur_no, son_hash FROM aivideo_pro_is WHERE is_id = ?").bind(isId).first();
    if (Number(s?.tur_no) === tur && s?.son_hash === sha) return tekrarYanit(c, pro, isId, uid, tur);
    return { durum: 409, govde: { ok: false, error: "tur_sira", charged: false } };
  }
  const guncel = { ...is, deneme_hak: yeni === "taslak" && !is.kaynak_is && Number(is.deneme_hak) === 0 ? 1 : is.deneme_hak };
  return { durum: 200, govde: sayfaGovde(guncel, pro, tur, yeni, e, yamaKayit, y.sahneler.map(s => ({ id: s.id, kod: s.kod, yedek: s.yedek })), r.tekrar === true) };
}

export async function proSayfaRoute(c) {
  const { origin, query, body } = c;
  // oturum önce: kimliksiz istek gövde özeti (CPU) harcatamaz
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a, pro } = on;
  const isId = query?.get("is") || "", turS = query?.get("tur") || "", imza = query?.get("imza") || "";
  if (!IS_ID_RE.test(isId)) return fail("bad_input", 400, origin, { field: "is_id" });
  if (!TUR_RE.test(turS) || Number(turS) > PRO_TUR_UST) return fail("bad_input", 400, origin, { field: "tur" });
  if (!HEX64.test(imza)) return fail("bad_input", 400, origin, { field: "imza" });
  if (!pngMi(body) || body.length > SAYFA_MAX) return fail("bad_input", 400, origin, { field: "png" });
  const tur = Number(turS);
  const sha = hex(await crypto.subtle.digest("SHA-256", body));
  if (!(await crypto.subtle.verify("HMAC", await imzaAnahtar(c.env), hexBayt(imza), imzaMetni(isId, tur, sha)))) return fail("imza", 403, origin);
  const y = await isYukle(c, a.user.id, isId);
  if (y.yanit) return y.yanit;
  const calis = ilerle => sayfaIsle(c, a, pro, y.is, tur, sha, body, ilerle);
  if (query.get("akis") === "1") return ndjson(c, calis);
  const s = await calis();
  return json(s.govde, s.durum, origin);
}
