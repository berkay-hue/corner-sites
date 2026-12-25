// Viral Pro arka plan (vpux35a, vpux3/YOL.md §1(b) vpux35a) — kuyruk tüketicisi. Kuyruk smc-avpro (bağlama AVPRO_Q; wrangler.toml), mesaj başına
// tek adım (max_batch_size 1). Bu fazda iki adım var:
//   yonet: /pro/yonet'in arka yolu (aivideo-pro.js proYonetRoute → yonetAc + arkaGonder) HTTP'de rezervi, deneme hakkını ve iş satırını
//          yazdı; burada yönetmen çağrısı, ölçüm, denetim, onarım turu, rezerv kapanışı ve iş güncellemesi (yonetKos, HTTP ile aynı işlev).
//   dene:  LLM'siz, D1'e yazmayan canlı ölçüm (en çok 40 okuma + bekleme; sonuç yalnız günlükte). Yalnız hesap sahibinin panelden/API'den
//          attığı mesajla gelir: worker bu adımı hiç üretmez.
// Cloudflare ücretsiz plan: tüketici de 10 ms CPU (LLM beklemesi sayılmaz, duvar 15 dk), çağrı başı 50 D1 sorgusu, mesaj ≤ 128 KB.
// Oturum yok: bağlam { env, db, io: { fetch }, origin, ctx }, a = { user: { id: is.kullanici }, site }. Kapı proGorunurUid.
// Sahiplik (çift teslim, yeniden deneme): aivideo_pro_adim (is_id, 0, 'yonet') satırı — llmAdim'in INSERT OR IGNORE + bayat kilit deseni
// (aivideo-pro-is.js). yazim sütunu kullanılmaz (anlamı tur yazım işareti, göç 0047). Taze sahip varken ikinci LLM çağrısı yok: mesaj
// ARKA_TEKRAR_SN sonra yeniden denenir (kilit PRO_KILIT_MS'ten sonra devralınır). Tek açık iş kilidi değişmez: rezervin bas'ı çağrı
// başında yenilenir (onarım turundaki gibi) ama yalnız kullanıcının başka taze yönetmen kilidi yoksa; kilit tutulamıyorsa LLM çağrılmaz,
// iş vpux34'ün bayat yönetmen yoluyla (zaman arızası + iade, tek kez) kapanır. max_retries biterse de aynı yol işi kapatır.
// Maliyet kapıları aynı işlevlerle: rezerv HTTP'de rezervAl (havuz + kilit + günlük adet), onarım turu rezervAdim + video tavanı (yonetKos).
// Devralmada (önceki teslim yarıda öldü, rezervi açık kaldı) ölü çağrının tahmini gün boyu sayılır: havuzdan rezervAdim ile ek pay alınır
// ve o tutarla kapanır (temkinli; havuz doluysa LLM çağrılmaz).
// inceleme 4: LLM çağrılmayan erken çıkışlar HTTP'nin açtığı rezervi açık bırakmaz (tek açık iş kilidi 5 dk boyunca boşuna tutulmasın,
// havuz payı gün boyu boşuna sayılmasın): hiç teslim başlamadıysa 0 ile, ölü teslim varsa temkinli tahminle; taze sahip sürüyorsa dokunulmaz.
// Kapanış yalnız açık rezervde (bitti = 0): yonetKos'un kapattığı rezervin ölçüsü ezilmez.
import { proAyar, proGorunurUid, yonetIstem, yonetKos, yonetmenBayatKapat, oncekiProje, markaGirdi, rezervAdim, rezervKapat, noTable, nesne,
  IS_ID_RE, PRO_KILIT_MS, ARKA_ADIM, ARKA_ADIM_AL, arkaAdimBitir as adimBitir, arkaAdimSonuc } from "./aivideo-pro.js";
import { proOtoIzinliIstem } from "./aivideo-pro-oto.js";
import { kancaAdaySuz } from "./aivideo-pro-sema.js";
import { ARASTIR_KUYRUK_MS } from "./aivideo-pro-arastir.js";

export const ARKA_KUYRUK = "smc-avpro";
export const ARKA_TEKRAR_SN = 310;        // PRO_KILIT_MS (300 sn) + 10 sn: bayat adım kilidi devralınabilir
export const ARKA_ORIGIN = "https://app.socialmediacorner.co";
const SMC_APP = "app.socialmediacorner.co";
export { ARKA_ADIM };
export const DENE_SORGU_MAX = 40, DENE_BEKLE_MAX = 600000;   // dene: 40 okuma (+ yok yazım), en çok 10 dk bekleme (duvar 15 dk)

const kirp = (v, alt, ust) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(ust, Math.max(alt, n)) : alt; };
const log = (ne, e) => console.log("avpro arka " + ne, String(e?.message || e).slice(0, 100));

export const arkaBaglam = (env, o = {}) => ({ env, db: env.DB, io: { fetch: o.fetch || ((u, i) => fetch(u, i)) }, origin: ARKA_ORIGIN, ctx: o.ctx });

// Adım sahipliği → "yeni" | "devral" | "kayitli" | "suruyor"
const ADIM_OKU = "SELECT sonuc, zaman FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 0 AND adim = ?";
async function adimAl(c, isId, now) {
  const al = await c.db.prepare(ARKA_ADIM_AL).bind(isId, ARKA_ADIM, now).run();
  if (Number(al?.meta?.changes) === 1) return "yeni";
  const r = await c.db.prepare(ADIM_OKU).bind(isId, ARKA_ADIM).first();
  if (r && r.sonuc !== null && r.sonuc !== undefined) return "kayitli";
  if (!r || now - Number(r.zaman) < PRO_KILIT_MS) return "suruyor";
  const d = await c.db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ? AND tur_no = 0 AND adim = ? AND sonuc IS NULL AND zaman = ?")
    .bind(now, isId, ARKA_ADIM, r.zaman).run();
  return Number(d?.meta?.changes) === 1 ? "devral" : "suruyor";
}
const adimTazele = (c, isId, zaman) => c.db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ? AND tur_no = 0 AND adim = ? AND sonuc IS NULL")
  .bind(zaman, isId, ARKA_ADIM).run().catch(e => log("adim", e));

// inceleme 4: açık rezervi kapatır (yalnız bitti = 0; kullanıcı ve yönetmen rezervi koşullu). kalan = gün boyu sayılacak pay.
const REZ_ACIK_KAPAT = "UPDATE aivideo_pro_rezerv SET bitti = 1, musd = ? WHERE id = ? AND user_id = ? AND adim = 0 AND bitti = 0";
const acikKapat = (c, rezId, uid, kalan) => c.db.prepare(REZ_ACIK_KAPAT).bind(Math.max(0, Math.ceil(kalan)), rezId, uid).run().catch(e => log("rezerv", e));
// Sahiplik alınmadan çıkılan yollar (iş kapanmış, erişim yok): adım satırı yoksa hiç LLM çağrılmadı (0); taze sahip sürüyorsa dokunulmaz
// (onun finally'si kapatır); bayat ya da bitmiş satırda temkinli tahmin kalır.
async function sahipsizKapat(c, m, uid, now) {
  const r = await c.db.prepare(ADIM_OKU).bind(m.is_id, ARKA_ADIM).first();
  if (r && (r.sonuc === null || r.sonuc === undefined) && now - Number(r.zaman) < PRO_KILIT_MS) return;
  await acikKapat(c, m.rez.id, uid, r ? Number(m.rez.musd) || 0 : 0);
}

// Rezervin kilidini çağrı başında yeniler (bas = now). Koşullar: rezerv bu kullanıcının açık yönetmen rezervi; kullanıcının başka taze yönetmen
// kilidi yok (tek açık iş); devralmada önceki sahibin kilidi de bayat (onarım turu bas'ı yeniler: hâlâ süren eski teslim korunur).
// → "tamam" | "suruyor" (devral, eski sahip taze) | "yok" (rezerv kapanmış ya da başka iş kilidi tutuyor)
const KILIT_TAZE = `UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ? AND user_id = ? AND adim = 0 AND bitti = 0 AND (? = 0 OR bas <= ?)
  AND NOT EXISTS (SELECT 1 FROM aivideo_pro_rezerv WHERE user_id = ? AND adim = 0 AND bitti = 0 AND bas > ? AND id != ?)`;
async function kilitTazele(c, rezId, uid, devral, now) {
  const esik = now - PRO_KILIT_MS;
  const r = await c.db.prepare(KILIT_TAZE).bind(now, rezId, uid, devral ? 1 : 0, esik, uid, esik, rezId).run();
  if (Number(r?.meta?.changes) === 1) return "tamam";
  if (!devral) return "yok";
  const z = await c.db.prepare("SELECT bitti, bas FROM aivideo_pro_rezerv WHERE id = ? AND user_id = ?").bind(rezId, uid).first();
  return z && Number(z.bitti) === 0 && Number(z.bas) > esik ? "suruyor" : "yok";
}

// İş satırından yonetKos girdisi (HTTP'deki yonetAc ile aynı istem): kayıtlı girdi (oto_izinli ve kabuk ayrılır), kayıtlı tohum, izinli liste,
// marka sesi (hesaptan bugünkü hâli), revize önceki projesi (sahip denetimli, denetim taslağı → null), kaynak hataları (mesajdan).
export async function arkaIstem(c, pro, is, a, onarim = null) {
  let g0;
  try { g0 = JSON.parse(is.girdi); } catch { return null; }
  if (!nesne(g0) || typeof g0.istem !== "string") return null;
  const { oto_izinli: izin, kabuk: _kabuk, kanca_aday: kanca, ...g } = g0;
  const izinli = g.bicim === "oto" ? (Array.isArray(izin) ? izin : proOtoIzinliIstem(pro, g.sure_sn, g.istem)) : null;
  const marka = await markaGirdi(c, a, g);
  const onceki = g.revize?.kaynak ? await oncekiProje(c, a.user.id, g.revize.kaynak) : null;
  // vpux32b: kanca adayları yonetAc'ın yazdığı girdi.kanca_aday'dan (kuyruk yeniden üretmez; avp5 öncesi iş: yok → satır ve kural yok)
  return yonetIstem(pro, g, { tohum: Number(is.tohum), izinli, marka, onceki, kaynakHata: Array.isArray(onarim) && onarim.length ? onarim : null, kanca: kancaAdaySuz(kanca) });
}

// → { sonuc: "tamam" | "atla", neden?, durum? } ya da { tekrar: saniye }
async function arkaYonet(c, m, now) {
  if (typeof m.is_id !== "string" || !IS_ID_RE.test(m.is_id) || !nesne(m.rez) || !Number.isInteger(m.rez.id)) return { sonuc: "atla", neden: "mesaj" };
  const is = await c.db.prepare("SELECT * FROM aivideo_pro_is WHERE is_id = ?").bind(m.is_id).first();
  if (!is) return { sonuc: "atla", neden: "durum" };
  const uid = Number(is.kullanici), a = { user: { id: uid }, site: SMC_APP }, musd = Number(m.rez.musd) || 0;
  if (is.durum !== "yonetmen" || (is.proje !== null && is.proje !== undefined)) { await sahipsizKapat(c, m, uid, now); return { sonuc: "atla", neden: "durum" }; }
  const pro = proAyar(c.env);
  // erişim kapandıysa LLM yok; iş açık kalır, vpux34 bayat yolu (sahibi /pro/is ya da liste) kapatır; rezerv kapanır (inceleme 4)
  if (!pro || !(await proGorunurUid(c, uid))) { await sahipsizKapat(c, m, uid, now); return { sonuc: "atla", neden: "kapi" }; }
  const sahip = await adimAl(c, is.is_id, now);
  if (sahip === "kayitli") return { sonuc: "atla", neden: "kayitli" };
  if (sahip === "suruyor") return { tekrar: ARKA_TEKRAR_SN };
  const devral = sahip === "devral";
  // teşhis sayacı (0059 arka sütunu); sütun yoksa sayaç atlanır, iş sürer
  await c.db.prepare("UPDATE aivideo_pro_is SET arka = arka + 1 WHERE is_id = ?").bind(is.is_id).run().catch(e => { if (!noTable(e)) throw e; });
  // girdi okunamıyorsa (kalıcı) LLM yok: rezerv kapanır (devralmada ölü çağrının tahmini kalır), iş bayat yoldan kapanır
  const ist = await arkaIstem(c, pro, is, a, m.onarim);
  if (!ist) { await adimBitir(c, is.is_id, { atla: "girdi" }); await acikKapat(c, m.rez.id, uid, devral ? musd : 0); return { sonuc: "atla", neden: "girdi" }; }
  // devralmada ek pay kilit yenilenmeden önce: havuz doluysa ana rezervin bas'ına dokunulmaz (ölü sahibin kilidi bayat kalır, iş hemen bayat
  // yoldan kapanabilir; tahmini gün boyu sayılır), LLM yok
  let ek = null, ekKalan = 0;
  if (devral) {
    ek = await rezervAdim(c, pro, uid, musd, now);
    if (ek.hata) { await adimBitir(c, is.is_id, { atla: "tavan" }); return { sonuc: "atla", neden: "tavan" }; }
  }
  try {
    const kilit = await kilitTazele(c, m.rez.id, uid, devral, now);
    if (kilit === "suruyor") return { tekrar: ARKA_TEKRAR_SN };
    if (kilit === "yok") {
      // tek açık iş kilidi tutulamıyor: LLM yok. Koşullu bayat kapanışı (zaman + iade tek kez; başka işin taze kilidi varken kapanmaz)
      await adimBitir(c, is.is_id, { atla: "kilit" });
      await yonetmenBayatKapat(c, is, uid, now).catch(e => log("bayat", e));
      return { sonuc: "atla", neden: "kilit" };
    }
    ekKalan = musd;   // ölü sahip kesinleşti: tahmini gün boyu sayılır
    // canlı tutma: onarım turu başlayınca adım kilidi de yenilenir (rezervin bas'ını yonetKos yeniler); akış satırları yok sayılır
    const ilerle = () => {};
    ilerle.onarim = () => { adimTazele(c, is.is_id, Date.now()); };
    // vpux32c: araştırma adımı (kuyrukta duvar süresi sorun değil, daha uzun zaman aşımı) bitince adım kilidi yenilenir
    ilerle.tazele = () => adimTazele(c, is.is_id, Date.now());
    const s = await yonetKos(c, a, pro, { ...ist, uid, isId: is.is_id, rez: { id: m.rez.id, musd } }, ilerle, { arastirMs: ARASTIR_KUYRUK_MS });
    await adimBitir(c, is.is_id, arkaAdimSonuc(s));
    return { sonuc: "tamam", durum: s.durum };
  } finally {
    if (ek) await rezervKapat(c, ek.id, ekKalan).catch(e => log("ek rezerv", e));
  }
}

// LLM'siz canlı ölçüm: okuma sayısı ve bekleme mesajdan (sınırlı), yazım yok. Günlük satırı: duvar süresi ve yapılan okuma.
async function arkaDene(c, m) {
  const sorgu = kirp(m.sorgu, 0, DENE_SORGU_MAX), bekle = kirp(m.bekle_ms, 0, DENE_BEKLE_MAX);
  const t0 = Date.now();
  let n = 0;
  for (let i = 0; i < sorgu; i++) {
    await c.db.prepare("SELECT durum FROM aivideo_pro_is WHERE is_id = ?").bind(i.toString(16).padStart(32, "0")).first();
    n++;
  }
  const t1 = Date.now();
  if (bekle) await new Promise(coz => setTimeout(coz, bekle));
  const olcum = { sorgu: n, d1_ms: t1 - t0, bekle_ms: bekle, duvar_ms: Date.now() - t0, etiket: typeof m.etiket === "string" ? m.etiket.slice(0, 40) : "" };
  console.log("avpro arka dene " + JSON.stringify(olcum));
  return { sonuc: "tamam", dene: olcum };
}

// Tek mesaj → { sonuc, ... } ya da { tekrar }. Bilinmeyen mesaj atlanır (onaylanır, yeniden denenmez).
export async function proArkaAdim(env, govde, o = {}) {
  const c = arkaBaglam(env, o), now = o.now ?? Date.now();
  if (!nesne(govde)) return { sonuc: "atla", neden: "mesaj" };
  if (govde.adim === "dene") return proAyar(env) ? arkaDene(c, govde) : { sonuc: "atla", neden: "kapi" };
  if (govde.adim === ARKA_ADIM) return arkaYonet(c, govde, now);
  return { sonuc: "atla", neden: "adim" };
}

// index.js queue(batch, env, ctx). Beklenmedik hatada mesaj ARKA_TEKRAR_SN sonra yeniden denenir (adım kilidi o zaman devralınır).
export async function proArkaKuyruk(batch, env, ctx, o = {}) {
  for (const msg of batch?.messages || []) {
    let r;
    try { r = await proArkaAdim(env, msg.body, { ...o, ctx }); }
    catch (e) { log("hata", e); r = { tekrar: ARKA_TEKRAR_SN }; }
    if (r?.tekrar) msg.retry({ delaySeconds: r.tekrar });
    else msg.ack();
  }
}
