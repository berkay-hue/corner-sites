// F1 LLM token ölçümü (kullanıcıya görünmez; migrations/0036_llm_usage.sql). Her faturalı LLM çağrısı (başarılı ya da
// fail/refusal) gün × kullanıcı × site × özellik × model satırına tek upsert ile eklenir. busy/limit/4xx faturasızdır, yazılmaz
// (çağıran faturali(err) ile süzer). Ölçüm ana akışı asla bozmaz: tablo yoksa ("no such table") dahil her hata kısa log ile yutulur.
// gen_daily batch'inden ayrı deyimdir (biri düşerse öteki yazılır). Ücretsiz plan CPU'su için ek hesap yok: tek deyim, tek bind.
// Bu dosya llm.js'ten bir şey almaz (llm.js usageNorm'u buradan alır; döngü olmasın).

// generate.js genDay ile aynı formül (Europe/Istanbul, sabit UTC+3); döngüsel içe aktarma olmasın diye burada yineleniyor.
const gun = (now = Date.now()) => new Date(now + 3 * 3600e3).toISOString().slice(0, 10);

const say = v => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.trunc(v) : 0);

// Anthropic usage nesnesini düz sayılara çevirir: sayı olmayan, eksik ya da negatif alan 0. cache_creation.ephemeral_5m/1h
// kırılımı yoksa cache_creation_input_tokens tamamı 5 dakikalık yazma sayılır. input_tokens/output_tokens adları gen_daily ile ortak.
export function usageNorm(u) {
  const cw = say(u?.cache_creation_input_tokens), cc = u?.cache_creation;
  const ayrik = cc && typeof cc === "object" && ("ephemeral_5m_input_tokens" in cc || "ephemeral_1h_input_tokens" in cc);
  const norm = u && typeof u === "object" && "cache_w5m" in u; // zaten usageNorm'dan geçmiş (tekrar çağrılınca kırılım korunur)
  return {
    input_tokens: say(u?.input_tokens),
    output_tokens: say(u?.output_tokens),
    cache_read_input_tokens: say(u?.cache_read_input_tokens),
    cache_creation_input_tokens: cw,
    cache_w5m: norm ? say(u.cache_w5m) : ayrik ? say(cc.ephemeral_5m_input_tokens) : cw,
    cache_w1h: norm ? say(u.cache_w1h) : ayrik ? say(cc.ephemeral_1h_input_tokens) : 0,
  };
}

// fail/refusal faturalı olabilir (yazılır); busy/limit ve HTTP 4xx ret (LlmError.faturasiz: 400/401/403/404/413…) faturasız (yazılmaz)
export const faturali = e => !e?.faturasiz && (e?.kind === "fail" || e?.kind === "refusal");

// istek kökeninden site (host); geçersizse ""
export function siteOf(origin) {
  try { return origin ? new URL(origin).hostname : ""; } catch { return ""; }
}

const UPSERT = "INSERT INTO llm_usage (day, user_id, site, feature, model, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms)"
  + " VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (day, user_id, site, feature, model) DO UPDATE SET"
  + " n = n + excluded.n, n_fail = n_fail + excluded.n_fail, tok_in = tok_in + excluded.tok_in, tok_out = tok_out + excluded.tok_out,"
  + " cache_read = cache_read + excluded.cache_read, cache_w5m = cache_w5m + excluded.cache_w5m, cache_w1h = cache_w1h + excluded.cache_w1h,"
  + " ms = ms + excluded.ms";

// F19-2 (migrations/0045_llm_usage_dusunme.sql): düşünme token'ı tok_think'e (tok_out'un alt kümesi; maliyet tok_out'tan hesaplanır,
// tok_think yalnız ölçüm). Yalnız dusunme > 0 verilen çağrı bu deyimi kullanır; öteki çağıranların SQL'i değişmez. Göç uygulanmadan
// "no such column/has no column" hatası gelirse eski UPSERT'e düşülür (token yine yazılır, düşünme kırılımı kaybolur).
const UPSERT_D = "INSERT INTO llm_usage (day, user_id, site, feature, model, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms, tok_think)"
  + " VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (day, user_id, site, feature, model) DO UPDATE SET"
  + " n = n + excluded.n, n_fail = n_fail + excluded.n_fail, tok_in = tok_in + excluded.tok_in, tok_out = tok_out + excluded.tok_out,"
  + " cache_read = cache_read + excluded.cache_read, cache_w5m = cache_w5m + excluded.cache_w5m, cache_w1h = cache_w1h + excluded.cache_w1h,"
  + " ms = ms + excluded.ms, tok_think = tok_think + excluded.tok_think";
const sutunYok = e => /no such column|has no column/i.test(String(e?.message || e));

const yut = e => console.log("llm usage", String(e?.message || e).slice(0, 80));

// Günlük USD tavanına (aivideo.js tavanDurum) ve maliyet sekmesindeki tavan göstergesine (platform.js aivideo_bugun) giren özellikler:
// aivideo_* + E3 editör AI kurgusu (editor_ai) ve E4 AI ile düzelt (editor_revize): aynı aylık vg kredisinden düşer, aynı LLM bütçesini
// harcar. a: tablo takma adı (sabit).
export const TAVAN_OZELLIK = Object.freeze(["editor_ai", "editor_revize"]);
export const tavanOzellikSql = a => `(${a}.feature LIKE 'aivideo\\_%' ESCAPE '\\' OR ${a}.feature IN (${TAVAN_OZELLIK.map(f => `'${f}'`).join(", ")}))`;

// ozellik: gen_linkedin, seo, chatbot, cms_blog …; kullanici: user_id (anonim/sahipsiz 0); site: host ya da "".
// model: yanıttaki model (yoksa env.GEN_MODEL). usage: ham ya da usageNorm'lu; ms: çağrı süresi; basarili false → n_fail.
// ctx.waitUntil varsa yanıtı bekletmez, yoksa (cron) beklenir. Hiçbir koşulda fırlatmaz.
// dusunme (F19-2, isteğe bağlı): API'nin bildirdiği düşünme token'ı; 0/yok ise eski deyim aynen çalışır.
export async function kaydet(env, ctx, { ozellik, kullanici, site, model, dusunme } = {}, usage, ms, basarili) {
  try {
    if (!env?.DB || model === "fake") return; // yerel sahte sağlayıcı (GEN_PROVIDER=fake) ölçülmez
    const u = usageNorm(usage);
    const ortak = [
      gun(), Number(kullanici) || 0, String(site || ""), String(ozellik || ""), String(model || env.GEN_MODEL || ""),
      basarili ? 0 : 1, u.input_tokens, u.output_tokens, u.cache_read_input_tokens, u.cache_w5m, u.cache_w1h, say(ms),
    ];
    const th = Math.min(say(dusunme), u.output_tokens);
    const eski = () => env.DB.prepare(UPSERT).bind(...ortak).run();
    const p = (th > 0
      ? env.DB.prepare(UPSERT_D).bind(...ortak, th).run().catch(e => { if (sutunYok(e)) return eski(); throw e; })
      : eski()).catch(yut);
    if (ctx?.waitUntil) ctx.waitUntil(p); else await p;
  } catch (e) { yut(e); }
}
