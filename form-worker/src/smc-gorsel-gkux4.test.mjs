// node --test src/smc-gorsel-gkux4.test.mjs — Görsel ve karusel gkux4: Üretiliyor ekranı ve sayfa kaynaklı amber/pasif kuralları (YOL gkux4).
// Ağ yok; yalnız gorsel.html, en/visual.html, studyo-gorsel.css (+ değişmediği doğrulanan studyo.css / panel.js / studyo-kurgu-yayin.js).
// D5 + AK-A2-3: iskelet kutuları .isk (4:5 studyo.css'ten), .isk-izgara aria-busy, Vazgeç ilerleme satırının sağında (btn-cizgi btn-kucuk).
// GR-A2-2 / GR-A3-2 (sayfa) / GR-A5-3: #brif-yeniden ve .kr-yy-gonder'e sayfa amberi yok; Yayınla kartının üst kenarı ve rozeti nötr.
// GR-A3-9: forced-colors'ta brif çipleri sınırlı. GR-A5-2: kanal çipleri saran haplar, seçili nötr + ✓; Hemen/Planla segmentte kalır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const TR = oku("gorsel.html"), EN = oku("en/visual.html"), GC = oku("assets/studyo-gorsel.css");
const SC = oku("assets/studyo.css"), PJ = oku("assets/panel.js"), YY = oku("assets/studyo-kurgu-yayin.js");
const SAYFA = [["tr", TR, "Vazgeç"], ["en", EN, "Cancel"]];
const KART = 'body[data-studyo="gorsel"] #icerik .kr-panel>.kr-yayin';

/* yorumlar atılmış CSS: kural seçici + gövde */
const temiz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
function kural(css, secici) {
  const c = temiz(css), i = c.indexOf(secici + "{");
  assert.ok(i >= 0, "kural yok: " + secici);
  return c.slice(i + secici.length + 1, c.indexOf("}", i));
}
function medya(css, bas) {
  const c = temiz(css), i = c.indexOf(bas);
  assert.ok(i >= 0, "medya yok: " + bas);
  const sonuc = [];
  for (let k = i; k >= 0; k = c.indexOf(bas, k + 1)) {
    let j = c.indexOf("{", k), der = 0;
    for (let m = j; m < c.length; m++) { if (c[m] === "{") der++; else if (c[m] === "}" && --der === 0) { sonuc.push(c.slice(j + 1, m)); break; } }
  }
  return sonuc.join("\n");
}
function yuk(html) {
  const i = html.indexOf('<div class="st-yuzey st-yuk" id="d-yuk" hidden>'), j = html.indexOf('<div class="st-sonuc" id="d-sonuc" hidden>', i);
  assert.ok(i > 0 && j > i, "#d-yuk bulunamadı");
  return html.slice(i, j);
}

test("D5: iskelet kutuları (gk2ux4: kapak + küçük slaytlar + kart sütunu) .isk sınıfıyla çizilir; ızgara aria-busy, 4:5 oranı studyo.css'teki .isk-izgara.kare .isk kuralından (TR + EN)", () => {
  for (const [ad, h] of SAYFA) {
    const y = yuk(h);
    const izg = y.match(/<div class="isk-izgara kare"([^>]*)>(.*?)<\/div>/);
    assert.ok(izg, ad + ": ızgara");
    assert.equal(izg[1], ' aria-busy="true"', ad + ": ızgarada aria-busy");
    assert.equal(izg[2], '<span class="isk isk-kutu isk-kapak"></span><span class="isk-serit">' + '<span class="isk isk-kutu"></span>'.repeat(10) + '</span><span class="isk-yan">' + '<span class="isk"></span>'.repeat(3) + "</span>", ad + ": kutuların hepsinde .isk");
    assert.ok(!/class="isk-kutu"/.test(h), ad + ": .isk'siz kutu kalmadı");
    assert.ok(y.includes('<p id="yuk-metin" role="status">'), ad + ": ilerleme metni #yuk-metin'de kalır");
  }
  // oran ve zemin kabukta (değişmedi): .isk zemini + parıltı, kare ızgarada 4:5 ve yükseklik auto (120 px'i ezer)
  assert.match(SC, /\n\.isk\{display:block;[^}]*background:linear-gradient\(/);
  assert.ok(SC.includes(".isk-izgara .isk{aspect-ratio:9/16;height:auto}"));
  assert.ok(SC.includes(".isk-izgara.kare .isk{aspect-ratio:4/5}"));
  // sayfa kuralı oranı/yüksekliği ezmez
  const iskKural = temiz(GC).split("}").filter((r) => /\.isk(-kutu)?\b[^{]*\{/.test(r) && !/isk-izgara\.kare\{|\.isk-yan>|\.isk-serit>\.isk\{flex:none;height:var\(--s-px84\);aspect-ratio:9\/16;/.test(r) && !/#d-yuk>\.isk-izgara\.kare(::before|::after)?\{/.test(r)); /* tas2: ≥1024 iskeleti ızgaranın kendi ::before/::after'ı (şerit + 4:5 slayt); kutuların ölçüsü yine kabuktan */ // dalga2a: <900 yükseklikte küçük slaytlar sonuçla birlikte alçalır; gk2ux4: .isk-yan kart sütunu; ≥1024 küçük slaytlar sonuçtaki .kr-kare ölçüsünde (84 px, 9:16)
  assert.ok(iskKural.length > 0);
  for (const r of iskKural) assert.ok(!/(aspect-ratio|[{;]height:|min-height:)/.test(r), "GC iskelet ölçüsüne dokunmaz: " + r.trim());
});

test("AK-A2-3: Vazgeç ilerleme satırında, metnin sağında (btn-cizgi btn-kucuk); kartın dibinde ayrı düğme yok (TR + EN)", () => {
  for (const [ad, h, metin] of SAYFA) {
    const y = yuk(h);
    const ust = y.match(/<div class="st-yuk-ust">(.*?)<\/div>/);
    assert.ok(ust, ad + ": .st-yuk-ust");
    assert.equal(ust[1], '<span class="st-cark" aria-hidden="true"></span>' + ust[1].match(/<p id="yuk-metin" role="status">[^<]*<\/p>/)[0] +
      '<button type="button" class="btn btn-cizgi btn-kucuk" id="yuk-vazgec">' + metin + "</button>", ad + ": çark + metin + Vazgeç sırası");
    assert.equal((h.match(/id="yuk-vazgec"/g) || []).length, 1, ad + ": tek Vazgeç");
    assert.ok(!/btn-hafif btn-kucuk" id="yuk-vazgec"/.test(h), ad + ": eski btn-hafif Vazgeç kalmadı");
    // Vazgeç canlı bölgenin (#yuk-metin) içinde değil: duyuruya düğme adı karışmaz
    assert.ok(!/<p id="yuk-metin"[^>]*>[^<]*<button/.test(y), ad);
  }
  assert.equal(kural(GC, "body[data-studyo=gorsel] #d-yuk .st-yuk-ust>#yuk-vazgec"), "flex:none;margin-inline-start:auto");
  assert.equal(kural(GC, "body[data-studyo=gorsel] #d-yuk .st-yuk-ust>p"), "flex:1 1 0;min-width:0");
  assert.ok(!GC.includes("#yuk-vazgec{align-self:flex-start}"), "eski 'altta, sola yaslı' kuralı kalktı");
  // satırın kendisi kabukta esnek kutu (değişmedi)
  assert.ok(SC.includes(".st-yuk-ust{display:flex;align-items:center;gap:var(--s3)}"));
});

test("GR-A2-2 / GR-A3-2: GC #brif-yeniden'i boyamaz; dolgu panel.js tek birincil seçiminden, pasif görünüm studyo.css .btn[aria-disabled]'dan", () => {
  const c = temiz(GC);
  assert.ok(!c.includes("#brif-yeniden"), "GC'de #brif-yeniden kuralı yok");
  // tek birincil: panel.js işaretler, panel.css boyar; pasif (aria-disabled, meşgul değil) aday değil
  assert.ok(PJ.includes("var SIRA=['.st-uret','[data-birincil]','.btn-ana','form [type=\"submit\"]','[data-birincil-yedek]'];"));
  assert.ok(PJ.includes("if((x.disabled||x.getAttribute('aria-disabled')==='true')&&x.getAttribute('aria-busy')!=='true')return false;"));
  assert.ok(SC.includes('.btn:disabled,.btn[aria-disabled="true"]:not([aria-busy="true"]){background:var(--disabled-alan,var(--sunken));border-color:var(--line);border-style:dashed;color:var(--ink2);'));
});

test("GR-A3-2 / GR-A5-3: Yayınla kartında sayfa amberi yok — gönder düğmesi, üst kenar ve rozet nötr", () => {
  const c = temiz(GC);
  // kv2ux5 (B1): gönder nötr dolgulu (--eylem), pasifken kesikli; amber yok
  for (const x of c.matchAll(/([^{}]*kr-yy-gonder[^{}]*)\{([^}]*)\}/g)) assert.ok(!/accent/.test(x[2]), x[1]);
  assert.ok(c.includes(KART + " .btn.kr-yy-gonder," + KART + " .kr-yy-hizli .btn.kr-yy-ac.btn-ink{background:var(--eylem);border-color:var(--eylem);color:var(--eylem-ink)}"));
  const kok = kural(GC, KART);
  assert.ok(kok.includes("border:1px solid var(--line);border-radius:var(--ck-r-lg)"), kok);
  assert.ok(!/border-top/.test(kok), "üst kenar --line (ayrı amber kenar yok)");
  const rz = kural(GC, KART + " .kr-yy-rozet");
  assert.ok(rz.includes("background:var(--sunken);color:var(--ink)"), rz);
  // kart dosyasında amber yalnız koyu sahne değişkenlerinde (renk tanımı), hiçbir kuralda dolgu ya da kenar olarak yok
  const yayin = c.slice(c.indexOf(KART + "{"));
  assert.ok(!/var\(--accent(-hover|-isaret)?\)/.test(yayin), "Yayınla kartı kurallarında --accent yok");
  // gönder düğmesinin ölçü kuralları kalır
  assert.ok(c.includes(KART + " .kr-yy-gonder{min-width:min(100%,220px);min-height:var(--dokunma)}"));
});

test("GR-A3-9: forced-colors'ta brif çipleri CanvasText sınırlı", () => {
  const fc = medya(GC, "@media (forced-colors:active)");
  assert.ok(fc.includes("body[data-studyo=gorsel] main#icerik .st-brif-c{border:1px solid CanvasText}"), fc);
});

test("İnceleme: forced-colors'ta iskelet kutuları dolgusuz, çerçeveli (kabuk .isk GrayText dolgusu ezilir)", () => {
  const fc = medya(GC, "@media (forced-colors:active)");
  assert.ok(fc.includes("body[data-studyo=gorsel] #d-yuk .isk{background:Canvas;border:1px solid GrayText}"), fc);
});

test("İnceleme: kapalı kanal çipi (cip-kapali) üstüne gelince zemin değiştirmez", () => {
  const K = KART + " .kr-yy-kanal";
  assert.equal(kural(GC, K + " .cip:not(.cip-kapali) input:hover+label"), "background:var(--yuzey-hover)");
  assert.ok(!temiz(GC).includes(K + " .cip input:hover+label{"), "eski hover seçicisi kalmadı");
});

test("GR-A5-2: kanal çipleri çoklu seçim gibi — ray yok, saran haplar, seçili nötr + ✓; Hemen/Planla segmentte kalır", () => {
  const K = KART + " .kr-yy-kanal";
  const sira = kural(GC, K + " .cip-sira");
  for (const p of ["padding:0", "background:transparent", "border-radius:0"]) assert.ok(sira.includes(p), sira);
  assert.ok(kural(GC, KART + " .cip-sira").includes("flex-wrap:wrap"));
  assert.equal(kural(GC, K + " .cip-sira>.cip"), "flex:0 0 auto");
  const lb = kural(GC, K + " .cip label");
  assert.ok(lb.includes("border-color:var(--edge)") && lb.includes("border-radius:var(--r-hap)") && lb.includes("background:var(--surface)"), lb);
  const sec = kural(GC, K + " .cip input:checked+label");
  assert.ok(sec.includes("background:var(--ck-surface-3)") && sec.includes("border-color:var(--sel-mark)") && sec.includes("box-shadow:inset 0 0 0 1px var(--sel-mark)"), sec);
  assert.ok(!/accent/.test(sec), "seçili kanal amber değil");
  const tik = kural(GC, K + " .cip:has(>input:checked)>label::before");
  assert.ok(tik.includes('content:""') && tik.includes("border:solid currentColor") && tik.includes("transform:rotate(45deg)"), tik);
  // odak halkası seçiliyken de görünür
  assert.ok(kural(GC, K + " .cip input:checked:focus-visible+label").includes("var(--odak-halka)"));
  // yüksek karşıtlıkta seçili kanal sistem vurgusuyla (box-shadow orada düşer)
  const fc = medya(GC, "@media (forced-colors:active)");
  assert.ok(fc.includes(K + " .cip input:checked+label{forced-color-adjust:none;background:Highlight;border-color:Highlight;color:HighlightText}"), fc);
  // zaman seçimi (radyo) için sayfada ayrı kural yok: studyo.css segment rayı geçerli
  // (yalnız yerleşim: ızgara sütunu ve kv2ux5 grup içi aralığı; gk2ux10 + dalga2a: nötr ray, başparmak ve ink alt çizgi, form dilimleriyle aynı)
  const izinli = [" .cip-sira{border-radius:var(--ck-r-md);background:var(--ck-surface-3)}", " .cip label{border-radius:var(--ck-r);font-weight:var(--ck-fw-orta)}", " .cip input:not(:checked,:hover)+label{color:var(--ck-mute)}", " .cip input:checked+label{background:var(--ck-seg-thumb);color:var(--ck-fg)}", " .cip input:checked:not(:focus-visible)+label{box-shadow:var(--ck-sh-1),var(--ck-seg-ic),inset 0 -2px 0 var(--ink)}"].map((x) => 'body[data-studyo="gorsel"] #icerik .kr-panel>.kr-yayin .kr-yy-zaman' + x);
  for (const k of izinli) assert.equal(GC.split(k).length - 1, 1, k);
  assert.ok(!/kr-yy-zaman[^{]*\{/.test(izinli.reduce((g, k) => g.replace(k, ""), temiz(GC)).replace(/\.kr-yy-form>\.kr-yy-zaman\{grid-column:2\}/, "").replace(/\.kr-yy-form>:is\(\.kr-yy-kanal,\.kr-yy-zaman\)(:not\(\[hidden\]\)\{display:flex;flex-direction:column;gap:var\(--s2\)\}|>legend\{margin-bottom:0\})/g, "")), "Hemen/Planla segmentte");
  // işaretleme aynı: kanallar checkbox, zaman radyo (studyo-kurgu-yayin.js değişmez)
  assert.ok(YY.includes("var s=el('span','cip'),i=el('input');i.type='checkbox';i.id=on+'k-'+p.k;i.value=p.k;"));
  assert.ok(YY.includes("function radyo(deger,metin,secili){var s=el('span','cip'),i=el('input');i.type='radio';"));
});

test("08/15 tam sayfa: GC'den gelen dolgulu amber 0 — yalnız koyu sahne değişkeni ve önizleme kenarı kalır", () => {
  const c = temiz(GC);
  const dolgu = c.match(/background(-color)?:var\(--accent(-hover)?\)/g) || [];
  assert.deepEqual(dolgu, [], "GC'de --accent dolgusu yok");
  assert.ok(!/var\(--accent-isaret\)/.test(c), "GC'de amber işaret kenarı yok");
});

test("Video sayfası studyo-gorsel.css yüklemez (Üretiliyor satırı kvux1'de aynı kalıba geçti); ?v studyo-gorsel.css her iki sayfada tek ve güncel", () => {
  for (const [ad, h] of SAYFA) {
    assert.equal((h.match(/studyo-gorsel\.css\?v=/g) || []).length, 1, ad);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-gorsel.css?v=f62">'), ad);
  }
  // GC yalnız Görsel sayfalarında yüklenir: Video etkilenmez
  for (const p of ["video.html", "en/video.html", "ai-video.html", "editor.html"]) assert.ok(!oku(p).includes("studyo-gorsel.css"), p);
  // bu faz yalnız Görsel'di; Video'nun Üretiliyor ekranı sonradan kvux1'de aynı kalıba geçti (Vazgeç ilerleme satırında, btn-cizgi): studyo-kvux1.test.mjs
  assert.ok(oku("video.html").includes('<p id="yuk-metin" role="status">Konunu okuyoruz…</p><button type="button" class="btn btn-cizgi btn-kucuk" id="yuk-vazgec">Vazgeç</button></div>'));
});
