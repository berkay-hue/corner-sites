// 23.12 LinkedIn gönderisi L10 — Form: ilk kullanım ve alanlar (liux YOL §1 L10, ortak dil §2.9 ve §2.12).
// A1-1: ≤1023 konu boşken textarea altında üç hazır konu çipi (.st-ornek, data-konu sağ bölmedekiyle aynı; kabuğun [data-konu] işleyicisi),
// konu dolunca gizli; 1280 sağ bölme aynen. A1-2 + N5: açılır "Yazının sesi" / "Writing voice" (li2ux8), boş durum "Hazır konuyla dene",
// marka sesi örnek gönderi taşıyorsa akordeonda tek satır. A1-3: "Sektör ve amaç", amaç doluysa özette "· amaç var".
// A1-7: "(zorunlu)" yok, maxlength 300 (kabuk KONU_MAX), sayaç 240+ görünür. A5-3: ≤1023 yalnız birincil düğme yapışık (data-ck-sabit),
// hak satırı ve KVKK doğal yerinde; ≥1024 denetçi çubuğu aynen.
// Değişmeyen: KVKK metni ve yeri, istem, kabuk (studyo-kabuk.js, studyo.css), saklama/gizlilik cümleleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const LI = oku('assets/studyo-linkedin.js');
const CSS = oku('assets/studyo-linkedin.css');
const ST = oku('assets/studyo.css');
const KABUK = oku('assets/studyo-kabuk.js');
const HAK = oku('assets/hak-cip.js');
const SES = oku('assets/smc-ses.js');
const TR = oku('index.html');
const EN = oku('en/index.html');
const SAYFA = [['TR', TR, false], ['EN', EN, true]];
const KURAL_CSS = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const L10_CSS = KURAL_CSS.slice(KURAL_CSS.indexOf('.li-ornek-sira{'));

const win = {};
vm.runInNewContext(LI, { window: win });
const SAF = win.SmcLiSaf;

function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}
/* bir öğenin açılış etiketinden kapanışına kadar (iç içe aynı etiket sayılır) */
function oge(s, acilis) {
  const i = s.indexOf(acilis);
  assert.ok(i >= 0, acilis);
  const tag = acilis.match(/^<([a-z]+)/)[1];
  const re = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
  re.lastIndex = i;
  let d = 0, m;
  while ((m = re.exec(s))) { if (m[0] === `</${tag}>`) { if (--d === 0) return s.slice(i, m.index + m[0].length); } else d++; }
  throw new Error('kapanmadı: ' + acilis);
}
const konuAlan = (s) => oge(s, '<div class="st-alan">');
const bosListe = (s) => [...oge(s, '<div class="st-ornekler">').matchAll(/data-konu="([^"]+)"/g)].map((m) => m[1]);

/* küçük sahte öğe */
class E {
  constructor() { this.hidden = false; this.value = ''; this.on = {}; this.at = {}; }
  getAttribute(a) { return a in this.at ? this.at[a] : null; }
  setAttribute(a, v) { this.at[a] = String(v); }
  removeAttribute(a) { delete this.at[a]; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  fire(t) { (this.on[t] || []).forEach((f) => f({ target: this })); }
}

/* ---------- A1-1: form içi hazır konu çipleri ---------- */
test('A1-1 işaretleme: konu alanının sonunda "Hazır konuyla dene" grubu, 3 .st-ornek; data-konu ve metin sağ bölmedeki listeyle aynı ve aynı sırada (TR + EN)', () => {
  for (const [ad, s, en] of SAYFA) {
    const alan = konuAlan(s);
    const sira = oge(alan, '<div class="li-ornek-sira"');
    assert.ok(alan.indexOf('id="konu"') < alan.indexOf('class="li-ornek-sira"'), ad + ': çipler textarea altında');
    assert.ok(alan.indexOf('id="konu-hata"') < alan.indexOf('class="li-ornek-sira"'), ad + ': alan hatası textarea ile çiplerin arasında, alana yakın');
    assert.match(sira, /^<div class="li-ornek-sira" role="group" aria-labelledby="konu-ornek-ad"><p class="li-ornek-ad" id="konu-ornek-ad">([^<]+)<\/p><div class="li-ornek-cipler">/);
    assert.equal(sira.match(/id="konu-ornek-ad">([^<]+)</)[1], en ? 'Try a ready topic' : 'Hazır konuyla dene', ad);
    const cipler = [...sira.matchAll(/<button type="button" class="st-ornek" data-konu="([^"]+)">([^<]+)<\/button>/g)];
    assert.equal(cipler.length, 3, ad);
    assert.deepEqual(cipler.map((m) => m[1]), bosListe(s), ad + ': sağ bölmedeki örneklerle aynı konular');
    for (const m of cipler) assert.equal(m[2], m[1], ad + ': görünen ad = doldurulacak konu (WCAG 2.5.3)');
    assert.ok(!/ style=|<svg/.test(sira), ad + ': satır içi stil yok, çipler simgesiz (kısa)');
  }
});

test('A1-1 davranış: kabuğun [data-konu] işleyicisi (belge geneli) form çiplerini de bağlar: konuyu yazar, sayacı günceller, hatayı siler, odağı konuya verir (kabuk aynen)', () => {
  // byux10: işleyici cipBagla'da (dokunmatikte odak taşınmaz; fare/klavyede konu.focus aynen)
  assert.ok(KABUK.includes("$$('[data-konu]').forEach(cipBagla);"));
  assert.match(KABUK, /function cipBagla\(b\)\{[^]*?konu\.value=b\.getAttribute\('data-konu'\);konuSayacYaz\(\);alanHata\(konu,konuHataEl,''\);[^]*?konu\.focus\(\);/);
  for (const [ad, s] of SAYFA) for (const k of bosListe(s)) assert.ok(k.length <= 300, ad + ': hazır konu KONU_MAX içinde');
});

test('A1-1 CSS: konu dolunca (:placeholder-shown düşer) çipler gizli; (tas3) ≥1024 çipler formun içinde; ≤1023 (tas3) örnek gönderi formun üstünde, aynı konu listesi orada görünmez; yatay kaydırma', () => {
  assert.ok(L10_CSS.includes('#konu:not(:placeholder-shown)~.li-ornek-sira{display:none}'));
  const genis = KURAL_CSS.slice(KURAL_CSS.indexOf('#form .li-ornek-sira{display:block;margin-top:var(--s3)}')); assert.ok(genis.length > 60 && genis.length < KURAL_CSS.length);
  assert.ok(genis.includes('#form:has(#konu:not(:placeholder-shown)) .li-ornek-sira{display:none}'), 'konu dolunca geniş ekranda da gizli');
  assert.ok(!/\.st-onizle:has\(>#d-bos:not\(\[hidden\]\)\)\{display:none\}/.test(KURAL_CSS));
  assert.ok(KURAL_CSS.includes('#icerik#icerik:not(:has(#d-bos[hidden])) .st-izgara>.st-onizle{order:-1;min-height:var(--lk-sahne-boy);padding:0;background:var(--ck-surface-3)}'));
  assert.ok(KURAL_CSS.includes('#icerik #d-bos>:is(.st-simge,.st-ornekler){display:none}'));
  const c = L10_CSS.match(/\.li-ornek-cipler\{([^}]+)\}/)[1];
  assert.match(c, /display:flex/); assert.match(c, /overflow-x:auto/); assert.match(c, /scroll-snap-type:x proximity/);
  assert.match(c, /padding:calc\(var\(--odak-kalin\) \+ var\(--odak-aralik\)\) var\(--lk-k\)/, 'inceleme 3: kaydırma şeridi dikeyde kırpar; dolgu odak halkasını (kalınlık + aralık) taşır');
  const cip = L10_CSS.match(/#form \.li-ornek-cipler \.st-ornek\{([^}]+)\}/)[1];
  assert.match(cip, /flex:none/); assert.match(cip, /min-height:var\(--dokunma\)/, 'hedef ≥ 44 (kaba) / kit dokunma');
  assert.match(cip, /color:var\(--ink\)/); assert.ok(!/accent/.test(cip), 'çip amber almaz (§2.1)');
  for (const [ad, s] of SAYFA) assert.match(s, /<textarea class="st-girdi st-konu" id="konu"[^>]* placeholder="[^"]+"/, ad + ': :placeholder-shown için yer tutucu');
  // tas3: örnek konular ≥1024'te formda düz satırlar; sahnedeki eski liste kuralları kalktı
  assert.ok(KURAL_CSS.includes('#form .li-ornek-cipler{display:flex;flex-direction:column;gap:0;')); assert.ok(!/#d-bos \.st-ornekler\{/.test(KURAL_CSS));
});

/* ---------- A1-2 + N5: yazı tarzı örneği ---------- */
test('A1-2 metinler: li2ux8: açılır "Yazının sesi" / "Writing voice" (kabuğun karakter sayılı özeti gizli); boş durum "Hazır konuyla dene"; eski "Örnek metinden yaz" / "Bir örnekle dene" yok (TR + EN)', () => {
  const ses = (ornek) => '<span class="st-ozet"><span data-ozet="tone"></span><span id="ses-ozet" hidden></span><span id="ornek-ozet" hidden> · ' + ornek + '</span><span id="stil-ozet" hidden></span></span></summary>';
  assert.ok(TR.includes('Yazının sesi' + ses('örnek metin var')));
  assert.ok(EN.includes('Writing voice' + ses('example text added')));
  assert.ok(TR.includes('<p class="st-ornekler-ad">Hazır konuyla dene</p>'));
  assert.ok(EN.includes('<p class="st-ornekler-ad">Try a ready topic</p>'));
  assert.ok(TR.includes('<p>Konunu yaz ya da hazır bir konuyla başla; taslak LinkedIn’deki görünümüyle gelir.</p>'));
  assert.ok(EN.includes('<p>Write your topic or start with a ready one; the draft comes the way it will look on LinkedIn.</p>'));
  assert.ok(!/Örnek metinden yaz|Bir örnekle dene|bir örnekle başla/.test(TR));
  assert.ok(!/Write like an example|Try an example|start with an example/.test(EN));
});

test('N5 işaretleme: "Yazının sesi" içinde açıklamanın hemen altında tek satır, varsayılan gizli; açıklama ve istem alanı aynen (TR + EN)', () => {
  for (const [ad, s, en] of SAYFA) {
    const ak = oge(s, '<details class="st-acilir" id="stil-acilir">');
    const m = ak.match(/<\/p>\n\s*<p class="ipucu li-stil-ses" id="stil-ses" hidden>([^<]+)<\/p>/);
    assert.ok(m, ad);
    assert.equal(m[1], en ? 'The selected brand voice’s sample post is used too.' : 'Seçili marka sesinin örnek gönderisi de kullanılır.', ad);
    assert.equal((s.match(/id="stil-ses"/g) || []).length, 1, ad);
    assert.match(ak, /<textarea class="st-girdi" id="stil" name="style" (?!maxlength)/, ad + ': istem alanı aynen; li2ux1: maxlength yok');
  }
  assert.ok(TR.includes('Beğendiğin bir yazıyı ya da kendi eski gönderini yapıştır; taslağı aynı üslup, cümle uzunluğu ve yapıyla yazalım. İçeriği kopyalanmaz.</p>'));
});

test('N5 SAF.sesOrnekVar: yalnız seçili seste boş olmayan örnek gönderi varsa true (Yok/null, örneksiz ses, boşluk false)', () => {
  assert.equal(SAF.sesOrnekVar(null), false);
  assert.equal(SAF.sesOrnekVar(undefined), false);
  assert.equal(SAF.sesOrnekVar({ ornekler: [] }), false);
  assert.equal(SAF.sesOrnekVar({ ornekler: ['  '] }), false);
  assert.equal(SAF.sesOrnekVar({ ornekler: 'metin' }), false);
  assert.equal(SAF.sesOrnekVar({ ornekler: ['', 'Geçen hafta ekibimizle…'] }), true);
  assert.equal(SAF.sesOrnekVar({ satirlar: ['Ses: samimi'], ornekler: [], yasak: ['indirim'] }), false, 'örneksiz ses (yalnız ton/yasak) satırı göstermez');
});

function sesOrtam(kaynak) {
  const p = new E(); p.hidden = true;
  const c = { SAF, window: { SMCSes: { kaynak } }, SMCSes: { kaynak }, $: (s) => ({ '#stil-ses': p }[s] || null) };
  vm.createContext(c);
  vm.runInContext(govde(LI, 'function stilSesYaz('), c);
  return { c, p };
}
test('N5 stilSesYaz: SMCSes.kaynak() örnek taşıyorsa satır görünür, Yok/örneksizde gizli; smc-ses hata atarsa gizli kalır', () => {
  let k = null;
  const t = sesOrtam(() => k);
  t.c.stilSesYaz(); assert.equal(t.p.hidden, true);
  k = { ornekler: ['Örnek gönderi'] }; t.c.stilSesYaz(); assert.equal(t.p.hidden, false);
  k = { ornekler: [] }; t.c.stilSesYaz(); assert.equal(t.p.hidden, true);
  const h = sesOrtam(() => { throw new Error('depo'); });
  h.c.stilSesYaz(); assert.equal(h.p.hidden, true);
  // smc-ses.js her seçim/kayıt/silme/hesap yüklemesinde #ses-sec-ozet'i yeniden yazar (aynen); gözlemci onu izler
  assert.match(SES, /if\(secOzet\)\{secOzet\.setAttribute\('data-sabit',''\);secOzet\.textContent=parca\.join\(' · '\)\}/);
  assert.match(SES, /API\.kaynak=function\(\)\{return kaynak\(etkin\(\)\)\}/);
  const kur = govde(LI, 'function l10Kur(');
  assert.match(kur, /so=\$\('#ses-sec-ozet'\)/);
  assert.match(kur, /new MO\(stilSesYaz\)\.observe\(so,\{childList:true,characterData:true,subtree:true\}\)/);
  assert.match(kur, /konuSayacYaz\(\);ayarSayacYaz\(\);hedefOzetYaz\(\);stilSesYaz\(\)\}$/);
  assert.match(govde(LI, 'function kur('), /ekKur\(\);mkKur\(\);l9Kur\(\);l10Kur\(\);/);
});

/* ---------- A1-3: sektör, ton ve amaç ---------- */
test('A1-3 işaretleme: li2ux8: başlık "Sektör ve amaç" / "Sector and goal"; kabuk özeti [data-ozet] aynen, yanında gizli "· amaç var" (TR + EN)', () => {
  assert.ok(TR.includes('Sektör ve amaç<span class="st-ozet"><span data-ozet="sector"></span><span id="hedef-ozet" hidden> · amaç var</span></span></summary>'));
  assert.ok(EN.includes('Sector and goal<span class="st-ozet"><span data-ozet="sector"></span><span id="hedef-ozet" hidden> · goal set</span></span></summary>'));
  for (const [ad, s] of SAYFA) {
    assert.ok(!/>Sektör ve ton<|>Sector and tone</.test(s), ad);
    assert.deepEqual(s.match(/data-ozet="[^"]*"/g), ['data-ozet="sector"', 'data-ozet="tone"'], ad);
  }
  // kabuk ozetYaz [data-ozet] öğesine textContent yazar (iç span); "· amaç var" kardeşte kalır
  assert.match(KABUK, /\$\$\('\[data-ozet\]',form\)\.forEach\(function\(o\)\{/);
  assert.match(KABUK, /o\.textContent=parca\.join\(' · '\);/);
  // L13 A1-3: hata metni alanın adıyla (kabuk HEDEF_AD; ayrıntılı test studyo-l13.test.mjs)
  assert.ok(KABUK.includes("var HEDEF_AD={linkedin:['Amaç','The goal'],"));
});

test('A1-3 hedefOzetYaz: amaç (boşluk dışı) doluyken "· amaç var" görünür, boşken gizli; input/change ile ve ilk kurulumda', () => {
  const h = new E(), o = new E(); o.hidden = true;
  const c = { $: (s) => ({ '#hedef': h, '#hedef-ozet': o }[s] || null) };
  vm.createContext(c);
  vm.runInContext(govde(LI, 'function hedefOzetYaz('), c);
  c.hedefOzetYaz(); assert.equal(o.hidden, true);
  h.value = '   '; c.hedefOzetYaz(); assert.equal(o.hidden, true);
  h.value = 'Başvuru toplamak'; c.hedefOzetYaz(); assert.equal(o.hidden, false);
  h.value = ''; c.hedefOzetYaz(); assert.equal(o.hidden, true);
  const kur = govde(LI, 'function l10Kur(');
  assert.match(kur, /h\.addEventListener\('input',hedefOzetYaz\);h\.addEventListener\('change',hedefOzetYaz\)/);
  assert.match(kur, /window\.addEventListener\('pageshow',function\(\)\{konuSayacYaz\(\);ayarSayacYaz\(\);hedefOzetYaz\(\)\}\)/, 'geri dönüşte tarayıcının doldurduğu değer');
});

/* ---------- A1-7: konu alanı ---------- */
test('A1-7 işaretleme: "(zorunlu)" / "(required)" yok; li2ux1: maxlength yok, sınır kabuk KONU_MAX; sayaç başta gizli; required + aria-describedby aynen (TR + EN)', () => {
  assert.match(KABUK, /KONU_MAX=300;/);
  assert.ok(TR.includes('<label class="st-etiket" for="konu">Ne hakkında yazalım?</label>'));
  assert.ok(EN.includes('<label class="st-etiket" for="konu">What should we write about?</label>'));
  for (const [ad, s] of SAYFA) {
    assert.ok(!/\(zorunlu\)|\(required\)/.test(konuAlan(s)), ad + ': konu alanında (bekleme listesi/teklif formlarındaki e-posta etiketleri kapsam dışı)');
    assert.match(s, /<textarea class="st-girdi st-konu" id="konu" name="topic" rows="4" required placeholder="[^"]+" aria-describedby="konu-sayac konu-hata"><\/textarea>/, ad);
    assert.ok(s.includes('<span class="sayac" id="konu-sayac" hidden>0 / 300</span>'), ad);
  }
  assert.ok(L10_CSS.includes(':is(#konu-sayac,#hedef-sayac,#stil-sayac)[hidden]{display:none}'));
});

test('A1-7 SAF.sayacGorunur + konuSayacYaz: 240 karakterden itibaren görünür; kabuğun sayaç yazımı (çip, aktarım, yapıştırma) gözlemciyle izlenir', () => {
  assert.equal(SAF.sayacGorunur(0, 300), false);
  assert.equal(SAF.sayacGorunur(239, 300), false);
  assert.equal(SAF.sayacGorunur(240, 300), true);
  assert.equal(SAF.sayacGorunur(300, 300), true);
  assert.equal(SAF.sayacGorunur(350, 300), true, 'aktarımdan gelen fazla metin: sayaç kırmızı ve görünür');
  const k = new E(), s = new E(); s.hidden = true; s.id = 'konu-sayac'; k.setAttribute('aria-describedby', 'konu-sayac konu-hata');
  const c = { SAF, $: (x) => ({ '#konu': k, '#konu-sayac': s }[x] || null) };
  vm.createContext(c);
  vm.runInContext(govde(LI, 'function sayacGoster(') + govde(LI, 'function konuSayacYaz('), c);
  k.value = 'a'.repeat(120); c.konuSayacYaz(); assert.equal(s.hidden, true);
  assert.equal(k.getAttribute('aria-describedby'), 'konu-hata', 'inceleme 6: gizli sayaç ekran okuyucuda okunmaz');
  k.value = 'a'.repeat(240); c.konuSayacYaz(); assert.equal(s.hidden, false);
  assert.equal(k.getAttribute('aria-describedby'), 'konu-sayac konu-hata', 'görününce sayaç açıklamada, sıra aynı');
  k.value = ''; c.konuSayacYaz(); assert.equal(s.hidden, true);
  assert.equal(k.getAttribute('aria-describedby'), 'konu-hata');
  k.removeAttribute('aria-describedby'); c.konuSayacYaz(); assert.equal(k.getAttribute('aria-describedby'), null, 'boş açıklama yazılmaz');
  assert.equal(SAF.sayacAciklama('konu-hata x', true), 'konu-sayac konu-hata x');
  assert.equal(SAF.sayacAciklama('konu-sayac konu-sayac konu-hata', true), 'konu-sayac konu-hata');
  assert.equal(SAF.sayacAciklama(null, false), '');
  const kur = govde(LI, 'function l10Kur(');
  assert.match(kur, /k\.addEventListener\('input',konuSayacYaz\)/);
  assert.match(kur, /new MO\(konuSayacYaz\)\.observe\(s,\{childList:true,characterData:true,subtree:true\}\)/, 'gözlemci yalnız metni izler (hidden yazımı döngü kurmaz)');
  assert.match(KABUK, /function sayacYaz\(inp,say,max\)\{if\(!inp\|\|!say\)return;var n=inp\.value\.length;say\.textContent=n\+' \/ '\+max;/, 'kabuk sayacı aynen');
});

/* ---------- A5-3: ≤1023 yalnız birincil düğme yapışık ---------- */
test('A5-3 işaretleme: .li-gonder (≥1024 çubuk) > .li-gonder-dugme yalnız #uret; hak satırı (#st-form-alt hazır), Turnstile, form notu ve KVKK düğmenin altında (TR + EN)', () => {
  for (const [ad, s] of SAYFA) {
    const dis = oge(s, '<div class="st-gonder li-gonder">');
    const ic = oge(dis, '<div class="st-gonder li-gonder-dugme">');
    assert.match(ic, /^<div class="st-gonder li-gonder-dugme">\n\s*<button type="submit" class="st-uret" id="uret">[\s\S]*?<\/button>\n\s*<\/div>$/, ad + ': iç kapta yalnız düğme');
    const sonra = dis.slice(dis.indexOf(ic) + ic.length);
    const sira = ['<p class="st-form-alt ipucu" id="st-form-alt" aria-live="polite" hidden></p>', '<div id="turnstile"></div>', '<p class="not" id="form-not" role="alert"></p>', '<p class="st-kvkk">'].map((x) => sonra.indexOf(x));
    assert.ok(sira.every((x, i) => x >= 0 && (i === 0 || x > sira[i - 1])), ad + ': ' + sira);
    assert.equal((s.match(/class="st-gonder/g) || []).length, 2, ad);
  }
  // hak-cip.js önce var olan #st-form-alt'ı kullanır (düğmenin yanına eklemez); kabuk A-4 bağı aynı kimlikle
  assert.match(HAK, /FA=d\.getElementById\('st-form-alt'\);if\(FA\)return FA;/);
  assert.ok(HAK.indexOf("FA=d.getElementById('st-form-alt');if(FA)return FA;") < HAK.indexOf("FA=d.createElement('p');FA.id='st-form-alt'"));
  assert.match(KABUK, /var IDS=\['st-form-alt','duvar-baslik','st-kota-uyari-b'\];/); // L12: duvar görünürken neden duvarın başlığı; L13: kota uyarısı başlığı
  // kabuk: gonderGozle formdaki İLK .st-gonder'i (dış çubuk) ölçer; sabitGozle tüm .st-gonder'leri izler, yalnız sticky olana yazar
  assert.match(KABUK, /function gonderGozle\(\)\{var f=\$\('#form'\),g=f&&\$\('\.st-gonder',f\)/);
  assert.match(KABUK, /var gozcu=null,sonAlt=-1,l=\$\$\('\.st-gonder'\);/);
  assert.match(KABUK, /yap=getComputedStyle\(g\)\.position==='sticky'&&x\.isIntersecting/);
});

test('A5-3 CSS: ≤1023 yalnız .li-gonder-dugme yapışık (sonuç/hata/duvar görünümünde değil); ≥1024 .li-gonder aynen; studyo.css A7 data-ck-sabit kuralı aynen; odak payı', () => {
  const m = L10_CSS.match(/@media \(max-width:1023px\)\{\n([\s\S]*?)\n\}/);
  assert.ok(m);
  const dar = m[1];
  assert.ok(dar.includes('  #form .li-gonder{display:contents}\n'), 'dış kap kutusuz: yapışkan düğmenin sınırı form (ebeveyn kutusu değil)');
  assert.ok(dar.includes('#form .li-gonder>:not(.li-gonder-dugme){margin-top:calc(var(--s2) - var(--yaz-ara))}'), 'hak satırı/KVKK arası eski s2');
  assert.ok(dar.includes('#icerik:not(:has(.st-onizle:is([data-gorunum="sonuc"],[data-gorunum="hata"],[data-gorunum="duvar"]))) #form:not(:has(#st-kota-uyari:not([hidden]))) .li-gonder-dugme{position:sticky;bottom:calc(var(--li-alt-pay,0px) + var(--cerez-h,0px));z-index:var(--ck-z-ust);'), 'inceleme 2: çerez bandı açıkken düğme bandın üstünde');
  assert.ok(dar.includes('#icerik:not(:has(.st-onizle:is([data-gorunum="sonuc"],[data-gorunum="hata"],[data-gorunum="duvar"]))) #form:not(:has(#st-kota-uyari:not([hidden]))) .li-gonder-dugme[data-ck-sabit]{border-top-color:var(--line)}'), 'inceleme 4: yapışınca çizgi, saydam kenarı aynı önekle ezer');
  assert.ok(!/box-shadow:var\(--yuk-2\)/.test(L10_CSS), 'aşağı bakan gölge alta yapışık çubukta yok');
  const d860 = L10_CSS.match(/@media \(max-width:860px\)\{\n([\s\S]*?)\n\}/)[1];
  assert.ok(d860.includes('#form{--li-alt-pay:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px))}'), 'inceleme 1: ≤860 düğme kendi yerindeyken de "Menü" çubuğunun üstünde');
  assert.ok(d860.includes('#form .li-gonder-dugme[data-ck-sabit]{--ck-alt-ortu:calc(var(--s2) - var(--s3) - env(safe-area-inset-bottom,0px))}'), 'yapışınca A7 dolgusu (s3 + alt çubuk + safe-area) s2 olur: sıçrama yok');
  assert.match(dar, /html:not\(:has\(\.st-onizle:is\(\[data-gorunum="sonuc"\],\[data-gorunum="hata"\],\[data-gorunum="duvar"\]\)\)\)\{scroll-padding-bottom:calc\(var\(--kontrol-b\) \+ 2 \* var\(--s2\)/);
  assert.match(L10_CSS, /@media \(max-width:860px\)\{\n[\s\S]*?\n\s*html:not\(:has\([^)]+\)\)\)\{scroll-padding-bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--kontrol-b\)/, '≤860 alt "Menü" çubuğu da payda');
  // dış kap (hak satırı + KVKK) dar ekranda yapışmaz
  assert.ok(!/\.li-gonder\{position:sticky|\.li-gonder\{[^}]*position:sticky/.test(dar));
  assert.ok(KURAL_CSS.includes('  #form .li-gonder{position:sticky;bottom:0;z-index:var(--ck-z-ust);margin:auto calc((0 - var(--k-1)) * var(--lk-k)) 0;padding:var(--s3) var(--lk-k);border-top:1px solid var(--line);background:var(--surface)}'));
  assert.ok(!/#form \.st-gonder\{position:sticky/.test(KURAL_CSS), 'eski tek kap yapışma kuralı yok');
  assert.ok(ST.includes('.st-gonder[data-ck-sabit]{--ck-alt-ortu:var(--alt-bar);padding-bottom:calc(var(--s3) + var(--ck-alt-ortu,0px) + env(safe-area-inset-bottom,0px))!important}'), 'studyo.css A7 aynen');
  assert.ok(L10_CSS.includes('@media print{\n  .li-ornek-sira{display:none}\n  #icerik:not(:has(.st-onizle:is([data-gorunum="sonuc"],[data-gorunum="hata"],[data-gorunum="duvar"]))) #form:not(:has(#st-kota-uyari:not([hidden]))) .li-gonder-dugme{position:static}\n}'));
});

/* ---------- değişmeyen + ?v ---------- */
test('L10 değişmeyen: KVKK metni ve yeri, saklama/gizlilik cümleleri, #uret metni; L10 bölümünde satır içi stil ve HTML dizesi yok', () => {
  assert.ok(TR.includes('<p class="st-kvkk">Konu metnin taslak için yapay zekâ sağlayıcısına (ABD) iletilir; taslak, konusuyla birlikte hesabındaki geçmişe kaydedilir ve 3 gün saklanır. Kişisel veri yazma. <a href="/kvkk">KVKK Aydınlatma Metni</a></p>'));
  assert.ok(EN.includes('<p class="st-kvkk">Your topic text is sent to an AI provider (USA) to write the draft; the draft and its topic are saved to your account’s history for 3 days. Don’t include personal data. <a href="/en/privacy">KVKK privacy notice</a></p>'));
  assert.ok(TR.includes('sunucumuza ve LinkedIn’e gönderilmez') && EN.includes('they are not sent to our server or to LinkedIn'));
  for (const [ad, s, en] of SAYFA) {
    assert.ok(s.includes(en ? '<span>Write LinkedIn drafts</span><span class="st-bedel">1 credit</span>' : '<span>LinkedIn taslağı yaz</span><span class="st-bedel">1 hak</span>'), ad);
    assert.ok(!/ style="/.test(konuAlan(s)), ad);
  }
  const l10 = LI.slice(LI.indexOf('/* ---- L10: form ilk kullanım'), LI.indexOf('\nfunction kur(){'));
  assert.ok(l10.length > 200);
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|setAttribute\('style'/.test(l10));
});

test('L10 ?v: studyo-linkedin.css f64, .js f59 (TR + EN tek sürüm, eski sürüm yok)', () => {
  for (const [ad, s] of SAYFA) {
    for (const [d, v] of [['studyo-linkedin.css', 'f70'], ['studyo-linkedin.js', 'f67']]) {
      const hepsi = s.match(new RegExp(d.replace(/[.-]/g, '\\$&') + '\\?v=[a-z0-9]+', 'g')) || [];
      assert.deepEqual(hepsi, [d + '?v=' + v], ad + ' ' + d);
    }
  }
});
