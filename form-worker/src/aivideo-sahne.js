// AI Video F11 — yaratıcı kip: kredi, özel sahne ataması, sahne kodu üretimi (mod "sahne"), çizim sonucu (mod "sahne_sonuc"),
// paylaşılan kütüphane. Tek uç /gen/aivideo içinde; kapılar (oturum, köken, deneme, demo, gövde boyutu) aivideoRoute'ta.
//
// Kredi: aylık video_gorsel hakkı (gen_month vg) birim kredisi AV_KREDI_BIRIM ile gösterilir. Standart plan vg_std, yaratıcı plan
// vg_yar düşer (varsayılan 5/15 kredi = 1/3 vg). Aynı gün aynı proje: standart sonra yaratıcı farkı öder, yaratıcı sonra her şey bedava.
// Özel sahnelerin hiçbiri çizilemezse fark (vg_yar − vg_std) bir kez iade edilir (aivideo_yaratici.iade).
//
// Kütüphane: müşteri metni taşımayan (denetle → aday) ve istemcide çizilebilen kod aday olarak kaydedilir; başka kullanıcılara yalnız
// yönetim 'onayli' yaptıktan sonra verilir. Çizim hatası çoğalan (en az 3 ayrı kullanıcı) onaylı kod kendiliğinden gizlenir.

import { json, fail, sha, decr, noTable, batchLater, olcum, keyOf, reserve, genDay, M_DECR } from "./generate.js";
import { llmJson, LlmError } from "./llm.js";
import { AV, PROJE_RE, mulberry, bayrakAcik, tavanDurum, sahteMi } from "./aivideo.js";
import { SAHNE_ISTEM_SURUM, SAHNE_SISTEM_BLOK, SAHNE_KOD_SEMA, TEKNIK, TEKNIK_KOD, teknikBul, sahneMesaji, sahteKod } from "./aivideo-sahne-istem.js";
import { denetle, izCikar } from "./aivideo-sahne-kontrol.js";
import { GORSEL_KOD, semaEksik } from "./aivideo-gorsel-dil.js";

// ---- kredi ----
const KREDI_VARSAYILAN = { AV_KREDI_BIRIM: 5, AV_KREDI_STANDART: 5, AV_KREDI_YARATICI: 15, AV_KREDI_GELISTIR: 10, AV_KREDI_BENZER: 15 };
function krediSayi(env, ad) {
  const ham = env[ad];
  if (ham === undefined || ham === null || ham === "") return KREDI_VARSAYILAN[ad];
  const n = Number(ham);
  if (Number.isInteger(n) && n >= 1) return n;
  console.warn("aivideo kredi ayarı geçersiz", ad);
  return KREDI_VARSAYILAN[ad];
}
// → { birim, standart, yaratici, vg_std, vg_yar, gelistir, benzer, vg_gel, vg_ben } (vg_yar ≥ vg_std ≥ 1; vg_gel ≥ 1; vg_ben ≥ vg_std)
// F11b: AV_KREDI_GELISTIR (Geliştir, varsayılan 10) ve AV_KREDI_BENZER (Benzerini yap, varsayılan 15); wrangler.toml'a var eklenmez.
export function krediAyar(env) {
  const birim = krediSayi(env, "AV_KREDI_BIRIM"), standart = krediSayi(env, "AV_KREDI_STANDART"), yaratici = krediSayi(env, "AV_KREDI_YARATICI");
  const gel = krediSayi(env, "AV_KREDI_GELISTIR"), ben = krediSayi(env, "AV_KREDI_BENZER");
  const vg_std = Math.max(1, Math.round(standart / birim));
  const vg_yar = Math.max(vg_std, Math.round(yaratici / birim));
  const vg_gel = Math.max(1, Math.round(gel / birim));
  const vg_ben = Math.max(vg_std, Math.round(ben / birim));
  return { birim, standart: vg_std * birim, yaratici: vg_yar * birim, vg_std, vg_yar, gelistir: vg_gel * birim, benzer: vg_ben * birim, vg_gel, vg_ben };
}

// AIVIDEO_YARATICI: "" yalnız yönetim, "1" herkes, "3,7" bu kullanıcılar + yönetim. AI Video kapalıysa çağıran zaten 404 verir.
export const yaraticiAcik = (c, uid) => bayrakAcik(c, uid, "AIVIDEO_YARATICI");

// ---- plan: özel sahne ataması ----
const VERI_TUR = new Set(["data", "diagram"]);
const ENUM_ALAN = new Set(["tur", "bolum", "gecis", "kamera", "efekt", "mod", "palet", "tarz", "dil", "ruh", "tip", "imza", "kip", "gorsel_dil"]);

// filmdeki müşteri metinleri (izCikar girdisi): enum alanları hariç tüm dizgiler
function metinTopla(x, out, anahtar) {
  if (typeof x === "string") { if (!ENUM_ALAN.has(anahtar)) out.push(x); return out; }
  if (Array.isArray(x)) { for (const y of x) metinTopla(y, out, anahtar); return out; }
  if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) metinTopla(y, out, k);
  return out;
}

// sahnenin y.veri şekli: içerik değil yalnız adet/uzunluk (istemde müşteri metni yok)
function veriSekli(s, baslik) {
  const metinler = (s.satirlar || []).slice(0, 6).map(m => String(m).length);
  const noktalar = s.grafik?.noktalar || [];
  const etiketler = [...noktalar.map(p => String(p.e ?? "").length), ...(s.dugumler || []).map(d => String(d.e ?? "").length),
    ...(s.kartlar || []).map(k => String(k.b ?? "").length)].slice(0, 8);
  return { baslik: String(baslik || "").length, metinler, sayilar: Math.min(8, noktalar.length), etiketler };
}

async function sonTeknikler(db, uid, n) {
  const r = await db.prepare("SELECT teknik FROM aivideo_sahne_kod WHERE user_id = ? ORDER BY id DESC LIMIT ?").bind(uid, n).all();
  return (r.results || []).map(x => x.teknik);
}

// Tekniği tohumla seç: sahne türüne uygun, kullanıcının son 8 tekniği ve bu videonun diğer teknikleri hariç; kalmazsa yalnız son 4 hariç.
export function teknikSec(rnd, tur, son, kullanilan) {
  const uygun = TEKNIK.filter(t => t.uygun.includes(tur) && !kullanilan.has(t.kod));
  const havuz = [uygun.filter(t => !son.slice(0, 8).includes(t.kod)), uygun.filter(t => !son.slice(0, 4).includes(t.kod)), uygun,
    TEKNIK.filter(t => !kullanilan.has(t.kod)), TEKNIK];
  const h = havuz.find(x => x.length);
  return h[Math.floor(rnd() * h.length) % h.length].kod;
}

// Kütüphaneden en çok bir sahne (%50 tohumla): onaylı, türe uygun, kullanıcının son 20 kullanımında olmayan; en az kullanılan önce.
async function kutuphaneSec(db, uid, tur, oran, rnd) {
  const uygun = TEKNIK.filter(t => t.uygun.includes(tur)).map(t => t.kod);
  if (!uygun.length) return null;
  const r = await db.prepare(`SELECT id, teknik, kullanim FROM aivideo_kutuphane WHERE durum = 'onayli' AND teknik IN (${uygun.map(() => "?").join(",")})
    AND id NOT IN (SELECT kutuphane_id FROM aivideo_kutuphane_kullanim WHERE user_id = ? ORDER BY created_at DESC LIMIT 20)
    ORDER BY (oran = ?) DESC, kullanim ASC, id ASC LIMIT 8`).bind(...uygun, uid, oran).all();
  const l = r.results || [];
  if (!l.length) return null;
  const en = l.filter(x => x.kullanim === l[0].kullanim);
  return en[Math.floor(rnd() * en.length) % en.length];
}

// film yerinde değişir (seçilen sahneler tur "ozel" olur). → { atama, ozel } ; atama aivideo_yaratici.atama'ya JSON yazılır.
// F11b: gd (görsel dil kartı, katalogdaysa) atamaya yazılır; mod "sahne" istemine kart yönergesi olarak girer.
export async function yaraticiAta(c, { uid, proje, day, film, ozelAday, ozelSayi, oran, dil, brif, gd }) {
  const sahneler = film.sahneler, n = sahneler.length;
  const uygunMu = i => Number.isInteger(i) && i > 0 && i < n - 1 && sahneler[i].tur !== "kapanis";
  const rnd = mulberry(parseInt((await sha(`${uid}|${proje}|${day}|yaratici`)).slice(0, 8), 16) >>> 0);
  const secilen = [];
  for (const i of Array.isArray(ozelAday) ? ozelAday : []) {
    if (secilen.length >= ozelSayi) break;
    if (uygunMu(i) && !secilen.includes(i)) secilen.push(i);
  }
  if (secilen.length < ozelSayi) {  // tohumlu doldurma: önce rakam/diyagram sahneleri
    const kalan = [];
    for (let i = 1; i < n - 1; i++) if (uygunMu(i) && !secilen.includes(i)) kalan.push(i);
    for (let i = kalan.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kalan[i], kalan[j]] = [kalan[j], kalan[i]]; }
    kalan.sort((a, b) => (VERI_TUR.has(sahneler[a].tur) ? 0 : 1) - (VERI_TUR.has(sahneler[b].tur) ? 0 : 1));
    while (secilen.length < ozelSayi && kalan.length) secilen.push(kalan.shift());
  }
  secilen.sort((a, b) => a - b);
  const son = secilen.length ? await sonTeknikler(c.db, uid, 8) : [];
  const kullanilan = new Set(), s = [];
  const kutuphaneSira = rnd() < 0.5 ? Math.floor(rnd() * Math.max(1, secilen.length)) : -1;
  for (let k = 0; k < secilen.length; k++) {
    const i = secilen[k], sh = sahneler[i], tur = sh.tur;
    let kay = null;
    if (k === kutuphaneSira) kay = await kutuphaneSec(c.db, uid, tur, oran, rnd);
    const teknik = kay && !kullanilan.has(kay.teknik) ? kay.teknik : teknikSec(rnd, tur, son, kullanilan);
    if (kay && kay.teknik !== teknik) kay = null;
    kullanilan.add(teknik);
    s.push({ sahne_i: i, teknik, kaynak: kay ? "kutuphane" : "llm", ...(kay ? { kutuphane_id: kay.id } : {}), yedek_tur: tur, bolum: sh.bolum,
      sure: Math.round((sh.vurus || 4) * 60 / (film.bpm || 120) * 10) / 10, veri: veriSekli(sh, film.baslik) });
    sh.tur = "ozel";
    sh.ozel = { teknik, yedek_tur: tur };
    delete sh.hareket;
  }
  const iz = [...izCikar(...brif, ...metinTopla(film, [], ""))];
  return { atama: { v: 1, oran, dil, iz, s, ...(GORSEL_KOD.has(gd) ? { gd } : {}) }, ozel: s.map(x => ({ sahne_i: x.sahne_i, teknik: x.teknik, kaynak: x.kaynak })) };
}

// Yaratıcı plan satırı. Aynı gün aynı projeye yeni (bedava) plan: atama ve sayaçlar yenilenir, vg birikir, iade bayrağı sıfırlanır
// (iade vg'yi de düşürdüğü için toplam iade hiçbir zaman ödenen farkı aşmaz).
// F11b: yaraticiDeyim bağlanmış deyimi döndürür (aivideo_gorsel yazımıyla aynı batch'e girer); yaraticiKaydet onu çalıştırır.
export const yaraticiKaydet = (db, o) => yaraticiDeyim(db, o).run();
export function yaraticiDeyim(db, { uid, proje, day, vg, atama }) {
  return db.prepare(`INSERT INTO aivideo_yaratici (user_id, proje_id, day, vg, ozel_plan, ozel_ok, ozel_hata, iade, atama, created_at)
    VALUES (?, ?, ?, ?, ?, 0, 0, 0, ?, ?) ON CONFLICT(user_id, proje_id, day) DO UPDATE SET vg = vg + excluded.vg, ozel_plan = excluded.ozel_plan,
    ozel_ok = 0, ozel_hata = 0, iade = 0, atama = excluded.atama, created_at = excluded.created_at`)
    .bind(uid, proje, day, vg, atama.s.length, JSON.stringify(atama), Date.now());
}
// önbellek isabeti: bugünkü satır (yoksa null)
export async function yaraticiBugun(db, uid, proje, day) {
  return db.prepare("SELECT atama FROM aivideo_yaratici WHERE user_id = ? AND proje_id = ? AND day = ?").bind(uid, proje, day).first();
}
// Bugünkü atama bu filme uyuyorsa (her özel sahnenin yedek türü filmdekiyle aynı) filme uygula → ozel listesi; uymuyorsa null (film değişmez).
export function atamaUygula(film, r) {
  const at = r && atamaOku(r), sahneler = film?.sahneler;
  if (!at || !Array.isArray(sahneler)) return null;
  for (const x of at.s) {
    const sh = sahneler[x.sahne_i];
    if (!sh || sh.tur !== x.yedek_tur || sh.tur === "kapanis" || !TEKNIK_KOD.has(x.teknik)) return null;
  }
  for (const x of at.s) {
    const sh = sahneler[x.sahne_i];
    sh.tur = "ozel"; sh.ozel = { teknik: x.teknik, yedek_tur: x.yedek_tur }; delete sh.hareket;
  }
  return at.s.map(x => ({ sahne_i: x.sahne_i, teknik: x.teknik, kaynak: x.kaynak }));
}

const sonSatir = (db, uid, proje) => db.prepare(`SELECT user_id, proje_id, day, vg, ozel_plan, ozel_ok, ozel_hata, iade, atama, created_at
  FROM aivideo_yaratici WHERE user_id = ? AND proje_id = ? ORDER BY day DESC LIMIT 1`).bind(uid, proje).first();

// Hiçbir özel sahne çizilemediyse farkı bir kez iade et. → iade edilen kredi (0 = yok)
export async function iadeKontrol(c, uid, proje) {
  const K = krediAyar(c.env), r = await sonSatir(c.db, uid, proje);
  if (!r || r.iade || r.ozel_ok > 0 || r.ozel_hata < r.ozel_plan) return 0;
  const miktar = Math.max(0, Math.min(r.vg - K.vg_std, K.vg_yar - K.vg_std));
  const u = await c.db.prepare(`UPDATE aivideo_yaratici SET iade = 1, vg = vg - ? WHERE user_id = ? AND proje_id = ? AND day = ? AND iade = 0 AND vg = ?
    AND ozel_ok = 0 AND ozel_hata >= ozel_plan`).bind(miktar, uid, proje, r.day, r.vg).run();
  if (!u.meta?.changes) return 0;
  if (miktar > 0) await c.db.prepare(M_DECR).bind(miktar, r.day.slice(0, 7), uid, "vg").run();
  return miktar * K.birim;
}

// ---- mod "sahne" ----
const sahneIdGecerli = i => Number.isInteger(i) && i >= 0 && i < AV.SAHNE;

function atamaOku(r) {
  try { const a = JSON.parse(r.atama || "{}"); return a && Array.isArray(a.s) ? a : null; } catch { return null; }
}

async function hataSay(c, uid, proje, r) {
  await c.db.prepare("UPDATE aivideo_yaratici SET ozel_hata = ozel_hata + 1 WHERE user_id = ? AND proje_id = ? AND day = ?").bind(uid, proje, r.day).run();
  return iadeKontrol(c, uid, proje);
}

// F11b: gorsel_dil (atama kartı) + kod_hash (sha256 hex) yazılır; 0040 yoksa F11 INSERT'üne düşer.
async function kodKaydet(db, o) {
  const ortak = [o.uid, o.proje, o.sahne_i, o.teknik, o.kaynak, o.kutuphane_id ?? null, o.istem_surum ?? null, o.model ?? null, o.kod, o.boyut, o.aday ? 1 : 0, Date.now()];
  try {
    return await db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, istem_surum, model, kod, boyut, aday, durum, created_at,
      gorsel_dil, kod_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uretildi', ?, ?, ?)`).bind(...ortak, GORSEL_KOD.has(o.gorsel_dil) ? o.gorsel_dil : null, await sha(o.kod)).run();
  } catch (e) { if (!semaEksik(e)) throw e; }
  return db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, istem_surum, model, kod, boyut, aday, durum, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uretildi', ?)`).bind(...ortak).run();
}

export async function sahne(c, a) {
  const { env, db, body, origin } = c, uid = a.user.id;
  const proje = body.proje_id, sahne_i = body.sahne_i, tekrar = body.tekrar === true;
  if (typeof proje !== "string" || !PROJE_RE.test(proje)) return fail("bad_input", 400, origin, { field: "proje_id" });
  if (!sahneIdGecerli(sahne_i)) return fail("bad_input", 400, origin, { field: "sahne_i" });
  if (body.tekrar !== undefined && typeof body.tekrar !== "boolean") return fail("bad_input", 400, origin, { field: "tekrar" });
  if (!(await yaraticiAcik(c, uid))) return fail("not_found", 404, origin);
  let r;
  try { r = await sonSatir(db, uid, proje); } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (!r) return fail("yaratici_yok", 403, origin);
  const at = atamaOku(r), s = at?.s.find(x => x.sahne_i === sahne_i);
  if (!s) return fail("bad_input", 400, origin, { field: "sahne_i" });

  if (!tekrar) {  // aynı plan için üretilmiş, hatasız son kod bedava döner
    const eski = await db.prepare(`SELECT id, kod, teknik, kaynak FROM aivideo_sahne_kod WHERE user_id = ? AND proje_id = ? AND sahne_i = ? AND durum != 'hata'
      AND created_at >= ? ORDER BY id DESC LIMIT 1`).bind(uid, proje, sahne_i, r.created_at).first();
    if (eski) return json({ ok: true, kod_id: eski.id, kod: eski.kod, teknik: eski.teknik, kaynak: eski.kaynak, onbellek: true }, 200, origin);
  }
  if (r.ozel_ok + r.ozel_hata >= r.ozel_plan + 2) return fail("sahne_limit", 429, origin);
  const day = genDay();
  const sK = await keyOf(env, day, "avs2", uid);
  const g = await reserve(db, day, [{ name: "s", kind: "avs2", key: sK, inc: 1, max: AV.SAHNE_GUN }]);
  if (!g.ok) return fail("daily_limit", 429, origin, { scope: "sahne" });
  const bitti = async () => { await db.prepare("UPDATE aivideo_yaratici SET ozel_ok = ozel_ok + 1 WHERE user_id = ? AND proje_id = ? AND day = ?").bind(uid, proje, r.day).run(); };

  if (s.kaynak === "kutuphane" && s.kutuphane_id && !tekrar) {
    const k = await db.prepare("SELECT id, kod, teknik FROM aivideo_kutuphane WHERE id = ? AND durum = 'onayli'").bind(s.kutuphane_id).first();
    if (k) {
      const ins = await kodKaydet(db, { uid, proje, sahne_i, teknik: k.teknik, kaynak: "kutuphane", kutuphane_id: k.id, kod: k.kod, boyut: new TextEncoder().encode(k.kod).length, aday: false, gorsel_dil: at.gd });
      const now = Date.now();
      await db.batch([
        db.prepare("INSERT OR IGNORE INTO aivideo_kutuphane_kullanim (user_id, kutuphane_id, created_at) VALUES (?, ?, ?)").bind(uid, k.id, now),
        db.prepare("UPDATE aivideo_kutuphane SET kullanim = kullanim + 1 WHERE id = ?").bind(k.id),
      ]);
      await bitti();
      return json({ ok: true, kod_id: ins.meta.last_row_id, kod: k.kod, teknik: k.teknik, kaynak: "kutuphane" }, 200, origin);
    }
  }

  let t;
  try { t = await tavanDurum(c, day); } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (t.sahneDolu) {
    await batchLater(c.ctx, db, decr(db, day, [{ kind: "avs2", key: sK, inc: 1 }]));
    const iade = await hataSay(c, uid, proje, r);
    return json({ ok: false, error: "busy", yedek: true, ...(iade ? { iade: { kredi: iade } } : {}) }, 503, origin);
  }
  const teknik = teknikBul(s.teknik) ? s.teknik : TEKNIK[0].kod;
  let o, err, d;
  try {
    if (sahteMi(env)) o = { obj: { kod: sahteKod, teknik, aciklama: "sahte" }, usage: { input_tokens: 0, output_tokens: 0 }, model: "fake", ms: 0 };
    else {
      const son = await sonTeknikler(db, uid, 5);
      o = await llmJson(env, c.io.fetch, {
        system: SAHNE_SISTEM_BLOK, schema: SAHNE_KOD_SEMA, maxTokens: AV.MAX_TOK_SAHNE, timeout: AV.T_SAHNE, model: t.model, tekDeneme: true,
        user: sahneMesaji({ tur: s.yedek_tur, bolum: s.bolum, sure: s.sure, oran: at.oran, dil: at.dil, teknik, veri: s.veri, son, gd: at.gd }),
      });
    }
  } catch (e) {
    err = e instanceof LlmError ? e : new LlmError("fail", e?.message?.slice(0, 60) || "error");
  }
  if (o) {
    d = denetle(o.obj?.kod, new Set(at.iz || []));
    if (!d.ok) err = new LlmError("fail", `denetim:${d.hata}`, o.usage, { model: o.model, ms: o.ms });
  }
  await olcum(c, "aivideo_sahne", uid, o, err);
  if (err) {
    if (err.kind === "busy" || err.kind === "limit" || err.faturasiz) await batchLater(c.ctx, db, decr(db, day, [{ kind: "avs2", key: sK, inc: 1 }]));
    const iade = await hataSay(c, uid, proje, r);
    const kod = err.why?.startsWith?.("denetim:") ? "denetim" : err.kind === "busy" || err.kind === "limit" ? "llm_busy" : err.why === "timeout" ? "llm_timeout" : "llm_fail";
    return json({ ok: false, error: kod, yedek: true, ...(iade ? { iade: { kredi: iade } } : {}) }, 200, origin);
  }
  const ins = await kodKaydet(db, { uid, proje, sahne_i, teknik, kaynak: "llm", istem_surum: SAHNE_ISTEM_SURUM, model: o.model, kod: o.obj.kod, boyut: d.boyut, aday: d.aday, gorsel_dil: at.gd });
  await bitti();
  return json({ ok: true, kod_id: ins.meta.last_row_id, kod: o.obj.kod, teknik, kaynak: "llm" }, 200, origin);
}

// ---- mod "sahne_sonuc" ----
export async function sahneSonuc(c, a) {
  const { db, body, origin } = c, uid = a.user.id;
  const id = body.kod_id;
  if (!Number.isSafeInteger(id) || id < 1) return fail("bad_input", 400, origin, { field: "kod_id" });
  if (typeof body.ok !== "boolean") return fail("bad_input", 400, origin, { field: "ok" });
  if (body.hata !== undefined && (typeof body.hata !== "string" || body.hata.length > 200)) return fail("bad_input", 400, origin, { field: "hata" });
  let k;
  try {
    k = await db.prepare("SELECT id, proje_id, teknik, kaynak, kutuphane_id, kod, aday, durum FROM aivideo_sahne_kod WHERE id = ? AND user_id = ?").bind(id, uid).first();
  } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (!k) return fail("not_found", 404, origin);
  const u = await db.prepare("UPDATE aivideo_sahne_kod SET durum = ? WHERE id = ? AND durum = 'uretildi'").bind(body.ok ? "cizildi" : "hata", id).run();
  if (!u.meta?.changes) return json({ ok: true }, 200, origin);  // ikinci bildirim sayılmaz
  // İstemcinin ok:false beyanı yalnız kodu 'hata' yapar (önbellekten dönmez, yeniden üretilebilir) ve günlüğe düşer.
  // Kredi sayaçlarına (ozel_ok/ozel_hata) ve iadeye DOKUNMAZ: kodu zaten almış istemci beyanla fark iadesi alamaz;
  // iade yalnız sunucunun gördüğü hatalardan (LLM, denetim, tavan → hataSay) doğar.
  if (!body.ok && body.hata) console.log("aivideo sahne cizim hatasi", id, body.hata.slice(0, 80));
  if (k.kaynak === "llm" && k.aday && body.ok && TEKNIK_KOD.has(k.teknik)) {
    const r = await sonSatir(db, uid, k.proje_id);
    const at = r && atamaOku(r), oran = at?.oran || null, gd = GORSEL_KOD.has(at?.gd) ? at.gd : null;
    const deger = [k.kod, await sha(k.kod), k.teknik, oran, k.id, uid, Date.now()];
    let yazildi = false;
    if (gd) {  // F11b: aday kartını taşır (kutuphaneSec aynı kartı öne alır); 0040 yoksa F11 INSERT'ü
      try {
        await db.prepare(`INSERT OR IGNORE INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kaynak_kod_id, kaynak_user_id, created_at, gorsel_dil)
          VALUES (?, ?, ?, ?, 'aday', ?, ?, ?, ?)`).bind(...deger, gd).run();
        yazildi = true;
      } catch (e) { if (!semaEksik(e)) throw e; }
    }
    if (!yazildi) await db.prepare(`INSERT OR IGNORE INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kaynak_kod_id, kaynak_user_id, created_at)
      VALUES (?, ?, ?, ?, 'aday', ?, ?, ?)`).bind(...deger).run();
  }
  if (k.kaynak === "kutuphane" && k.kutuphane_id) {
    await db.batch([
      db.prepare(`UPDATE aivideo_kutuphane SET ${body.ok ? "cizim_ok = cizim_ok + 1" : "cizim_hata = cizim_hata + 1"} WHERE id = ?`).bind(k.kutuphane_id),
      // Kendiliğinden gizleme istemci beyanına dayanır: tek hesabın tekrarlı ok:false'u yetmesin, en az 3 ayrı kullanıcı gereksin.
      db.prepare(`UPDATE aivideo_kutuphane SET durum = 'gizli', karar_at = ?, karar_admin = 0 WHERE id = ? AND durum = 'onayli' AND cizim_hata >= 3
        AND cizim_hata > cizim_ok AND (SELECT COUNT(DISTINCT user_id) FROM aivideo_sahne_kod WHERE kutuphane_id = ? AND durum = 'hata') >= 3`)
        .bind(Date.now(), k.kutuphane_id, k.kutuphane_id),
    ]);
  }
  return json({ ok: true }, 200, origin);
}
