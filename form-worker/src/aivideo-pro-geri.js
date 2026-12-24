// AI Video Pro (F19-8) — sonuç geri bildirimi.
//   POST /gen/aivideo/pro/geri { is_id, puan?, not? } → { ok, is_id, puan, not }
// Yalnız kaydeder (LLM çağrısı yok, ücret yok, llm_usage'e yazılmaz); D1 aivideo_pro_geri (göç 0048). İş başına tek satır:
// aynı isteğin tekrarı aynı satırı günceller (idempotent). Başkasının işi ya da olmayan iş 404 (varlığı sızmaz); bitmemiş iş 409.
// puan 1–5 tamsayı ya da null; not ≤ 500 karakter (REVIZE_NOT_MAX), boş olabilir; ikisi birden boşsa 400.

import { json, fail } from "./generate.js";
import { noTable, nesne, notDenetle } from "./aivideo-pro.js";
import { proOn, isYukle } from "./aivideo-pro-is.js";

export const GERI_DURUM = Object.freeze(["bitti", "taslak"]);

export async function proGeriRoute(c) {
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a } = on, { body, origin } = c;
  if (!nesne(body)) return fail("bad_input", 400, origin, { field: "json" });
  const { puan } = body;
  if (puan !== undefined && puan !== null && !(Number.isInteger(puan) && puan >= 1 && puan <= 5)) return fail("bad_input", 400, origin, { field: "puan", min: 1, max: 5 });
  const nd = notDenetle(body.not, { bos: true });
  if (nd.hata) return fail(nd.hata[0], nd.hata[1], origin, nd.hata[2]);
  const p = Number.isInteger(puan) ? puan : null, not = nd.not;
  if (p === null && !not) return fail("bad_input", 400, origin, { field: "puan" });
  const y = await isYukle(c, a.user.id, body.is_id);
  if (y.yanit) return y.yanit;
  if (!GERI_DURUM.includes(y.is.durum)) return fail("durum", 409, origin, { durum: y.is.durum });
  const now = Date.now();
  let w;
  try {
    // vpux213: okuma ile yazım arasında iş silindiyse (/pro/sil) not yazılmaz → 404 (tek ifade; iş hâlâ sahibin bitti/taslak işi olmalı)
    w = await c.db.prepare(`INSERT INTO aivideo_pro_geri (is_id, kullanici, puan, notu, zaman, guncelleme) SELECT ?, ?, ?, ?, ?, ?
      WHERE EXISTS (SELECT 1 FROM aivideo_pro_is WHERE is_id = ? AND kullanici = ? AND durum IN ('bitti', 'taslak'))
      ON CONFLICT(is_id) DO UPDATE SET puan = excluded.puan, notu = excluded.notu, guncelleme = excluded.guncelleme`)
      .bind(y.is.is_id, a.user.id, p, not || null, now, now, y.is.is_id, a.user.id).run();
  } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (Number(w?.meta?.changes) !== 1) return fail("not_found", 404, origin);
  return json({ ok: true, is_id: y.is.is_id, puan: p, not }, 200, origin);
}
