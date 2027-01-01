// node --test src/smc-radar-rrux6.test.mjs — Rakip Radarı rrux6 (YOL §rrux6): durum dili. İstemci; sunucu ve göç yok (rrux2 canlı).
// 1) Tek bekleme cümlesi (B8: OZ-8.2-8.3, VE-10, UX-7): hiç taranmamış takipte rozet + tek kart notu; rakip ve LinkedIn satırları ilk
//    taramayı tekrarlamaz; geçmişte kalan "sonraki" saat yazmaz ("sırada"); zaman satırı "Haftada bir taranır · …"; aç/kapa tek etiket.
// 2) Tek tarih biçimi (B11: OZ-13, VE-16): TR "27.12 18:36" / "26.12", EN "27 Dec, 18:36" / "26 Dec"; yıl yalnız bu yıl değilse;
//    <time datetime title>; "Yeniden tarama: {t}" ("sonra yeniden taranabilir" yok).
// 3) LinkedIn nedeni ve rozeti (B17: HI-9, VE-7, VE-6): http_NNN ve url tanınır; LinkedIn hatası rozete sayılır.
// 4) İçerik listesi (VE-8): kayıtta sunucunun "yeni"si; alan yoksa created_at kuralı.
// vm: gerçek kaynak gövdeleri, küçük sahte DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const JS = oku('assets/rakip-radar.js');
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
const satir = (bas) => { const i = JS.indexOf(bas); assert.ok(i >= 0, bas); return JS.slice(i, JS.indexOf(';\n', i) + 1); };

/* ---------- küçük sahte DOM ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.a = {}; this.children = []; this.parentNode = null; this._t = ''; this.hidden = false; this.open = false; }
  setAttribute(k, v) { this.a[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.a ? this.a[k] : null; }
  hasAttribute(k) { return k in this.a; }
  removeAttribute(k) { delete this.a[k]; }
  get className() { return this.a.class || ''; }
  set className(v) { this.a.class = v; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  appendChild(c) { if (c.parentNode && c.parentNode.removeChild) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  addEventListener() {}
}
const metin = (t) => ({ nodeType: 3, textContent: String(t), parentNode: null });
function eslesir(e, p) {
  const t = /^[a-z0-9]+/i.exec(p);
  if (t && e.tagName !== t[0].toUpperCase()) return false;
  for (const m of p.matchAll(/\.([\w-]+)/g)) if (!(' ' + e.className + ' ').includes(' ' + m[1] + ' ')) return false;
  for (const m of p.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) if (m[2] == null ? !(m[1] in e.a) : e.getAttribute(m[1]) !== m[2]) return false;
  return true;
}
function hepsi(k, s, l = []) { for (const c of k.children) { if (c instanceof El) { if (eslesir(c, s)) l.push(c); hepsi(c, s, l); } } return l; }
const ilk = (k, s) => hepsi(k, s)[0] || null;

/* ---------- ortam: dosyanın üst düzeyi (yardımcılar, tarih) + kart çizimi (takipCiz → rakipCiz → sosyalCiz → icerikCiz) gerçek ---------- */
const UST = JS.slice(JS.indexOf("'use strict';") + "'use strict';".length, JS.indexOf('window.smcRadarBasla=function(a){'));
const IC = ['baslikId', 'rBaslikId', 'otoR', 'rHata', 'hicTaranmadi', 'ilkNot', 'cip', 'durumCip', 'zamanMetin', 'taraUygun', 'taraNeden', 'ikonB', 'takipCiz',
  'rakipCiz', 'liNeden', 'sosyalSatirlar', 'sosyalCiz', 'ogeler', 'bulgular', 'bulguMetin', 'listeEl', 'sahneBaslik', 'sahneCiz', 'ckBaslat', 'sahneYenile', 'satirAd', 'satirCiz', 'digerCiz', 'begeniYaz', 'taraMesgul', 'erkenMetin'];
function ortam({ en = false, li = true } = {}) {
  const document = {
    documentElement: { getAttribute: (k) => (k === 'lang' ? (en ? 'en' : 'tr') : null) },
    createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createTextNode: metin, createDocumentFragment: () => new El('frag'),
  };
  const c = { document, window: {}, URL, Date, Math, JSON, String, Array, Object, isFinite, Promise, Error };
  vm.createContext(c);
  vm.runInContext(UST, c);
  vm.runInContext(['var durum={limits:{max:5,used:1,plan:"pro"},takipler:[],oto:{li:' + li + '}},taraniyor={},sonuclar={},silSor=null,acikMap={},eskiMap={},devamMap={},kanalMap={},secFirma="",kok={classList:{toggle:function(){}}},govde=document.createElement("div");',
    satir('  var LI_NEDEN='), satir('  var SAHNE_ILK='), ...IC.map((a) => kes(JS, '  function ' + a + '('))].join('\n'), c);
  return c;
}
const N = Date.now(), G = 864e5, H = 36e5;
const BU_YIL = new Date(N).getFullYear();
const RAK = (id, o = {}) => ({ id, takip_id: 1, ad: 'Rakip ' + id, web: 'https://r' + id + '.example', feed: '', ig: '', li: '', otomatik: true, yeni7: 0, icerik: [], kayitlar: [], ...o,
  durum: { son_tarama: N - 3 * G, sonraki: N + 4 * G, son_hata: '', kaynak: 'rss', tara_ne_zaman: 0, li_oto: false, li_son: 0, li_hata: '', li_bul: '', ...(o.durum || {}) } });
const TAK = (rakipler, o = {}) => ({ id: 1, firma: 'Mavi Kahve', sira: 1, kapsam_disi: false, yeni7: 0, rakipler, ...o });
/* tas2-radar: içerik satırları artık firma kartında değil, sayfanın başındaki sahnede (.tr-sahne) çizilir; kartta rakip, kanal durumu ve Gönderi ekle kalır.
   kartSahne = kart + gerçek sahne (sayfadaki gibi, en yeni gönderi büyük kartta); kartSatir = kart + aynı satırların tamamı tek listede (satır ailesi sınamaları) */
const kartSahne = (c, t) => { c.durum.takipler = [t]; const d = new El('div'); d.appendChild(c.takipCiz(t)); d.appendChild(c.sahneCiz()); return d; };
const kartSatir = (c, t) => { const d = new El('div'); d.appendChild(c.takipCiz(t)); t.rakipler.forEach((r) => d.appendChild(c.listeEl(c.ogeler(r).map((o) => ({ r, o }))))); return d; };
const LIC = (s) => 'https://www.linkedin.com/company/' + s + '/';
const BEKLE = /İlk tarama|ilk tarama|bekliyor|Henüz taranmadı|bir saat içinde|First scan|first scan|Waiting for first|Not scanned yet|within an hour|First LinkedIn/;
/* bekleme anlatan öğeler: metni eşleşen ve eşleşen alt öğesi olmayan öğeler (S8 ölçümüyle aynı sayım) */
/* rrux13 (OZ-11.2): kartta görünen tarih yalnız gün (tek biçim); saat <time title> içinde */
const gun = (c, x) => c.tarihEl(x).textContent;
/* rrux13 inceleme 2: bekleme notlarında gün bugün/yarınsa saat de görünür (tarihEl saat=true) */
const gunS = (c, x) => c.tarihEl(x, null, true).textContent;
const beklemeler = (k) => hepsi(k, 'p').concat(hepsi(k, 'span')).filter((e) => BEKLE.test(e.textContent) && !e.children.some((x) => x instanceof El && BEKLE.test(x.textContent)));

/* ---------- 1) tek tarih biçimi ---------- */
test('rrux6 B11: tek tarih yardımcısı — TR "27.12 18:36" / "26.12", EN "27 Dec, 18:36" / "26 Dec"; yıl yalnız bu yıl değilse; <time datetime title>', () => {
  const tr = ortam(), en = ortam({ en: true });
  const ms = new Date(BU_YIL, 11, 27, 18, 36).getTime(), eski = new Date(BU_YIL - 1, 0, 5, 9, 4).getTime();
  assert.equal(tr.tarihYaz(ms), '27.12 18:36');
  assert.equal(en.tarihYaz(ms), '27 Dec, 18:36');
  assert.equal(tr.tarihYaz(BU_YIL + '-12-26'), '26.12');
  assert.equal(en.tarihYaz(BU_YIL + '-12-26'), '26 Dec');
  assert.equal(tr.tarihYaz(BU_YIL + '-09-01'), '01.09');
  assert.equal(tr.tarihYaz(eski), '05.01.' + (BU_YIL - 1) + ' 09:04');
  assert.equal(en.tarihYaz(eski), '5 Jan ' + (BU_YIL - 1) + ', 09:04');
  assert.equal(tr.tarihYaz((BU_YIL - 1) + '-03-07'), '07.03.' + (BU_YIL - 1));
  assert.equal(en.tarihYaz((BU_YIL - 1) + '-03-07'), '7 Mar ' + (BU_YIL - 1));
  for (const x of [0, -5, NaN, '', null, undefined, '2026-02-30', '27.12.2026', '2026-1-2']) assert.equal(tr.tarihYaz(x), '', String(x));
  // <time>: datetime makine biçimi, title yıllı tam tarih; rrux13: görünen metin yalnız gün (kartta tek tarih biçimi), saat title'da
  const t = tr.tarihEl(ms, 'ince');
  assert.equal(t.tagName, 'TIME'); assert.equal(t.textContent, '27.12'); assert.equal(t.getAttribute('title'), '27.12.' + BU_YIL + ' 18:36');
  assert.equal(en.tarihEl(ms).textContent, '27 Dec'); assert.equal(tr.tarihEl(eski).textContent, '05.01.' + (BU_YIL - 1));
  assert.equal(t.getAttribute('datetime'), new Date(ms).toISOString()); assert.equal(t.className, 'ince');
  const g = en.tarihEl(BU_YIL + '-12-26');
  assert.equal(g.textContent, '26 Dec'); assert.equal(g.getAttribute('title'), '26 Dec ' + BU_YIL); assert.equal(g.getAttribute('datetime'), BU_YIL + '-12-26');
  assert.equal(tr.tarihEl(''), null);
  // eski iki yardımcı yok; tarayıcı yerel biçimi (toLocale…) kullanılmaz
  assert.ok(!/\bsaatYaz\(|\bgunYaz\(|toLocaleString\(|toLocaleDateString\(/.test(JS));
});

test('rrux6 B11: "Yeniden tarama: {t}" — "sonra yeniden taranabilir" dizesi yok (TR ek sorunu kalkar); not ve erken yanıtı aynı biçimde', () => {
  assert.ok(!/sonra yeniden taranabilir|scanned again after/.test(JS));
  for (const en of [false, true]) {
    const c = ortam({ en }), z = N + 18 * H, t = c.tarihYaz(z);
    assert.equal(c.erkenMetin(z), (en ? 'Can scan again: ' : 'Yeniden tarama: ') + t);
    assert.equal(c.erkenMetin(0), c.M.calisiyor);
    const k = c.takipCiz(TAK([RAK(1, { durum: { son_tarama: N - 2 * H, tara_ne_zaman: z } })]));
    const not = ilk(k, 'p.rr-not');
    /* rrux13 (OZ-11.2): sonraki tarama yalnız devre dışı Şimdi tara'nın notunda (kart başında değil) */
    assert.equal(not.textContent, (en ? 'Can scan again: ' : 'Yeniden tarama: ') + gunS(c, z) + (en ? ' · Next scan ' : ' · Sonraki tarama ') + gunS(c, N + 4 * G));
    const tm = ilk(not, 'time'); assert.ok(tm && tm.getAttribute('title'), 'not içinde <time title>');
    assert.equal(ilk(k, 'button[data-rr="tara"]').getAttribute('aria-describedby'), not.id);
  }
});

test('rrux6 B11: aynı kartta tek tarih biçimi (zaman satırı, kaynak, LinkedIn, içerik satırı); hepsi <time title>', () => {
  for (const en of [false, true]) {
    const c = ortam({ en }); c.acikMap[1] = true; // rrux12: yeni ya da hata yoksa kart kapalı gelir, içi açılınca çizilir — burada açık
    const r = RAK(1, { li: LIC('a'), ig: '@a', durum: { son_tarama: N - 2 * H, sonraki: N + 6 * G, li_oto: true, li_son: N - 2 * H },
      icerik: [{ id: 5, kanal: 'blog', baslik: 'Yazı', link: 'https://r1.example/y', tarih: BU_YIL + '-01-02', ilk_gorulme: N - 9 * G, yeni: false }],
      kayitlar: [{ id: 6, kanal: 'instagram', link: 'https://www.instagram.com/p/A/', metin: 'Metin.', tarih: BU_YIL + '-01-03', created_at: N - 9 * G, yeni: false }] });
    const k = kartSatir(c, TAK([r]));
    const times = hepsi(k, 'time');
    assert.ok(times.length >= 5, 'zaman satırı (rrux13: yalnız son tarama), kaynak, LinkedIn, iki içerik satırı: ' + times.length);
    for (const t of times) {
      assert.ok(t.getAttribute('datetime') && t.getAttribute('title'), 'datetime + title');
      // yıl yalnız bu yıl değilse (ör. haftaya düşen sonraki tarama yılbaşından sonraysa)
      assert.match(t.textContent, en ? /^\d{1,2} [A-Z][a-z]{2}( \d{4})?$/ : /^\d{2}\.\d{2}(\.\d{4})?$/, 'rrux13: tek biçim (yalnız gün): ' + t.textContent);
      assert.equal(/\d{4}/.test(t.textContent), /\d{4}/.exec(t.getAttribute('title'))[0] !== String(BU_YIL), 'yıl yalnız başka yılda: ' + t.textContent);
    }
    assert.ok(!/\d\/\d/.test(k.textContent), 'eğik çizgili tarih yok');
    // .rr-kaynak esnek kutu: metin + <time> tek öğede (ayrı esnek öğe olup araya boşluk girmesin)
    const kp = ilk(k, 'p.rr-kaynak');
    assert.equal(kp.children.length, 1); assert.equal(kp.children[0].tagName, 'SPAN'); assert.equal(hepsi(kp.children[0], 'time').length, 1);
  }
});

/* ---------- 2) tek bekleme cümlesi ---------- */
test('rrux6 B8 (S8): yeni takipte (6 rakip, ikisi LinkedIn) bekleme anlatan öğe 2 — rozet + kart notu; süre sözü yok', () => {
  for (const en of [false, true]) {
    const c = ortam({ en });
    const rl = [1, 2, 3, 4, 5, 6].map((i) => RAK(i, i < 3 ? { li: LIC('r' + i), durum: { son_tarama: 0, sonraki: 0, kaynak: '', li_oto: true } } : { durum: { son_tarama: 0, sonraki: 0, kaynak: '' } }));
    const k = c.takipCiz(TAK(rl));
    const b = beklemeler(k).map((e) => e.textContent).sort();
    assert.deepEqual(b, (en ? ['Waiting for first scan', 'The first scan is queued. If you’d rather not wait, use “Scan now”.']
      : ['İlk tarama bekliyor', 'İlk tarama sırada. Beklemek istemezsen “Şimdi tara”.']).sort(), JSON.stringify(b));
    assert.ok(!/bir saat|within an hour|civarında|around/.test(k.textContent), 'süre sözü yok');
    // zaman satırı yalnız rakip sayısı (rrux13: tek satır; sıklık sayfa altı notunda); kart notu Şimdi tara'yı açıklar (düğme etkin)
    assert.equal(hepsi(k, 'p.rr-takip__meta').length, 1);
    assert.equal(hepsi(k, 'p.rr-takip__meta')[0].textContent, en ? '6 competitors' : '6 rakip');
    const tb = ilk(k, 'button[data-rr="tara"]'), not = ilk(k, 'p.rr-not');
    assert.equal(tb.getAttribute('aria-disabled'), null); assert.equal(tb.getAttribute('aria-describedby'), not.id);
    assert.equal(hepsi(k, 'p.rr-kaynak').length, 0, 'rakip satırında "İlk tarama bir saat içinde" yok');
  }
});

test('rrux6 B8: tarama sürerken kart notu yok, zaman satırı "· Henüz taranmadı"; ilk tarama bitince not yerine olağan zaman', () => {
  const c = ortam();
  const t = TAK([RAK(1, { durum: { son_tarama: 0, sonraki: 0, kaynak: '' } })]);
  c.taraniyor[1] = { i: 1, n: 1 };
  let k = c.takipCiz(t);
  assert.equal(hepsi(k, 'p.rr-not').length, 0);
  assert.equal(hepsi(k, 'p.rr-takip__meta')[0].textContent, '1 rakip · Henüz taranmadı');
  delete c.taraniyor[1];
  Object.assign(t.rakipler[0].durum, { son_tarama: N - 60e3, sonraki: N + 7 * G, kaynak: 'rss' });
  k = c.takipCiz(t);
  assert.equal(beklemeler(k).length, 0);
  assert.equal(hepsi(k, 'p.rr-takip__meta')[0].textContent, '1 rakip · Son tarama ' + gun(c, N - 60e3), 'rrux13: sonraki tarama kart başında değil');
  // plan dışı ve elle takipte kart notu yok
  assert.equal(hepsi(c.takipCiz(TAK([RAK(1, { durum: { son_tarama: 0 } })], { kapsam_disi: true })), 'p.rr-not').filter((p) => BEKLE.test(p.textContent)).length, 0);
  assert.equal(c.ilkNot(TAK([RAK(1, { otomatik: false, web: '', ig: '@a', durum: { son_tarama: 0 } })])), false);
});

test('rrux6 B8 (VE-10): geçmişte kalan "sonraki" saat yazmaz — "Sonraki tarama sırada" / "Next scan queued"', () => {
  for (const en of [false, true]) {
    const c = ortam({ en }), son = N - 8 * G;
    /* rrux13 (OZ-11.2): sonraki tarama yalnız devre dışı Şimdi tara'nın notunda (aria-describedby) */
    const tz = N + 5 * H, d = { son_tarama: son, tara_ne_zaman: tz };
    const z = c.takipCiz(TAK([RAK(1, { durum: { ...d, sonraki: N - 3 * H } }), RAK(2, { durum: { ...d, sonraki: N - 2 * H } })]));
    const m = hepsi(z, 'p.rr-takip__meta')[0].textContent, not = ilk(z, 'p.rr-not');
    assert.equal(m, en ? '2 competitors · Last scan ' + gun(c, son) : '2 rakip · Son tarama ' + gun(c, son));
    assert.equal(not.textContent, en ? 'Can scan again: ' + gunS(c, tz) + ' · Next scan queued' : 'Yeniden tarama: ' + gunS(c, tz) + ' · Sonraki tarama sırada');
    assert.equal(ilk(z, 'button[data-rr="tara"]').getAttribute('aria-describedby'), not.id);
    assert.equal(hepsi(not, 'time').length, 1, 'geçmiş sonraki tarih yazmaz; yalnız yeniden tarama <time>');
    assert.equal(hepsi(hepsi(z, 'p.rr-takip__meta')[0], 'time').length, 1, 'yalnız son tarama <time>');
  }
});

test('rrux6 B8: LinkedIn ilk tarama satırı yalnız takip taranmışken (yeni eklenen rakip); hiç taranmamışta satır ve kutu yok', () => {
  const c = ortam(); c.acikMap[1] = true; // rrux12: yeni ya da hata yoksa kart kapalı gelir, içi açılınca çizilir — burada açık
  const r = RAK(2, { web: '', li: LIC('b'), durum: { son_tarama: 0, sonraki: 0, kaynak: '', li_oto: true } });
  const yeni = c.takipCiz(TAK([r]));
  assert.equal(hepsi(yeni, 'div.rr-sosyal').length, 0, 'okunacak LinkedIn, ilk taramada açıklama kutusu yok');
  assert.equal(hepsi(yeni, 'button[data-rr="kayit-ekle"]').length, 1, 'Gönderi ekle yedek yol olarak kalır (RR1)');
  assert.deepEqual([...c.sosyalSatirlar(r, true)], []);
  assert.deepEqual([...c.sosyalSatirlar(r, false)], ['LinkedIn: ilk tarama bir saat içinde.']);
  const r2 = RAK(2, { web: '', li: LIC('b'), durum: { son_tarama: 0, sonraki: N + 2 * H, kaynak: '', li_oto: true } });
  const p = c.sosyalSatirlar(r2, false)[0];
  assert.deepEqual([p[0], p[2]], ['LinkedIn: ilk tarama ', ' civarında.']); assert.equal(p[1].z, N + 2 * H); assert.equal(p[1].saat, true);
  // öteki rakibi taranmış takipte LinkedIn satırı görünür
  const t = TAK([RAK(1), r2]);
  const k = c.takipCiz(t);
  assert.equal(c.hicTaranmadi(t), false);
  assert.ok(hepsi(k, 'div.rr-sosyal__metin').some((m) => m.textContent === 'LinkedIn: ilk tarama ' + gunS(c, N + 2 * H) + ' civarında.'));
  // Instagram satırı ilk taramada da kalır (elle eklenecek kanal)
  assert.deepEqual([...c.sosyalSatirlar(RAK(3, { ig: '@x', durum: { son_tarama: 0 } }), true)], ['Instagram gönderileri otomatik okunamıyor — gördüğün gönderiyi ekle.']);
});

test('rrux6 UX-7: aç/kapa tek etiket "Rakipler (n)" / "Competitors (n)" (tas2-radar: içerik sahnede, kartta yalnız rakip var); göster/gizle ikonla', () => {
  for (const en of [false, true]) {
    const c = ortam({ en });
    const k = c.takipCiz(TAK([RAK(1), RAK(2), RAK(3)]));
    const sm = ilk(k, 'summary');
    assert.equal(sm.textContent, en ? 'Competitors (3)' : 'Rakipler (3)');
    assert.equal(hepsi(sm, 'span').length, 1); assert.equal(hepsi(sm, 'svg').length, 1, 'ikon');
  }
  assert.ok(!/Son taramayı göster|Son taramayı gizle|Show latest scan|Hide latest scan|'ac-g'|'ac-k'/.test(JS));
});

/* ---------- 3) LinkedIn nedeni ve rozeti ---------- */
test('rrux6 B17 (HI-9, VE-7): LinkedIn nedeni http_NNN ve url kodlarını tanır; bilinmeyen kod metne sızmaz', () => {
  const c = ortam(), e = ortam({ en: true });
  const kisit = 'LinkedIn erişimi kısıtladı';
  assert.equal(c.liNeden('http_999'), kisit); assert.equal(c.liNeden('http_429'), kisit); assert.equal(c.liNeden('engel'), kisit); assert.equal(c.liNeden('oran'), kisit);
  assert.equal(c.liNeden('http_404'), 'sayfa bulunamadı; adresi kontrol et');
  assert.equal(c.liNeden('http_503'), 'LinkedIn 503 hatası döndü');
  assert.equal(c.liNeden('url'), 'adres bir şirket sayfası değil');
  for (const k of ['', 'xyz', 'http_5000', 'constructor', 'toString', '__proto__']) assert.equal(c.liNeden(k), '', k);
  assert.equal(e.liNeden('http_999'), 'LinkedIn limited access'); assert.equal(e.liNeden('http_404'), 'page not found; check the address');
  assert.equal(e.liNeden('http_502'), 'LinkedIn returned error 502'); assert.equal(e.liNeden('url'), 'the address isn’t a company page');
  // S7: kart satırında neden parantezi dolu
  const s = (x, k) => [...x.sosyalSatirlar(RAK(1, { web: '', li: LIC('a'), durum: { li_oto: true, li_son: N - H, li_hata: k } }), false)];
  assert.deepEqual(s(c, 'http_999'), ['LinkedIn gönderileri otomatik okunamadı (LinkedIn erişimi kısıtladı) — gördüğün gönderiyi elle ekle.']);
  assert.deepEqual(s(c, 'http_404'), ['LinkedIn gönderileri otomatik okunamadı (sayfa bulunamadı; adresi kontrol et) — gördüğün gönderiyi elle ekle.']);
  assert.deepEqual(s(e, 'url'), ['LinkedIn posts couldn’t be read automatically (the address isn’t a company page) — add the ones you see.']);
  const LN = kes(JS, '  function liNeden(') + satir('  var LI_NEDEN=');
  assert.ok(!/\\'/.test(LN) && !/"[^"\n]*'[^"\n]*"/.test(LN), 'düz kesme işareti yok');
});

test('rrux6 B17 (VE-6, S7): LinkedIn hatası rozete sayılır — hepsi "Tamamlanamadı", bir kısmı "Kısmen okundu"; otomatik okunmayan LinkedIn sayılmaz', () => {
  const c = ortam();
  const liH = (id, k) => RAK(id, { web: '', li: LIC('r' + id), durum: { son_tarama: N - 2 * H, kaynak: '', li_oto: true, li_son: N - 2 * H, li_hata: k } });
  const rozet = (t) => c.durumCip(t).textContent;
  assert.equal(rozet(TAK([liH(1, 'http_999'), liH(2, 'http_404')])), 'Tamamlanamadı');
  assert.equal(c.durumCip(TAK([liH(1, 'http_999'), liH(2, 'http_404')])).className, 'rozet rozet-hata');
  assert.equal(rozet(TAK([liH(1, 'http_999'), liH(2, '')])), 'Kısmen okundu');
  assert.equal(rozet(TAK([RAK(1, { li: LIC('a'), durum: { li_oto: true, li_hata: 'engel' } }), RAK(2)])), 'Kısmen okundu', 'blog okundu, LinkedIn okunamadı');
  assert.equal(rozet(TAK([RAK(1, { durum: { li_oto: false, li_hata: 'engel' } }), RAK(2)])), 'Tarandı', 'bayrak kapalı / otomatik değil: eski hata sayılmaz');
  assert.equal(rozet(TAK([RAK(1, { durum: { son_hata: 'bos' } }), RAK(2)])), 'Kısmen okundu', 'kaynak hatası eskisi gibi');
  assert.equal(ortam({ en: true }).durumCip(TAK([liH(1, 'url')])).textContent, "Couldn't complete");
  // inceleme 1: rakip başına kaynak — blog okundu + LinkedIn okunamadı (tek rakip) "Kısmen okundu"; "istek" (sonraki turda yeniden) hata değil
  const webLi = (id, k, o = {}) => RAK(id, { li: LIC('w' + id), durum: { son_tarama: N - 2 * H, kaynak: 'rss', li_oto: true, li_son: N - 2 * H, li_hata: k, ...o } });
  assert.equal(rozet(TAK([webLi(1, 'bos')])), 'Kısmen okundu', 'webli: blog okundu, LinkedIn boş');
  assert.equal(rozet(TAK([webLi(1, 'http_999'), webLi(2, 'engel')])), 'Kısmen okundu', 'iki rakipte de blog okundu');
  assert.equal(rozet(TAK([webLi(1, 'istek'), RAK(2)])), 'Tarandı', 'istek hata sayılmaz');
  assert.equal(rozet(TAK([liH(1, 'istek')])), 'Tarandı');
  assert.equal(rozet(TAK([webLi(1, 'http_404', { son_hata: 'bos' })])), 'Tamamlanamadı', 'web ve LinkedIn ikisi de okunamadı');
  assert.equal(rozet(TAK([webLi(1, '', { son_hata: 'bos' })])), 'Kısmen okundu', 'web okunamadı, LinkedIn okundu');
  assert.equal(rozet(TAK([RAK(1, { durum: { son_hata: 'bos' } })])), 'Tamamlanamadı', 'yalnız web kaynağı, okunamadı');
  assert.equal(ilk(c.takipCiz(TAK([webLi(1, 'istek')])), 'details.rr-son').open, false, 'istek kendi başına listeyi açmaz');
  // hata varken "Rakipler ve içerikler" açık gelir (nedeni görünür)
  assert.equal(ilk(c.takipCiz(TAK([liH(1, 'http_404')])), 'details.rr-son').open, true);
});

/* ---------- 4) içerik listesi ---------- */
test('rrux6 VE-8 (S6): kayıtta sunucunun "yeni"si — 01.09 tarihli bugün eklenen gönderi "Yeni" değil; alan yoksa created_at kuralı', () => {
  const c = ortam();
  const ky = (id, o) => ({ id, kanal: 'instagram', link: 'https://www.instagram.com/p/K' + id + '/', metin: 'm', tarih: BU_YIL + '-09-01', created_at: N - 5 * 60e3, ...o });
  const y = (k) => c.ogeler({ icerik: [], kayitlar: [k] })[0].yeni;
  assert.equal(y(ky(1, { yeni: false })), false, 'eski tarihli, bugün eklenen');
  assert.equal(y(ky(2, { yeni: true, created_at: N - 30 * G })), true, 'sunucu yeni diyorsa eklenme anı önemsiz');
  assert.equal(y(ky(3, {})), true, 'eski sunucu (alan yok): created_at son 7 gün');
  assert.equal(y(ky(4, { created_at: N - 8 * G })), false);
  assert.equal(y(ky(5, { yeni: 'true' })), true, 'boolean olmayan alan yok sayılır (created_at kuralı)');
  // S6: satırda "Yeni" yok, rozet sayısı (sunucu yeni7 = 0) satırlarla aynı
  c.acikMap[1] = true; // rrux12: yeni ya da hata yoksa kart kapalı gelir, içi açılınca çizilir — burada açık
  const k = kartSatir(c, TAK([RAK(1, { ig: '@a', kayitlar: [ky(1, { yeni: false })] })], { yeni7: 0 }));
  assert.equal(hepsi(k, 'li.rr-satir--yeni').length, 0);
  assert.ok(!hepsi(k, 'span.rozet').some((s) => /^Yeni/.test(s.textContent)));
  const sat = ilk(k, 'li.rr-satir');
  const bg = ilk(sat, 'span.rr-begeni'); assert.equal(bg.hidden, true, 'beğenilmemiş: işaret gizli');
  assert.equal(ilk(sat, 'p.rr-satir__meta').textContent.replace(bg.textContent, ''), 'Rakip 1 · Instagram · 01.09', 'rrux13: meta "Kanal · gün" (Yeni yok); tas2-radar: başında rakip adı (sahne bütün rakipleri karıştırır)');
  const k2 = kartSatir(c, TAK([RAK(1, { ig: '@a', kayitlar: [ky(1, { yeni: true })] })], { yeni7: 1 }));
  assert.equal(hepsi(k2, 'li.rr-satir--yeni').length, 1);
  assert.ok(hepsi(k2, 'span.rozet').some((s) => s.textContent === 'Yeni: 1'));
});

test('rrux6 kapsam dışı: içerik slice(0,50) değişmedi (kanal başına sayfalama ayrı faz); Gönderi ekle yedek yol yerinde', () => {
  const O = kes(JS, '  function ogeler(');
  assert.ok(O.includes('dz(r.icerik).slice(0,50)') && O.includes('dz(r.kayitlar).slice(0,50)'));
  assert.ok(kes(JS, '  function sosyalCiz(').includes("'data-rr':'kayit-ekle'"));
});

test('rrux6 ?v: rakip-radar.js + rakip-radar.css güncel (TR + EN); eski f19 / f18 / f17 ve css f9 yok', () => {
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/rakip-radar.js?v=f28" defer></script>'), d);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/rakip-radar.css?v=f16">'), d);
    assert.ok(!h.includes('rakip-radar.js?v=f20"') && !h.includes('rakip-radar.css?v=f10"') && !h.includes('rakip-radar.js?v=f19"') && !h.includes('rakip-radar.js?v=f18"') && !h.includes('rakip-radar.js?v=f17"') && !h.includes('rakip-radar.css?v=f9"'), d + ': eski sürüm yok');
  }
});
