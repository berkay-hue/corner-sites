// 23.12 LinkedIn gönderisi L7 — gönderideki ek ve medya kutusu (liux YOL §1 L7).
// C7-1 ek varken medya yuvası gizli, "Genel kural" satırı yok; B2-2c ek yokken tek satır "Medya ekle" + kit "Diğer ▾" açılırı
// (Karusel oluştur, Video oluştur); yuva metin araçlarının altında (li2ux3), ek satırının yerinde ("LinkedIn'de paylaş"ın altında kalmaz);
// C7-3 sözlük Görsel / Karusel / PDF belge / Video; C7-5 rehber uyarıları tek ck-uyari--uyari (liste) + WebM satırı;
// C7-6 ek araçları tek aile btn-cizgi btn-kucuk, zemin --surface; A3-1 Kendi medyan boşken tek eylem, oluşturma yolları bağlantı;
// A3-2 / C6-4 başlıklar cümle düzeni, Manrope (--t-13-k = --govde), --ink2 (büyük harf + mono yok). Saklama/gizlilik cümleleri aynen (Berkay kararı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const LI = oku('assets/studyo-linkedin.js');
const CSS = oku('assets/studyo-linkedin.css');
const TR = oku('index.html');
const EN = oku('en/index.html');
const SAYFA = [['TR', TR], ['EN', EN]];
const KURAL_CSS = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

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
const sonucBlok = (s) => s.slice(s.indexOf('id="d-sonuc"'), s.indexOf('id="d-hata"'));
const medyaBlok = (s) => { const i = s.indexOf('<div class="li-medya" id="li-medya"'); return s.slice(i, s.indexOf('\n', i)); };

/* küçük sahte DOM: el(tag, cls, txt) + appendChild; yalnız bu dosyadaki işlevleri çalıştırmak için */
class E {
  constructor(tag) { this.tagName = tag; this.cls = ''; this.t = ''; this.c = []; }
  set className(v) { this.cls = v; } get className() { return this.cls; }
  appendChild(x) { this.c.push(x); return x; }
  get textContent() { return this.t + this.c.map((x) => x.textContent).join(''); }
  tum() { return this.c.flatMap((x) => [x, ...x.tum()]); }
}
function baglam(en) {
  const c = { SAF, EN: !!en, T: (a, b) => (en ? b : a), el: (tag, cls, txt) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.t = String(txt); return e; } };
  vm.createContext(c);
  const kural = LI.slice(LI.indexOf('var KURAL={'), LI.indexOf('\n};', LI.indexOf('var KURAL={')) + 3);
  vm.runInContext([govde(LI, 'function ekTurAd('), govde(LI, 'function ekTurOzne('), govde(LI, 'function uyariSayMetin('), govde(LI, 'function ekOzet('), kural, govde(LI, 'function kuralSatir('), govde(LI, 'function uyariKutu(')].join('\n'), c);
  return c;
}

test('C7-3 sözlük: tek görsel "Görsel", çok görsel "Karusel", PDF "PDF belge", video "Video" (TR + EN)', () => {
  for (const [en, g, k, p] of [[false, 'Görsel', 'Karusel', 'PDF belge'], [true, 'Image', 'Carousel', 'PDF document']]) {
    const c = baglam(en);
    assert.equal(c.ekTurAd({ tur: 'karusel', sayfa: 1 }), g);
    assert.equal(c.ekTurAd({ tur: 'karusel', sayfa: 5 }), k);
    assert.equal(c.ekTurAd({ tur: 'belge', sayfa: 3 }), p);
    assert.equal(c.ekTurAd({ tur: 'video' }), 'Video');
  }
  // ölçü: tek görselde "1 görsel" sayısı yazılmaz (ad zaten söylüyor); çok görselde sayı kalır
  const c = baglam(false);
  assert.equal(c.ekOzet({ tur: 'karusel', sayfa: 1, en: 540, boy: 675, boyut: 15 * 1024 }), 'Görsel · 540×675 · 15 KB');
  assert.equal(c.ekOzet({ tur: 'karusel', sayfa: 5, en: 540, boy: 675, boyut: 78 * 1024 }), 'Karusel · 5 görsel · 540×675 · 78 KB');
  assert.equal(c.ekOzet({ tur: 'belge', sayfa: 3, boyut: 48 * 1024 }), 'PDF belge · 3 sayfa · 48 KB');
  assert.equal(baglam(true).ekOzet({ tur: 'belge', sayfa: 1, boyut: 2048 }), 'PDF document · 1 page · 2 KB');
  // eski adlar (PDF karusel / karusel belgesi) hiçbir yerde kalmadı; "PDF belgesi" yalnız cümle öznesinde (ekTurOzne)
  for (const [ad, s] of [['LI', LI], ...SAYFA]) for (const eski of ['PDF karusel', 'PDF carousel', 'karusel belgesi', 'carousel document']) assert.ok(!s.includes(eski), ad + ': ' + eski);
  for (const [ad, s] of SAYFA) assert.ok(!s.includes('PDF belgesi'), ad + ': etikette "PDF belge"');
  assert.equal(LI.split('PDF belgesi').length - 1, 3, 'yalnız ekTurOzne (işlev + yorumdaki iki örnek)');
  assert.ok(govde(LI, 'function ekTurOzne(').includes("T('PDF belgesi','PDF document')"));
  // cümle içinde doğal Türkçe: "PDF belgesi gönderiye eklendi." (etiket "PDF belge" kalır); öteki türler etiketle aynı
  assert.equal(c.ekTurOzne({ tur: 'belge', sayfa: 3 }), 'PDF belgesi');
  assert.equal(baglam(true).ekTurOzne({ tur: 'belge', sayfa: 3 }), 'PDF document');
  for (const e of [{ tur: 'video' }, { tur: 'karusel', sayfa: 1 }, { tur: 'karusel', sayfa: 4 }]) assert.equal(c.ekTurOzne(e), c.ekTurAd(e));
  for (const f of ['function ekBagla(', 'function mkSec(']) assert.ok(!/ekTurAd\(b\)/.test(govde(LI, f)), f + ': duyuru cümlesi ekTurOzne kullanır');
  assert.match(LI, /alan\.appendChild\(ekKutucuk\('belge',T\('PDF belge','PDF document'\),/);
});

test('C7-5: rehber uyarıları tek ck-uyari--uyari kutusu; birden çoksa liste; WebM satırı; tek görsel uyarısı gösterilmez', () => {
  const c = baglam(false);
  const webmKisa = { tur: 'video', mime: 'video/webm', boyut: 1024, sure: 2 };
  const s = c.kuralSatir(webmKisa);
  assert.deepEqual([...s], ['WebM: LinkedIn MP4 ister. Otomatik paylaşımda bu video gitmez, yalnız metin gider.', 'Video 3 saniyeden kısa; LinkedIn çok kısa videoları kabul etmeyebilir.']);
  const k = c.uyariKutu(s);
  assert.equal(k.className, 'ck-uyari ck-uyari--uyari li-ek-uyari', 'kırmızı not-uyari değil, kit uyarı tonu');
  const ul = k.tum().find((x) => x.tagName === 'ul');
  assert.equal(ul.className, 'ck-uyari__metin li-ek-uyari-liste');
  assert.equal(ul.c.length, 2);
  assert.equal([k, ...k.tum()].filter((x) => /(^| )ck-uyari( |$)/.test(x.className)).length, 1, 'tek kutu');
  // tek satır: liste değil, ck-uyari__metin paragrafı
  const tek = c.uyariKutu(c.kuralSatir({ tur: 'video', mime: 'video/mp4', boyut: 1024, sure: 1 }));
  assert.equal(tek.tum().filter((x) => x.tagName === 'ul').length, 0);
  assert.equal(tek.tum().find((x) => x.tagName === 'p').className, 'ck-uyari__metin');
  assert.equal(c.uyariKutu([]), null, 'uyarı yoksa kutu yok');
  // tek görsel: SAF.ekKural kodu verir ama ad "Görsel" olduğundan uyarı gösterilmez
  assert.deepEqual([...SAF.ekKural({ tur: 'karusel', sayfa: 1, boyut: 1024 })], ['karusel-tek']);
  assert.equal(c.kuralSatir({ tur: 'karusel', sayfa: 1, boyut: 1024 }).length, 0);
  // EN WebM satırı
  assert.equal(baglam(true).kuralSatir(webmKisa)[0], 'WebM: LinkedIn expects MP4. With auto-post this video isn’t sent; only the text goes.');
  // ek satırı ve Kendi medyan seçili kutusu aynı kutuyu kullanır; KURAL için not-uyari kalmadı
  const alt = govde(LI, 'function ekAltYaz(');
  assert.match(alt, /var uk=uyariKutu\(u\.concat\(kuralSatir\(e\)\)\);if\(uk\)alt\.appendChild\(uk\);/, 'sessiz video uyarısı da aynı kutuda');
  assert.match(govde(LI, 'function mkSeciliYaz('), /var uk=uyariKutu\(kuralSatir\(e\)\);if\(uk\)s\.appendChild\(uk\);/);
  assert.ok(!/KURAL\[kod\]\)\)/.test(LI), 'KURAL satırları ayrı not-uyari paragrafı olarak yazılmaz');
  assert.match(KURAL_CSS, /\.li-ek-uyari-liste\{[^}]*margin:0;padding-inline-start:var\(--s4\)\}/);
});

test('C7-6: ek araçları tek aile btn-cizgi btn-kucuk (Kaldır dahil), noktalı tuvalde zemin --surface', () => {
  const alt = govde(LI, 'function ekAltYaz(');
  assert.match(alt, /a\.appendChild\(eBtn\('kaldir',T\('Kaldır','Remove'\),'btn-cizgi li-ek-kaldir'\)\);/);
  assert.ok(!LI.includes('btn-hafif li-ek-kaldir') && !LI.includes('btn btn-hafif btn-kucuk li-ek-kaldir'), 'Kaldır çerçevesiz kalmadı');
  assert.match(govde(LI, 'function eBtn('), /el\('button','btn btn-kucuk '\+\(sinif\|\|'btn-cizgi'\)\)/);
  assert.match(KURAL_CSS, /#li-panel \.li-ek-arac \.btn\{background:var\(--surface\)\}/);
  assert.match(KURAL_CSS, /@media \(hover:hover\) and \(pointer:fine\)\{#li-panel \.li-ek-arac \.btn:hover\{background:var\(--yuzey-hover\)\}/);
});

test('C7-1 + B2-2c: medya yuvası kartın altında tek satır (Medya ekle + kit Diğer ▾), ek varken gizli, "Genel kural" yok (TR + EN)', () => {
  for (const [ad, s, ekle, dig, dAria, kar, vid, grup] of [
    ['TR', TR, 'Medya ekle', 'Diğer', 'Diğer medya seçenekleri', 'Karusel oluştur', 'Video oluştur', 'Gönderi medyası'],
    ['EN', EN, 'Add media', 'More', 'More media options', 'Create carousel', 'Create video', 'Post media']]) {
    const b = sonucBlok(s), panel = b.slice(b.indexOf('id="li-panel"'), b.indexOf('id="cubuk-not"'));
    assert.ok(panel.indexOf('id="li-ek-alt"') < panel.indexOf('id="li-medya"'), ad + ': yuva ek satırının hemen altında, panelde');
    assert.equal(s.split('id="li-medya"').length - 1, 1, ad);
    const m = medyaBlok(s);
    assert.match(m, new RegExp('^<div class="li-medya" id="li-medya" role="group" aria-label="' + grup + '">'));
    // görünen düz düğmeler: yalnız Medya ekle ve Diğer tetikleyicisi; Karusel/Video menüde (kit açılırı)
    const ust = m.replace(/<div class="ck-acilir__panel[\s\S]*?<\/ul><\/div>/, '');
    assert.equal((ust.match(/<button /g) || []).length, 2, ad + ': tek satır, iki düğme');
    assert.match(ust, new RegExp('<button type="button" class="btn btn-cizgi btn-kucuk" id="li-ek-ekle" aria-haspopup="dialog"><svg[^>]*>.*?</svg><span>' + ekle + '</span></button>'));
    assert.match(ust, new RegExp('<button type="button" class="btn btn-hafif btn-kucuk" id="li-md-ac" data-ck-acilir data-ck-acilir-liste aria-controls="li-md-menu" aria-label="' + dAria + '"><span>' + dig + '</span>'));
    assert.ok(dAria.startsWith(dig), ad + ': görünen ad erişilebilir adın başı (WCAG 2.5.3)');
    assert.ok(!/data-ck-acilir="/.test(m), 'data-ck-acilir değersiz (kit bağlama işareti)');
    assert.match(m, /<div class="ck-acilir__panel ck-acilir__panel--sol li-md-panel" id="li-md-menu" hidden><ul class="ck-acilir__liste">/);
    assert.match(m, new RegExp('<li><button type="button" class="ck-acilir__oge" id="li-gorsel"><svg[^>]*>.*?</svg><span>' + kar + '</span></button></li>'));
    assert.match(m, new RegExp('<li><button type="button" class="ck-acilir__oge" id="li-video"><svg[^>]*>.*?</svg><span>' + vid + '</span></button></li>'));
    assert.ok(!/Genel kural|Rule of thumb/.test(s), ad + ': genel kural satırı kalktı');
    assert.ok(!b.slice(b.indexOf('id="cubuk-not"')).includes('id="li-medya"'), ad + ': yuva Yayınla kartının altında değil');
    assert.ok(!/\sstyle=|\son[a-z]+=/.test(m), 'CSP: satır içi stil/olay yok');
  }
  // ek varken yuva gizli: değiştir/kaldır ek satırında, aynı eylem iki kez sunulmaz; "Medya ekle" adı artık değişmez
  assert.match(KURAL_CSS, /#li-medya\[hidden\],\.li-sahne\.li-ek-var #li-medya\{display:none\}/);
  assert.match(govde(LI, 'function ekYaz('), /if\(pn\)pn\.classList\.toggle\('li-ek-var',!!ekli\);/);
  assert.ok(!LI.includes('Medyayı değiştir') && !LI.includes('Replace media'));
  assert.match(govde(LI, 'function ekYaz('), /if\(!ekli\)\{ek\.karId=null;if\(ic&&ekle\)ekle\.focus\(\);return\}/, 'ek kaldırılınca odak görünür hale gelen Medya ekle düğmesine');
  // menü öğeleri aynı yolla (ekOlustur) çalışır
  const kur = govde(LI, 'function ekKur(');
  assert.match(kur, /gb=\$\('#li-gorsel'\),vb=\$\('#li-video'\)/);
  assert.match(kur, /if\(gb\)gb\.addEventListener\('click',function\(\)\{if\(md\)md\.focus\(\);ekOlustur\('gorsel'\)\}\);/);
  assert.match(kur, /if\(vb\)vb\.addEventListener\('click',function\(\)\{if\(md\)md\.focus\(\);ekOlustur\('video'\)\}\);/);
  // yuva tek satır: eski iki sütun/ızgara kuralları ve başlık yok
  for (const eski of ['.li-medya-dugme', '.li-medya-ad', '#d-sonuc>#li-medya']) assert.ok(!KURAL_CSS.includes(eski), eski);
  assert.match(KURAL_CSS, /#li-medya\{display:flex;flex-wrap:wrap;align-items:center;gap:var\(--s2\);margin:var\(--g2\) 0 0;padding:var\(--s1b\) var\(--s2\);border:1px dashed var\(--cizgi-guclu\);border-radius:var\(--ck-r-md\);background:var\(--surface\)\}/);
  assert.match(KURAL_CSS, /#li-md-ac\[aria-expanded="true"\] \.li-md-ok\{transform:rotate\(180deg\)\}/);
});

test('A3-1: Kendi medyan boşken tek eylem (bırakma alanı); Görsel/Video sayfası yolları düğme değil bağlantı (TR + EN)', () => {
  for (const [ad, s, bos, g, v] of [['TR', TR, 'Bu tarayıcıda henüz medya yok.', '/gorsel', '/video'], ['EN', EN, 'No media in this browser yet.', '/en/visual', '/en/video']]) {
    const i = s.indexOf('id="li-mk-sec"'), sec = s.slice(i, s.indexOf('id="li-mk-not"', i));
    const b = sec.slice(sec.indexOf('id="li-mk-bos"'), sec.indexOf('<button type="button" class="li-mk-birak"'));
    assert.ok(!b.includes('<button'), ad + ': boş durumda düğme yok (tek eylem bırakma alanı)');
    assert.ok(b.includes('<p class="ipucu">' + bos + '</p>'), ad);
    assert.equal((sec.match(/<button /g) || []).length, 1, ad + ': li-mk-sec içinde tek düğme (bırak/seç)');
    const yol = sec.slice(sec.indexOf('id="li-mk-yol"') - 40);
    assert.match(yol, /<p class="ipucu li-mk-yol" id="li-mk-yol" hidden>/);
    assert.match(yol, new RegExp('<a href="' + g + '" data-mk-olustur="karusel">[^<]+<span aria-hidden="true">\u00a0→</span></a>'));
    assert.match(yol, new RegExp('<a href="' + v + '" data-mk-olustur="video">[^<]+<span aria-hidden="true">\u00a0→</span></a>'));
    assert.ok(sec.indexOf('id="li-mk-birak"') < sec.indexOf('id="li-mk-yol"'), ad + ': bağlantılar bırakma alanının altında');
  }
  // bağlantılar boş durumla birlikte görünür; tıklama konuyu taşıyan mkOlustur'a gider, değiştirici tuş tarayıcıya kalır
  assert.match(govde(LI, 'function mkListeYaz('), /if\(bos\)bos\.hidden=!!a\.length;if\(yol\)yol\.hidden=!!a\.length;/);
  const kur = govde(LI, 'function mkKur(');
  assert.match(kur, /ev\.target\.closest\('button,a\[data-mk-olustur\]'\)/);
  assert.match(kur, /if\(b\.tagName==='A'\)\{if\(ev\.metaKey\|\|ev\.ctrlKey\|\|ev\.shiftKey\|\|ev\.altKey\|\|ev\.button\)return;ev\.preventDefault\(\);mkOlustur\(b\.getAttribute\('data-mk-olustur'\)==='video'\?'video':'gorsel'\);return\}/);
  assert.ok(!KURAL_CSS.includes('.li-mk-olustur'), 'eski düğme satırı kuralı kalktı');
  // mkOlustur davranışı aynen: konu yoksa uyarı, varsa dönüş notu + sayfa
  assert.match(govde(LI, 'function mkOlustur('), /location\.href=mod==='video'\?\(EN\?'\/en\/video':'\/video'\):\(EN\?'\/en\/visual':'\/gorsel'\);/);
});

test('A3-2 / C6-4: LinkedIn alanında büyük harf + mono başlık yok; başlıklar cümle düzeni, Manrope (--t-13-k), --ink2, amber değil', () => {
  assert.ok(!/text-transform:uppercase/.test(KURAL_CSS), 'studyo-linkedin.css büyük harf kuralı taşımaz');
  assert.ok(!/var\(--f-ust\)/.test(KURAL_CSS), 'mono üst yazı tokenı yok');
  assert.match(KURAL_CSS, /\.li-mk-bas\{margin:0;font:var\(--t-13-k\);color:var\(--ink2\)\}/);
  assert.match(KURAL_CSS, /\.li-ek-bolum h3\{margin:0;font:var\(--t-13-k\);color:var\(--ink2\)\}/);
  assert.match(KURAL_CSS, /\.li-mk-secili-yazi \.li-mk-ust\{font:var\(--t-13-k\);color:var\(--ink2\)\}/);
  assert.ok(!/\.li-mk-ust\{[^}]*accent/.test(KURAL_CSS), '"Seçili medya" amber değil');
  // metinler cümle düzeninde yazılı (CSS dönüştürmüyor)
  for (const [ad, s, bas] of [['TR', TR, ['>Bu tarayıcıdaki medyan</p>', '>Bu tarayıcıdaki medyan</h3>', '>Cihazından yükle</h3>', '>Bu metinden oluştur</h3>']], ['EN', EN, ['>Your media in this browser</h3>', '>Upload from your device</h3>']]]) {
    for (const x of bas) assert.ok(s.includes(x), ad + ' ' + x);
  }
});

test('L7 kapsam dışı: saklama/gizlilik cümleleri (Berkay kararı) ve 3 gün aynen; Kendi medyan seçili kutusunda da tek düğme ailesi', () => {
  assert.ok(TR.includes('Dosyalar yalnız bu tarayıcıda durur (3 gün); sunucumuza ve LinkedIn’e gönderilmez. Gönderiyi paylaşırken dosyayı LinkedIn’e sen eklersin.'));
  assert.ok(EN.includes('Files stay only in this browser (3 days); they are not sent to our server or to LinkedIn. You attach the file on LinkedIn when you post.'));
  assert.ok(LI.includes("T('Dosya bu tarayıcıda saklanır; LinkedIn’e kendiliğinden gitmez. Metni kopyala, dosyayı indir ve LinkedIn’de gönderine ekle.','The file stays in this browser; it is not sent to LinkedIn. Copy the text, download the file and add it to your post on LinkedIn.')"));
  assert.match(govde(LI, 'function mkSeciliYaz('), /kl=el\('button','btn btn-cizgi btn-kucuk li-ek-kaldir'\)/);
});

test('İnceleme: Diğer paneli satıra bağlı (320 px taşmaz), menüden oluşturmada odak tetikleyicide, bağlantı oku kırılmaz', () => {
  // kitin min-width:240px'i tetikleyiciye bağlıyken 320'de sağdan taşıyordu; panel #li-medya satırının başına bağlanır (kit değişmez)
  assert.match(KURAL_CSS, /#li-medya\{position:relative\}\n#li-md\{position:static\}\n#li-md \.li-md-panel\{inset-inline-start:var\(--s2\);inset-inline-end:auto\}/);
  // kit paneli odağı vermeden kapanır; metin boşken ekOlustur uyarıyla döner → odak Diğer tetikleyicisinde kalır
  const kur = govde(LI, 'function ekKur(');
  assert.match(kur, /var md=\$\('#li-md-ac'\);/);
  assert.match(kur, /if\(gb\)gb\.addEventListener\('click',function\(\)\{if\(md\)md\.focus\(\);ekOlustur\('gorsel'\)\}\);/);
  assert.match(kur, /if\(vb\)vb\.addEventListener\('click',function\(\)\{if\(md\)md\.focus\(\);ekOlustur\('video'\)\}\);/);
  // "Kısa video →": ok tek başına satıra düşmez
  assert.match(KURAL_CSS, /\.li-mk-yol a\{white-space:nowrap\}/);
  // Kaldır'ın kırmızı vurgusu yalnız gerçek hover'da (dokunmatikte takılı kalmaz)
  assert.match(KURAL_CSS, /@media \(hover:hover\) and \(pointer:fine\)\{#li-panel \.li-ek-arac \.btn:hover\{background:var\(--yuzey-hover\)\}#li-panel \.li-ek-arac \.li-ek-kaldir:hover,\.li-mk-arac \.li-ek-kaldir:hover\{color:var\(--danger\);background:var\(--danger-soft\)\}\}/);
  assert.ok(!/\n#li-panel \.li-ek-arac \.li-ek-kaldir:hover/.test(KURAL_CSS), 'hover sorgusu dışında Kaldır vurgusu kalmadı');
});

test('İnceleme: uyarı kutusu sessiz belirir; ekleme/seçim duyurusu uyarı sayısını söyler (tek duyuru, TR + EN)', () => {
  const c = baglam(false), e = baglam(true);
  assert.equal(c.uyariSayMetin(0), '');
  assert.equal(c.uyariSayMetin(1), ' Göz atman gereken 1 uyarı var.');
  assert.equal(c.uyariSayMetin(2), ' Göz atman gereken 2 uyarı var.');
  assert.equal(e.uyariSayMetin(1), ' There is 1 warning to check.');
  assert.equal(e.uyariSayMetin(2), ' There are 2 warnings to check.');
  assert.match(govde(LI, 'function ekBagla('), /\+uyariSayMetin\(\(k&&k\.sessiz\?1:0\)\+kuralSatir\(b\)\.length\);\n  not\(m,'ok'\);return true;/, 'L3: görünür not (role=status) tek duyuru');
  assert.match(govde(LI, 'function mkSec('), /m\+=uyariSayMetin\(kuralSatir\(b\)\.length\);\n  if\(ekMetin\)/);
});
