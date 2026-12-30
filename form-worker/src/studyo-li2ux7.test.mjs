// node --test src/studyo-li2ux7.test.mjs — 30.12 LinkedIn li2ux7 (li2ux YOL): medya penceresi (tek satır gizlenmez, kesik çerçeve yalnız
// yükleme alanında, silme onayında dosya adı, seçili satır dolgusu) ve marka sesi penceresi (sabit altlık, "isteğe bağlı" bir kez, ck-secim).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), LC = oku('assets/studyo-linkedin.css'), SC = oku('assets/studyo.css'), SES = oku('assets/smc-ses.js');
const TR = ['index.html', 'blog.html', 'gorsel.html', 'video.html', 'instagram-aciklama-uretici.html', 'reels-kanca-uretici.html'];
const EN = ['en/index.html', 'en/blog.html', 'en/visual.html', 'en/video.html', 'en/instagram-caption-generator.html', 'en/reels-hook-generator.html'];
const pencere = (s, p) => { const i = s.search(/<dialog[^>]* id="ses"/), j = s.indexOf('</dialog>', i); assert.ok(i > 0 && j > i, p); return s.slice(i, j); };
const SAYFA = [...TR.map((p) => [p, false]), ...EN.map((p) => [p, true])].map(([p, en]) => [p, pencere(oku(p), p), en]);
const govde = (ad) => { const i = LI.indexOf('\nfunction ' + ad + '('), j = LI.indexOf('\n}\n', i); assert.ok(i >= 0 && j > i, ad); return LI.slice(i, j + 2); };
const kural = (s, sec) => { const i = s.indexOf('\n' + sec + '{'); assert.ok(i >= 0, sec); return s.slice(i + 1, s.indexOf('}', i) + 1); };
const say = (s, x) => s.split(x).length - 1;

const saf = (() => { const i = LI.indexOf('  function silMetin('), j = LI.indexOf('  return {silMetin:', i), k = LI.indexOf('  function medyaGorunen('); assert.ok(i > 0 && j > i && k > 0);
  return vm.runInNewContext('(function(){' + LI.slice(i, j) + LI.slice(k, LI.indexOf('\n', k)) + '\nreturn {silMetin:silMetin,medyaGorunen:medyaGorunen}})()'); })();

/* ================= medya penceresi ================= */

test('DZ-24: gizlenecek tek satır varsa liste onu da gösterir; iki ve üstü gizlenir', () => {
  for (const [n, ilk, bek] of [[0, 4, 0], [4, 4, 4], [5, 4, 5], [6, 4, 4], [9, 4, 4], [3, 2, 3], [4, 2, 2]]) assert.equal(saf.medyaGorunen(n, ilk), bek, n + '/' + ilk);
  assert.ok(LI.includes('ilk=SAF.medyaGorunen(l.length,medyaIlk(ul)),fazla=l.length>ilk'));
});

test('DZ-25: seçili satır dolgu + kenar; dolgu "üstüne gelme" kuralından sonra; seçim aria-current ile (radyo yok)', () => {
  const r = kural(LC, '.li-medya-satir:has(.li-medya-sec:is([aria-current="true"],[aria-pressed="true"]))');
  assert.ok(r.includes('background:var(--ck-sel)') && r.includes('border-color:var(--ink)'), r);
  const ust = LC.indexOf('.li-medya-satir:has(.li-medya-sec:hover)');
  assert.ok(ust > 0 && ust < LC.indexOf('\n' + r), 'üstüne gelme dolgusu seçiliyi ezmez');
  assert.match(LC, /@media \(forced-colors:active\)\{[\s\S]*\.li-medya-satir:has\(\.li-medya-sec:is\(\[aria-current="true"\],\[aria-pressed="true"\]\)\)\{border:3px solid Highlight/);
  assert.ok(!/type="radio"/.test(govde('listeYaz')));
});

test('DZ-26: kesik çerçeve yalnız dosya bırakılan alanda; boş liste düz zemin', () => {
  const r = kural(LC, '.li-ek-bos'); assert.ok(!/dashed|border:/.test(r) && r.includes('background:var(--yuzey-2)'), r);
  const kesik = LC.split('\n').filter((x) => /dashed/.test(x.replace(/\/\*.*?\*\//g, '')) && /^\s*\.li-(ek|medya)-(?!ok\[disabled\])/.test(x));
  assert.ok(kesik.length > 0); for (const x of kesik) assert.match(x, /li-ek-(kutu|birak|alan)/, x.slice(0, 120));
});

test('DZ-27: SAF.silMetin dosya adını yazar; taslak cümlesi yalnız dosya taslağa ekliyken; uzun adda uzantı kalır (TR + EN)', () => {
  const m = saf.silMetin;
  assert.equal(m('kampanya.pdf', 0, false), '“kampanya.pdf” bu tarayıcıdan kalkar.');
  assert.equal(m('kampanya.pdf', 2, false), '“kampanya.pdf” bu tarayıcıdan kalkar. Ekli olduğu taslaklardan da çıkar.');
  assert.equal(m('deck.pdf', 3, true), '“deck.pdf” will be removed from this browser. It will also be removed from the drafts it’s attached to.');
  assert.equal(m('kampanya.pdf', 1, false), '“kampanya.pdf” bu tarayıcıdan kalkar. Ekli olduğu taslaktan da çıkar.');
  assert.equal(m('deck.pdf', 0, true), '“deck.pdf” will be removed from this browser.');
  assert.equal(m('deck.pdf', 1, true), '“deck.pdf” will be removed from this browser. It will also be removed from the draft it’s attached to.');
  assert.equal(m('', 0, false), 'Dosya bu tarayıcıdan kalkar.'); assert.equal(m(null, 1, true), 'The file will be removed from this browser. It will also be removed from the draft it’s attached to.');
  const u = m('a'.repeat(90) + ' son sunum.pdf', 0, false); assert.ok(u.includes('…') && u.includes('son sunum.pdf”') && u.length < 95, u);
});

test('DZ-27: silme düğmesi adı taşır; onay penceresi ve yedek onay aynı metni kullanır', () => {
  assert.ok(LI.includes("sil.setAttribute('data-ek-sil',k.id);sil.setAttribute('data-ad',k.ad||ad);"));
  const g = govde('ekSilTik');
  assert.ok(g.includes("sm=SAF.silMetin(b.getAttribute('data-ad'),st.ek.filter(function(e){return e&&e.id===id}).length,EN)"));
  assert.ok(g.includes("baslik:T('Dosya silinsin mi?','Delete the file?'),metin:sm,"));
  assert.ok(g.includes("T('Silmek için aynı düğmeye bir kez daha bas. ','Press the same button once more to delete. ')+sm"));
});

test('DZ-27: adı 120 karakteri geçen dosyada düğme ham adı taşır, onayda uzantı görünür', () => {
  const ad = 'x'.repeat(150) + '.pdf', i = LI.indexOf('  function ekBasvuru('), b = saf.silMetin(ad, 0, false);
  assert.ok(i > 0 && /120/.test(LI.slice(i, i + 900)), 'başvuru adı 120 karakterde keser'); assert.ok(b.includes('.pdf”'), b);
});

/* ================= marka sesi penceresi (12 sayfa) ================= */

test('4.1: altlık formun son öğesi; solda Vazgeç, sağda tek birincil Kaydet; hata altlıkta, silme altlığın dışında', () => {
  for (const [p, d] of SAYFA) {
    const i = d.indexOf('<div class="dlg-alt ses-altlik">'), f = d.indexOf('</form>', i); assert.ok(i > 0 && f > i, p);
    assert.equal(say(d, 'ses-altlik'), 1, p + ': tek sabit altlık');
    const a = d.slice(i, f), h = a.indexOf('id="ses-hata"'), v = a.indexOf('id="ses-vazgec"'), k = a.indexOf('type="submit"');
    assert.ok(h > 0 && v > h && k > v, p + ': hata, ikincil, birincil'); assert.ok(!a.includes('id="ses-sil"'), p);
    assert.ok(d.indexOf('id="ses-sil"') < i && d.indexOf('id="ses-sil"') > d.indexOf('class="kvkk"'), p + ': silme formun sonunda');
    assert.match(a.slice(k), /^type="submit"[^]*<\/button>\s*<\/div>\s*$/, p + ': birincilden sonra bir şey yok');
    assert.ok(!/ style="/.test(d), p);
    for (const k2 of ['ses', 'ses-form', 'ses-sektor', 'ses-ad-g', 'ses-hata', 'ses-vazgec', 'ses-sil']) assert.equal(say(d, ' id="' + k2 + '"'), 1, p + ' ' + k2);
  }
});

test('4.1: altlık dibe yapışık, güvenli alan paylı; kabın alt dolgusu 0, odak altlığın üstünde kalır', () => {
  const r = kural(SC, '.ses-altlik');
  for (const x of ['position:sticky', 'bottom:0', 'z-index:var(--ck-z-ic)', 'env(safe-area-inset-bottom,0px)', 'background:var(--surface)']) assert.ok(r.includes(x), x);
  const k = kural(SC, 'dialog.ses-dlg>.dlg'); assert.ok(k.includes('padding-bottom:0') && /scroll-padding-block:/.test(k), k);
  assert.ok(SC.includes('dialog#ses .ses-altlik{flex-direction:row}'), '≤560 yan yana');
  for (const [p] of SAYFA) assert.match(oku(p), /<dialog[^>]*class="[^"]*\bses-dlg\b[^"]*"[^>]* id="ses"|<dialog[^>]* id="ses"[^>]*class="[^"]*\bses-dlg\b/, p);
});

test('4.1: silme onayında solda Vazgeç, sağda tehlike; ≤560 tehlike üstte (kit onay penceresi gibi)', () => {
  for (const [p, d] of SAYFA) { const i = d.indexOf('id="ses-onay"'), v = d.indexOf('id="ses-sil-hayir"'), e = d.indexOf('id="ses-sil-evet"'); assert.ok(i > 0 && v > i && e > v, p); }
  assert.ok(SC.includes('dialog#ses .ses-onay>.dlg-alt{flex-direction:column-reverse}'));
});

test('4.1: klavye ve hata odağında altlığın örttüğü alan yukarı kayar, üstü kabın dışına çıkmaz; genel hata alan değişince kalkar', () => {
  const i = SES.indexOf('  function odakGor('), src = SES.slice(i, SES.indexOf('\n  }\n', i) + 4); assert.ok(i > 0);
  const kur = (r, altUst, altta = false, tur = 'textarea') => {
    const kutu = (o) => ({ getBoundingClientRect: () => o }), alan = { ...kutu(r), type: tur, id: 'x' }, alt = { ...kutu({ top: altUst }), contains: () => altta }, kap = { ...kutu({ top: 0 }), scrollTop: 100 }, etiket = kutu({ top: 300, bottom: 420 });
    const c = { d: { activeElement: alan }, f: { contains: () => true }, dlg: {}, $: (s) => (s === '.ses-altlik' ? alt : s === '.dlg' ? kap : etiket) };
    vm.runInNewContext(src + ';odakGor()', c); return kap.scrollTop;
  };
  assert.equal(kur({ top: 300, bottom: 427 }, 400), 139, 'örten kısım + 12'); assert.equal(kur({ top: 300, bottom: 380 }, 400), 100, 'örtülmüyorsa kaymaz');
  assert.equal(kur({ top: 40, bottom: 700 }, 400), 128, 'uzun alanın üstü görünür kalır'); assert.equal(kur({ top: 5, bottom: 700 }, 400), 100, 'geri kaymaz');
  assert.equal(kur({ top: 300, bottom: 427 }, 400, true), 100, 'altlıktaki düğmede kaymaz'); assert.equal(kur({ top: 0, bottom: 1 }, 400, false, 'radio'), 132, 'çipte etiketi ölçer');
  assert.ok(SES.includes("if(ilk){ilk.focus();odakGor()}") && SES.includes("if(e.key!=='Tab')return;\n    requestAnimationFrame(odakGor);"));
  assert.ok(SES.includes("f.addEventListener('input',function(){genelSil();sayac()});") && SES.includes("var t=e.target;genelSil();"));
});

test('4.2: "isteğe bağlı" pencerede başta bir kez, etiketlerde yok (TR + EN)', () => {
  for (const [p, d, en] of SAYFA) {
    const m = d.match(en ? /optional/gi : /isteğe bağlı/gi) || []; assert.equal(m.length, 1, p);
    const c = en ? 'Every field is optional, and you can create without a profile. The more you fill in, the more drafts sound like your brand.' : 'Bütün alanlar isteğe bağlı; profil olmadan da üretebilirsin. Ne kadar doldurursan taslaklar markana o kadar benzer.';
    assert.ok(d.indexOf(c) > 0 && d.indexOf(c) < d.indexOf('<label'), p + ': ilk alandan önce');
  }
});

test('4.3: sektör kutusu kit ck-secim içinde, boş seçenek "Belirtme / Not set"; seçenek değerleri 6 sayfada aynı', () => {
  const deger = {};
  for (const [p, d, en] of SAYFA) {
    assert.match(d, /<span class="ck-secim"><select class="ck-girdi st-girdi" id="ses-sektor"/, p);
    const s = d.slice(d.indexOf('id="ses-sektor"'), d.indexOf('</select>', d.indexOf('id="ses-sektor"')));
    assert.ok(s.includes('<option value="">' + (en ? 'Not set' : 'Belirtme') + '</option>'), p);
    assert.equal(say(d, '<select'), say(d, 'class="ck-secim"'), p + ': her seçim kutusu sargılı');
    (deger[en] = deger[en] || new Set()).add([...s.matchAll(/value="([^"]*)"/g)].map((x) => x[1]).join());
  }
  assert.equal(deger[false].size, 1); assert.equal(deger[true].size, 1);
  assert.ok(SES.includes("ses-sektor"), 'alan kimliği smc-ses.js ile aynı');
});

test('li2ux7 ?v: studyo.css f58, studyo-linkedin.js f59, .css f64, smc-ses.js f12', () => {
  for (const p of [...TR, ...EN]) { const s = oku(p); assert.ok(s.includes('/assets/studyo.css?v=f58"') && s.includes('/assets/smc-ses.js?v=f14"'), p); }
  for (const p of ['index.html', 'en/index.html']) { const s = oku(p); assert.ok(s.includes('/assets/studyo-linkedin.js?v=f61"') && s.includes('/assets/studyo-linkedin.css?v=f64"'), p); }
});
