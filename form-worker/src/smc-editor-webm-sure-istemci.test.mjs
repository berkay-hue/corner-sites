// node --test src/smc-editor-webm-sure-istemci.test.mjs — Editör E6c-ek-3 istemci testleri: süresiz (MediaRecorder WebM, Kütüphane
// kaydında sure null) videonun Editörde okunan süresi kayda geriye dönük yazılır (POST /app/varlik/:id {sure} = V.guncelle).
// (1) sureOnarKur davranışı: kayıt başına oturumda TEK istek, sessiz hata (atan/reddeden V.guncelle kullanıcıyı durdurmaz),
//     yerel önbellek (yeniden eklemede "süre bilinmiyor" çıkmaz), geçersiz değer gönderilmez.
// (2) Kaynak bağlama: Kütüphane seçicisi eklemeden önce süreyi okur + önbelleği kullanır; yedek yükleme yolu (V.yukle, ekSure
//     taşımaz) yükleme bitince onarım ister; varlik.js'e dokunulmaz (?v f1 kalır).
// Ağ yok; sunucu kuralları varlik.test.mjs'te.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const ED = oku('assets/editor.js');
const ciplak = ED.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const bekle = () => new Promise((r) => setImmediate(r));

test('sureGecerli: 0,1..36000 sonlu sayı (sunucu aralığı); dışı, NaN/Infinity, dize, null → false', () => {
  assert.equal(E.SURE_ONAR_MIN, 0.1);
  assert.equal(E.SURE_ONAR_MAX, 36000);
  for (const s of [0.1, 1, 12.3, 36000]) assert.equal(E.sureGecerli(s), true, String(s));
  for (const s of [0, 0.09, -1, 36000.1, NaN, Infinity, -Infinity, '5', null, undefined, true, {}]) assert.equal(E.sureGecerli(s), false, String(s));
});

test('sureOnarKur: kayıt başına oturumda tek istek (POST /app/varlik/:id {sure}); farklı kayıt ayrı istek; değer yerel önbelleğe yazılır', async () => {
  const giden = [];
  const SO = E.sureOnarKur({ guncelle: (id, m) => { giden.push([id, m]); return Promise.resolve({ ok: true, _s: 200 }); } });
  assert.equal(SO.al(7), null);
  assert.equal(SO.onar(7, 12.3), true);
  assert.equal(SO.onar(7, 12.3), false, 'ikinci kez gönderilmez');
  assert.equal(SO.onar('7', 40), false, 'id dize/sayı aynı kayıt');
  assert.equal(SO.onar(8, 5), true);
  await bekle();
  assert.deepEqual(giden, [[7, { sure: 12.3 }], [8, { sure: 5 }]]);
  assert.equal(SO.al(7), 40, 'önbellek son okunan değer (sunucu zaten ezmez)');
  assert.equal(SO.al('8'), 5);
});

test('sureOnarKur: sessiz hata — guncelle atarsa, reddederse ya da 4xx/ağ yanıtı dönerse onar atmaz, unhandled rejection yok, yeniden denenmez', async () => {
  let n = 0;
  const reddet = [];
  const isle = (e) => reddet.push(e);
  process.on('unhandledRejection', isle);
  try {
    const at = E.sureOnarKur({ guncelle: () => { n++; throw new Error('senkron'); } });
    assert.doesNotThrow(() => at.onar(1, 3));
    assert.equal(at.al(1), 3, 'hata yerel önbelleği bozmaz');
    assert.equal(at.onar(1, 3), false);
    const red = E.sureOnarKur({ guncelle: () => { n++; return Promise.reject(new Error('ağ')); } });
    assert.equal(red.onar(2, 4), true);
    assert.equal(red.onar(2, 4), false);
    const hj = E.sureOnarKur({ guncelle: () => { n++; return Promise.resolve({ ok: false, error: 'bad_input', field: 'sure', _s: 400 }); } });
    assert.equal(hj.onar(3, 5), true);
    await bekle(); await bekle();
    assert.equal(n, 3, 'kayıt başına bir deneme');
    assert.deepEqual(reddet, []);
  } finally { process.off('unhandledRejection', isle); }
  // V/guncelle yoksa da sessiz
  assert.doesNotThrow(() => E.sureOnarKur(null).onar(1, 2));
  assert.doesNotThrow(() => E.sureOnarKur({}).onar(1, 2));
});

test('sureOnarKur: geçersiz süre ya da id gönderilmez, önbelleğe yazılmaz; yaz istek atmaz', async () => {
  const giden = [];
  const SO = E.sureOnarKur({ guncelle: (id, m) => { giden.push([id, m]); return Promise.resolve({}); } });
  for (const s of [null, 0, 0.05, -2, NaN, Infinity, 36001, '9']) assert.equal(SO.onar(9, s), false, String(s));
  assert.equal(SO.onar(null, 5), false);
  assert.equal(SO.onar('', 5), false);
  assert.equal(SO.al(9), null);
  SO.yaz(10, 6.5); SO.yaz(11, Infinity);
  assert.equal(SO.al(10), 6.5);
  assert.equal(SO.al(11), null);
  await bekle();
  assert.deepEqual(giden, []);
  assert.equal(SO.onar(9, 7), true, 'geçersiz denemeler hakkı tüketmez');
  await bekle();
  assert.deepEqual(giden, [[9, { sure: 7 }]]);
});

test('kaynak: uygulama başına tek SO; seçici ogeCiz önbellekten süre alır; tek + toplu ekleme klipKur öncesi secSureTamamla ile süreyi okur', () => {
  assert.equal((ciplak.match(/=sureOnarKur\(V\)/g) || []).length, 1);
  assert.match(ciplak, /var SO=sureOnarKur\(V\);/);
  assert.match(ciplak, /function ogeCiz\(x\)\{\s*if\(x\.tur==='video'&&x\.sure==null\)\{var so=SO\.al\(x\.id\);if\(so!=null\)x\.sure=so\}/);
  assert.match(ciplak, /function secHepsiEkle\(\)\{\s*if\(!S\.proje\|\|!secSecim\.length\)return;\s*secSureTamamla\(secSecim\.slice\(\),secHepsiEkleSureli\);\s*\}/);
  assert.match(ciplak, /secSureTamamla\(\[\{x:x,b:b\}\],tekEkleSureli\);/);
  // okunan geçerli süre: öğe + etiket + tek onarım isteği; pencere kapanınca (secSira) devam yok; okuma sürerken yeni okuma yok
  assert.match(ciplak, /if\(!sureGecerli\(sn\)\|\|s\.x\.sure!=null\)return;\s*s\.x\.sure=sn;SO\.onar\(s\.x\.id,sn\);secSureEtiket\(s\.b,s\.x\);/);
  assert.match(ciplak, /secOkuyor=false;if\(sira!==secSira\)return;/);
  assert.match(ciplak, /if\(secOkuyor\)return;/);
  // yalnız sure null video; önbellekte varsa ağ yok
  assert.match(ciplak, /x\.tur!=='video'\|\|x\.sure!=null\|\|x\.id==null\)return false;\s*var o=SO\.al\(x\.id\);if\(o!=null\)\{x\.sure=o;/);
  // süre imzalı URL'den okunur, Infinity/0 → editor-disa sureOku; ÖRNEK kipte ağ yok
  assert.match(ciplak, /function kutuphaneSureOku\(id\)\{\s*if\(ORNEK\|\|typeof V\.imza!=='function'\)return Promise\.resolve\(null\);/);
  assert.match(ciplak, /D\.sureOku\(v,YOKLA_MS\)\.then\(son,function\(\)\{son\(null\)\}\)/);
  assert.match(ciplak, /coz\(isFinite\(sn\)&&sn>0\?Math\.floor\(sn\*10\)\/10:null\)/);
  // okuma başarısızsa mevcut "süre bilinmiyor" iletisi (devam yine çağrılır) — eski klipKur yolları korunur
  assert.match(ciplak, /function tekEkleSureli\(\)\{\s*if\(!S\.proje\)return;\s*var k=klipKur\(x,x\.sure,x\.mime,x\.ad\);\s*if\(!k\)\{if\(secDurum\)secDurum\.textContent=T\(webmMi\(x\.mime,x\.ad\)\?'sure_yok_webm':'sure_yok'\);return\}/);
  assert.match(ciplak, /function secHepsiEkleSureli\(\)\{\s*if\(!S\.proje\|\|!secSecim\.length\)return;\s*var yeni=\[\]/);
  assert.equal((ciplak.match(/V\.guncelle\(/g) || []).length, 1, 'V.guncelle yalnız sureOnarKur içinde');
});

test('kaynak: yedek yükleme yolu (yukleKur yok → V.yukle, ekSure taşımaz) yükleme bitince onarım ister; ana yol yalnız önbelleğe yazar', () => {
  assert.match(ciplak, /\(yi\?yi\.p:V\.yukle\(f,\{\},adimIlerle\)\)\.then\(function\(y\)\{/);
  const i = ciplak.indexOf('(yi?yi.p:V.yukle(f,{},adimIlerle))');
  const j = ciplak.indexOf('klipKur({id:y.id,tur:t.tur},r.sure,t.mime,f.name)', i);
  assert.ok(i > 0 && j > i);
  const govde = ciplak.slice(i, j);
  // başarısız yüklemeden (y.ok değil) sonra, klip kurulmadan önce
  assert.ok(govde.indexOf('if(!y||!y.ok)') < govde.indexOf('SO.onar(y.id,r.sure)'));
  assert.match(govde, /if\(t\.tur==='video'&&y\.id!=null\)\{if\(yi\)SO\.yaz\(y\.id,r\.sure\);else SO\.onar\(y\.id,r\.sure\)\}/);
  // ana yol ekSure'yi POST /app/varlik'a taşımaya devam eder
  assert.match(ciplak, /yukleIptalli\(f,adimIlerle,r\.sure\)/);
});

test('yedek yol davranışı: V.yukle sonucu id ile SO.onar tek istek gönderir, hata sessiz; aynı kayıt seçiciden yeniden eklenince önbellekten süre gelir', async () => {
  const giden = [];
  const SO = E.sureOnarKur({ guncelle: (id, m) => { giden.push([id, m]); return Promise.reject(new Error('503')); } });
  // dosyaHazirla yedek yolu: yükleme {ok, id} döner, videoYokla süresi 0,1 sn'ye aşağı yuvarlanmış r.sure
  const y = { ok: true, id: 42 }, r = { sure: 61.7 }, yi = null;
  if (yi) SO.yaz(y.id, r.sure); else SO.onar(y.id, r.sure);
  await bekle();
  assert.deepEqual(giden, [[42, { sure: 61.7 }]]);
  // aynı oturumda Kütüphane listesi kaydı hâlâ sure null döndürse de (onarım başarısız) ogeCiz kuralı önbelleği kullanır
  const x = { id: 42, tur: 'video', sure: null };
  if (x.tur === 'video' && x.sure == null) { const so = SO.al(x.id); if (so != null) x.sure = so; }
  assert.equal(x.sure, 61.7);
  assert.equal(SO.onar(42, 61.7), false, 'yeniden istek yok');
});

test('varlik.js değişmedi: yukle imzası ve ?v f1 (Kütüphane dahil sayfalarda ?v artırmak gerekmesin); editor.js ?v f17 TR/EN', () => {
  const VJ = oku('assets/varlik.js');
  assert.match(VJ, /function guncelle\(id,m\)\{return jsonIstek\('\/app\/varlik\/'\+encodeURIComponent\(id\),'POST',m\)\}/);
  assert.doesNotMatch(VJ, /E6c-ek-3/);
  assert.match(ED, /^\/\* editor\.js\?v=f17 /);
  for (const p of ['editor.html', 'en/editor.html']) {
    const H = oku(p);
    assert.equal(H.split('/assets/editor.js?v=f17" defer').length - 1, 1, p);
    assert.ok(!H.includes('/assets/editor.js?v=f16"'), p);
    assert.match(H, /\/assets\/varlik\.js\?v=f1"/, p);
  }
});
