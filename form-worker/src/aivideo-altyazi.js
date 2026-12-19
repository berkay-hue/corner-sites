// F18-1 kelime kelime altyazı (sunucu tarafı, saf): ElevenLabs POST /v1/text-to-speech/{voice_id}/with-timestamps yanıtı
// { audio_base64, alignment: {characters[], character_start_times_seconds[], character_end_times_seconds[]} | null,
//   normalized_alignment: {...} | null } (resmî belge: elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps,
// kontrol 2026-12-19). Gövde normal TTS ile aynı. `alignment` gönderilen (özgün) metnin karakterleridir; apply_text_normalization
// sayıları yazıya çevirdiğinden normalized_alignment kullanılmaz. alignment yoksa/bozuksa kelime zamanı yok → istemci eski sahne
// altyazısına döner (ses yine verilir). Ücret: belge with-timestamps için ayrı fiyat yazmıyor (doğrulanamadı) → yol yalnız
// AIVIDEO_F18.altyazi bayrağıyla açılır.
// Kelime: boşlukla bölünür; noktalama kelimesiyle kalır ("Merhaba," "dünya!"); harf/rakam içermeyen tek başına parça ("—", "…")
// önceki kelimeye eklenir (yoksa sonrakine). Zamanlar ms tam sayı, başlangıçlar azalmaz, bitiş ≥ başlangıç.

export const KELIME_MAX = 400;          // TTS_MAX 1500 karakterde gerçekçi üst sınır ~250 kelime
export const KELIME_BASLIK_MAX = 12000; // x-ses-kelime başlığı (base64) üst sınırı; aşarsa başlık yok (geri dönüş)
export const KELIME_SURUM = 1;

const HARF = /[\p{L}\p{N}]/u;

// kelimeZamanlari(alignment) → [[kelime, bas_ms, bit_ms], …] | null
export function kelimeZamanlari(al) {
  if (!al || typeof al !== "object") return null;
  const ch = al.characters, bs = al.character_start_times_seconds, es = al.character_end_times_seconds;
  if (!Array.isArray(ch) || !Array.isArray(bs) || !Array.isArray(es) || !ch.length || ch.length !== bs.length || ch.length !== es.length) return null;
  const ham = [];
  let k = "", b = null, s = null;
  const bitir = () => { if (k) ham.push([k, b, s]); k = ""; b = null; s = null; };
  for (let i = 0; i < ch.length; i++) {
    const c = typeof ch[i] === "string" ? ch[i] : "";
    const tb = Number(bs[i]), te = Number(es[i]);
    if (!Number.isFinite(tb) || !Number.isFinite(te) || tb < 0 || te < 0 || tb > 3600 || te > 3600) return null;
    if (!c) continue;
    if (!c.trim()) { bitir(); continue; }
    if (b === null) b = tb;
    s = Math.max(s ?? te, te);
    k += c;
  }
  bitir();
  // harfsiz parçalar komşu kelimeye
  const out = [];
  let bekleyen = null;
  for (const [w, tb, te] of ham) {
    if (!HARF.test(w)) {
      if (out.length) { const p = out[out.length - 1]; p[0] += " " + w; p[2] = Math.max(p[2], te); }
      else bekleyen = bekleyen ? [bekleyen[0] + " " + w, bekleyen[1], te] : [w, tb, te];
      continue;
    }
    if (bekleyen) { out.push([bekleyen[0] + " " + w, bekleyen[1], Math.max(te, bekleyen[2])]); bekleyen = null; }
    else out.push([w, tb, te]);
  }
  if (!out.length) return null;
  let once = 0;
  const son = out.slice(0, KELIME_MAX).map(([w, tb, te]) => {
    const bm = Math.max(once, Math.round(tb * 1000)), sm = Math.max(bm, Math.round(te * 1000));
    once = bm;
    return [w.slice(0, 64), bm, sm];
  });
  return son;
}

const b64 = bytes => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

// kelimeBaslik(liste) → base64(UTF-8 JSON {v, k}) | null — Türkçe harfler başlığa ham giremez; sınırı aşarsa null
export function kelimeBaslik(liste) {
  if (!Array.isArray(liste) || !liste.length) return null;
  const v = b64(new TextEncoder().encode(JSON.stringify({ v: KELIME_SURUM, k: liste })));
  return v.length <= KELIME_BASLIK_MAX ? v : null;
}

// sesB64(s, zorla?) → Uint8Array | null — audio_base64 çözümü; Uint8Array.fromBase64 varsa onu kullanır (10 ms CPU sınırı)
export function sesB64(s, eskiYol = false) {
  if (typeof s !== "string" || !s) return null;
  try {
    if (!eskiYol && typeof Uint8Array.fromBase64 === "function") return Uint8Array.fromBase64(s);
    const bin = atob(s), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch { return null; }
}

// zamanliYanit(j) → { audio: Uint8Array, kelime: string|null } | null — with-timestamps JSON gövdesi; ses yoksa null (iade)
export function zamanliYanit(j) {
  if (!j || typeof j !== "object") return null;
  const audio = sesB64(j.audio_base64);
  if (!audio || !audio.byteLength) return null;
  const k = kelimeZamanlari(j.alignment);
  return { audio, kelime: k ? kelimeBaslik(k) : null };
}
