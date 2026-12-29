// 05.12 LinkedIn gönderisine medya eki (karusel / PDF / video). Yalnız istemci: dosya tarayıcıda (IndexedDB 'smc-ek') durur,
// sunucuya ve LinkedIn'e bir şey gitmez. Burada: saf yardımcılar (studyo-linkedin.js › SmcLiSaf), iki dosyanın aynı depoyu ve
// dönüş işaretini kullanması (studyo-linkedin.js ↔ studyo-kurgu.js sonundaki ayrı blok), TR/EN sayfa eşliği.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const LI = oku('assets/studyo-linkedin.js');
const KURGU = oku('assets/studyo-kurgu.js');
const TR = oku('index.html');
const EN = oku('en/index.html');

const win = {};
vm.runInNewContext(LI, { window: win });
const SAF = win.SmcLiSaf;
const duz = (v) => JSON.parse(JSON.stringify(v)); // başka bağlamdan gelen nesne/dizi: prototip farkı karşılaştırmayı bozmasın
const latin = (u8) => Buffer.from(u8).toString('latin1');
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 0xff, 0xd9]);

test('saf bölüm Stüdyo kabuğu olmadan yüklenir ve beklenen yardımcıları verir', () => {
  assert.ok(SAF, 'window.SmcLiSaf yok');
  for (const ad of ['kanca', 'boyutMetin', 'sureMetin', 'ekKural', 'ekIdGecerli', 'pdfYap', 'ekBasvuru', 'pdfSayfaSay']) {
    assert.equal(typeof SAF[ad], 'function', ad);
  }
});

test('kanca: ilk cümle ya da ilk satır, en çok 280 karakter', () => {
  assert.equal(SAF.kanca('Bu ilk cümle yeterince uzun bir cümledir. İkinci cümle burada.\nİkinci satır'), 'Bu ilk cümle yeterince uzun bir cümledir.');
  assert.equal(SAF.kanca('\n\n  Kısa satır  \nDevam'), 'Kısa satır');
  assert.equal(SAF.kanca('a'.repeat(400)).length, 280);
  assert.equal(SAF.kanca(''), '');
  assert.equal(SAF.kanca(null), '');
});

test('boyut ve süre metni', () => {
  assert.equal(SAF.boyutMetin(0), '');
  assert.equal(SAF.boyutMetin(512), '512 B');
  assert.equal(SAF.boyutMetin(2048), '2 KB');
  assert.equal(SAF.boyutMetin(1572864), '1,5 MB');
  assert.equal(SAF.boyutMetin(1572864, true), '1.5 MB');
  assert.equal(SAF.boyutMetin(25 * 1048576), '25 MB');
  assert.equal(SAF.sureMetin(0), '');
  assert.equal(SAF.sureMetin(NaN), '');
  assert.equal(SAF.sureMetin(5.4), '0:05');
  assert.equal(SAF.sureMetin(75), '1:15');
});

test('ekKural: rehber uyarı kodları (engellemez)', () => {
  const MB = 1048576;
  assert.deepEqual(duz(SAF.ekKural(null)), []);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'video', mime: 'video/webm', boyut: 600 * MB, sure: 2 })), ['video-webm', 'video-buyuk', 'video-kisa']);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'video', mime: 'video/mp4', boyut: 10 * MB, sure: 2000 })), ['video-uzun']);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'video', mime: 'video/mp4', boyut: 10 * MB, sure: 30 })), []);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'video', mime: 'video/mp4', boyut: 10 * MB })), [], 'süre bilinmiyorsa uyarı yok');
  assert.deepEqual(duz(SAF.ekKural({ tur: 'belge', mime: 'application/pdf', boyut: 120 * MB, sayfa: 301 })), ['belge-buyuk', 'belge-sayfa']);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'belge', mime: 'application/pdf', boyut: 2 * MB, sayfa: 0 })), [], 'sayfa sayısı bilinmiyorsa uyarı yok');
  assert.deepEqual(duz(SAF.ekKural({ tur: 'karusel', boyut: MB, sayfa: 1 })), ['karusel-tek']);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'karusel', boyut: MB, sayfa: 6 })), []);
});

test('ekIdGecerli: yalnız ek-… biçimi', () => {
  const uret = 'ek-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  assert.equal(SAF.ekIdGecerli(uret), true, uret);
  assert.equal(SAF.ekIdGecerli('ek-m4x9k2-ab12cd'), true);
  for (const k of ['ek-abc12', 'ek-ABCDEF', 'ek-../../x', 'xx-m4x9k2-ab12cd', '', null, 123, 'ek-' + 'a'.repeat(41)]) {
    assert.equal(SAF.ekIdGecerli(k), false, String(k));
  }
});

test('ekBasvuru: bilinmeyen alan alınmaz, sayılar sınırlanır', () => {
  assert.equal(SAF.ekBasvuru(null), null);
  assert.equal(SAF.ekBasvuru({ id: 'kotu', tur: 'video' }), null);
  assert.equal(SAF.ekBasvuru({ id: 'ek-m4x9k2-ab12cd', tur: 'resim' }), null);
  const b = duz(SAF.ekBasvuru({
    id: 'ek-m4x9k2-ab12cd', tur: 'video', ad: 'x'.repeat(300), mime: 'video/mp4', boyut: -5, sure: 99999, sayfa: 1e9, en: 1e9, boy: 1920.4,
    kaynak: 'baska', dosya: 'BLOB', kareler: [1], sahip: 'biri', taslak: '42',
  }));
  assert.deepEqual(Object.keys(b).sort(), ['ad', 'boy', 'boyut', 'en', 'id', 'kaynak', 'mime', 'sayfa', 'sure', 'tur']);
  assert.equal(b.ad.length, 120);
  assert.equal(b.boyut, 0);
  assert.equal(b.sure, 86400);
  assert.equal(b.sayfa, 5000);
  assert.equal(b.en, 20000);
  assert.equal(b.boy, 1920);
  assert.equal(b.kaynak, 'cihaz');
  assert.equal(duz(SAF.ekBasvuru({ id: 'ek-m4x9k2-ab12cd', tur: 'karusel', kaynak: 'studyo', sayfa: 5 })).kaynak, 'studyo');
});

test('pdfYap: geçerli iskelet, xref ofsetleri doğru, sayfa sayısı geri okunur', () => {
  const pdf = SAF.pdfYap([{ veri: JPEG, en: 1080, boy: 1350 }, { veri: JPEG, en: 1080, boy: 1350 }, { veri: JPEG, en: 1200, boy: 1200 }]);
  const s = latin(pdf);
  assert.ok(s.startsWith('%PDF-1.4\n'));
  assert.ok(s.endsWith('%%EOF\n'));
  assert.ok(s.includes('/Type /Pages /Count 3 '));
  assert.ok(s.includes('/MediaBox [0 0 1080 1350]'));
  assert.ok(s.includes('/MediaBox [0 0 1200 1200]'));
  assert.equal((s.match(/\/Filter \/DCTDecode \/Length 11 /g) || []).length, 3);
  const xr = Number(s.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  assert.equal(s.slice(xr, xr + 5), 'xref\n');
  const satirlar = s.slice(xr).split('\n');
  const adet = Number(satirlar[1].split(' ')[1]);
  assert.equal(adet, 12, '1 katalog + 1 sayfa ağacı + 3×3 nesne + boş giriş');
  for (let no = 1; no < adet; no++) {
    const ofs = Number(satirlar[2 + no].slice(0, 10));
    assert.equal(s.slice(ofs, ofs + String(no).length + 7), no + ' 0 obj\n', 'nesne ' + no);
  }
  assert.equal(SAF.pdfSayfaSay(pdf), 3);
  assert.throws(() => SAF.pdfYap([]), /pdf_bos/);
  assert.throws(() => SAF.pdfYap([{ veri: new Uint8Array(0), en: 10, boy: 10 }]), /pdf_sayfa/);
});

test('pdfSayfaSay: /Pages sayılmaz, boşluksuz yazım sayılır, boş girdi 0', () => {
  const u = (t) => Uint8Array.from(Buffer.from(t, 'latin1'));
  assert.equal(SAF.pdfSayfaSay(null), 0);
  assert.equal(SAF.pdfSayfaSay(new Uint8Array(0)), 0);
  assert.equal(SAF.pdfSayfaSay(u('<< /Type /Pages /Count 2 >> << /Type /Page >> <</Type/Page/Parent 2 0 R>> << /Type\n/Page >> trailer')), 3);
  assert.equal(SAF.pdfSayfaSay(u('<< /Type /Catalog >> << /Type /PageLabels >> << /Type /ObjStm >> son satir')), 0);
});

test('iki dosya aynı tarayıcı deposunu ve dönüş işaretini kullanır', () => {
  assert.match(LI, /EK_DB='smc-ek',EK_DEPO='dosya'/);
  assert.match(LI, /DONUS='studyo-li-donus',DONUS_SAAT=6\*36e5/);
  assert.match(KURGU, /LI_DONUS='studyo-li-donus',LI_DB='smc-ek',LI_DEPO='dosya',LI_SAAT=6\*36e5/);
  // ikisi de sürüm 1 açar ve depoyu aynı anahtarla kurar
  assert.match(LI, /indexedDB\.open\(EK_DB,1\)/);
  assert.match(KURGU, /indexedDB\.open\(LI_DB,1\)/);
  assert.match(LI, /createObjectStore\(EK_DEPO,\{keyPath:'id'\}\)/);
  assert.match(KURGU, /createObjectStore\(LI_DEPO,\{keyPath:'id'\}\)/);
  // kurgunun ürettiği kimlik, LinkedIn tarafının kabul ettiği biçimde
  assert.ok(KURGU.includes("k.id='ek-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)"));
  // dönüş adresi ?ek=<id>; LinkedIn sayfası onu okuyup adresten siler
  assert.ok(KURGU.includes("location.href=(j.dil==='en'?'/en/':'/')+'?ek='+encodeURIComponent(k.id)"));
  assert.match(LI, /eid=sp\.get\('ek'\)/);
  assert.match(LI, /sp\.delete\('ek'\)/);
  // ön doldurma anahtarları kabuğun okuduğu anahtarlar
  assert.ok(LI.includes("S.oturumDepo(mod==='video'?'studyo-konu':'studyo-kanca',k)"));
  assert.ok(LI.includes("location.href=mod==='video'?(EN?'/en/video':'/video'):(EN?'/en/visual':'/gorsel')"));
});

test('kurgu kancası tek ve ayrı blok; dosyayı sunucuya göndermez', () => {
  const bas = KURGU.indexOf('/* ══ LinkedIn gönderisine ekle (05.12) — AYRI BLOK ══');
  const son = KURGU.indexOf('/* ══ LinkedIn bloğu sonu ══ */');
  assert.ok(bas > 0 && son > bas, 'blok işaretleri');
  assert.equal(KURGU.indexOf('/* ══ LinkedIn gönderisine ekle', bas + 1), -1, 'blok iki kez eklenmemeli');
  const blok = KURGU.slice(bas, son);
  assert.ok(KURGU.slice(son).trim().endsWith('})();'), 'blok dosyanın sonunda, IIFE içinde');
  assert.equal(KURGU.split('kr-li-ekle').length - 1, 2, 'düğme sınıfı yalnız blokta (oluştur + var mı denetimi)');
  assert.ok(blok.includes('kr-li-ekle'));
  for (const yasak of ['fetch(', 'XMLHttpRequest', 'medyaKaydet', 'sendBeacon', 'innerHTML', '.style.']) {
    assert.equal(blok.includes(yasak), false, yasak);
  }
  // işaret yoksa (LinkedIn'den gelinmediyse) düğme eklenmez
  // L15: düğme liDugme'de, şerit liSerit'te; liKur ikisini çağırır
  assert.match(blok, /function liKur\(\)\{liDugme\(\);liSerit\(\)\}/);
  assert.match(blok, /function liDugme\(\)\{\s*if\(!st\|\|!M\|\|!R\.eylem\|\|R\.eylem\.querySelector\('\.kr-li-ekle'\)\|\|!liIsaret\(\)\)return;/);
  // saklanamazsa dosya kullanıcıya indirilir
  assert.match(blok, /indir\(x\[0\],x\[1\]\)/);
});

test('LinkedIn ek katmanı sunucuya yazmaz; taslak bağı küçük başvurudur', () => {
  const bas = LI.indexOf("var EK_DB='smc-ek'");
  const son = LI.indexOf('\nfunction kur(){');
  assert.ok(bas > 0 && son > bas);
  const blok = LI.slice(bas, son).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const yasak of ['fetch(', 'XMLHttpRequest', 'medyaKaydet', 'sendBeacon', 'S.api(']) {
    assert.equal(blok.includes(yasak), false, yasak);
  }
  assert.match(LI, /o\.ek=st\.ek\.map\(function\(e\)\{return e\|\|null\}\)/, 'sonAl başvuruları taşır');
  assert.match(LI, /ekGeriAl\(m\);sekmeYaz\(\);ekYaz\(\);ekDonenUygula\(\);/, 'sonVer geri yükler');
  // L14: açık düzenleme önce kayda işlenir (duzenBitir → kalici), sonra sayfa sıfırlanır
  assert.match(LI, /temizle:function\(\)\{rfIptal\(\);if\(st\.duzen\)duzenBitir\(\);gSifir\(\);geriHepsiKapat\(\);st\.ek=\[null,null,null\];ek\.nesil\+\+;ekYaz\(\)\}/);
});

test('TR ve EN sayfada aynı ek öğeleri var', () => {
  const idler = ['li-ek-alan', 'li-ek-alt', 'li-panel', 'li-ek-ekle', 'li-gorsel', 'li-video', 'li-ek-dlg', 'li-ek-bas', 'li-ek-kapat',
    'li-ek-dlg-not', 'li-ek-liste', 'li-ek-st-bos', 'li-ek-dosya-k', 'li-ek-dosya-v', 'li-ek-b1', 'li-ek-b2', 'aktarim-not'];
  for (const sayfa of [TR, EN]) {
    for (const id of idler) assert.equal(sayfa.split('id="' + id + '"').length - 1, 1, id);
    for (const a of ['data-ek-sec="karusel"', 'data-ek-sec="video"', 'data-ek-olustur="karusel"', 'data-ek-olustur="video"']) {
      assert.equal(sayfa.split(a).length - 1, 1, a);
    }
    assert.ok(sayfa.includes('/assets/studyo-linkedin.css'));
    const dlg = sayfa.slice(sayfa.indexOf('id="li-ek-dlg"'), sayfa.indexOf('</dialog>', sayfa.indexOf('id="li-ek-dlg"')));
    assert.ok(dlg.length > 200, 'iletişim kutusu bulunamadı');
    assert.equal(/\sstyle=/.test(dlg), false, 'satır içi stil olmamalı (CSP)');
    assert.equal(/<(object|embed)\b/.test(dlg), false);
  }
  assert.ok(TR.includes('>Bu tarayıcıdaki medyan</h3>'), 'L8: Kendi medyan ile aynı başlık');
  assert.ok(EN.includes('>Your media in this browser</h3>'));
});

/* ---------- depo süpürgesi (ekSupur) ve dönüş penceresi (donusOku): gerçek işlevler, sahte depo ----------
   ekSupur kullanıcının sakladığı medyayı SİLEN koddur; kararları burada çalıştırılarak sınanır. İşlevler yayımlanan
   dosyadan adıyla alınır; IndexedDB yerine ekHepsi (kayıtlar) ve ekIs (silinen id'ler) sahtedir. */
function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}
const lfonk = (ad) => govde(LI, 'function ' + ad + '(');
const EK_SABIT = LI.match(/^var EK_DB='smc-ek',[^\n]*$/m);
const SIMDI = Date.UTC(2026, 11, 5, 12, 0, 0), GUN = 864e5, SAAT = 36e5, MIB = 1048576;
let EKNO = 0;
const ekId = () => 'ek-m4x9k2-' + String(++EKNO).padStart(4, '0');
const parca = () => new Blob(['x']);
/* yas: kaç ms önce saklandı (eksi = gelecekte) */
const kayit = (yas, ek = {}) => ({ id: ekId(), tur: 'video', ts: SIMDI - yas, boyut: 1000, dosya: parca(), ...ek });

function ekKur({ kayitlar = [], sahip = '', ekli = [], isaret = null, isHata = false } = {}) {
  assert.ok(EK_SABIT, 'EK sabitleri satırı bulunamadı');
  const k = { is: 0, mod: '', silinen: [] };
  const c = {
    k, SAF, Blob, Date: { now: () => SIMDI },
    S: { depo: (a) => (a === 'smc-yerel-sahip' ? sahip : null), oturumDepo: (a) => (a === 'studyo-li-donus' ? isaret : null) },
    st: { ek: ekli.map((x) => (x ? { id: x.id } : null)) },
    ekHepsi: () => Promise.resolve(kayitlar),
    ekIs(mod, fn) { k.is++; k.mod = mod; fn({ delete: (id) => { k.silinen.push(id); } }); return isHata ? Promise.reject(new Error('idb')) : Promise.resolve(); },
  };
  vm.createContext(c);
  vm.runInContext([EK_SABIT[0]].concat(['ekSahip', 'ekGecerli', 'ekKullanilan', 'ekSupur', 'donusOku'].map(lfonk)).join('\n'), c);
  return c;
}
/* süpürür; kalanların ve silinenlerin id'lerini verir */
async function supur(ayar) {
  const c = ekKur(ayar);
  const kalan = Array.from(await c.ekSupur(), (x) => x.id);
  return { kalan, silinen: c.k.silinen, is: c.k.is, mod: c.k.mod };
}
const idler = (...a) => a.map((x) => x.id);

test('ekSupur sabitleri: 3 gün, 12 kayıt, 1500 MB, 30 kare; dönüş işareti 6 saat', () => {
  const c = ekKur();
  assert.deepEqual(['EK_DB', 'EK_DEPO', 'EK_GUN', 'EK_MAX', 'EK_TOPLAM', 'EK_KARE', 'DONUS', 'DONUS_SAAT'].map((a) => vm.runInContext(a, c)),
    ['smc-ek', 'dosya', 3 * GUN, 12, 1500 * MIB, 30, 'studyo-li-donus', 6 * SAAT]);
});

test('ekSupur: 3 günü geçen ve saati ileride olan kayıt silinir; gönderiye ekli olan süresi geçse de kalır', async () => {
  const eski = kayit(3 * GUN + 1), sinirda = kayit(3 * GUN), taze = kayit(SAAT);
  const ileri = kayit(-61e3), ileriSinir = kayit(-6e4), ekliEski = kayit(10 * GUN), ekliIleri = kayit(-5 * GUN);
  const r = await supur({ kayitlar: [eski, sinirda, taze, ileri, ileriSinir, ekliEski, ekliIleri], ekli: [ekliEski, null, ekliIleri] });
  assert.deepEqual(r.silinen, idler(eski, ileri));
  assert.deepEqual(r.kalan, idler(ekliIleri, ileriSinir, taze, sinirda, ekliEski), 'kalanlar yeniden eskiye');
  assert.equal(r.is, 1);
  assert.equal(r.mod, 'readwrite');
});

test('ekSupur: başka hesabın kaydı silinir, sahipsiz kayıt kalır; oturum sahibi bilinmiyorsa kimsenin kaydı silinmez', async () => {
  const benim = kayit(1 * SAAT, { sahip: '42' }), baskasi = kayit(2 * SAAT, { sahip: '7' }), sahipsiz = kayit(3 * SAAT);
  let r = await supur({ kayitlar: [benim, baskasi, sahipsiz], sahip: '42' });
  assert.deepEqual(r.silinen, idler(baskasi));
  assert.deepEqual(r.kalan, idler(benim, sahipsiz));
  r = await supur({ kayitlar: [benim, baskasi, sahipsiz], sahip: '' });
  assert.deepEqual(r.silinen, []);
  assert.deepEqual(r.kalan, idler(benim, baskasi, sahipsiz));
  assert.equal(r.is, 0);
});

test('ekSupur: en çok 12 kayıt; 13.sü (en eski, ekli değil) silinir, ekliyse hiçbiri silinmez', async () => {
  const hepsi = Array.from({ length: 13 }, (_, i) => kayit((i + 1) * SAAT));
  const karisik = [hepsi[5], ...hepsi.slice(0, 5), ...hepsi.slice(6)]; // depo sırası önemli değil: en eski gider
  let r = await supur({ kayitlar: karisik });
  assert.deepEqual(r.silinen, idler(hepsi[12]));
  assert.deepEqual(r.kalan, idler(...hepsi.slice(0, 12)));
  r = await supur({ kayitlar: karisik, ekli: [hepsi[12]] });
  assert.deepEqual(r.silinen, []);
  assert.deepEqual(r.kalan, idler(...hepsi));
  assert.equal(r.is, 0, 'silinecek yoksa depo yazma işi açılmaz');
});

test('ekSupur: toplam 1500 MB sınırı; sınırı aşıran kayıt silinir, tam sınıra oturan kalır', async () => {
  const a = kayit(1 * SAAT, { boyut: 800 * MIB }), b = kayit(2 * SAAT, { boyut: 600 * MIB }), c = kayit(3 * SAAT, { boyut: 200 * MIB });
  let d = kayit(4 * SAAT, { boyut: 100 * MIB });
  let r = await supur({ kayitlar: [a, b, c, d] });
  assert.deepEqual(r.silinen, idler(c), '800 + 600 + 200 > 1500');
  assert.deepEqual(r.kalan, idler(a, b, d), '800 + 600 + 100 = 1500 kalır');
  d = kayit(4 * SAAT, { boyut: 100 * MIB + 1 });
  r = await supur({ kayitlar: [a, b, c, d] });
  assert.deepEqual(r.silinen, idler(c, d));
  assert.deepEqual(r.kalan, idler(a, b));
});

test('ekSupur: bozuk kayıt id\'si varsa silinir, id\'si yoksa atlanır; karusel 1–30 kare', async () => {
  const dosyasiz = { id: ekId(), tur: 'video', ts: SIMDI };
  const kotuId = { id: 'kotu', tur: 'video', ts: SIMDI, dosya: parca() };
  const kotuTur = kayit(SAAT, { tur: 'resim' });
  const kotuTs = kayit(SAAT, { ts: 'dun' });
  const dizgiDosya = kayit(SAAT, { dosya: 'blob:https://ornek/1' });
  const kare = (n) => Array.from({ length: n }, parca);
  const k0 = kayit(SAAT, { tur: 'karusel', dosya: undefined, kareler: [] });
  const k31 = kayit(SAAT, { tur: 'karusel', dosya: undefined, kareler: kare(31) });
  const kKarisik = kayit(SAAT, { tur: 'karusel', dosya: undefined, kareler: [parca(), 'x'] });
  const k30 = kayit(2 * SAAT, { tur: 'karusel', dosya: undefined, kareler: kare(30) });
  const belge = kayit(3 * SAAT, { tur: 'belge' });
  const r = await supur({ kayitlar: [null, {}, { tur: 'video', ts: SIMDI, dosya: parca() }, dosyasiz, kotuId, kotuTur, kotuTs, dizgiDosya, k0, k31, kKarisik, k30, belge] });
  assert.deepEqual(r.silinen, idler(dosyasiz, kotuId, kotuTur, kotuTs, dizgiDosya, k0, k31, kKarisik));
  assert.deepEqual(r.kalan, idler(k30, belge));
});

test('ekSupur: silinecek yoksa depo yazılmaz; yazma hatasında liste yine döner', async () => {
  const a = kayit(SAAT), b = kayit(2 * SAAT), eski = kayit(4 * GUN);
  let r = await supur({ kayitlar: [b, a] });
  assert.deepEqual([r.kalan, r.silinen, r.is], [idler(a, b), [], 0]);
  r = await supur({ kayitlar: [] });
  assert.deepEqual([r.kalan, r.silinen, r.is], [[], [], 0]);
  r = await supur({ kayitlar: [a, eski, b], isHata: true });
  assert.deepEqual([r.kalan, r.silinen, r.is], [idler(a, b), idler(eski), 1]);
});

test('donusOku: işaret 6 saat geçerli; eski, ileri tarihli, sürümü farklı ya da bozuk işaret yok sayılır', () => {
  const oku1 = (isaret) => ekKur({ isaret }).donusOku();
  const isaret = (yas, ek = {}) => JSON.stringify({ v: 1, ts: SIMDI - yas, mod: 'video', taslak: '12', sekme: 0, dil: 'tr', ...ek });
  assert.deepEqual(duz(oku1(isaret(5 * SAAT))), { v: 1, ts: SIMDI - 5 * SAAT, mod: 'video', taslak: '12', sekme: 0, dil: 'tr' });
  assert.equal(oku1(isaret(6 * SAAT - 1)).ts, SIMDI - 6 * SAAT + 1);
  assert.equal(oku1(isaret(6 * SAAT)), null, 'tam 6 saat: geçersiz');
  assert.equal(oku1(isaret(7 * SAAT)), null);
  assert.equal(oku1(isaret(-30e3)).ts, SIMDI + 30e3, 'saat kayması 60 sn\'ye kadar hoş görülür');
  assert.equal(oku1(isaret(-61e3)), null);
  assert.equal(oku1(isaret(SAAT, { v: 2 })), null);
  assert.equal(oku1(isaret(SAAT, { ts: String(SIMDI - SAAT) })), null);
  assert.equal(oku1('{"v":1,"ts":'), null);
  assert.equal(oku1('null'), null);
  assert.equal(oku1('[]'), null);
  assert.equal(oku1(null), null);
});

/* ---------- 06.12 "Gönderi görseli › Kendi medyan": formdan geçmiş medyayı seç ya da cihazdan yükle ---------- */
test('ekEtiket: medya satırının tür etiketi, L8 sözlük (TR/EN)', () => {
  assert.equal(typeof SAF.ekEtiket, 'function');
  assert.equal(SAF.ekEtiket(null), '');
  assert.equal(SAF.ekEtiket({ tur: 'video', sure: 42 }), 'Video · 0:42');
  assert.equal(SAF.ekEtiket({ tur: 'video' }, true), 'Video', 'süre bilinmiyorsa yalnız tür');
  assert.equal(SAF.ekEtiket({ tur: 'karusel', sayfa: 5 }), 'Karusel · 5 görsel');
  assert.equal(SAF.ekEtiket({ tur: 'karusel', sayfa: 5 }, true), 'Carousel · 5 images');
  assert.equal(SAF.ekEtiket({ tur: 'karusel', sayfa: 1 }), 'Görsel', 'tek kare görsel sayılır');
  assert.equal(SAF.ekEtiket({ tur: 'karusel', sayfa: 1 }, true), 'Image');
  assert.equal(SAF.ekEtiket({ tur: 'belge', sayfa: 3 }), 'PDF belge · 3 sayfa');
  assert.equal(SAF.ekEtiket({ tur: 'belge', sayfa: 1 }, true), 'PDF document · 1 page');
  assert.equal(SAF.ekEtiket({ tur: 'belge', sayfa: 0 }), 'PDF belge');
  assert.equal(SAF.ekEtiket({ tur: 'baska' }), '');
});

test('tarihMetin: yerel takvim gününe göre bugün / dün / gün ay', () => {
  assert.equal(typeof SAF.tarihMetin, 'function');
  const simdi = new Date(2026, 11, 6, 15, 30).getTime();
  assert.equal(SAF.tarihMetin(new Date(2026, 11, 6, 9, 5).getTime(), simdi), 'Bugün 09:05');
  assert.equal(SAF.tarihMetin(new Date(2026, 11, 6, 0, 0).getTime(), simdi, true), 'Today 00:00');
  assert.equal(SAF.tarihMetin(new Date(2026, 11, 5, 23, 59).getTime(), simdi), 'Dün');
  assert.equal(SAF.tarihMetin(new Date(2026, 11, 5, 1, 0).getTime(), simdi, true), 'Yesterday');
  assert.equal(SAF.tarihMetin(new Date(2026, 11, 3, 12, 0).getTime(), simdi), '3 Ara');
  assert.equal(SAF.tarihMetin(new Date(2026, 7, 30, 12, 0).getTime(), simdi, true), 'Aug 30');
  assert.equal(SAF.tarihMetin(0, simdi), '');
  assert.equal(SAF.tarihMetin('x', simdi), '');
});

test('Kendi medyan: TR ve EN formda aynı öğeler, üç seçenek, satır içi stil yok', () => {
  const idler = ['g-yok', 'g-stok', 'g-medya', 'li-mk', 'li-mk-secili', 'li-mk-sec', 'li-mk-bas', 'li-mk-liste', 'li-mk-bos', 'li-mk-birak', 'li-mk-tur', 'li-mk-dosya', 'li-mk-not'];
  for (const sayfa of [TR, EN]) {
    for (const id of idler) assert.equal(sayfa.split('id="' + id + '"').length - 1, 1, id);
    assert.equal(sayfa.split('name="gorsel"').length - 1, 3, 'Görselsiz / Stok görsel / Kendi medyan');
    for (const a of ['data-mk-olustur="karusel"', 'data-mk-olustur="video"']) assert.equal(sayfa.split(a).length - 1, 1, a);
    const fs = sayfa.slice(sayfa.indexOf('id="gorsel-secim"'), sayfa.indexOf('</fieldset>', sayfa.indexOf('id="gorsel-secim"')));
    assert.ok(fs.includes('id="li-mk"'), 'panel fieldset içinde');
    assert.match(fs, /class="cip-sira st-bolum st-bolum-3"/);
    assert.match(fs, /id="g-medya" value="medya" aria-controls="li-mk"/);
    assert.match(fs, /<div class="li-mk" id="li-mk" role="group" aria-label="[^"]+" hidden>/, 'panel başta gizli');
    assert.match(fs, /<input type="file" id="li-mk-dosya" accept="image\/jpeg,image\/png,application\/pdf,video\/mp4,video\/quicktime,video\/webm" multiple hidden>/);
    assert.match(fs, /id="li-mk-not" role="status" aria-live="polite"/);
    assert.equal(/\sstyle=|\son[a-z]+=|<script|<style/i.test(fs), false, 'CSP: satır içi stil/olay/betik yok');
  }
  assert.ok(TR.includes('>Kendi medyan</span>') && TR.includes('sunucumuza ve LinkedIn’e gönderilmez'));
  assert.ok(EN.includes('>Your media</span>') && EN.includes('not sent to our server or to LinkedIn'));
});

test('Kendi medyan bloğu sunucuya yazmaz; üretime küçük başvuru olarak girer', () => {
  const bas = LI.indexOf('/* ---- Kendi medyan');
  const son = LI.indexOf('\nfunction kur(){');
  assert.ok(bas > 0 && son > bas, 'blok bulunamadı');
  const blok = LI.slice(bas, son).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const yasak of ['fetch(', 'XMLHttpRequest', 'medyaKaydet', 'sendBeacon', 'S.api(', 'innerHTML']) {
    assert.equal(blok.includes(yasak), false, yasak);
  }
  // seçim yalnız id + kaynak olarak localStorage'da durur
  assert.match(blok, /var MK_ID='smc-gorsel-linkedin-ek',MK_KAYNAK='smc-gorsel-linkedin-kaynak';/);
  // liste, Medya ekle penceresiyle aynı kayıtlardan gelir (uydurma kayıt yok)
  assert.match(blok, /function mkListeYaz\(\)\{[\s\S]*?ekListe\(\)\.then/);
  // worker'a giden q'ya alan eklenmez; başvuru yalnız yerel istek notunda (gIs) taşınır
  assert.match(LI, /govde:function\(q\)\{gIs=\{q:q,gorselli:!!\(secim&&secim\.tercih\(\)==='stok'\),medya:mkBasvuru\(\)\}\}/);
  assert.match(LI, /if\(!\(o&&o\.geri\)&&gIs&&gIs\.q===q&&gIs\.medya\)\{for\(var n=0;n<st\.ds\.length;n\+\+\)st\.ek\[n\]=SAF\.ekBasvuru\(gIs\.medya\);mkNot\(''\)\}/, 'L3 A3-4: kalıcı yeşil not yok');
  assert.match(LI, /if\(!tek&&st\.ek\.some\(Boolean\)\)ekKaliciHepsi\(\);/, 'üretimde gelen kimliklerle başvuru kalıcı yazılır');
  assert.match(LI, /ekKur\(\);mkKur\(\);/);
  // yükleme Medya ekle penceresinin denetimlerini (ekYukle) paylaşır
  assert.match(blok, /ekYukle\(dosyalar,kutu,\{not:mkNot,bitti:function\(r\)\{/);
  assert.match(LI, /function ekYukle\(dosyalar,kutu,ops\)\{\n  var nt=ops&&ops\.not\|\|yukDurum;/, 'L8 C6-2: pencerede durum kutuların altında');
  // silinen dosya seçimden de düşer
  assert.match(LI, /if\(mk\.id===id\)mkSecimBirak\(\);mkListeYaz\(\);/);
});

test('mkBasvuru: yalnız Kendi medyan seçiliyken ve seçim varsa başvuru verir', () => {
  const c = { SAF, mk: { kaynak: 'medya', b: { id: 'ek-m4x9k2-aaaa01', tur: 'video', ad: 'a.mp4', boyut: 10, sure: 5, gizli: 'x' } } };
  vm.createContext(c);
  vm.runInContext(lfonk('mkBasvuru'), c);
  const b = duz(c.mkBasvuru());
  assert.equal(b.id, 'ek-m4x9k2-aaaa01');
  assert.equal('gizli' in b, false, 'bilinmeyen alan taşınmaz');
  c.mk.kaynak = 'stok';
  assert.equal(c.mkBasvuru(), null);
  c.mk.kaynak = 'medya'; c.mk.b = null;
  assert.equal(c.mkBasvuru(), null);
});
