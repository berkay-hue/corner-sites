// node --test src/smc-radar-rrux10.test.mjs — Rakip Radarı rrux10 (YOL §rrux10): Gönderi ekle diyaloğu ve köprü küçükleri. Ağ yok.
// 1) VE-13: diyalog etiketleri isteğe bağlılığı söyler ("Yayın tarihi (boşsa bugün)", "Gönderi metni (Benzerini oluştur için gerekli)");
//    tarih kutusunun max'ı bugün (İstanbul günü; tarayıcının günü ilerideyse o); ileri tarih istemcide reddedilir, istek gitmez.
// 2) VE-14 istemci: rrux2 409 zaten (yer kayit | otomatik) bağlantı alanında "Bu gönderi zaten ekli."; eski sunucu (201) aynı yol.
// 3) VE-12: metinsiz elle kayıtta Benzerini oluştur aria-disabled + açıklama; köprü başlığı metnin ilk cümlesi (≤120).
// 4) VE-18: #ornek canlıyla aynı (oto.li açık, li_oto, LinkedIn içerik satırı). 5) VE-20: EN "1 company tracked". 6) OZ-10: ad = site → "Siteye git".
// vm: gerçek kaynak gövdeleri, sahte a / DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const JS = oku('assets/rakip-radar.js');
const ORN = oku('assets/rakip-radar-ornek.js'); /* rrux13: #ornek verisi ayrı küçük modülde (rakip-radar.js 900 satır sınırı) */
const SAYFA = { tr: oku('rakip-radari.html'), en: oku('en/competitor-radar.html') };

/* `bas` ile başlayan function … { … } gövdesi (dize ve düzenli ifade içindeki parantezler sayılmaz) */
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '/' && src[j - 1] === '=') { q = '/'; continue }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const satir = (bas) => { const i = JS.indexOf(bas); assert.ok(i >= 0, bas); return JS.slice(i, JS.indexOf('\n', i)); };
const TEMEL = ['function L(tr,en){return EN?en:tr}', "function str(x){return x==null?'':String(x)}", "function sayi(x,y){return typeof x==='number'&&isFinite(x)?x:y}",
  'function kes(s,n){s=str(s);return s.length>n?s.slice(0,n):s}', "function idK(x){return str(x).replace(/[^\\w-]/g,'')}", 'function dz(x){return Array.isArray(x)?x:[]}'];
const M_SATIR = () => 'var M={' + kes(JS, 'var M={').slice('var M={'.length);
/* sahte saat: NOW (UTC ms) ve tarayıcının saat dilimi farkı (getTimezoneOffset, dakika) */
function saat(NOW, OFF) {
  return class extends Date { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } getTimezoneOffset() { return OFF; } };
}
function ortam({ en = false, ek = [], ...x } = {}) {
  const c = { URL, JSON, Array, Object, isFinite, Promise, Math, Date, EN: en, ...x };
  vm.createContext(c);
  vm.runInContext([...TEMEL, ...ek].join('\n'), c);
  return c;
}

/* ---------- 1) VE-13 etiketler + tarih ---------- */
test('rrux10 VE-13: diyalog etiketleri TR + EN isteğe bağlılığı söyler; alan sayısı ve kimlikler aynı', () => {
  const B = { tr: ['>Gönderi metni (“Benzerini oluştur” için gerekli)</label>', '>Yayın tarihi (boşsa bugün)</label>', '>Gönderi bağlantısı</label>'],
    en: ['>Post text (needed for “Create something similar”)</label>', '>Publish date (today if empty)</label>', '>Post link</label>'] };
  for (const [d, h] of Object.entries(SAYFA)) {
    const dlg = h.slice(h.indexOf('<dialog class="dlg-k rr-kayit-dlg"'), h.indexOf('</dialog>'));
    for (const m of B[d]) assert.ok(dlg.includes(m), d + ': ' + m);
    assert.ok(!dlg.includes('>Tarih<') && !dlg.includes('>Date<'), d + ': eski tarih etiketi kalktı');
    assert.equal((dlg.match(/<(input|textarea|select)\b/g) || []).length, 5, d + ': 2 radyo + bağlantı + metin + tarih');
    assert.ok(dlg.includes('<input class="kutu" id="rr-k-tarih" name="tarih" type="date" aria-describedby="rr-k-tarih-hata">'), d + ': max HTML’de sabit değil, JS yazar');
  }
});

test('rrux10 VE-13: bugun() = İstanbul günü; tarayıcının günü ilerideyse o (sunucu bir gün payı tanır)', () => {
  const g = (iso, off) => { const c = ortam({ Date: saat(Date.parse(iso), off), ek: [kes(JS, 'function bugun(')] }); return c.bugun(); };
  assert.equal(g('2026-12-27T10:00:00Z', -180), '2026-12-27', 'İstanbul öğlen');
  assert.equal(g('2026-12-27T20:59:00Z', -180), '2026-12-27', 'İstanbul 23:59');
  assert.equal(g('2026-12-27T21:01:00Z', -180), '2026-12-28', 'İstanbul gece yarısından sonra');
  assert.equal(g('2026-12-27T21:30:00Z', 0), '2026-12-28', 'UTC tarayıcı: İstanbul ileride');
  assert.equal(g('2026-12-27T16:00:00Z', -540), '2026-12-28', 'Tokyo: tarayıcı ileride → onun günü');
  assert.equal(g('2026-12-28T02:00:00Z', 480), '2026-12-28', 'Los Angeles (27 akşamı): İstanbul günü 28');
});

/* kayitKaydet sahte DOM ile: alanlar, doğrulama sırası, istek */
function kayitOrtam({ link = 'https://www.instagram.com/p/YENI1/', metin = 'Bir metin.', tarih = '', kanal = 'instagram', yanit = { _s: 201, ok: true, kayit: { id: 9 } }, en = false } = {}) {
  const alan = { '#rr-k-kanal-li': { checked: kanal === 'linkedin' }, '#rr-k-metin': { value: metin }, 'button[type=submit]': {} };
  const c = ortam({ en, Date: saat(Date.parse('2026-12-27T10:00:00Z'), -180), ek: [M_SATIR(), kes(JS, 'function bugun(')] });
  Object.assign(c, {
    log: [], hata: [], cagrilar: [], onceSilSay: 0, kayitRid: 5, dK: { open: true, close() { c.log.push('kapat'); } }, fK: {},
    r: { id: 5, ad: 'Rakip', kayitlar: [] }, a: { bosMu: () => false, mesgul: () => () => {}, bildir: (m, t) => c.log.push(['bildir', m, t]) },
    $: (s) => alan[s] || null, deger: (id) => ({ 'rr-k-link': link, 'rr-k-tarih': tarih })[id] || '', alanTemizle() {}, rakipBul: () => c.r,
    alanHata: (id, m) => c.hata.push([id, m]), onceSil: () => { c.onceSilSay++; return false; },
    cagri: (yol, g) => { c.cagrilar.push([yol, g]); return Promise.resolve(yanit); },
    rakipTakip: () => null, acikMap: {}, ciz() {}, kartDegis() {}, kapatOdak() {}, sec: () => '', govde: {}, yukle: () => Promise.resolve(true),
    dlgHata: (f, j, h) => c.log.push(['dlgHata', h]),
    /* rrux5: "Gönderi eklendi." kitin başarı toast'unda; kayitTetik = diyaloğu açan düğmenin data-rr'si */
    toastVer: (m, t) => { c.log.push(['toast', m, t]); return null; }, kayitTetik: null,
  });
  vm.runInContext([kes(JS, '  function hataCoz('), kes(JS, '  function kayitKaydet(')].join('\n'), c);
  c.gonder = async () => { c.kayitKaydet({ preventDefault() {} }); await new Promise((r) => setTimeout(r, 0)); };
  return c;
}

test('rrux10 VE-13: yarının tarihi istemcide reddedilir ("Tarih bugünden ileri olamaz."), istek ve bekleyen silme gitmez', async () => {
  for (const en of [false, true]) {
    const c = kayitOrtam({ tarih: '2026-12-28', en });
    await c.gonder();
    assert.deepEqual(c.hata, [['rr-k-tarih', en ? 'The date can’t be later than today.' : 'Tarih bugünden ileri olamaz.']]);
    assert.equal(c.cagrilar.length, 0, 'sunucuya istek 0'); assert.equal(c.onceSilSay, 0, 'doğrulamadan önce silme zinciri çalışmaz');
  }
  // bugün ve boş tarih geçer; boşsa gövdede tarih yok (sunucu bugünü yazar)
  const b = kayitOrtam({ tarih: '2026-12-27' }); await b.gonder();
  assert.deepEqual(b.hata, []); assert.equal(b.cagrilar[0][1].tarih, '2026-12-27');
  const bos = kayitOrtam({ tarih: '' }); await bos.gonder();
  assert.equal(bos.cagrilar.length, 1); assert.equal('tarih' in bos.cagrilar[0][1], false);
  // biçim hatası önce (M.kontrol), ileri tarih denetimi ondan sonra; bağlantı hatası hepsinden önce
  const bc = kayitOrtam({ tarih: '28.12.2026' }); await bc.gonder(); assert.deepEqual(bc.hata, [['rr-k-tarih', 'Bu alanı kontrol et.']]);
  const lk = kayitOrtam({ link: 'https://www.instagram.com/ornek/', tarih: '2030-01-01' }); await lk.gonder(); assert.equal(lk.hata[0][0], 'rr-k-link');
  // kayitAc max'ı her açılışta bugüne kurar
  assert.ok(kes(JS, '  function kayitAc(').includes("$('#rr-k-tarih').value='';$('#rr-k-tarih').max=bugun();"));
});

/* ---------- 2) VE-14 istemci ---------- */
test('rrux10 VE-14: 409 zaten (yer kayit | otomatik) ve "otomatik" kodu bağlantı alanında "Bu gönderi zaten ekli."; öteki 409’lar aynı', () => {
  for (const en of [false, true]) {
    const c = ortam({ en, ek: [M_SATIR(), 'var H=null;', 'function erkenMetin(){return "erken"}', kes(JS, '  function hataCoz(')] });
    const m = en ? 'This post is already added.' : 'Bu gönderi zaten ekli.';
    for (const j of [{ _s: 409, error: 'zaten', neden: 'zaten', yer: 'kayit' }, { _s: 409, error: 'zaten', neden: 'zaten', yer: 'otomatik' }, { _s: 409, error: 'otomatik' }])
      assert.deepEqual({ ...c.hataCoz(j) }, { m, alan: 'link' }, JSON.stringify(j));
    assert.deepEqual({ ...c.hataCoz({ _s: 409, error: 'calisiyor' }) }, { m: c.M.calisiyor });
    assert.deepEqual({ ...c.hataCoz({ _s: 409, error: 'baska' }) }, { m: c.M.genel, kod: 'baska' }, 'bilinmeyen 409 genel + kod');
  }
});

test('rrux10 VE-14: diyalogda alan hatası bağlantı kutusunda (odak orada), özet boş; eski sunucu 201 → eklenir', async () => {
  const c = kayitOrtam({ link: 'https://www.instagram.com/p/AYNI/', yanit: { _s: 409, ok: false, error: 'zaten', neden: 'zaten', yer: 'kayit' } });
  const odak = [], ozet = [];
  c.ALAN = { link: 'rr-k-link', metin: 'rr-k-metin', tarih: 'rr-k-tarih', kanal: 'rr-k-kanal-ig' };
  c.d = { getElementById: (id) => ({ id }) };
  c.ozetYaz = (k, m) => ozet.push(m);
  vm.runInContext(kes(JS, '  function dlgHata('), c);
  c.alanHata = (id, m) => { c.hata.push([id, m]); odak.push(id); };
  await c.gonder();
  assert.deepEqual(c.hata, [['rr-k-link', 'Bu gönderi zaten ekli.']]); assert.deepEqual(odak, ['rr-k-link']); assert.deepEqual(ozet, []);
  assert.ok(!c.log.includes('kapat'), 'diyalog açık kalır');
  // eski sunucu (rrux2 öncesi) aynı bağlantıyı 201 ile ekler: istemci bugünkü gibi ekler ve kapatır
  const e = kayitOrtam({ link: 'https://www.instagram.com/p/AYNI/' }); await e.gonder();
  assert.equal(e.r.kayitlar.length, 1); assert.deepEqual(e.hata, []);
});

/* ---------- 3) VE-12 köprü ---------- */
test('rrux10 VE-12 ilkCumle: ilk dolu satırın ilk cümlesi, ≤120 karakter, kelimede kesilir; metin yoksa boş', () => {
  const c = ortam({ ek: [kes(JS, 'function cumleAyir('), kes(JS, 'function ilkCumle(')] });
  assert.equal(c.ilkCumle('Yeni rehberimiz yayında! Şablon ve takvim var. Bağlantı profilde.'), 'Yeni rehberimiz yayında!');
  assert.equal(c.ilkCumle('Vaka çalışmamız: 6 ayda talep 2 katı. Nasıl?'), 'Vaka çalışmamız: 6 ayda talep 2 katı.');
  assert.equal(c.ilkCumle('\n\n  Başlık satırı ve emoji 🎉\nİkinci satır. Üçüncü.'), 'Başlık satırı ve emoji 🎉', 'satır sonu da cümle sonu');
  assert.equal(c.ilkCumle('Fiyat 2.5 kat arttı ve devam ediyor'), 'Fiyat 2.5 kat arttı ve devam ediyor', 'sayıdaki nokta cümle sonu değil');
  assert.equal(c.ilkCumle('Bekleyin bir dakika… Yeni ürün geliyor.'), 'Bekleyin bir dakika…');
  // inceleme: kısa ilk cümle (< 20) sonrakiyle birleşir; yalnız #etiket/@anma satırı atlanır
  assert.equal(c.ilkCumle('Dr. Ayşe Yılmaz ile söyleşi yayında. Dinle.'), 'Dr. Ayşe Yılmaz ile söyleşi yayında.');
  assert.equal(c.ilkCumle('vb. şeyler'), 'vb. şeyler');
  assert.equal(c.ilkCumle('Yeni!\nAsıl metin burada. İkinci cümle.'), 'Yeni! Asıl metin burada.');
  assert.equal(c.ilkCumle('Bekleyin… Yeni ürün geliyor.'), 'Bekleyin… Yeni ürün geliyor.');
  assert.equal(c.ilkCumle('#B2B #pazarlama @ajans\nAsıl metin burada uzunca. İkinci.'), 'Asıl metin burada uzunca.');
  assert.equal(c.ilkCumle('#B2B #pazarlama'), '#B2B #pazarlama', 'yalnız etiket varsa o');
  assert.equal(c.ilkCumle('  çok   boşluklu    metin  '), 'çok boşluklu metin');
  for (const x of ['', '   ', '\n\n', null, undefined]) assert.equal(c.ilkCumle(x), '');
  const uzun = 'Bu cümle bilerek çok uzun yazıldı ve hiçbir noktalama işareti içermiyor çünkü bazı Instagram açıklamaları tek nefeste yazılır ve devam eder gider';
  const k = c.ilkCumle(uzun);
  assert.ok(k.length <= 120, k.length); assert.ok(k.endsWith('…')); assert.ok(uzun.startsWith(k.slice(0, -1)));
  assert.ok(/\S…$/.test(k) && uzun[k.length - 1] === ' ', 'kelime ortasında kesilmez');
  const tek = 'a'.repeat(300); assert.equal(c.ilkCumle(tek), 'a'.repeat(119) + '…', 'boşluksuz metin 119 + …');
  const emo = 'x'.repeat(118) + '😀😀😀'; assert.ok(!/[\ud800-\udbff]…$/.test(c.ilkCumle(emo)), 'yarım vekil çift bırakmaz');
  // cumleAyir: kalan = başlıktan sonrası (satırlar korunur); kesilen başlığın devamı kalana geçer
  assert.deepEqual([...c.cumleAyir('Yeni rehberimiz yayında! Şablon ve takvim var.\nBağlantı profilde.')], ['Yeni rehberimiz yayında!', 'Şablon ve takvim var.\nBağlantı profilde.']);
  assert.deepEqual([...c.cumleAyir('Tek cümlelik gönderi metni.')], ['Tek cümlelik gönderi metni.', '']);
  assert.deepEqual([...c.cumleAyir('')], ['', '']);
  const [ub, uk] = c.cumleAyir(uzun + '. Son.'); assert.equal(ub.slice(0, -1) + ' ' + uk.split('\n')[0], uzun + '.', 'kesilen başlık + kalan = cümle');
});

function benzerOrtam(r, en = false) {
  const kayit = {};
  const c = ortam({ en, ek: [kes(JS, 'function cumleAyir('), "var KANAL_AD={blog:'Blog',instagram:'Instagram',linkedin:'LinkedIn'};", "var URET={gorsel:['/gorsel','/en/visual']};", 'var ORNEK=false;'] });
  Object.assign(c, { kayit, rakipBul: () => r, sessionStorage: { setItem: (k, v) => { kayit[k] = JSON.parse(v); } }, location: { assign: (u) => { kayit.git = u; } }, silGonder: () => ({ then: (f) => f() }) });
  vm.runInContext([kes(JS, '  function kayitBul('), kes(JS, '  function icerikBul('), kes(JS, '  function benzerGit(')].join('\n'), c);
  const dugme = (kid, tip) => ({ getAttribute: (a) => ({ 'data-id': '5', 'data-tip': tip, 'data-tur': 'gorsel', 'data-kid': kid })[a] });
  return { git: (kid, tip) => { c.benzerGit(dugme(kid, tip)); return kayit['smc-benzer'] && kayit['smc-benzer'].kaynak; } };
}

test('rrux10 VE-12: köprü başlığı (smc-benzer.kaynak.baslik) kayıtta ve LinkedIn içeriğinde metnin ilk cümlesi; metin kalanı, blog aynı', () => {
  const r = { id: 5, ad: 'Örnek Ajans', kayitlar: [
    { id: 21, kanal: 'instagram', link: 'https://www.instagram.com/p/X/', metin: 'Yeni rehberimiz yayında! Şablon ve takvim var.' },
    { id: 22, kanal: 'linkedin', link: 'https://www.linkedin.com/posts/x', metin: '' }],
  icerik: [{ id: 31, kanal: 'linkedin', link: 'https://www.linkedin.com/posts/y', baslik: 'Vaka çalışmamız yayında. Talep iki katına çıktı.' },
    { id: 32, kanal: 'blog', link: 'https://ornek.example/b', baslik: 'Blog başlığı' }] };
  const b = benzerOrtam(r);
  assert.deepEqual({ ...b.git('21', 'kayit') }, { firma: 'Örnek Ajans', kanal: 'instagram', baslik: 'Yeni rehberimiz yayında!', link: 'https://www.instagram.com/p/X/', metin: 'Şablon ve takvim var.' });
  assert.equal(b.git('22', 'kayit').baslik, 'Örnek Ajans · LinkedIn', 'metin yoksa eski başlık (düğme zaten devre dışı)');
  assert.deepEqual({ ...b.git('31', 'icerik') }, { firma: 'Örnek Ajans', kanal: 'linkedin', baslik: 'Vaka çalışmamız yayında.', link: 'https://www.linkedin.com/posts/y', metin: 'Talep iki katına çıktı.' });
  assert.deepEqual({ ...b.git('32', 'icerik') }, { firma: 'Örnek Ajans', kanal: 'blog', baslik: 'Blog başlığı', link: 'https://ornek.example/b', metin: '' });
  // KONU_MAX değişmez (üretici kabuğu)
  assert.match(oku('assets/studyo-kabuk.js'), /,KONU_MAX=300;/);
});

test('rrux10 VE-12 inceleme: üretici konusunda (studyo-kabuk benzerKonu) gönderinin ilk cümlesi bir kez geçer, kalan metin de gelir', () => {
  const KABUK = oku('assets/studyo-kabuk.js');
  const r = { id: 5, ad: 'Örnek Ajans', kayitlar: [{ id: 21, kanal: 'instagram', link: 'https://www.instagram.com/p/X/', metin: 'Yeni B2B rehberimiz yayında! Karar vericiler için şablon ve takvim var.' }],
    icerik: [{ id: 31, kanal: 'linkedin', link: 'https://www.linkedin.com/posts/y', baslik: 'Our new B2B guide is live! Templates and a calendar for decision makers.' }] };
  for (const en of [false, true]) {
    const k = { EN: en, KONU_MAX: 300, String, Math }; vm.createContext(k);
    vm.runInContext([kes(KABUK, 'function benzerTemiz('), kes(KABUK, 'function benzerKonu(')].join('\n'), k);
    const b = benzerOrtam(r, en);
    for (const [kid, tip, ilk, kalan] of [['21', 'kayit', 'Yeni B2B rehberimiz yayında!', 'Karar vericiler için şablon ve takvim var.'], ['31', 'icerik', 'Our new B2B guide is live!', 'Templates and a calendar for decision makers.']]) {
      const konu = k.benzerKonu({ kaynak: b.git(kid, tip) });
      assert.equal(konu.split(ilk).length - 1, 1, konu); assert.ok(konu.endsWith(ilk + ' — ' + kalan), konu);
    }
    const tek = benzerOrtam({ id: 5, ad: 'R', kayitlar: [{ id: 1, kanal: 'instagram', link: 'https://www.instagram.com/p/T/', metin: 'Tek cümlelik bir gönderi metni.' }] }, en);
    assert.ok(k.benzerKonu({ kaynak: tek.git('1', 'kayit') }).endsWith(': Tek cümlelik bir gönderi metni.'), 'tek cümlede ayraç yok');
  }
});

/* satirCiz: sahte öğe ağacı */
function oge(tag, cls, txt, ozn) {
  const o = { tag, cls: cls || '', txt: txt == null ? null : String(txt), a: { ...(ozn || {}) }, c: [],
    setAttribute(k, v) { this.a[k] = String(v); }, removeAttribute(k) { delete this.a[k]; }, getAttribute(k) { return k in this.a ? this.a[k] : null; }, appendChild(x) { this.c.push(x); return x; } };
  return o;
}
const hepsi = (o, f, l = []) => { if (f(o)) l.push(o); (o.c || []).forEach((x) => hepsi(x, f, l)); return l; };
function satirOrtam(en = false) {
  const c = ortam({ en, ek: ["var KANAL_AD={blog:'Blog',instagram:'Instagram',linkedin:'LinkedIn'};"] });
  Object.assign(c, { el: oge, dis: (cls, txt, href, ozn) => { const a = oge('a', cls, txt, ozn); a.href = href; return a; }, guvenli: (u) => u, tarihYaz: () => '', tarihEl: () => null, ekle: (u, ...l) => { l.forEach((x) => { if (x) u.appendChild(x); }); return u; }, siteKisa: (u) => u,
    begeniYaz: (b, on, ad) => { b.txt = on ? 'Beğenildi' : 'Beğen'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', b.txt + ': ' + ad); },
    /* rrux13: satır ailesi (↗ ikonu, beğeni işareti, Devamı haritası) + Diğer menüsü (Beğen, Sil) */
    ikon: (n) => oge('svg', 'ikon', null, { 'data-ikon': n }), devamMap: {}, d: { createTextNode: (t) => oge('#text', '', t) } });
  vm.runInContext([kes(JS, '  function satirAd('), kes(JS, '  function satirCiz('), kes(JS, '  function digerCiz(')].join('\n'), c);
  return c;
}

test('rrux10 VE-12: metinsiz elle kayıtta Benzerini oluştur aria-disabled + açıklama notu (aria-describedby); metinlide ve içerikte yok', () => {
  for (const en of [false, true]) {
    const c = satirOrtam(en), r = { id: 5, ad: 'Rakip' };
    const bos = c.satirCiz(r, { tip: 'kayit', kanal: 'instagram', tarih: '', yeni: false, x: { id: 22, link: 'https://www.instagram.com/p/A/', metin: '  \n ' } });
    const bz = hepsi(bos, (o) => o.a['data-rr'] === 'benzer')[0];
    assert.equal(bz.a['aria-disabled'], 'true'); assert.equal(bz.a['aria-expanded'], undefined, 'açılamayan düğme "daraltılmış" okunmaz');
    const not = hepsi(bos, (o) => o.a.id === bz.a['aria-describedby'])[0];
    assert.ok(not, 'açıklama notu describedby ile bağlı'); assert.equal(not.a.id, 'rr-r-5-k-22-bnot');
    assert.equal(not.txt, en ? 'Add the post text to create something similar.' : 'Benzerini oluşturmak için gönderi metnini ekle.');
    assert.equal(not.cls, 'ince rr-not'); assert.equal(bos.c.at(-1), not, 'not eylem satırının altında');
    assert.ok(hepsi(bos, (o) => o.a['data-rr'] === 'kayit-sil').length === 1 && hepsi(bos, (o) => o.a['data-rr'] === 'begen').length === 1, 'Beğen ve Sil etkin kalır');
    const dolu = c.satirCiz(r, { tip: 'kayit', kanal: 'instagram', tarih: '', yeni: false, x: { id: 21, link: 'https://www.instagram.com/p/B/', metin: 'Metin var.' } });
    const bz2 = hepsi(dolu, (o) => o.a['data-rr'] === 'benzer')[0];
    assert.equal(bz2.a['aria-disabled'], undefined); assert.equal(bz2.a['aria-describedby'], undefined); assert.equal(bz2.a['aria-expanded'], 'false');
    assert.equal(hepsi(dolu, (o) => /rr-not/.test(o.cls)).length, 0);
    const blog = c.satirCiz(r, { tip: 'icerik', kanal: 'blog', tarih: '', yeni: false, x: { id: 31, link: 'https://ornek.example/b', baslik: 'Başlık' } });
    assert.equal(hepsi(blog, (o) => o.a['data-rr'] === 'benzer')[0].a['aria-disabled'], undefined, 'otomatik içerik (yeni uç yok) etkilenmez');
  }
  // olay devri aria-disabled benzer düğmesini açmaz (Beğen dışında)
  assert.ok(JS.includes("if(b.disabled||(b.getAttribute('aria-disabled')==='true'&&rr!=='begen'))return;"));
  assert.ok(JS.indexOf("if(b.disabled||(b.getAttribute('aria-disabled')==='true'&&rr!=='begen'))return;") < JS.indexOf("else if(rr==='benzer')benzerAc(b);"));
});

/* ---------- 4) VE-18 #ornek ---------- */
test('rrux10 VE-18: #ornek canlıyla aynı — oto.li açık; şirket sayfalı rakipler li_oto; birinde li_son + LinkedIn içerik satırı', () => {
  for (const en of [false, true]) {
    const kokO = ORN.slice(ORN.indexOf('var IG_KOK='), ORN.indexOf('\n', ORN.indexOf('var IG_KOK=')));
    const c = ortam({ en, ek: [kokO.replace('var IG_KOK=', 'var IG_KOK_O='), satir('var IG_KOK='), kes(ORN, 'function ornekVeri('), kes(JS, 'function guvenli('), kes(JS, 'function igAdres('), kes(JS, 'function liAdres('),
      kes(JS, 'function liEtkin('), kes(JS, 'function liOtoOk('), kes(JS, 'function elleKanallar(')] });
    const o = c.ornekVeri();
    assert.deepEqual({ ...o.oto }, { li: true });
    const rl = o.takipler.flatMap((t) => t.rakipler);
    const okunan = rl.filter((r) => r.durum.li_oto === true && r.durum.li_son > 0 && !r.durum.li_hata);
    assert.equal(okunan.length, 1);
    const li = okunan[0].icerik.filter((x) => x.kanal === 'linkedin');
    assert.equal(li.length, 1); assert.ok(li[0].baslik.length > 40 && li[0].link.startsWith('https://www.linkedin.com/posts/'));
    assert.deepEqual([...c.elleKanallar(okunan[0])], [], 'LinkedIn otomatik okunuyor: elle eklenecek kanal yok');
    // canlı kuralı (radar.js li_oto = bayrak && şirket sayfası; otomatik = site/RSS || li_oto)
    for (const r of rl) {
      const sirket = /linkedin\.com\/company\//.test(r.li);
      assert.equal(r.durum.li_oto === true, sirket, r.ad + ' li_oto');
      assert.equal(r.otomatik, !!(r.web || r.feed) || sirket, r.ad + ' otomatik');
    }
    // takip rozeti satırlardaki yeni sayısıyla aynı (rakip: içerik yeni + son 7 gün kayıt)
    const t1 = o.takipler[0], n = Date.now();
    const yeni = t1.rakipler.reduce((s, r) => s + r.icerik.filter((x) => x.yeni).length + r.kayitlar.filter((x) => x.created_at >= n - 7 * 864e5).length, 0);
    assert.equal(t1.yeni7, yeni);
  }
});

/* ---------- 5) VE-20 EN tekil ---------- */
test('rrux10 VE-20: yönetici sayacı EN tekil "1 company tracked"; çoğul ve TR aynı', () => {
  const ifade = satir('    var yazi=l.sinirsiz?').trim().replace(/;if\(sayac\..*$/, '').replace(/^var yazi=/, '');
  const y = (en, u, l) => { const c = ortam({ en }); return vm.runInContext(`(function(u,l){var m=sayi(l.max,0);return ${ifade}})`, c)(u, l); };
  assert.equal(y(true, 1, { sinirsiz: true }), '1 company tracked · Unlimited · admin');
  assert.equal(y(true, 3, { sinirsiz: true }), '3 companies tracked · Unlimited · admin');
  assert.equal(y(true, 0, { sinirsiz: true }), '0 companies tracked · Unlimited · admin');
  assert.equal(y(false, 1, { sinirsiz: true }), '1 firma takipte · Sınırsız · yönetici');
  assert.equal(y(true, 1, { max: 5 }), '1 / 5 companies tracked', 'yönetici olmayan sayaç değişmedi');
});

/* ---------- 6) OZ-10 ad = site ---------- */
test('rrux10 OZ-10: ad site adresiyle aynıysa bağlantı "Siteye git" (aria-label adlı); değilse kısa adres', () => {
  const c = ortam({ ek: [kes(JS, 'function siteKisa('), kes(JS, 'function adSiteAyni(')] });
  for (const [ad, web, b] of [['rakip.com', 'https://rakip.com/', true], ['rakip.com', 'https://www.rakip.com', true], ['Rakip.COM', 'http://WWW.rakip.com/', true],
    ['www.rakip.com', 'https://rakip.com', true], ['Rakip A.Ş.', 'https://rakip.com', false], ['rakip.com', 'https://rakip.com/blog', false], ['', '', false], ['rakip.com', '', false]])
    assert.equal(c.adSiteAyni(ad, web), b, ad + ' | ' + web);
  const R = kes(JS, '  function rakipCiz(');
  assert.ok(R.includes("adSiteAyni(r.ad,r.web)?dis('rr-site',L('Siteye git','Open site'),su,{'aria-label':L('Siteye git: ','Open site: ')+ad}):dis('rr-site',siteKisa(r.web),su)"));
});

/* ---------- kapsam ---------- */
test('rrux10 kapsam: hak notu, plan metinleri aynı; ağ yalnız a.istek; HTML dizesi / stil yok; J ≤ 900; ?v f16 (TR + EN)', () => {
  for (const m of ["L('Üreticide yazdırınca hakkından düşer.','Your allowance is used only when you generate.')", "L('Pro ile 5 firmaya kadar.','Up to 5 companies on Pro.')",
    "L('Planındaki firma sınırına ulaştın.',\"You've reached your plan's company limit.\")", "L('Planını yükselt','Upgrade your plan')", "L('Planının kapsamı dışında; taranmaz.',\"Outside your plan; not scanned.\")",
    "L('Yönetici hesabı: firma sınırı yok.','Admin account: no company limit.')"]) assert.ok(JS.includes(m), m);
  const yeni = [kes(JS, 'function cumleAyir('), kes(JS, 'function ilkCumle('), kes(JS, 'function bugun('), kes(JS, 'function adSiteAyni('), kes(JS, '  function satirCiz('), kes(JS, '  function kayitKaydet(')].join('\n');
  assert.doesNotMatch(yeni, /fetch\(|innerHTML|insertAdjacentHTML|confirm\(|\.style\b|viral|kilitliMi|fiyat|iyzico/i);
  assert.ok(JS.split('\n').length <= 900);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/rakip-radar.js?v=f27" defer></script>'), d);
    assert.ok(!/rakip-radar\.js\?v=f(12|11|10|9|8)"/.test(h), d + ': eski sürüm yok');
  }
});

/* ---------- inceleme: Gönderi ekle diyaloğunda yazınca alan hatası kalkar (takip formuyla aynı dinleyici) ---------- */
test('rrux10 inceleme: alana yazınca o alanın hatası (aria-invalid + -hata metni) kalkar; takip formu ve Gönderi ekle aynı dinleyici', () => {
  assert.ok(JS.includes("fT.addEventListener('input',alanDuzeldi);"));
  assert.ok(JS.includes("if(fK){fK.addEventListener('submit',kayitKaydet);fK.addEventListener('input',alanDuzeldi);"));
  const hata = { textContent: 'Bu gönderi zaten ekli.' }, a = { 'aria-invalid': 'true' };
  const x = { id: 'rr-k-link', getAttribute: (k) => a[k] || null, removeAttribute: (k) => { delete a[k]; } };
  const c = ortam({ d: { getElementById: (id) => (id === 'rr-k-link-hata' ? hata : null) } });
  vm.runInContext(kes(JS, '  function alanDuzeldi('), c);
  c.alanDuzeldi({ target: x });
  assert.equal(a['aria-invalid'], undefined); assert.equal(hata.textContent, '');
  c.alanDuzeldi({ target: { id: 'y', getAttribute: () => null } }); // hatasız alan: dokunulmaz
});
