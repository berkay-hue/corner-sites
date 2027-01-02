// SMC AI Video UX bölüm 12 (22.12): Kapak / dışa aktar / Editör'e (B06, B07, B10; ortak dil O4, O6, O9) + edux DIS D-1/D09.
//   B07-2: dışa aktarma ilerlemesi çubukta, düğmenin yanında: "Video hazırlanıyor… %40" (ck-ilerleme-metin, tabular-nums),
//          progress.ck-ilerleme yalnız değer biliniyorken görünür; ekran okuyucuya seyrek duyuru (aşama değişimi + %25 adımları);
//          düğme süren fiil ("Dışa aktarılıyor…") + aria-busy; odak sol sütuna zıplamaz; panel.css dolgu koruması değişmez.
//   B07-3: "Sayfa açık kalsın" bandı bilgi tonu (SmcAvBrif.durum, ck-uyari; not-uyari değil).
//   B06-1: Kapak (JPEG) + "Altyazı: SRT VTT" tek grup (VTT kayması biter); "Editör’de düzenle" ayrı grup. B06-4: kapak karesi ck-secim.
//   D09-2/3: aivideo-editore.js TR yazım tek kural (Editör’de, Editör’e, Kütüphane’ye), proje belgesinde kaynak:'aivideo';
//          pencere birincili mürekkep ck-btn--birincil KALIR (amber yapılmaz; avux/edux ayıklandı).
//   İnceleme turu: hata/iptal sonucu çubukta (IL.sonuc), İptal'den düşen odak Dışa aktar'a, Editör açıklaması durumla değişir,
//          duyuru çakışması (yaziliyor okunmaz, %0 yüzdesiz), yükleme %25 adımları, SRT/VTT çift ad yok, bant kısa + 13 px,
//          kayıt durumu görsel gizli (display:none değil), kırpıldı/döngülendi notu sonuç kartında, PY.bak kalktı.
// aivideo.js f56, aivideo.css f38, aivideo-arayuz.js f14, aivideo-editore.js f3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import vm from 'node:vm';

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'cloudflare:sockets') return { url: 'data:text/javascript,export const connect=()=>{throw new Error("sockets")}', shortCircuit: true };
    if (spec === 'cloudflare:email') return { url: 'data:text/javascript,export class EmailMessage{}', shortCircuit: true };
    return next(spec, ctx);
  },
});

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, disabled: false, type: '', parentNode: null, value: '', max: 0 }); }
  appendChild(c) { if (c.parentNode) c.parentNode.children = c.parentNode.children.filter((x) => x !== c); this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.children = c.parentNode.children.filter((x) => x !== c); const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  get classList() { const n = this; return { add: (...s) => s.forEach((x) => { if (!(' ' + n.className + ' ').includes(' ' + x + ' ')) n.className = (n.className + ' ' + x).trim(); }), contains: (x) => (' ' + n.className + ' ').includes(' ' + x + ' ') }; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  sinifli(s) { return this.hepsi((c) => (' ' + c.className + ' ').includes(' ' + s + ' ')); }
  closest() { return null; }
  querySelectorAll() { return []; }
}
globalThis.document = { createElement: (ad) => new Dugum(ad), createElementNS: (_, ad) => new Dugum(ad), activeElement: null };

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), PANEL = oku('assets/panel.css'), ED = oku('assets/aivideo-editore.js');
const AR = req(KOK + 'assets/aivideo-arayuz.js');
const BR = req(KOK + 'assets/aivideo-brif.js');
const EA = req(KOK + 'assets/aivideo-editore.js');

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const D = kes(JS, 'function disaPanel(');

/* ---------- B07-2: ilerleme metni + yüzde, seyrek duyuru ---------- */
test('B07-2 disaIlerleme: "Video hazırlanıyor… %40" (TR) / "Preparing video… 40%" (EN), tabular-nums sınıfı, kit ck-ilerleme', () => {
  const tr = AR.disaIlerleme({ EN: false }), en = AR.disaIlerleme({ EN: true });
  assert.equal(tr.kok.className, 'av-disa-ilerleme'); assert.equal(tr.kok.hidden, true, 'başta gizli');
  const [m, pr, bt] = tr.kok.children;
  assert.equal(m.className, 'ck-ilerleme-metin av-disa-ilerleme-metin', 'kit .ck-ilerleme-metin: tabular-nums');
  assert.equal(pr.tagName, 'PROGRESS'); assert.equal(pr.className, 'ck-ilerleme av-ilerleme'); assert.equal(pr.max, 100);
  assert.equal(pr.getAttribute('aria-label'), 'Dışa aktarma ilerlemesi');
  assert.ok(bt.className.includes('ck-uyari') && bt.hidden, 'bant başta gizli');
  assert.deepEqual(tr.yaz(0.4, 'kodlama'), { y: 40, duyuru: 'Video hazırlanıyor… %40' });
  assert.equal(m.textContent, 'Video hazırlanıyor… %40'); assert.equal(pr.value, 40);
  assert.equal(en.yaz(0.4, 'kodlama').duyuru, 'Preparing video… 40%');
  assert.equal(en.kok.children[1].getAttribute('aria-label'), 'Export progress');
  assert.equal(tr.yaz(0.5, 'kayit').duyuru, 'Video kaydediliyor… %50');
  assert.equal(tr.yaz(0.3, 'yeniden').duyuru, 'Dosya 25 MB’ı aştı, küçültülüyor… %30');
  assert.equal(tr.yaz(1.7, 'kodlama').y, 100, 'üst sınır'); assert.equal(tr.yaz(-1, 'kodlama').y, 0, 'alt sınır'); assert.equal(tr.yaz(NaN, 'kodlama').y, 0);
});

test('B07-2 değer bilinmiyorken (ses, dosya tamamlama) yüzde yazılmaz, çubuk yerini korur (data-belirsiz; CSS visibility)', () => {
  const il = AR.disaIlerleme({}), pr = il.kok.children[1];
  il.sifirla();
  assert.equal(pr.hasAttribute('data-belirsiz'), true, 'sıfırlanınca belirsiz');
  assert.equal(il.yaz(0, 'ses').duyuru, 'Ses hazırlanıyor…'); assert.equal(pr.hasAttribute('data-belirsiz'), true);
  il.yaz(0.2, 'kodlama'); assert.equal(pr.hasAttribute('data-belirsiz'), false, 'yüzdeli aşamada görünür');
  assert.equal(il.yaz(1, 'yaziliyor').duyuru, '', 'hemen ardından gelen "Video hazır" ile ezilirdi: okunmaz'); assert.equal(pr.hasAttribute('data-belirsiz'), true);
  assert.equal(il.kok.children[0].textContent, 'Dosya tamamlanıyor…', 'görsel satır yazılır');
  assert.ok(CSS.includes('.av-disa-ilerleme .av-ilerleme[data-belirsiz]{visibility:hidden}'), 'display:none değil: satır zıplamaz');
});

test('B07-2 seyrek duyuru: %1 adımlı 0→100 kodlamada en çok 4 duyuru (0/25/50/75; 100 ve dosya tamamlama sonuçla ezilmesin diye okunmaz), görsel satır her adımda yenilenir; kök canlı bölge değil', () => {
  const il = AR.disaIlerleme({}), m = il.kok.children[0];
  il.sifirla();
  const duy = [il.yaz(0, 'ses').duyuru];
  for (let i = 0; i <= 100; i++) { const r = il.yaz(i / 100, 'kodlama'); if (r.duyuru) duy.push(r.duyuru); assert.equal(m.textContent, 'Video hazırlanıyor… %' + i); }
  const yz = il.yaz(1, 'yaziliyor').duyuru; if (yz) duy.push(yz);
  // inceleme 4: 0 kovası yüzdesiz ("%0" bilgi taşımaz); "%100" ve "Dosya tamamlanıyor…" okunmaz ("Video hazır" onları eziyordu)
  assert.deepEqual(duy, ['Ses hazırlanıyor…', 'Video hazırlanıyor…', 'Video hazırlanıyor… %25', 'Video hazırlanıyor… %50', 'Video hazırlanıyor… %75']);
  assert.equal(m.textContent, 'Dosya tamamlanıyor…', 'görsel satır yine yazılır');
  assert.equal(il.yaz(1, 'yaziliyor').duyuru, '', 'aynı aşama ikinci kez duyurulmaz');
  assert.equal(AR.disaIlerleme({ EN: true }).yaz(0, 'kayit').duyuru, 'Recording video…');
  il.sifirla(); assert.equal(il.yaz(0, 'ses').duyuru, 'Ses hazırlanıyor…', 'yeni dışa aktarmada sayaç sıfırlanır');
  for (const e of [il.kok, ...il.kok.children]) { assert.equal(e.getAttribute('aria-live'), null); assert.equal(e.getAttribute('role'), null); }
  // eskisi her %10'da canlı bölge yazıyordu (ölçüm: 30 sn'lik filmde 12 duyuru); şimdi aivideo.js yalnız dolu duyuruyu okutur
  assert.ok(kes(D, 'function ilerle(').includes('var r=IL.yaz(o,asama);if(PY)PY.ilerle(r.y);if(r.duyuru)duyur(r.duyuru)'));
  assert.ok(!D.includes("setAttribute('aria-live','polite');ilD"), 'eski canlı ilerleme satırı yok');
  // ölçüm: "Video hazır" hem notun canlı bölgesinden hem duyur()'dan okunuyordu → not canlı bölge değil, notYaz duyur() ile bir kez okutur
  assert.ok(D.includes("var not=el('p','not');not.hidden=true;b.appendChild(not);") && !D.includes("not.setAttribute('aria-live'"));
  assert.ok(D.includes('function notYaz(s,m){not.className=s;not.textContent=m;not.hidden=!m;if(m)duyur(m)}'));
});

test('B07-2 metinler insan dili: iç terim ("kodlanıyor", "bit hızı") yok, TR/EN aynı aşamalar', () => {
  assert.deepEqual(Object.keys(AR.ILERLEME).sort(), ['kayit', 'kodlama', 'ses', 'yaziliyor', 'yeniden']);
  for (const [tr, en] of Object.values(AR.ILERLEME)) {
    assert.ok(!/kodlan|bit hız|yazılıyor/i.test(tr), tr); assert.ok(!/encod|bitrate/i.test(en), en);
    assert.ok(tr.endsWith('…') && en.endsWith('…'));
  }
});

test('B07-2 çubuk: ilerleme kayıt durumunun yanına taşınır (kopyalanmaz), sırası kd → ilerleme → Oynat → eylem; görünürken kd gizli', () => {
  const kd = new Dugum('p'), git = new Dugum('button'), iptal = new Dugum('button'), E = new Dugum('div'), il = AR.disaIlerleme({});
  E.appendChild(git); E.appendChild(iptal); const panel = new Dugum('section'); panel.appendChild(il.kok);
  const cb = AR.cubuk({ kd, git, iptal, ilerleme: il.kok });
  assert.equal(il.kok.parentNode, cb.kok, 'aynı düğüm çubukta');
  assert.equal(panel.children.includes(il.kok), false, 'sol sütunda kopya yok');
  assert.deepEqual(cb.kok.children.map((c) => c.className.split(' ')[0]), ['av-cubuk-durum', 'av-disa-ilerleme', 'btn', 'av-cubuk-eylem']);
  assert.ok(CSS.includes('.av-cubuk:has(>.av-disa-ilerleme:not([hidden]):not([data-sonuc]))>.av-cubuk-durum{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'), 'inceleme 8: role=status görsel gizli, display:none değil');
  assert.ok(!CSS.includes('>.av-cubuk-durum{display:none}'));
  assert.ok(CSS.includes('.av-cubuk .av-disa-ilerleme{flex:1 1 14rem;'));
  assert.ok(CSS.includes('@media (max-width:640px){.av-cubuk .av-disa-ilerleme{flex:1 1 100%}}'), '390: kendi satırı, düğmeler altında');
  assert.ok(JS.includes('git:dp.git,iptal:dp.iptal,ilerleme:dp.il,hata:dp.hata})'));
  assert.ok(D.includes('return {b:b,yenile:yenile,kapat:kapat,onizle:onizle,ms:ms,git:git,iptal:iptal,il:il}'));
});

test('B07-2 / O4 meşgul düğme: süren fiil + aria-busy, bitince eski ad; odak sol sütuna zıplamaz; dolgu koruması (panel.css) değişmez', () => {
  const bs = kes(D, 'function baslat(');
  assert.ok(bs.includes("git.setAttribute('aria-busy','true');git.textContent=T('Dışa aktarılıyor…','Exporting…');"));
  assert.ok(bs.includes('IL.goster(true)') && bs.includes('IL.sifirla()'));
  assert.ok(!/ilE|\.focus\(\)\}catch/.test(bs.slice(0, bs.indexOf('ilerle(0,'))), 'başlangıçta odak taşınmaz');
  // bitir sahte bağlamda
  const git = new Dugum('button'), iptal = new Dugum('button'), cagri = [];
  git.setAttribute('aria-busy', 'true'); git.setAttribute('aria-disabled', 'true'); git.textContent = 'Dışa aktarılıyor…';
  for (const EN of [false, true]) {
    const ctx = { ab: {}, iptal, git, mat: { yol: 'webcodecs' }, kal: {}, ses: {}, T: (tr, en) => (EN ? en : tr), IL: { goster: (v) => cagri.push(['goster', v]), bant: (m) => cagri.push(['bant', m]) } };
    vm.runInNewContext(kes(D, 'function bitir(') + ';bitir()', ctx);
    assert.equal(git.textContent, EN ? 'Export video' : 'Videoyu dışa aktar');
    assert.equal(git.hasAttribute('aria-busy'), false); assert.equal(git.hasAttribute('aria-disabled'), false); assert.equal(iptal.hidden, true);
    assert.equal(ctx.ab, null);
  }
  assert.deepEqual(cagri.slice(0, 2), [['goster', false], ['bant', '']], 'ilerleme ve bant birlikte kalkar');
  assert.ok(PANEL.includes(':is(.btn,.ck-btn,button,input)[data-ck-birincil]:is(:disabled,[aria-disabled="true"]:not([aria-busy="true"]))'), 'meşgul birincil dolgusunu korur (bilinçli)');
});

/* ---------- B07-3: bilgi tonu bant ---------- */
test('B07-3 "Sayfa açık kalsın" bandı bilgi tonu: SmcAvBrif.durum sözleşmesi (ck-uyari, --uyari/--hata yok), not-uyari yok', () => {
  globalThis.SmcAvBrif = BR;
  try {
    const il = AR.disaIlerleme({}), bt = il.kok.children[2];
    il.bant('Sayfa açık kalsın: sekme arka plandayken dışa aktarma duraklar.');
    assert.equal(bt.hidden, false);
    assert.equal(bt.className, 'ck-uyari av-durum av-disa-bant');
    assert.ok(!/ck-uyari--|not-uyari/.test(bt.className));
    assert.equal(bt.sinifli('ck-uyari__metin')[0].textContent, 'Sayfa açık kalsın: sekme arka plandayken dışa aktarma duraklar.');
    il.bant('Dışa aktarma duraklatıldı; devam etmesi için bu sekmeye dön.');
    assert.equal(bt.sinifli('ck-uyari__metin').length, 1, 'yeniden yazınca tek metin');
    il.bant(''); assert.equal(bt.hidden, true);
  } finally { delete globalThis.SmcAvBrif; }
  const il2 = AR.disaIlerleme({}), b2 = il2.kok.children[2];
  il2.bant('x'); assert.equal(b2.className, 'ck-uyari av-disa-bant', 'brif yüklenmezse de bilgi kutusu'); assert.equal(b2.textContent, 'x');
  const bs = kes(D, 'function baslat(');
  assert.ok(bs.includes("IL.bant(kayit?T('Bu sekmeyi açık tut: kayıt gerçek zamanlı sürer (") && bs.includes("T('Bu sekmeyi açık tut; arka planda duraklar.','Keep this tab open or the export pauses.')") && bs.includes('IL.bant(bm);duyur(bm)'), 'inceleme 7: kısa metin; duraklama/sürme metni bantta, bir kez duyurulur');
  assert.ok(!D.includes("bant=el('p','not not-uyari')"), 'kırmızımsı not-uyari bandı kalktı');
  assert.ok(CSS.includes('.av-cubuk .av-disa-bant{padding:var(--s1) var(--s2);font:var(--t-13)}'), 'inceleme 7: 12 px değil');
});

/* ---------- B06-1: ek dosyalar + Editör’de düzenle ayrı ---------- */
test('B06-1 disaDosyalar: Kapak (JPEG) + "Altyazı: SRT VTT" tek grup, SMC btn sistemi, amber yok; tıklamalar bağlı', () => {
  const t = [];
  for (const EN of [false, true]) {
    const k = AR.disaDosyalar({ EN, kapak: () => t.push('kapak'), srt: () => t.push('srt'), vtt: () => t.push('vtt') });
    assert.equal(k.className, 'av-disa-dosyalar'); assert.equal(k.getAttribute('role'), 'group');
    assert.equal(k.getAttribute('aria-label'), EN ? 'Download extra files' : 'Ek dosyaları indir', 'inceleme 6: indirme olduğu söylenir');
    const [kp, alt] = k.children;
    assert.equal(kp.textContent, EN ? 'Cover (JPEG)' : 'Kapak (JPEG)');
    assert.equal(alt.className, 'ck-btn-grup av-disa-altyazi'); assert.equal(alt.getAttribute('role'), 'group');
    const [et, srt, vtt] = alt.children;
    assert.equal(et.textContent, EN ? 'Subtitles:' : 'Altyazı:'); assert.equal(alt.getAttribute('aria-labelledby'), et.id); assert.ok(et.id);
    assert.deepEqual([srt.textContent, vtt.textContent], ['SRT', 'VTT']);
    assert.equal(srt.getAttribute('aria-label'), null, 'inceleme 6: grup adı "Altyazı" + düğme "SRT" (çift okuma yok)'); assert.equal(vtt.getAttribute('aria-label'), null);
    for (const b of [kp, srt, vtt]) { assert.equal(b.className, 'btn btn-cizgi btn-kucuk'); assert.equal(b.type, 'button'); assert.equal(b.hasAttribute('data-birincil'), false); }
    kp.click(); srt.click(); vtt.click();
    assert.ok(!/Editör|Editor/.test(k.textContent), 'Editör’de düzenle bu grupta değil');
  }
  assert.deepEqual(t, ['kapak', 'srt', 'vtt', 'kapak', 'srt', 'vtt']);
  assert.ok(CSS.includes('.av-disa-altyazi{flex-wrap:nowrap;gap:var(--s2)}'), 'VTT tek başına alt satıra kaymaz');
});

test('B06-1 aivideo.js: dosya düğmeleri eylem satırından çıktı; "Editör’de düzenle" ayrı grup (av-disa-editor), Editör yoksa grup gizli', () => {
  assert.ok(!D.includes("E.appendChild(dugme(T('Kapak (JPEG)'") && !D.includes("E.appendChild(dugme('SRT'") && !D.includes("E.appendChild(dugme('VTT'"));
  assert.ok(D.includes('b.appendChild(AR.disaDosyalar({EN:EN,kapak:kapakIndir,srt:function(){'));
  assert.ok(D.includes("var edY=el('div','av-disa-editor');b.appendChild(edY);") && D.includes('w.SmcAvEditore.kur({EN:EN,yer:edY,film:'));
  assert.ok(D.includes('if(!EDA)edY.hidden=true;'));
  assert.ok(D.indexOf('AR.disaDosyalar(') < D.indexOf("el('div','av-disa-editor')"), 'önce ek dosyalar, sonra ayrı Editör grubu');
  assert.ok(CSS.includes('.av-disa-editor{display:grid;gap:var(--s1);justify-items:start;min-width:0;padding-top:var(--s3);border-top:1px solid var(--line)}'));
  assert.ok(CSS.includes('.av-disa-editor[hidden],.av-disa-editor:has(>.av-ed[hidden]){display:none}'), 'Editör kapalı hesapta boş çizgi kalmaz');
  assert.equal(D.split("data-birincil','')").length - 1, 1, 'panelde yalnız Dışa aktar birincil işaretli (AX6: sonuçtaki indir ikincil, birincil indir yapışkan çubukta)');
});

test('B06-4 / O9 kapak karesi: kit ck-secim deseni (select.ck-girdi), etiket bağı korunur, oku uygulama dolgusu örtmez', () => {
  assert.ok(D.includes("kp.className='ck-girdi';") && D.includes("var ks=el('span','ck-secim');kp.parentNode.insertBefore(ks,kp);ks.appendChild(kp);"));
  assert.ok(D.indexOf("alanK(T('Kapak karesi','Cover frame'),kp)") < D.indexOf("el('span','ck-secim')"), 'label for=id önce kurulur, sonra sarılır');
  assert.ok(CSS.includes('.av-disa .ck-secim>select{padding-inline-end:var(--s8)}'));
});

/* ---------- D09-2/3: aivideo-editore.js ---------- */
test('D09-2 yazım: TR metinlerde ürün adları tek kural (Editör’de, Editör’e, Editör’ü, Kütüphane’ye/’ne/’den), düz kesme ve eksiz yazım yok', () => {
  const T = EA.METIN.tr, hepsi = Object.values(T).flat().join(' | ');
  assert.equal(T.dugme, 'Editör’de düzenle'); assert.equal(T.baslik, 'Editör’de düzenle');
  assert.equal(T.gelen, 'Editör’e gelenler'); assert.equal(T.tamam, 'Aktar ve Editör’ü aç');
  assert.ok(!/'/.test(hepsi), 'TR metinde düz kesme işareti yok');
  assert.ok(!/\b(Editörde|Editöre|Editörü|Editörden|Kütüphaneye|Kütüphanene|Kütüphaneden)\b/.test(hepsi), hepsi);
  assert.ok(hepsi.includes('Kütüphane’ne yüklenir') && hepsi.includes('Kütüphane’ye yükleniyor… %{y}'));
  assert.equal(EA.METIN.en.yukle, 'Uploading to your Library… {y}%', 'yükleme satırı çubuktaki ilerlemeyle aynı biçim');
  assert.deepEqual(Object.keys(EA.METIN.tr).sort(), Object.keys(EA.METIN.en).sort());
  assert.ok(!JS.includes('Editörde düzenle'), 'aivideo.js yorumları da aynı yazımda');
});

test('D09-3 kaynak işareti: editorJson kaynak:\'aivideo\' taşır, sunucu projeDogrula korur ve sahiplik denetimine sokmaz', async () => {
  await import('./platform.js');
  const { projeDogrula } = await import('./editor.js');
  const f = { baslik: 'K', sahneler: [{ satirlar: ['a'] }, { satirlar: ['b'] }] };
  const j = EA.editorJson(f, '4:5', 77, 4, [{ bas: 0, kare: 60 }, { bas: 60, kare: 60 }], 30);
  assert.equal(j.kaynak, 'aivideo'); assert.equal(EA.KAYNAK, 'aivideo');
  const r = projeDogrula(j);
  assert.deepEqual(r.ids, [77]); assert.equal(JSON.parse(r.metin).kaynak, 'aivideo', 'bilinmeyen üst alan saklanır');
  assert.ok(j.klipler.every((k) => k.kaynak === 'varlik:77'), 'klip kaynağı değişmez');
});

test('D09-1 pencere birincili mürekkep ck-btn--birincil KALIR (amber/data-ck-birincil yok); Vazgeç odakta', () => {
  assert.ok(ED.includes("ok=el('button','ck-btn ck-btn--b ck-btn--birincil',M.tamam)"));
  assert.ok(!/data-ck-birincil|data-birincil|btn-ana/.test(kes(ED, 'function onayAc(')));
  assert.ok(ED.includes("ip.setAttribute('autofocus','')"));
});

/* ---------- ?v + bütçe ---------- */
test('?v: aivideo.js f56, aivideo.css f38, aivideo-arayuz.js f14, aivideo-editore.js f3 (TR + EN); eski sürüm yok; aivideo.js ≤889 satır', () => {
  for (const h of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(h);
    for (const s of ['/assets/aivideo.js?v=f102"', '/assets/aivideo.css?v=f73"', '/assets/aivideo-arayuz.js?v=f31"', '/assets/aivideo-editore.js?v=f7"']) assert.equal(H.split(s).length - 1, 1, h + ' ' + s);
    for (const s of ['/assets/aivideo.js?v=f55"', '/assets/aivideo.css?v=f35"', '/assets/aivideo-arayuz.js?v=f13"', '/assets/aivideo-editore.js?v=f2"']) assert.ok(!H.includes(s), h + ' eski ' + s);
    assert.ok(H.indexOf('/assets/aivideo-arayuz.js?v=f31') < H.indexOf('/assets/aivideo-editore.js?v=f7') && H.indexOf('/assets/aivideo-editore.js?v=f7') < H.indexOf('/assets/aivideo.js?v=f102'), h + ' sıra');
  }
  assert.ok(ED.startsWith('/* aivideo-editore.js?v=f7'));
  assert.ok(JS.split('\n').length <= 890, 'aivideo.js ' + JS.split('\n').length);
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)/.test(kes(oku('assets/aivideo-arayuz.js'), 'function disaIlerleme(') + kes(oku('assets/aivideo-arayuz.js'), 'function disaDosyalar(')), 'HTML dizesi / satır içi stil yok');
});

/* ---------- inceleme turu ---------- */
test('inceleme 1: hata/iptal sonucu çubukta görünür kalır (IL.sonuc: ilerleme satırı gizli, bant hata/bilgi tonu); sifirla temizler', () => {
  globalThis.SmcAvBrif = BR;
  try {
    const il = AR.disaIlerleme({}), [m, pr, bt] = il.kok.children;
    il.goster(true); il.yaz(0.4, 'kodlama'); il.bant('Bu sekmeyi açık tut; arka planda dışa aktarma duraklar.');
    il.goster(false); il.bant('');
    il.sonuc('Video kodlanamadı; 720p ile yeniden dene.', 'hata');
    assert.equal(il.kok.hidden, false); assert.equal(il.kok.hasAttribute('data-sonuc'), true);
    assert.equal(m.hidden, true); assert.equal(pr.hidden, true);
    assert.equal(bt.hidden, false); assert.equal(bt.className, 'ck-uyari ck-uyari--hata av-durum av-disa-bant');
    assert.equal(bt.sinifli('ck-uyari__metin')[0].textContent, 'Video kodlanamadı; 720p ile yeniden dene.');
    il.sonuc('Dışa aktarma iptal edildi.', 'bilgi'); assert.equal(bt.className, 'ck-uyari av-durum av-disa-bant', 'kullanıcının kendi iptali bilgi tonu');
    for (const e of [il.kok, ...il.kok.children]) assert.equal(e.getAttribute('aria-live'), null, 'duyuru notYaz ile bir kez');
    il.sifirla();
    assert.equal(il.kok.hasAttribute('data-sonuc'), false); assert.equal(m.hidden, false); assert.equal(pr.hidden, false); assert.equal(bt.hidden, true);
  } finally { delete globalThis.SmcAvBrif; }
  const bs = kes(D, 'function baslat(');
  assert.ok(bs.includes("notYaz('not',hata({kod:'iptal'}));IL.sonuc(hata({kod:'iptal'}),'bilgi');"), 'iptal çubukta');
  assert.ok(bs.includes("var ip=x&&x.kod==='iptal';notYaz(ip?'not':'not not-hata',hata(x));IL.sonuc(hata(x),ip?'bilgi':'hata');"), 'hata çubukta');
  assert.ok(D.includes('function kapat(){sira++;isNo++;if(ab){ab.abort();bitir()}IL.goster(false);'), 'panel kapanınca sonuç kalmaz');
  assert.ok(CSS.includes('.av-disa-ilerleme>[hidden],.av-ed-aciklama[hidden]{display:none}'));
});

test('inceleme 1: kırpıldı/döngülendi notu "Video hazır" ile ezilmez, sonuç kartında kalır; her dışa aktarmada sıfırlanır', () => {
  assert.ok(D.includes("{sesNot=r.kirpildi?MT.kirpildi:MT.donguldu;notYaz('not',sesNot)}"));
  assert.ok(D.includes("IL.sifirla();sesNot='';"));
  assert.ok(kes(D, 'function sonuc(').includes("if(sesNot)son.appendChild(el('p','not',sesNot));"));
});

test('inceleme 3: klavyeyle İptal → gizlenen düğmeden body\'ye düşen odak Dışa aktar\'a döner', () => {
  assert.ok(kes(D, 'function baslat(').includes("IL.sonuc(hata({kod:'iptal'}),'bilgi');if(!d.activeElement||d.activeElement===d.body)git.focus();return}"));
});

test('inceleme 2: Editör açıklaması durumla değişir (açık → ne işe yarar, kilitli → kilit notu görünür, yok → gizli); aivideo.js sabit metin yok', () => {
  assert.equal(EA.METIN.tr.aciklama, 'Sahneleri Editör’de ayrı klipler olarak kesip sıralayabilirsin.');
  assert.equal(EA.METIN.en.aciklama, 'Cut and reorder the scenes as separate clips in Editor.');
  assert.ok(ED.includes("var ac=el('p','ipucu av-ed-aciklama');o.yer.insertBefore(ac,sar.nextSibling);"));
  assert.ok(ED.includes("ac.hidden=s==='yok';ac.textContent=s==='kilit'?M.kilitNot:M.aciklama}"));
  assert.ok(!D.includes('Sahneleri Editör’de ayrı klipler'), 'aivideo.js açıklamayı kendisi yazmaz');
});

test('inceleme 4: Kütüphane yükleme satırı (canlı bölge) %25 adımlarında (O4)', () => {
  assert.ok(ED.includes('if(Math.floor(p/25)===sy)return;sy=Math.floor(p/25);'));
  assert.ok(!ED.includes('p/10'));
});

test('inceleme 9: kullanılmayan PY.bak kalktı', () => {
  assert.ok(!D.includes('bak:function(){return altan}'));
});
