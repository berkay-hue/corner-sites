// node --test src/studyo-dalga1c.test.mjs — 30.12 Kısa video dalga1c · metin ve ad birliği [KU + KSU + KD + YY].
//   Davranış testleri kendi yüzeyinin dosyasında: odak ve kayıt satırı kv2ux8, Bağlı hesaplar kv2ux5, satır adı kv2ux6.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KU = oku("assets/studyo-kurgu.js"), KD = oku("assets/kurgu-degis.js"), KSU = oku("assets/kurgu-ses-ui.js");
const satir = (s, bas) => { const x = s.split("\n").find((l) => l.startsWith(bas)); assert.ok(x, bas); return x; };

test("dalga1c 2) sesli önizleme bildirimi: '▶ ile dinle' yok (düğmenin adı Sesli önizlemeyi aç), TR + EN", () => {
  assert.ok(KSU.includes("T('Sesli önizleme hazır.','Voiced preview is ready.')"));
  assert.ok(!/▶ ile dinle|press ▶/.test(KSU));
});

test("dalga1c 3) görselsiz sahnenin tek adı: satırdaki tür ile Değiştir penceresindeki düğme aynı (TR + EN)", () => {
  for (const [en, ad] of [[false, "Görselsiz (renk)"], [true, "No media (color)"]]) {
    const c = { T: (t, e) => (en ? e : t), kutYokMetni: () => "silindi" }; vm.runInNewContext(satir(KU, "function medyaAd(t)"), c);
    assert.equal(c.medyaAd("yok"), ad); assert.equal(c.medyaAd("foto"), en ? "Photo" : "Fotoğraf"); assert.ok(KD.includes(ad), "pencere düğmesi");
  }
  for (const s of [KU, KD]) assert.ok(!/Düz renk zemin|Görselsiz · renk|Plain colour|No media · colour/.test(s));
});

test("dalga1c 5) stok boş sonucu tek öneri cümlesi taşır (ikincisi eklenmez), TR + EN", () => {
  const p = (t) => { const x = { cocuk: [], hidden: true, appendChild(c) { this.cocuk.push(c); }, set textContent(v) { this.cocuk = []; } }; return t ? { m: t } : x; };
  const bas = KD.indexOf("function seciciDurum("), kod = KD.slice(bas, KD.indexOf("\nfunction iskelet", bas));
  for (const en of [false, true]) {
    const SK = { hata: p(), bos: p(), giris: p() }, c = { ctx: { SK }, T: (t, e) => (en ? e : t), el: (t, k, m) => ({ k, m }) };
    vm.runInNewContext(kod, c); c.seciciDurum("bos", "sonuç yok");
    assert.equal(SK.bos.hidden, false); assert.deepEqual(SK.bos.cocuk.map((x) => x.k), ["kr-stok-bos-b", "ipucu"]);
    assert.match(SK.bos.cocuk[1].m, en ? /^Try a broader word/ : /^Daha genel bir kelime dene/); assert.equal(SK.bos.cocuk[1].m.split(". ").length, 1);
  }
});

test("dalga1c ?v: değişen dosyalar yükleyen TÜM sayfalarda tek ve yeni sürümde; MV kurgu-ses-ui f5, kurgu-degis f25", () => {
  const dort = ["gorsel.html", "video.html", "en/visual.html", "en/video.html"], sekiz = [...dort, "ai-video.html", "editor.html", "en/ai-video.html", "en/editor.html"];
  for (const [f, v, l] of [["studyo-kurgu.js", "f106", dort], ["studyo-kurgu.css", "f44", dort], ["studyo-kurgu-ek.js", "f54", dort], ["studyo-kurgu-ses.js", "f21", dort], ["studyo-kurgu-yayin.js", "f55", sekiz]])
    for (const s of l) assert.deepEqual([...new Set(oku(s).match(new RegExp("/assets/" + f.replace(/\./g, "\\.") + "\\?v=\\w+", "g")))], ["/assets/" + f + "?v=" + v], s);
  assert.ok(KU.includes("'kurgu-ses-ui.js':'f7'") && KU.includes("'kurgu-degis.js':'f29'"));
});
