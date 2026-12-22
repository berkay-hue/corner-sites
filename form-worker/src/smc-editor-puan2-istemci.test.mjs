// node --test src/smc-editor-puan2-istemci.test.mjs — Editör puan turu 2 (yalnız editör dosyaları):
// (1) hataKod / disaHataKod saf davranışı + "Kod: {k}" sözlük anahtarı (editor.js + editor-disa-pencere.js, TR/EN);
// (2) kaynak bağlama: bayrak hatası kartında kod satırı, liste hatasında yerinde metin + kod + Yeniden dene, yüklenirken 3 iskelet
//     satırı + aria-busy, kapalı/kilitte başlık dışa aktar yuvası gizli, dışa aktarma hatasının kodu pencereye geçer;
// (3) CSS: tehlike düğmesi metni ve .kutu 16 px kabuktan (#975; editor.css f9'da sayfa içi geçici kurallar kalktı), kart iç boşluğu,
//     geniş önizleme 50vh; (4) inceleme: sureParalel (yavaş ağ/saveData → 1), paylaşılan yuva + uçuştaki okuma tekilleştirme.
// Ağ yok.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const DP = req(fileURLToPath(new URL('assets/editor-disa-pencere.js', kok)));
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const ED = oku('assets/editor.js');
const ciplak = yorumsuz(ED);
const PEN = yorumsuz(oku('assets/editor-disa-pencere.js'));
const CSS = oku('assets/editor.css');
const AIC = oku('assets/editor-ai-panel.css');

test('hataKod: sunucu error → aynen; yoksa HTTP durumu; ikisi de yoksa network; güvensiz/uzun değer → genel', () => {
  assert.equal(E.hataKod({ _s: 500, error: 'db_error' }), 'db_error');
  assert.equal(E.hataKod({ _s: 503 }), '503');
  assert.equal(E.hataKod({ _s: 0 }), 'network');
  assert.equal(E.hataKod({}), 'network');
  assert.equal(E.hataKod(null), 'network');
  assert.equal(E.hataKod('x'), 'network');
  assert.equal(E.hataKod({ error: '<img src=x>' }), 'genel');
  assert.equal(E.hataKod({ error: 'a'.repeat(41) }), 'genel');
  assert.equal(E.hataKod({ error: 'plan_required', _s: 403 }), 'plan_required');
});

test('disaHataKod: hattın e.kod\'u; HTTP yanıtı → hataKod; düz Error / boş → export_error; güvensiz e.kod kullanılmaz', () => {
  const e = new Error('x'); e.kod = 'kodlayici_yok';
  assert.equal(E.disaHataKod(e), 'kodlayici_yok');
  assert.equal(E.disaHataKod({ _s: 413, error: 'too_large' }), 'too_large');
  assert.equal(E.disaHataKod({ _s: 502 }), '502');
  assert.equal(E.disaHataKod(new Error('y')), 'export_error');
  assert.equal(E.disaHataKod(null), 'export_error');
  const k = new Error('z'); k.kod = 'a b';
  assert.equal(E.disaHataKod(k), 'export_error');
});

test('sözlük: "Kod: {k}" / "Code: {k}" editor.js ve pencere sözlüğünde', () => {
  assert.equal(E.metin('tr', 'kod', { k: '503' }), 'Kod: 503');
  assert.equal(E.metin('en', 'kod', { k: '503' }), 'Code: 503');
  assert.equal(DP.metin('tr', 'kod', { k: 'x_1' }), 'Kod: x_1');
  assert.equal(DP.metin('en', 'kod', { k: 'x_1' }), 'Code: x_1');
});

test('bayrak hatası kartı kod satırı taşır; zaman aşımı flag_timeout, bozuk olay flag_invalid, null karar flag_unavailable', () => {
  // UX adım 2 (E2, I03): kod satırı editörün durum görünümünde (durumKur → .ck-durum__kod)
  assert.match(ciplak, /function hataGoster\(kod\)\{[\s\S]{0,400}hataEl=durumYaz\(null,'hata',T\('bayrak_hata'\),kod,\{yazi:T\('yeniden_dene'\)/);
  assert.match(ciplak, /hataGoster\(kod\|\|'flag_unavailable'\)/);
  // inceleme: zamanlayıcı yolu flag_timeout; smc:editor olayındaki bozuk detay (bekle) zaman aşımı değil → flag_invalid
  assert.equal((ciplak.match(/karar\(k==='bekle'\?'hata':k,k==='bekle'\?'flag_timeout':''\)/g) || []).length, 1);
  assert.equal((ciplak.match(/karar\(k==='bekle'\?'hata':k,k==='bekle'\?'flag_invalid':''\)/g) || []).length, 1);
  // hata kartı da başlıktaki dışa aktar yuvasını gizler
  assert.match(ciplak, /function hataGoster\(kod\)\{\s*if\(hataEl\)return;\s*eylemGizle\(\);/);
});

test('liste: yüklenirken 3 iskelet (aria-hidden) + aria-busy, durum sr; yüklenince/hatada temizlenir; hata yerinde + kod + Yeniden dene', () => {
  assert.match(ciplak, /var durum=el\('p','ince ed-durum sr',T\('yukleniyor'\),\{role:'status'\}\);/);
  assert.match(ciplak, /var ul=el\('ul','ed-projeler',null,\{'aria-busy':'true'\}\);/);
  assert.match(ciplak, /for\(var ik=0;ik<3;ik\+\+\)\{var isk=el\('li','ed-proje-satir ed-iskelet',null,\{'aria-hidden':'true'\}\)/);
  assert.match(ciplak, /ck-iskelet ck-iskelet--metin ck-iskelet--w60/);
  assert.match(ciplak, /function yuklendi\(\)\{durum\.classList\.remove\('sr'\);ul\.removeAttribute\('aria-busy'\);temizle\(ul\)\}/);
  assert.match(ciplak, /function ciz\(\)\{\s*yuklendi\(\);/);
  const hata = ciplak.slice(ciplak.indexOf("a.istek('/app/editor','GET')"));
  assert.match(hata, /^[\s\S]{0,300}yuklendi\(\);durum\.textContent='';/);
  // inceleme: tek duyuru — 401/403 yalnız genel katman (yerinde Yeniden dene işe yaramaz); öteki hatalar yalnız yerinde
  // UX adım 2 (E2, I04): yerinde tek durum görünümü (listeHata → durumYaz) + tek Yeniden dene
  assert.match(hata, /if\(j\._s===401\|\|j\._s===403\)\{hataBildir\(j\);return\}[\s\S]{0,400}var lh=listeHata\(j,DIL\);/);
  const yerinde = hata.slice(hata.indexOf('var lh=listeHata(j,DIL);'), hata.indexOf('bol.insertBefore(hs,ul);'));
  assert.ok(!/hataBildir/.test(yerinde), 'yerinde hata ayrıca genel bildirim yapmaz');
  assert.match(yerinde, /var hs=durumYaz\(null,lh\.tur,lh\.metin,lh\.kod,\{yazi:T\('yeniden_dene'\),fn:function\(\)\{listeGoster\(true\)\}\},\{baslik:lh\.baslik,seviye:3\}\);/);
  assert.ok(hata.indexOf('if(j._s===404){kapaliGoster();return}') < hata.indexOf('hataBildir(j)'), '404/kilit önce');
  assert.ok(hata.indexOf('if(proMu(j)){kilitGoster();return}') < hata.indexOf('hataBildir(j)'), 'kilit 401/403 öncesi');
});

test('kapalı/kilit: başlıktaki dışa aktar yuvası gizlenir (null güvenli); UX adım 1 (E1): listede de gizli, proje açılınca yeniden görünür', () => {
  assert.match(ciplak, /var basEylem=\(function\(\)\{var b=d\.getElementById\('ed-disa'\);return b&&b\.parentNode\|\|null\}\)\(\);/);
  assert.match(ciplak, /function eylemGizle\(\)\{if\(basEylem\)basEylem\.hidden=true\}/);
  assert.match(ciplak, /function kapaliGoster\(\)\{[^}]*kokEl\.hidden=true;eylemGizle\(\)\}/);
  assert.match(ciplak, /function kilitGoster\(\)\{[^\n]*kokEl\.hidden=true;eylemGizle\(\)\}/);
  assert.match(ciplak, /if\(disaYuva\)disaYuva\.hidden=true;/);
  assert.match(ciplak, /if\(disaYuva&&disaB&&disaB\.parentNode===disaYuva\)disaYuva\.hidden=false;/);
  assert.match(oku('assets/editor-e6.css'), /\.ed-bas-eylem\[hidden\]\{display:none\}/);
});

test('dışa aktarma hatası: kod disaBitir → DP.bitti üçüncü argümanı; pencere yalnız hata durumunda "Kod: …" satırı yazar', () => {
  assert.match(ciplak, /function disaBitir\(ds,m,tur,kod\)\{/);
  assert.match(ciplak, /if\(DP\)DP\.bitti\(tur,m,kod\);/);
  assert.match(ciplak, /disaBitir\(ds,D\.hataMetin\(e,DIL\),e&&e\.kod==='iptal'\?'bilgi':'hata',disaHataKod\(e\)\);/);
  assert.match(PEN, /function bitti\(tur, m, kod\) \{/);
  // UX adım 2 (E2): kod editörün durum görünümünde (o.durumYaz → .ck-durum__kod); durumYaz yoksa düz metin + .ck-durum__kod satırı
  assert.match(PEN, /U\.mesaj\.appendChild\(durumYaz\(null, tur === 'hata' \? 'hata' : 'bilgi', sonM, tur === 'hata' \? sonKod : '', null, \{ satir: true, rolsuz: true \}\)\)/);
  assert.match(PEN, /if \(tur === 'hata' && sonKod\) \{ U\.mesaj\.appendChild\(d\.createElement\('br'\)\); U\.mesaj\.appendChild\(el\('span', 'ince ck-durum__kod', T\('kod', \{ k: sonKod \}\)\)\); \}/);
});

test('CSS: tehlike metni ve .kutu 16 px kabuktan (editor.css ezmesi yok), kod satırı kaydırma, kart iç boşluğu, geniş önizleme 50vh', () => {
  // f9: kabuk #975 --on-danger (açık #fff, koyu #141417, forced Canvas) + .kutu/.alan-k her genişlikte --t-16 getirdi; editördeki
  // --surface ezmesi disabled/btn-cizgi birleşiminde metni beyaz yapıyordu (AA ihlali) ve 16 px kuralı gereksizdi → ikisi de kalktı
  // f12 (puan turu 3 inceleme): tek istisna forced-colors bloğunda yalnız ETKİN tehlike düğmesi (ButtonFace/ButtonText; Canvas
  // metin plakası yazıyı siliyordu); normal kipte ve pasif düğmede kabuk kuralı geçerli kalır
  const kural = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  const fi = kural.indexOf('@media (forced-colors:active)'), fs = kural.indexOf('\n}', fi);
  assert.ok(fi > 0 && fs > fi, 'forced-colors bloğu');
  assert.ok(!/\.btn-tehlike/.test(kural.slice(0, fi) + kural.slice(fs)), 'editor.css .btn-tehlike rengini ezmez (kabuk --on-danger + disabled kuralı geçerli)');
  const fcTehlike = kural.slice(fi, fs).split(/[\n,{]/).filter((x) => x.includes('.btn-tehlike'));
  assert.ok(fcTehlike.length > 0 && fcTehlike.every((x) => x.includes('.btn-tehlike:not(:disabled):not([aria-disabled="true"])')), 'forced-colors: yalnız etkin tehlike düğmesi');
  assert.ok(!/font-size:var\(--ck-fs-16\)/.test(kural), 'editor.css girdi 16 px yaması taşımaz (kabuk .kutu --t-16)');
  const HESAP = oku('assets/studyo-hesap.css'), STUDYO = oku('assets/studyo.css');
  assert.match(HESAP, /\.kutu\{[^}]*font:var\(--t-16\)/, 'kabuk .kutu 16 px');
  assert.match(STUDYO, /\.btn-tehlike\{[^}]*color:var\(--on-danger\)/, 'kabuk tehlike metni --on-danger');
  assert.ok(!/ed-e2-sec\{font-size/.test(CSS) && !/eap-revize-not\{font-size/.test(AIC), 'tekil 16 px kuralları genel kurala devredildi');
  assert.match(CSS, /\.ed-hata-kutu,\.ed-liste-hata\{overflow-wrap:anywhere\}/);
  assert.match(oku('assets/editor-disa-pencere.css'), /\.ed-dp-mesaj\{[^}]*overflow-wrap:anywhere/);
  assert.match(CSS, /\.ed-kapali\{display:grid;gap:var\(--s2\);min-width:0;padding:var\(--g3\)\}/);
  assert.match(CSS, /@media \(max-width:520px\)\{\.ed-kapali\{padding:var\(--g2\)\}\}/);
  assert.match(oku('assets/editor-e6.css'), /\.ed8-alan \.ed-tuval\{max-height:60vh\}\n@media \(min-width:1100px\)\{\.ed8-alan\.ed8-genis \.ed-tuval\{max-height:50vh\}\}/);
  assert.ok(!/ed8-/.test(CSS), 'editor.css ed8 kuralı taşımaz');
  assert.ok(!/h2\.sr\{/.test(CSS), 'ölü .sr başlık kuralı yok (sr görünmez)');
  assert.ok(CSS.startsWith('/* editor.css?v=f18 '));
  assert.ok(AIC.startsWith('/* editor-ai-panel.css?v=f5 '), 'AI panel CSS: puan 2. turda değişmedi, UX adım 4 ile f4');
});
