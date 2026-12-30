// E5 (istemci): Editörde dışa aktarılan videoyu kütüphaneye kaydet + Yayınla / Paylaş.
// - editor.js sonucKur: dışa aktarma bitince İndir / Kütüphaneye kaydet / Yayınla / Paylaş satırı (sahte DOM'la koşar).
// - Yayınla: window.SmcYayin.ac (studyo-kurgu-yayin.js GENEL kip) aynı Blob ve .ed-yy-kart konağıyla çağrılır; 25 MB üstünde bilgi
//   uyarısı, kart yine açılır (hızlı paylaş her boyutta); kart açıkken ikinci kart açılmaz (çift yayın yok), karta odaklanılır. Kanal listesi form-worker publish.js PLATFORMS (PUBLISH_PLATFORMS izin kümesi) ile birebir.
// - Kütüphaneye kaydet: varlik.js yukle (K1); bayrak kapalı (404 ya da smcHak.kutuphane.acik===false), kota (413), ağ hatası TR/EN.
// - Blob yaşam döngüsü: yeni dışa aktarma / projeden çıkış / başka proje / pagehide eski sonucu bırakır (kart kapanır, Blob başvurusu düşer).
// Sunucu kodu değişmez; bu test yalnız istemciyi ve sayfa/?v sabitlerini denetler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const V = req(fileURLToPath(new URL('assets/varlik.js', kok)));
const ED = oku('assets/editor.js');
const CSS = oku('assets/editor.css');
const KY = oku('assets/studyo-kurgu-yayin.js');
// publish.js cloudflare: içe aktarır; PLATFORMS sabiti kaynaktan okunur
const PUB = readFileSync(new URL('./publish.js', import.meta.url), 'utf8');
const PLATFORMS = JSON.parse(/export const PLATFORMS = (\[[^\]]*\]);/.exec(PUB)[1]);
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

/* ---- küçük sahte DOM ---- */
function sahteBelge() {
  const tum = [];
  function dugum(tag) {
    const n = {
      tagName: String(tag).toUpperCase(), className: '', textContent: '', hidden: false, type: '', children: [], parentNode: null,
      _ozn: {}, _dinle: {}, _odak: 0,
      setAttribute(k, v) { this._ozn[k] = String(v); }, getAttribute(k) { return k in this._ozn ? this._ozn[k] : null; },
      removeAttribute(k) { delete this._ozn[k]; }, hasAttribute(k) { return k in this._ozn; },
      appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; },
      replaceChild(y, e) { const i = this.children.indexOf(e); if (y.parentNode) y.parentNode.removeChild(y); this.children[i] = y; y.parentNode = this; e.parentNode = null; return e; },
      get lastChild() { return this.children[this.children.length - 1] || null; },
      addEventListener(t, f) { (this._dinle[t] = this._dinle[t] || []).push(f); },
      focus() { this._odak++; },
      tikla() { for (const f of this._dinle.click || []) f({ type: 'click', target: this, preventDefault() {} }); },
    };
    tum.push(n);
    return n;
  }
  return { createElement: dugum, tum };
}
function bul(n, sinif) {
  if ((' ' + n.className + ' ').includes(' ' + sinif + ' ')) return n;
  for (const c of n.children) { const x = bul(c, sinif); if (x) return x; }
  return null;
}
function sahteA() {
  const a = {
    bildirimler: [], genel: [], mesgulSayi: 0,
    bildir(m, t) { a.bildirimler.push([m, t]); },
    genelHata(j) { a.genel.push(j); },
    mesgul(b) { a.mesgulSayi++; b.setAttribute('aria-busy', 'true'); b.setAttribute('aria-disabled', 'true'); return () => { b.removeAttribute('aria-busy'); b.removeAttribute('aria-disabled'); }; },
    bosMu(b) { return b.getAttribute('aria-busy') === 'true' || b.getAttribute('aria-disabled') === 'true'; },
  };
  return a;
}
const bekle = () => new Promise((r) => setImmediate(r));
const sahteBlob = (size, type = 'video/mp4') => ({
  size, type, dilimler: [],
  slice(a, b, t) { const x = sahteBlob(b - a, t); this.dilimler.push(t); return x; },
});
function kur(o = {}) {
  const belge = sahteBelge(), kap = belge.createElement('div'), a = sahteA();
  const cagri = { ac: [], kapat: 0, yukle: [], indir: [] };
  // kart DOM'u: konak içine .kr-yy-baslik'li bir kök; kapat() onu konaktan kaldırır (gerçek kartın kk.remove()'u gibi)
  const Y = o.Y === null ? null : { ac(x) {
    cagri.ac.push(x);
    const kk = belge.createElement('section'); kk.className = 'kr-yayin';
    const h = belge.createElement('h3'); h.className = 'kr-yy-baslik'; kk.appendChild(h);
    kk.querySelector = (sec) => (sec === '.kr-yy-baslik' ? h : null);
    Object.defineProperty(kk, 'isConnected', { get() { return !!kk.parentNode; } });
    x.kok.appendChild(kk);
    return { kok: kk, kapat() { cagri.kapat++; if (kk.parentNode) kk.parentNode.removeChild(kk); } };
  } };
  const Vs = o.V || { yukle(f, opt) { cagri.yukle.push([f, opt]); return Promise.resolve({ ok: true, id: 7 }); }, hataMesaj: V.hataMesaj };
  const D = { indir(b, ad, d, U) { cagri.indir.push([b, ad, d, U]); }, metin: (dil, k, p) => (dil === 'en' ? p.ad + ' downloaded.' : p.ad + ' indirildi.') };
  const blob = o.blob || sahteBlob(1200000);
  const r = { blob, ad: 'tanitim.mp4', uzanti: 'mp4', sure: 12.4, boyut: blob.size };
  const URLs = { createObjectURL() { return 'blob:x'; }, revokeObjectURL() {} };
  const son = E.sonucKur({ belge, kap, r, dil: o.dil || 'tr', baslik: 'Tanıtım', a, V: Vs, D, URLs, Y: () => Y, hak: () => o.hak || null });
  const q = (s) => bul(kap, s);
  return { son, kap, a, cagri, blob, q, URLs, belge };
}

/* ---- 1. platform listesi = PUBLISH_PLATFORMS izin kümesi (publish.js PLATFORMS) ---- */
test('kanal listesi publish.js PLATFORMS ile birebir; kartın video kanalları ve adları aynı küme', () => {
  assert.deepEqual(E.YAYIN_PLATFORM, PLATFORMS);
  // publish.js'te env.PUBLISH_PLATFORMS bu sabitle süzülür: kaynak burası
  assert.match(PUB, /list\(env\.PUBLISH_PLATFORMS\)\.filter\(p => PLATFORMS\.includes\(p\)\)/);
  // studyo-kurgu-yayin.js video PL (GORSEL değilken) kanal anahtarları ve PL_AD
  const vid = KY.slice(KY.indexOf(':[{k:\'ig_reels\''), KY.indexOf('/* F18-6'));
  const pk = [...new Set([...vid.matchAll(/p:'([a-z]+)'/g)].map((m) => m[1]))].sort();
  assert.deepEqual(pk, [...PLATFORMS].sort());
  const ad = /var PL_AD=(\{[^}]*\})/.exec(KY)[1];
  const PL_AD = vm.runInNewContext('(' + ad + ')');
  for (const p of PLATFORMS) assert.ok(PL_AD[p], p);
  // E11: kanal satırı yalnız bağlı hesapları sayar (adlar kartla aynı); bağlı yoksa "Bağlı hesap yok"
  assert.equal(E.kanalMetin('tr', PLATFORMS), 'Bağlı hesapların: ' + PLATFORMS.map((p) => PL_AD[p]).join(', '));
  assert.equal(E.kanalMetin('en', PLATFORMS), 'Connected accounts: ' + PLATFORMS.map((p) => PL_AD[p]).join(', '));
  assert.equal(E.kanalMetin('tr', []), 'Bağlı hesap yok');
  // 25 MB sınırı kartla (MAX) aynı; kart otomatik yayında yüklemeden önce boyutu kendisi denetler
  assert.equal(E.YAYIN_MAX, 25000000);
  assert.match(KY, /var MAX=25000000,/);
  assert.match(KY, /if\(blob\.size>MAX\)\{ayikla\(eh\);hataGoster\(\{l:\[\{kod:'size'\}\],dosyalar:\[\[blob,ad\]\],pj:pj,dene:gb\}\);return null\}/); /* kv2ux2: aşan dosya indirilebilir; kv2ux4: hata kutusu */
});

/* ---- 2. kart açılır (bağlama) ---- */
test('Yayınla / Paylaş: SmcYayin.ac aynı Blob, video MIME, süre ve .ed-yy-kart konağıyla çağrılır', () => {
  const k = kur();
  const yay = k.q('ed-sonuc-yayinla'), host = k.q('ed-yy-kart');
  assert.ok(yay && host && k.q('ed-sonuc-indir') && k.q('ed-sonuc-kaydet'));
  assert.equal(yay.textContent, 'Yayınla / Paylaş');
  assert.equal(yay.getAttribute('aria-expanded'), 'false');
  yay.tikla();
  assert.equal(k.cagri.ac.length, 1);
  const x = k.cagri.ac[0];
  assert.equal(x.blob, k.blob, 'aynı Blob');
  assert.equal(x.mime, 'video/mp4');
  assert.equal(x.sureSn, 12.4);
  assert.equal(x.kok, host);
  assert.equal(x.baslik, 'Tanıtım');
  assert.equal(x.aiEtiketi, false);
  assert.equal(x.kaynak, undefined, 'kaynak yalnız aivideo için');
  assert.equal(yay.getAttribute('aria-expanded'), 'true');
  // ikinci tıklama yeni kart KURMAZ (süren otomatik yayın iptal edilemez: çift iş olurdu), açık kartın başlığına odaklanır
  const baslik = bul(host, 'kr-yy-baslik');
  assert.ok(baslik);
  yay.tikla();
  yay.tikla();
  assert.equal(k.cagri.ac.length, 1, 'tek kart');
  assert.equal(k.cagri.kapat, 0, 'açık kart kapanmaz');
  assert.equal(baslik._odak, 2, 'karta odak');
  assert.equal(yay.getAttribute('aria-expanded'), 'true');
  // kart DOM'dan kalktıysa (bağlantısı koptuysa) düğme yeni kart açabilir
  host.removeChild(host.children[0]);
  yay.tikla();
  assert.equal(k.cagri.ac.length, 2);
  // WebM kaydedici çıktısı webm MIME'yle gider
  const w = kur({ blob: sahteBlob(1000, 'video/webm;codecs=vp9,opus') });
  w.q('ed-sonuc-yayinla').tikla();
  assert.equal(w.cagri.ac[0].mime, 'video/webm');
});

test('E4-ek: Yayınla pencere altlığındayken ilk tıklamada odak açılan kartın başlığına; kartta (eski yol) ilk tıklama odak taşımaz; kanal/uyarı açıklama bağı', () => {
  const k = kur();
  const yay = k.q('ed-sonuc-yayinla'), host = k.q('ed-yy-kart'), sira = k.q('ed-sonuc-sira');
  // E11 inceleme: açıklama kanal satırının metin kısmı (#ed-sonuc-kanal-m, bağlı hesap okununca kurulur) + uyarı
  assert.equal(yay.getAttribute('aria-describedby'), 'ed-sonuc-kanal-m ed-sonuc-uyari');
  assert.equal(k.q('ed-sonuc-kanal').getAttribute('id'), 'ed-sonuc-kanal');
  assert.equal(k.q('ed-sonuc-uyari').getAttribute('id'), 'ed-sonuc-uyari');
  // pencere (editor-disa-pencere.js yayinYerlestir) düğmeyi altlığa taşır
  const altlik = k.belge.createElement('div'); altlik.appendChild(yay);
  yay.tikla();
  const baslik = bul(host, 'kr-yy-baslik');
  assert.ok(baslik);
  assert.equal(baslik._odak, 1, 'ilk tıklamada karta odak');
  assert.equal(yay.getAttribute('aria-expanded'), 'true');
  // kartta (pencere yok / bitti dışı): eski davranış, ilk tıklamada odak taşınmaz
  const k2 = kur();
  k2.q('ed-sonuc-yayinla').tikla();
  assert.equal(bul(k2.q('ed-yy-kart'), 'kr-yy-baslik')._odak, 0);
  assert.equal(k2.q('ed-sonuc-yayinla').parentNode, k2.q('ed-sonuc-sira'));
  assert.ok(sira);
  // kart açılamadıysa (bileşen yok) odak çağrısı yok, hata metni
  const k3 = kur({ Y: null });
  const y3 = k3.q('ed-sonuc-yayinla'); k3.belge.createElement('div').appendChild(y3);
  y3.tikla();
  assert.equal(y3.getAttribute('aria-expanded'), 'false');
});

test('Yayınla: bileşen yüklenmediyse metin gösterilir (TR/EN), indir yolu kalır', () => {
  for (const dil of ['tr', 'en']) {
    const k = kur({ Y: null, dil });
    k.q('ed-sonuc-yayinla').tikla();
    assert.equal(k.q('ed-sonuc-not').textContent, E.M[dil].yayin_yok);
    k.q('ed-sonuc-indir').tikla();
    assert.equal(k.cagri.indir.length, 1);
    assert.equal(k.cagri.indir[0][0], k.blob);
    assert.equal(k.cagri.indir[0][1], 'tanitim.mp4');
    assert.equal(k.cagri.indir[0][3], k.URLs);
  }
});

/* ---- 3. 25 MB aşımı ---- */
test('25 MB üstü: bilgi uyarısı hemen görünür; Yayınla kartı YİNE açar (hızlı paylaş her boyutta), sınırı kart denetler (TR/EN)', () => {
  assert.equal(E.yayinDenetle({ size: 25000000 }), null);
  assert.equal(E.yayinDenetle({ size: 25000001 }), 'boyut');
  assert.equal(E.yayinDenetle({ size: 0 }), 'yok');
  assert.equal(E.yayinDenetle(null), 'yok');
  for (const [dil, mb] of [['tr', '26,0'], ['en', '26.0']]) {
    const k = kur({ blob: sahteBlob(26000000), dil });
    const uy = k.q('ed-sonuc-uyari');
    assert.equal(uy.hidden, false);
    assert.equal(uy.textContent, E.metin(dil, 'yayin_boyut', { mb }));
    assert.ok(uy.textContent.includes('25 MB'));
    assert.ok(/indir|download/i.test(uy.textContent) && /kopyala|copy/i.test(uy.textContent), 'hızlı paylaş yolu anlatılır');
    k.q('ed-sonuc-yayinla').tikla();
    assert.equal(k.cagri.ac.length, 1, 'kart açılır');
    assert.equal(k.cagri.ac[0].blob, k.blob, 'aynı Blob');
    assert.deepEqual(k.a.bildirimler.at(-1), [uy.textContent, 'uyari']);
    assert.equal(k.q('ed-sonuc-not').textContent, '', 'hata yazılmaz');
    // indirme ve kaydetme yine çalışır
    k.q('ed-sonuc-indir').tikla();
    assert.equal(k.cagri.indir.length, 1);
  }
  const kucuk = kur({ blob: sahteBlob(24000000) });
  assert.equal(kucuk.q('ed-sonuc-uyari').hidden, true);
  assert.equal(E.mbYaz(25100001, 'tr'), '25,2');
  assert.equal(E.mbYaz(25100001, 'en'), '25.2');
});

/* ---- 4. Kütüphaneye kaydet ---- */
test('Kütüphaneye kaydet: varlik.js yukle aynı Blob (sade MIME) + ad ile; başarıda düğmenin yerinde "Kütüphanede gör" bağlantısı (E11)', async () => {
  const k = kur();
  const b = k.q('ed-sonuc-kaydet');
  assert.equal(b.textContent, 'Kütüphaneye kaydet');
  b.tikla();
  assert.equal(b.getAttribute('aria-busy'), 'true', 'mesgul');
  assert.equal(k.cagri.yukle.length, 1);
  assert.equal(k.cagri.yukle[0][0], k.blob, 'MIME zaten video/mp4: kopya yok');
  assert.deepEqual(k.cagri.yukle[0][1], { ad: 'tanitim.mp4' });
  await bekle();
  assert.equal(b.getAttribute('aria-busy'), null);
  assert.equal(b.parentNode, null, 'düğme sıradan çıktı');
  const git = k.q('ed-sonuc-kutuphane');
  assert.equal(git.tagName, 'A');
  assert.equal(git.textContent, 'Kütüphanede gör', 'görünür bağlantı');
  assert.equal(k.q('ed-sonuc-not').textContent, E.M.tr.kutuphane_ok);
  assert.equal(k.son.durum.kayitId, 7);
  // çıkarılan düğme (başvurusu kalsa bile) yeniden istek atmaz; bildirim tekrarlanmaz
  const nb = k.a.bildirimler.length;
  b.tikla();
  assert.equal(k.cagri.yukle.length, 1);
  assert.equal(k.a.bildirimler.length, nb);
  // aria-disabled dışarıdan kalksa bile kayıt tek seferdir (kayitId koruması)
  b.removeAttribute('aria-disabled');
  b.tikla();
  assert.equal(k.cagri.yukle.length, 1);
  assert.doesNotMatch(ED, /if\(s\.kayitId\)\{yaz\(/, 'ölü dal kalktı');
  const en = kur({ dil: 'en' });
  en.q('ed-sonuc-kaydet').tikla();
  await bekle();
  assert.equal(en.q('ed-sonuc-kutuphane').textContent, 'See in library');
  // codecs ekli tür varlik.js turBul için sadeleşir (slice, kopya değil)
  const w = kur({ blob: sahteBlob(500, 'video/webm;codecs=vp9') });
  w.q('ed-sonuc-kaydet').tikla();
  assert.equal(w.cagri.yukle[0][0].type, 'video/webm');
  assert.equal(w.cagri.yukle[0][0].size, 500);
  if (V.turBul) assert.equal(V.turBul('video/webm').tur, 'video');
});

test('Kütüphaneye kaydet hata yolları: bayrak kapalı 404, kota 413, boyut 413, ağ — TR ve EN anlaşılır metin', async () => {
  const vakalar = [
    [{ _s: 404, error: 'not_found' }, 'kutuphane_kapali'],
    [{ _s: 413, error: 'kota_adet' }, 'kutuphane_kota'],
    [{ _s: 413, error: 'kota_boyut' }, 'kutuphane_kota'],
    [{ _s: 413, error: 'size' }, 'kutuphane_boyut'],
    [{ _s: 0, error: 'network' }, 'kutuphane_ag'],
  ];
  for (const dil of ['tr', 'en']) {
    for (const [j, anahtar] of vakalar) {
      assert.deepEqual(E.kutuphaneSonuc(j, dil, V), { tur: 'hata', metin: E.M[dil][anahtar] }, dil + ' ' + JSON.stringify(j));
      const k = kur({ dil, V: { yukle: () => Promise.resolve({ ok: false, hata: j }), hataMesaj: V.hataMesaj } });
      const b = k.q('ed-sonuc-kaydet');
      b.tikla();
      await bekle();
      assert.equal(k.q('ed-sonuc-not').textContent, E.M[dil][anahtar], dil + ' ' + anahtar);
      assert.deepEqual(k.a.bildirimler.at(-1), [E.M[dil][anahtar], 'hata']);
      assert.equal(b.getAttribute('aria-busy'), null, 'mesgul biter');
      assert.equal(b.getAttribute('aria-disabled'), null, 'yeniden denenebilir');
    }
    // yukle reddederse (beklenmeyen ağ hatası) ağ metni
    const r = kur({ dil, V: { yukle: () => Promise.reject(new TypeError('Failed to fetch')) } });
    r.q('ed-sonuc-kaydet').tikla();
    await bekle();
    assert.equal(r.q('ed-sonuc-not').textContent, E.M[dil].kutuphane_ag);
    // diğer kodlar varlik.js hataMesaj'a düşer (415, 429)
    assert.equal(E.kutuphaneSonuc({ _s: 429, error: 'rate' }, dil, V).metin, V.hataMesaj({ _s: 429, error: 'rate' }, dil));
  }
  // oturum / yetki: smc-hesap genelHata
  assert.deepEqual(E.kutuphaneSonuc({ _s: 401 }, 'tr', V), { tur: 'genel' });
  assert.deepEqual(E.kutuphaneSonuc({ _s: 403, error: 'forbidden' }, 'tr', V), { tur: 'genel' });
  assert.equal(E.kutuphaneSonuc({ _s: 403, error: 'email_unverified' }, 'tr', V).tur, 'hata');
  const g = kur({ V: { yukle: () => Promise.resolve({ ok: false, hata: { _s: 401, error: 'auth' } }) } });
  g.q('ed-sonuc-kaydet').tikla();
  await bekle();
  assert.deepEqual(g.a.genel, [{ _s: 401, error: 'auth' }]);
  // metinler: EN'de Türkçe harf yok, TR "sen" sesi
  for (const k of ['kutuphane_kapali', 'kutuphane_kota', 'kutuphane_boyut', 'kutuphane_ag', 'kutuphane_gor', 'yayin_boyut', 'yayin_yok']) {
    assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(E.M.en[k]), k);
    assert.doesNotMatch(E.M.tr[k], /deneyin|edin\b|indirin|paylaşın/, k);
  }
});

test('Kütüphaneye kaydet: smcHak.kutuphane.acik===false iken istek atılmaz, kapalı metni (TR/EN)', () => {
  for (const dil of ['tr', 'en']) {
    const k = kur({ dil, hak: { kutuphane: { acik: false } } });
    k.q('ed-sonuc-kaydet').tikla();
    assert.equal(k.cagri.yukle.length, 0);
    assert.equal(k.q('ed-sonuc-not').textContent, E.M[dil].kutuphane_kapali);
    assert.equal(k.a.mesgulSayi, 0);
  }
  // acik null (henüz bilinmiyor) isteği engellemez; sunucu 404 ile karar verir
  const n = kur({ hak: { kutuphane: { acik: null } } });
  n.q('ed-sonuc-kaydet').tikla();
  assert.equal(n.cagri.yukle.length, 1);
});

/* ---- 5. Blob yaşam döngüsü ---- */
test('birak(): yayın kartı kapanır, satır kalkar, Blob başvurusu düşer; geç gelen yükleme yanıtı arayüze dokunmaz', async () => {
  let coz;
  const k = kur({ V: { yukle: () => new Promise((r) => { coz = r; }) } });
  k.q('ed-sonuc-yayinla').tikla();
  k.q('ed-sonuc-kaydet').tikla();
  const not = k.q('ed-sonuc-not');
  assert.equal(k.kap.children.length, 1);
  k.son.birak();
  assert.equal(k.cagri.kapat, 1, 'kart kapandı');
  assert.equal(k.kap.children.length, 0, 'satır kalktı');
  assert.equal(k.son.durum.blob, null, 'Blob bırakıldı');
  assert.equal(k.son.durum.yayin, null);
  coz({ ok: true, id: 3 });
  await bekle();
  assert.equal(not.textContent, '', 'bırakılmış sonuca yazılmaz');
  assert.equal(k.a.bildirimler.length, 0);
  // bırakılmış sonuçta düğmeler hiçbir şey yapmaz; ikinci birak zararsız
  k.son.birak();
  assert.equal(k.cagri.kapat, 1);
});

test('editor.js: eski sonuç yeni dışa aktarmada, projeden çıkışta, başka projede ve pagehide\'da bırakılır; otomatik indirme yok', () => {
  assert.match(ED, /function sonBirak\(\)\{if\(SON\)\{var x=SON;SON=null;x\.birak\(\)\}\}/);
  assert.match(ED, /kok\.addEventListener\('pagehide',sonBirak\)/);
  // disaBaslat: yeni AbortController kurulmadan önce
  const db = ED.slice(ED.indexOf('function disaBaslat(o){'), ED.indexOf("if(disaB)disaB.addEventListener('click',function(){if(DP)DP.ac();else disaBaslat()})"));
  assert.ok(db.indexOf('sonBirak();') > 0 && db.indexOf('sonBirak();') < db.indexOf('ac:new kok.AbortController()'));
  // listeGoster (projeden çıkış) ve projeKur (başka proje)
  assert.equal(ED.split('disaIptal();sonBirak();oynaticiKapat();').length - 1, 2);
  // sonuç yalnız aynı proje/panel hâlâ açıksa kurulur; Blob kendiliğinden inmez (İndir düğmesi)
  assert.match(db, /var ayni=S\.proje===ds\.proje&&U\.disa===ds\.panel;\s*if\(ayni\)SON=sonucKur\(/);
  assert.match(db, /disaBitir\(ds,T\('hazir_sonuc',\{ad:r\.ad\}\),'ok'\)/);
  assert.doesNotMatch(db, /D\.indir\(/);
  // sonuç satırı CSP dostu: innerHTML / satır içi stil / on* yok
  const sk = ED.slice(ED.indexOf('function sonucKur(o){'), ED.indexOf('function basla('));
  assert.doesNotMatch(sk, /innerHTML|outerHTML|insertAdjacentHTML|\.style\.|\.on[a-z]+\s*=|setAttribute\('style'|fetch\(/);
});

test('studyo-kurgu-yayin kapat(): kartın Blob kapanışını (c.M), c.st, kapak ve onSonuc başvurularını bırakır; yalnız en son kart için', () => {
  // ac içinde c.M bu kartın M0'ı olarak atanır; kapat() c.M===M0 ise başvuruları düşürür
  assert.match(KY, /var M0=c\.M=\{videoFormat:function\(\)\{return \{ext:ext\}\},exportVideo:function\(\)\{return Promise\.resolve\(\{blob:blob,ext:ext\}\)\}\};/);
  const m = /return \{kok:kk,yol:ky\.yol,kapat:(function\(\)\{[\s\S]*?c\.onSonuc=null\}\})\};/.exec(KY);
  assert.ok(m, 'kapat gövdesi bulundu');
  const kapatKur = (c, kk, M0) => vm.runInNewContext('(' + m[1] + ')', { c, kk, M0, ky: { birak() { birakilan++; } } /* kv2ux2: hazır dosya bırakılır */, URL: { revokeObjectURL(u) { iptal.push(u); } } });
  const iptal = []; let birakilan = 0;
  const M0 = { exportVideo() {} }, st = {}, kapak = { size: 1 }, kk = { silindi: 0, remove() { this.silindi++; } };
  const c = { M: M0, st, KAPAK: kapak, onSonuc() {}, kapakUrl: 'blob:k' };
  kapatKur(c, kk, M0)();
  assert.equal(kk.silindi, 1); assert.equal(birakilan, 1);
  assert.deepEqual(iptal, ['blob:k']);
  assert.equal(c.kapakUrl, null);
  assert.equal(c.M, null, 'Blob kapanışı bırakıldı');
  assert.equal(c.st, null);
  assert.equal(c.KAPAK, null);
  assert.equal(c.onSonuc, null);
  // sonradan açılmış kartın verisine eski kartın kapat()'ı dokunmaz
  const M1 = { exportVideo() {} }, st1 = {};
  const c2 = { M: M1, st: st1, KAPAK: null, onSonuc: null, kapakUrl: null };
  kapatKur(c2, { remove() {} }, M0)();
  assert.equal(c2.M, M1);
  assert.equal(c2.st, st1);
  // kapat sonrası kart kodu c.M / c.st null'a dayanıklı (kanal listesi try içinde, gönderim yerel kopyayla ve c.st!==st0 ile çıkar)
  assert.match(KY, /try\{fmt=c\.M\.videoFormat\(\)\}catch\(_f\)\{fmt=null\}/);
  assert.match(KY, /if\(is\|\|!st0\|\|!R0\|\|!M\)return/);
});

test('studyo-kurgu-yayin GENEL kip: window.Studyo yoksa (editör) genel duyurular ortak canlı bölgeye (window.ckDuyur) gider', () => {
  assert.match(KY, /durum:\(S0&&S0\.durum\)\|\|function\(m\)\{if\(typeof window\.ckDuyur==='function'\)window\.ckDuyur\(m\)\}/);
  // editör sayfaları ust-hesap.js'i (window.ckDuyur) yükler, studyo-kabuk.js'i yüklemez
  const UH = oku('assets/ust-hesap.js');
  assert.match(UH, /window\.ckDuyur=duyur;/);
  for (const h of Object.values(SAYFA)) {
    assert.ok(/\/assets\/ust-hesap\.js\?v=/.test(h));
    assert.ok(!/\/assets\/studyo-kabuk\.js/.test(h));
  }
});

/* ---- 6. sayfalar, CSS, ?v ---- */
test('sayfalar: editor.js f7 → aivideo-platform f2 → studyo-kurgu-yayin f15 (defer, tek), smc-hesap\'tan önce; editor.css f5', () => {
  for (const [dil, h] of Object.entries(SAYFA)) {
    const sira = ['editor-disa.js?v=f10', 'editor-ses.js?v=f14', 'editor.js?v=f48', 'aivideo-platform.js?v=f2', 'studyo-kurgu-yayin.js?v=f53', 'smc-hesap.js?v=f120']
      .map((x) => h.indexOf('<script src="/assets/' + x + '" defer></script>'));
    assert.ok(sira.every((i) => i > 0), dil + ' ' + sira);
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, dil);
    // aivideo-platform testindeki bitişiklik kalıbı burada da geçerli
    assert.ok(h.includes('aivideo-platform.js?v=f2" defer></script>\n<script src="/assets/studyo-kurgu-yayin.js?v=f53" defer></script>'), dil);
    for (const b of ['studyo-kurgu-yayin.js', 'aivideo-platform.js']) assert.equal(h.split('/assets/' + b + '?v=').length - 1, 1, dil + ' ' + b);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/editor.css?v=f31">'), dil);
    assert.ok(!h.includes('/assets/aivideo.css'), dil + ': aivideo.css yüklenmez (kart kuralları editor.css\'te)');
    assert.match(h, /<meta name="api-base" content="[^"]+">/, dil + ': kart api-base okur');
  }
  assert.ok(ED.startsWith('/* editor.js?v=f48'));
  assert.ok(CSS.startsWith('/* editor.css?v=f31'));
  assert.ok(KY.startsWith('/* Stüdyo · "Yayınla / Paylaş" kartı'), 'kurgu-yayin başlığı');
});

test('editor.css: sonuç satırı + kart kuralları .ed-yy-kart altında, yalnız belirteç; aivideo.css kart kurallarıyla aynı gövdeler', () => {
  for (const s of ['.ed-sonuc{', '.ed-sonuc-sira{', '.ed-sonuc-uyari{', '.ed-sonuc-uyari[hidden]{display:none}', '.ed-yy-kart:empty{display:none}', '.ed-yy-kart>.kr-yayin{']) assert.ok(CSS.includes(s), s);
  const av = oku('assets/aivideo.css');
  const govde = (css, on) => [...css.matchAll(new RegExp(on.replace(/[.>]/g, '\\$&') + '\\{([^}]*)\\}', 'g'))].map((m) => m[1]);
  // forced-colors bloğu (yalnız editor.css'e eklenen kenarlık) karşılaştırma dışı
  const fcSiz = (css) => css.replace(/@media \(forced-colors:active\)\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, '');
  assert.deepEqual(govde(fcSiz(CSS), '.ed-yy-kart>.kr-yayin'), govde(fcSiz(av), '.av-yy-kart>.kr-yayin'));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|\brgba?\(|!important/.test(CSS));
  assert.match(CSS, /@media \(forced-colors:active\)\{[^@]*\.ed-sonuc-uyari/);
});

test('TR/EN: E5 metinleri iki dilde, yer tutucular eşit', () => {
  const yeni = ['sonuc_baslik', 'hazir_sonuc', 'indir', 'kutuphane_kaydet', 'kutuphane_suruyor', 'kutuphane_ok', 'kutuphane_gor', 'kutuphane_kapali', 'kutuphane_kota',
    'kutuphane_boyut', 'kutuphane_ag', 'yayinla', 'yayin_boyut', 'yayin_yok', 'kanal_bagli', 'kanal_yok', 'hesap_bagla', 'kuyrukta_gor', 'yeni_sekme', 'sonuc_oniz'];
  const yt = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of yeni) {
    assert.ok(E.M.tr[k] && E.M.en[k], k);
    assert.equal(yt(E.M.tr[k]), yt(E.M.en[k]), k);
  }
  assert.equal(E.M.en.yayinla, 'Publish / Share');
  assert.equal(E.M.en.kutuphane_kaydet, 'Save to library');
});
