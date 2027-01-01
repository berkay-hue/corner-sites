// node --test src/smc-radar-rrux4.test.mjs — Rakip Radarı rrux4 (YOL §rrux4): Şimdi tara doğruluğu. Ağ yok (sahte a.istek, elle çözülen yanıtlar).
// 1) Süre (B3: HI-1, VE-5): /run isteği 4. argümanla {sure:25000} gider (rrux1); ağ hatasıyla biten zincir tek sessiz GET + "Tarama sunucuda
//    sürmüş olabilir; liste yenilendi." Düğme yenileme bitene dek meşgul. Yenileme de başarısızsa liste yerinde kalır (inceleme #1).
// 2) İlerleme (B4: HI-7, UX-21): rozet "Taranıyor (2/3)", her rakipte ilerler; rozet canlı bölge değil, duyuru yalnız başta (mesgul) ve sonda (bildirim).
// 3) Sayılar (B6: VE-4, VE-9, VE-15): yeni = bulunan toplamı (yoksa içerik kimlik farkı); m = 0 → "Yeni içerik yok."; ilk tarama "bulundu";
//    yeni7 = toplam (0 olabilir, "|| eski" yok); atlanan rakipler (bekleme / erken / calisiyor / kaynak_yok) anılır.
// 4) Eşzamanlılık ve odak (YENİ-1): tarama sürerken yeniden çizimde düğme meşgul (aria-busy + aria-disabled + "Taranıyor…" adı); ikinci zincir
//    başlamaz; bitişte yalnız bu kart yeniden çizilir, odak yalnız eski düğme / kart içi / body ise karta taşınır; kart içindeki odak aynı öğeye döner.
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
const bekle = () => new Promise((r) => setTimeout(r, 0));
const bekleN = async (n = 6) => { for (let i = 0; i < n; i++) await bekle(); };

/* ---------- küçük sahte DOM: sınıf, öznitelik, id; seçici = bileşik (.a[b="c"]#d etiket) ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.a = {}; this.children = []; this.parentNode = null; this._t = ''; this.hidden = false; this.isConnected = true; }
  setAttribute(k, v) { this.a[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.a ? this.a[k] : null; }
  hasAttribute(k) { return k in this.a; }
  removeAttribute(k) { delete this.a[k]; }
  get className() { return this.a.class || ''; }
  set className(v) { this.a.class = v; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = this.children.indexOf(ref); this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  replaceChild(y, e) { const i = this.children.indexOf(e); if (y.parentNode) y.parentNode.removeChild(y); y.parentNode = this; this.children[i] = y; e.parentNode = null; return e; }
  get firstChild() { return this.children[0] || null; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  closest(s) { for (let n = this; n && n instanceof El; n = n.parentNode) if (eslesir(n, s)) return n; return null; }
  addEventListener() {}
  focus() { this.belge.aktif = this; }
}
function eslesir(e, s) {
  return s.split(',').some((p) => {
    p = p.trim(); const t = /^[a-z0-9]+/i.exec(p);
    if (t && e.tagName !== t[0].toUpperCase()) return false;
    for (const m of p.matchAll(/\.([\w-]+)/g)) if (!(' ' + e.className + ' ').includes(' ' + m[1] + ' ')) return false;
    for (const m of p.matchAll(/#([\w-]+)/g)) if (e.id !== m[1]) return false;
    for (const m of p.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) if (m[2] == null ? !(m[1] in e.a) : e.getAttribute(m[1]) !== m[2]) return false;
    return true;
  });
}
function hepsi(k, s, l = []) { for (const c of k.children) { if (c instanceof El) { if (eslesir(c, s)) l.push(c); hepsi(c, s, l); } } return l; }

/* ---------- ortam: tara + takipCiz + kartYenile gerçek; liste çizimi (ciz) sade ---------- */
const F = (...adlar) => adlar.map((a) => kes(JS, '  function ' + a + '(')).join('\n');
const UST = ['function L(', 'function str(', 'function sayi(', 'function kes(', 'function dz(', 'function idK(', 'function el(', 'function ekle(', 'function rNorm(', 'function ikon(', 'function tembel('];
const M_SATIR = () => 'var M={' + kes(JS, 'var M={').slice('var M={'.length);
/* rrux6: tek tarih yardımcısı + parça yazıcı (tarihEl, parcaEkle; <time>) kaynaktan */
const TARIH = () => JS.slice(JS.indexOf('var YER=EN?'), JS.indexOf('\n', JS.indexOf('function parcaEkle(')));
function ortam({ takipler, en = false } = {}) {
  const belge = { aktif: null };
  El.prototype.belge = belge;
  const govde = new El('div'), body = new El('body'), arama = new El('input'), not = new El('div');
  body.appendChild(govde); body.appendChild(arama); arama.id = 'rr-ara';
  const d = {
    createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createDocumentFragment: () => new El('frag'), body,
    createTextNode: (t) => ({ textContent: String(t), parentNode: null }),
    get activeElement() { return belge.aktif || body; },
  };
  const c = {
    EN: en, d, govde, body, arama, not, JSON, Array, Object, isFinite, Promise, Math, Date, encodeURIComponent, String,
    durum: { limits: { max: 5, used: 1, plan: 'pro' }, takipler: takipler.map((t) => t), oto: { li: false } },
    window: {}, silSorEsc: null, taraniyor: {}, acikMap: {}, silSor: null, bekleyen: null, acik: null, ORNEK: false, H: null, DIL: en ? 'en' : 'tr', YER: 'tr-TR',
    istekler: [], bildirim: [], duyuru: [], genel: [], yukleSay: 0, getSay: 0, cizSay: 0, odaklar: [], benzerKapandi: 0,
    yukleYanit: true, yukleOnce: null, getYanit: () => ({ _s: 200, ok: true }),
    /* rrux5: Şimdi tara sonucu kart içi bölgede (sonucYaz; smc-radar-rrux5'te ayrıca sınanır): burada tek satıra indirilip bildirim listesine yazılır */
    sonuclar: {}, sonucBekle: () => {}, sonucSil: () => {}, elleSatir: () => null,
    sonucYaz: (t, v) => { c.bildirim.push([[v.m, ...(v.git || []).map((g) => g.m), v.ek].filter(Boolean).join(' '), v.tur]); },
    toastVer: (m, t) => { c.bildirim.push([m, t || '']); return null; },
    listeUygula: (j) => { if (j.takipler) c.durum.takipler = j.takipler; c.ciz(); },
    SVG: 'svg', IKON: { duzenle: ['M'], sil: ['M'], ok: ['M'], arti: ['M'], kapat: ['M'] }, PLANLAR: '/fiyatlar',
    esc: (x) => String(x), zamanMetin: () => 'Haftalık', rakipCiz: (t, r) => { const w = new El('div'); w.setAttribute('data-rakip', String(r.id)); return w; },
    benzerKapat: () => { c.benzerKapandi++; }, araUygula: () => {}, araGor: () => {}, sahneYenile: () => { c.sahneYenilendi = (c.sahneYenilendi || 0) + 1; }, planGuncelle: () => {}, ustGuncelle: () => {},
    $: (s, k) => hepsi(k || body, s)[0] || (s === '#not' ? not : null), $$: (s, k) => hepsi(k || body, s),
    odak: (l) => { for (const x of l) { const e = typeof x === 'string' ? hepsi(body, x)[0] : x; if (e && e.isConnected !== false) { e.focus(); c.odaklar.push(e); return e; } } return null; },
    a: {
      istek(u, m, g, s) {
        if (m === 'GET') { c.getSay++; c.istekler.push({ u: 'GET ' + u, n: arguments.length }); return new Promise((r) => setTimeout(() => { if (c.yukleOnce) c.yukleOnce(); r(c.getYanit()); }, 0)); }
        return new Promise((coz) => { c.istekler.push({ u, m, g, s, n: arguments.length, coz }); });
      },
      bildir(m, t) { c.bildirim.push([m, t || '']); },
      genelHata(j) { c.genel.push(j); },
      mesgul(b, m) { b.setAttribute('aria-busy', 'true'); b.setAttribute('aria-disabled', 'true'); c.duyuru.push(m); return () => { b.removeAttribute('aria-busy'); b.removeAttribute('aria-disabled'); c.duyuru.push(''); }; },
      bosMu: (b) => b.getAttribute('aria-busy') === 'true' || b.getAttribute('aria-disabled') === 'true',
    },
    yukle: () => { c.yukleSay++; c.istekler.push({ u: 'GET /app/radar' }); return new Promise((r) => setTimeout(() => { if (c.yukleOnce) c.yukleOnce(); if (c.yukleYanit) c.ciz(); r(c.yukleYanit); }, 0)); },
  };
  vm.createContext(c);
  const ust = UST.map((b) => kes(JS, b));
  vm.runInContext([...ust, M_SATIR(), TARIH(), 'function baslikId(t){return \'rr-t-\'+idK(t.id)+\'-b\'}',
    "function sec(rr,id,kid){return '[data-rr=\"'+rr+'\"][data-id=\"'+esc(id)+'\"]'+(kid!=null?'[data-kid=\"'+esc(kid)+'\"]':'')}",
    'function ciz(){cizSay++;govde.textContent=\'\';var l=el(\'div\',\'rr-liste\');durum.takipler.forEach(function(t){l.appendChild(takipCiz(t))});govde.appendChild(l)}',
    F('cagri', 'takipBul', 'otoR', 'rHata', 'hicTaranmadi', 'ilkNot', 'cip', 'durumCip', 'taraUygun', 'taraNeden', 'ikonB', 'takipCiz', 'taraMesgul', 'kartBul', 'ilerlemeYaz', 'atlaMetin', 'sonucMetin',
      'yarimMetin', 'sessizYukle', 'tara', 'kartYenile', 'kartDegis', 'odakIz', 'rSuz', 'cizKoru', 'escKaydol', 'silSorKayit', 'silSorAc', 'silSorKapat', 'onceSil', 'hataCoz', 'erkenMetin', 'sayfaHatasi', 'hataGoster', 'kodlu')].join('\n'), c);
  c.ciz();
  c.dugme = (id) => hepsi(govde, `[data-rr="tara"][data-id="${id}"]`)[0];
  c.rozet = (id) => { const k = hepsi(govde, `.rr-takip[data-takip="${id}"]`)[0]; const r = k && hepsi(k, '.rr-cipler')[0]; return r && r.children[0] ? r.children[0].textContent : null; };
  c.run = () => c.istekler.filter((x) => /\/run$/.test(x.u));
  return c;
}
const N = Date.now();
const RAK = (id, tid, o = {}) => ({ id, takip_id: tid, ad: 'Rakip ' + id, web: 'https://r' + id + '.example', feed: '', ig: '', li: '', otomatik: true, yeni7: 0, icerik: [], kayitlar: [], ...o,
  durum: { son_tarama: N - 3 * 864e5, sonraki: N + 864e5, son_hata: '', tara_ne_zaman: 0, ...(o.durum || {}) } });
const TAK = (id, rakipler, o = {}) => ({ id, firma: 'Firma ' + id, sira: id, kapsam_disi: false, yeni7: 0, rakipler, ...o });
const IC = (id, yeni = false) => ({ id, kanal: 'blog', baslik: 'Yazı ' + id, link: 'https://x.example/' + id, tarih: '2026-12-20', ilk_gorulme: N, yeni });
/* rakibin tarama yanıtı: sunucu firmaTek + bulunan */
const OK = (r, o = {}, bulunan) => { const y = JSON.parse(JSON.stringify(r)); Object.assign(y, o); y.durum = { ...y.durum, son_tarama: N, tara_ne_zaman: N + 20 * 36e5, ...(o.durum || {}) };
  const j = { _s: 200, ok: true, firma: y }; if (bulunan !== undefined) j.bulunan = bulunan; return j; };
/* sıradaki /run isteğini çöz (yanıt işlevi: istek → yanıt) */
async function coz(c, f) { await bekleN(); const q = c.run().find((x) => !x.bitti); assert.ok(q, 'bekleyen /run isteği yok'); q.bitti = true; q.coz(f(q)); await bekleN(); }

/* ---------- 1) Süre ---------- */
test('rrux4 B3: /run 4. argümanla {sure:25000} gider; öteki yazma çağrıları üç argümanlı (rrux1 imzası)', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1), RAK(12, 1)])] });
  c.tara(1, c.dugme(1));
  await coz(c, (q) => { assert.equal(q.n, 4); assert.deepEqual({ ...q.s }, { sure: 25000 }); assert.equal(q.u, '/app/radar/11/run'); return OK(c.durum.takipler[0].rakipler[0], {}, 0); });
  /* ilk rakip 13 sn sonra yanıtlasa da (istek 25 sn bekler) zincir 2. rakiple sürer: hata yok */
  await coz(c, (q) => { assert.equal(q.u, '/app/radar/12/run'); return OK(c.durum.takipler[0].rakipler[1], {}, 0); });
  assert.equal(c.genel.length, 0); assert.equal(c.run().length, 2);
  const C = kes(JS, '  function cagri(');
  assert.ok(C.includes("sec?a.istek(yol,'POST',govde||{},sec):a.istek(yol,'POST',govde||{})"), 'sec yoksa üç argüman');
  assert.ok(kes(JS, '  function tara(').includes(",{sure:25000})"));
});

test('rrux4 B3: zincir ağ hatasıyla biterse tek sessiz GET + yeni bildirim; düğme yenileme bitene dek meşgul, ikinci /run yok', async () => {
  for (const en of [false, true]) {
    const c = ortam({ en, takipler: [TAK(1, [RAK(11, 1), RAK(12, 1), RAK(13, 1)])] });
    c.tara(1, c.dugme(1));
    await coz(c, (q) => OK(c.durum.takipler[0].rakipler[0], {}, 1));
    let mesgulKaldi = null;
    c.yukleOnce = () => { mesgulKaldi = c.dugme(1).getAttribute('aria-busy'); };
    await coz(c, () => ({ error: 'network', _s: 0 }));
    await bekleN();
    assert.equal(c.getSay, 1, 'tek GET /app/radar'); assert.equal(c.yukleSay, 0, 'yukle (hata gövdeyi silerdi) çağrılmaz');
    assert.equal(mesgulKaldi, 'true', 'yenileme sürerken düğme meşgul');
    assert.equal(c.run().length, 2, '3. rakip istenmez');
    assert.deepEqual(c.bildirim, [[en ? 'Scan stopped early: 1 competitor scanned, 2 competitors not scanned. The competitor with no response may have been scanned on the server; the list was refreshed.'
      : 'Tarama yarıda kaldı: 1 rakip tarandı, 2 rakip taranmadı. Yanıtı gelmeyen rakip sunucuda taranmış olabilir; liste yenilendi.', 'uyari']]);
    assert.equal(c.genel.length, 0, '"Sunucuya ulaşılamadı" genel hatası yok');
    assert.equal(c.dugme(1).getAttribute('aria-busy'), null, 'sonda serbest');
    assert.equal(c.taraniyor[1], undefined);
  }
  // hiç rakip taranmadan ağ hatası: yalnız yeni cümle; atlanan rakip (bekleme süresi) iki yolda da anılır
  const k = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  k.tara(1, k.dugme(1)); await coz(k, () => ({ error: 'network', _s: 0 })); await bekleN();
  assert.deepEqual(k.bildirim, [['Tarama sunucuda sürmüş olabilir; liste yenilendi.', 'uyari']]);
  // sessiz yenileme 200: sunucu listesi (daha taze) olduğu gibi kalır; yeni7 yeniden hesaplanmaz
  const t = ortam({ takipler: [TAK(1, [RAK(11, 1), RAK(12, 1)])] });
  t.getYanit = () => ({ _s: 200, ok: true, takipler: [TAK(1, [RAK(11, 1, { yeni7: 1, durum: { son_tarama: N + 5 } }), RAK(12, 1, { yeni7: 1, durum: { son_tarama: N + 7 } })], { yeni7: 4 })] });
  t.tara(1, t.dugme(1)); await coz(t, () => OK(t.durum.takipler[0].rakipler[0], {}, 0)); await coz(t, () => ({ error: 'network', _s: 0 })); await bekleN();
  assert.equal(t.durum.takipler[0].rakipler[0].durum.son_tarama, N + 5, 'sunucu nesnesi ezilmez'); assert.equal(t.durum.takipler[0].yeni7, 4);
  const z = ortam({ takipler: [TAK(1, [RAK(11, 1), RAK(12, 1, { durum: { tara_ne_zaman: N + 36e5 } }), RAK(13, 1)])] });
  z.tara(1, z.dugme(1)); await coz(z, () => OK(z.durum.takipler[0].rakipler[0], {}, 0)); await coz(z, () => ({ error: 'network', _s: 0 })); await bekleN();
  assert.deepEqual(z.bildirim, [['Tarama yarıda kaldı: 1 rakip tarandı, 1 rakip taranmadı. Yanıtı gelmeyen rakip sunucuda taranmış olabilir; liste yenilendi. 1 rakip bekleme süresinde olduğu için taranmadı.', 'uyari']]);
});

test('rrux4 inceleme #1: ağ hatasından sonra yenileme de başarısızsa liste yerinde kalır, kart taranıyor durumundan çıkar, hata söylenir, odak karta', async () => {
  for (const [en, getYanit] of [[false, () => ({ _s: 0, error: 'network' })], [true, () => ({ _s: 500, error: 'server' })]]) {
    const c = ortam({ en, takipler: [TAK(1, [RAK(11, 1), RAK(12, 1), RAK(13, 1)]), TAK(2, [RAK(21, 2)])] });
    c.getYanit = getYanit;
    const b = c.dugme(1); b.focus(); c.tara(1, b);
    await coz(c, (q) => OK(c.durum.takipler[0].rakipler[0], { yeni7: 2 }, 2));
    const cizOnce = c.cizSay;
    await coz(c, () => ({ error: 'network', _s: 0 })); await bekleN();
    assert.equal(c.getSay, 1); assert.equal(c.yukleSay, 0); assert.equal(c.cizSay, cizOnce, 'liste silinmez / baştan çizilmez');
    assert.equal(hepsi(c.govde, '.rr-takip').length, 2, 'iki kart da yerinde');
    assert.equal(c.durum.takipler[0].rakipler[0].durum.son_tarama, N, 'taranan rakip kartta');
    assert.equal(c.durum.takipler[0].yeni7, 2);
    assert.equal(c.dugme(1).getAttribute('aria-busy'), null); assert.equal(c.taraniyor[1], undefined);
    assert.notEqual(c.rozet(1), en ? 'Scanning (2/3)' : 'Taranıyor (2/3)');
    assert.deepEqual(c.bildirim, [[en ? 'Scan stopped early: 1 competitor scanned, 2 competitors not scanned. We couldn’t reach the server; check your connection and try again.'
      : 'Tarama yarıda kaldı: 1 rakip tarandı, 2 rakip taranmadı. Sunucuya ulaşılamadı; bağlantını kontrol edip yeniden dene.', 'uyari']]);
    assert.equal(c.d.activeElement, c.dugme(1), 'odak yeni karttaki Şimdi tara (body değil)');
  }
  // hiç taranmadan: liste yerinde + genel ağ hatası (smc-hesap "Sunucuya ulaşılamadı")
  const h = ortam({ takipler: [TAK(1, [RAK(11, 1)])] }); h.getYanit = () => ({ _s: 0, error: 'network' });
  h.tara(1, h.dugme(1)); await coz(h, () => ({ error: 'network', _s: 0 })); await bekleN();
  assert.equal(h.getSay, 1); assert.deepEqual(h.bildirim, []); assert.equal(h.genel.length, 1); assert.equal(h.genel[0]._s, 0);
  assert.equal(hepsi(h.govde, '.rr-takip').length, 1, 'liste yerinde');
  const T = kes(JS, '  function tara(');
  assert.ok(!/ag&&!yok\)\{yukle\(/.test(T) && T.includes('?sessizYukle():false'), 'ağ yolu yukle (yukHata) çağırmaz');
  assert.ok(kes(JS, '  function sessizYukle(').includes("if(!j||j._s!==200||j.ok===false)return false;listeUygula(j);return true"));
});

/* ---------- 2) İlerleme ---------- */
test('rrux4 B4: rozet "Taranıyor (1/3)" → (2/3) → (3/3); rozet canlı bölge değil; duyuru yalnız başta ve sonda', async () => {
  for (const en of [false, true]) {
    const c = ortam({ en, takipler: [TAK(1, [RAK(11, 1), RAK(12, 1), RAK(13, 1)])] });
    c.tara(1, c.dugme(1));
    const gorulen = [];
    for (let i = 0; i < 3; i++) { await bekleN(); gorulen.push(c.rozet(1)); await coz(c, (q) => OK(c.durum.takipler[0].rakipler[i], {}, 0)); }
    assert.deepEqual(gorulen, en ? ['Scanning (1/3)', 'Scanning (2/3)', 'Scanning (3/3)'] : ['Taranıyor (1/3)', 'Taranıyor (2/3)', 'Taranıyor (3/3)']);
    assert.deepEqual(c.duyuru, [en ? 'Scanning…' : 'Taranıyor…', ''], 'başta mesgul duyurusu, sonda temizlik');
    assert.equal(c.bildirim.length, 1, 'sonda tek bildirim');
    assert.notEqual(c.rozet(1), gorulen[2], 'bitince Taranıyor rozeti kalkar');
  }
  // tek rakip: sayı yok
  const t = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  t.tara(1, t.dugme(1)); await bekleN(); assert.equal(t.rozet(1), 'Taranıyor');
  const D = kes(JS, '  function durumCip(');
  assert.ok(!/aria-live|role/.test(D + kes(JS, '  function ilerlemeYaz(')), 'rozet ve ilerleme canlı bölge kurmaz');
});

/* ---------- 3) Sayılar ---------- */
test('rrux4 B6: yeni = bulunan toplamı; m = 0 → "Bu taramada yeni içerik yok." (rrux5: 7 günlük "Yeni: n" rozetiyle çelişmez); ilk taramada "bulundu"; bulunan yoksa kimlik farkı', async () => {
  const sonuc = async ({ en = false, rakipler, yanit }) => {
    const c = ortam({ en, takipler: [TAK(1, rakipler)] });
    c.tara(1, c.dugme(1));
    for (let i = 0; i < rakipler.length; i++) await coz(c, () => yanit(c.durum.takipler[0].rakipler[i], i));
    return c.bildirim[0];
  };
  // S2: var olan 3 yazı, yeni satır yok (bulunan 0; yazılar son 7 günde "yeni" işaretli olsa da sayılmaz)
  const s2 = RAK(11, 1, { icerik: [IC(1, true), IC(2, true), IC(3)] });
  assert.deepEqual(await sonuc({ rakipler: [s2], yanit: (r) => OK(r, {}, 0) }), ['Tarama bitti: 1 rakip tarandı. Bu taramada yeni içerik yok.', 'ok']);
  assert.deepEqual(await sonuc({ en: true, rakipler: [s2], yanit: (r) => OK(r, {}, 0) }), ['Scan finished: 1 competitor scanned. No new content in this scan.', 'ok']);
  // iki rakip: bulunan 2 + 1
  assert.deepEqual(await sonuc({ rakipler: [RAK(11, 1), RAK(12, 1)], yanit: (r, i) => OK(r, {}, i ? 1 : 2) }), ['Tarama bitti: 2 rakip tarandı, 3 yeni içerik bulundu.', 'ok']);
  assert.deepEqual(await sonuc({ en: true, rakipler: [RAK(11, 1), RAK(12, 1)], yanit: (r, i) => OK(r, {}, i ? 0 : 1) }), ['Scan finished: 2 competitors scanned, 1 new item found.', 'ok']);
  // ilk tarama (son_tarama 0): "bulundu", "yeni" denmez
  const ilk = RAK(11, 1, { durum: { son_tarama: 0 } });
  assert.deepEqual(await sonuc({ rakipler: [ilk], yanit: (r) => OK(r, {}, 9) }), ['Tarama bitti: 1 rakip tarandı, 9 içerik bulundu.', 'ok']);
  assert.deepEqual(await sonuc({ en: true, rakipler: [ilk], yanit: (r) => OK(r, {}, 0) }), ['Scan finished: 1 competitor scanned. No content found.', 'ok']);
  // eski sunucu (bulunan yok): tarama öncesi/sonrası içerik kimlik farkı
  assert.deepEqual(await sonuc({ rakipler: [s2], yanit: (r) => OK(r, { icerik: [IC(4, true), IC(1, true), IC(2, true), IC(3)] }) }), ['Tarama bitti: 1 rakip tarandı, 1 yeni içerik bulundu.', 'ok']);
});

test('rrux4 VE-9: başarılı taramadan sonra yeni7 rakiplerin toplamı; 0 olunca "Yeni" rozeti kalkar (eski değere dönülmez)', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1, { yeni7: 2 }), RAK(12, 1, { yeni7: 1 })], { yeni7: 3 })] });
  const yeniRozet = () => hepsi(c.govde, '.rozet-bilgi').map((x) => x.textContent).filter((x) => /^(Yeni|New):/.test(x));
  assert.deepEqual(yeniRozet(), ['Yeni: 3']);
  c.tara(1, c.dugme(1));
  await coz(c, () => OK(c.durum.takipler[0].rakipler[0], { yeni7: 0 }, 0));
  await coz(c, () => OK(c.durum.takipler[0].rakipler[1], { yeni7: 0 }, 0));
  assert.equal(c.durum.takipler[0].yeni7, 0);
  assert.deepEqual(yeniRozet(), [], '0 → rozet yok');
  // S4: rozet = listenin (rakiplerin) toplamı
  const k = ortam({ takipler: [TAK(1, [RAK(11, 1), RAK(12, 1)])] });
  k.tara(1, k.dugme(1));
  await coz(k, () => OK(k.durum.takipler[0].rakipler[0], { yeni7: 2, icerik: [IC(1, true), IC(2, true)] }, 2));
  await coz(k, () => OK(k.durum.takipler[0].rakipler[1], { yeni7: 1, icerik: [IC(3, true)] }, 1));
  assert.deepEqual(hepsi(k.govde, '.rozet-bilgi').map((x) => x.textContent), ['Yeni: 3']);
  assert.ok(!/\|\|sayi\(t\.yeni7,0\)/.test(kes(JS, '  function tara(')), '"|| eski" kalktı');
});

test('rrux4 VE-15: atlanan rakipler anılır (istemci bekleme süzgeci + 409 erken / calisiyor / kaynak_yok)', async () => {
  // 3 rakipten 1'i bekleme süresinde (istemci süzgeci): istek 2, ek cümle var
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1), RAK(12, 1, { durum: { tara_ne_zaman: N + 5 * 36e5 } }), RAK(13, 1)])] });
  c.tara(1, c.dugme(1));
  await coz(c, (q) => OK(c.durum.takipler[0].rakipler[0], {}, 0));
  await coz(c, (q) => { assert.equal(q.u, '/app/radar/13/run'); return OK(c.durum.takipler[0].rakipler[2], {}, 1); });
  assert.equal(c.run().length, 2);
  assert.deepEqual(c.bildirim, [['Tarama bitti: 2 rakip tarandı, 1 yeni içerik bulundu. 1 rakip bekleme süresinde olduğu için taranmadı.', 'ok']]);
  // sunucu 409: erken (bekleme) + calisiyor + kaynak_yok
  const k = ortam({ en: true, takipler: [TAK(1, [RAK(11, 1), RAK(12, 1), RAK(13, 1), RAK(14, 1)])] });
  k.tara(1, k.dugme(1));
  await coz(k, () => OK(k.durum.takipler[0].rakipler[0], {}, 0));
  await coz(k, () => ({ _s: 409, ok: false, error: 'erken', ne_zaman: N + 36e5 }));
  await coz(k, () => ({ _s: 409, ok: false, error: 'calisiyor' }));
  await coz(k, () => ({ _s: 409, ok: false, error: 'kaynak_yok' }));
  assert.deepEqual(k.bildirim, [['Scan finished: 1 competitor scanned. No new content in this scan. 1 competitor was skipped because it’s in the waiting period. 1 competitor was already being scanned. 1 competitor has no source to scan.', 'ok']]);
  const T = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  assert.equal(T.atlaMetin(2, 0, 0), '2 rakip bekleme süresinde olduğu için taranmadı.');
  assert.equal(T.atlaMetin(0, 2, 3), '2 rakip zaten taranıyordu. 3 rakibin taranacak kaynağı yok.');
  assert.equal(T.atlaMetin(0, 0, 0), '');
});

/* ---------- 4) Eşzamanlılık ve odak (YENİ-1) ---------- */
test('rrux4 YENİ-1: tarama sürerken silme onayı aç/kapa → düğme meşgul kalır, ikinci /run 0; tara() ikinci kez çağrılsa da zincir tek', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1), RAK(12, 1)]), TAK(2, [RAK(21, 2)])] });
  c.tara(1, c.dugme(1)); await bekleN();
  c.silSorAc(1); c.silSorKapat(1);
  const b = c.dugme(1);
  assert.equal(b.getAttribute('aria-busy'), 'true'); assert.equal(b.getAttribute('aria-disabled'), 'true');
  assert.equal(b.getAttribute('aria-label'), 'Taranıyor: Firma 1'); assert.equal(b.textContent, 'Şimdi tara', 'görünür etiket korunur (mesgul gibi; genişlik oynamaz)');
  assert.equal(b.getAttribute('aria-describedby'), null, 'tarama sürerken "Yeniden tarama" notu yok');
  assert.equal(c.rozet(1), 'Taranıyor (1/2)');
  c.tara(1, b); // yeniden çizilen düğme (bosMu) ve taraniyor koruması
  delete b.a['aria-busy']; delete b.a['aria-disabled']; c.tara(1, b); // düğme serbest görünse bile taraniyor koruması
  await bekleN();
  assert.equal(c.run().length, 1, 'ikinci zincir yok');
  assert.equal(c.dugme(2).getAttribute('aria-busy'), null, 'öteki kart etkilenmez');
  await coz(c, () => OK(c.durum.takipler[0].rakipler[0], {}, 0));
  await coz(c, () => OK(c.durum.takipler[0].rakipler[1], {}, 0));
  assert.equal(c.run().length, 2); assert.equal(c.bildirim.length, 1, 'tek özet');
  const EN = ortam({ en: true, takipler: [TAK(1, [RAK(11, 1)])] }); EN.tara(1, EN.dugme(1)); await bekleN(); EN.ciz();
  assert.equal(EN.dugme(1).getAttribute('aria-label'), 'Scanning: Firma 1');
});

test('rrux4 YENİ-1: bitişte odak — arama kutusunda yazan kullanıcıda yerinde, eski düğme / body / kart içindeyse karta; yalnız bu kart çizilir', async () => {
  // arama kutusu (gövde dışı)
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1)]), TAK(2, [RAK(21, 2)])] });
  c.tara(1, c.dugme(1)); await bekleN();
  c.arama.focus();
  const oteki = hepsi(c.govde, '.rr-takip[data-takip="2"]')[0], cizOnce = c.cizSay;
  await coz(c, () => OK(c.durum.takipler[0].rakipler[0], {}, 0));
  assert.equal(c.d.activeElement, c.arama, 'odak arama kutusunda kalır');
  assert.equal(c.cizSay, cizOnce, 'tüm liste yeniden çizilmez');
  assert.equal(hepsi(c.govde, '.rr-takip[data-takip="2"]')[0], oteki, 'öteki kart aynı öğe (açık menü ve odak korunur)');
  // öteki karttaki düğmede odak: yerinde
  const k = ortam({ takipler: [TAK(1, [RAK(11, 1)]), TAK(2, [RAK(21, 2)])] });
  k.tara(1, k.dugme(1)); await bekleN(); const d2 = k.dugme(2); d2.focus();
  await coz(k, () => OK(k.durum.takipler[0].rakipler[0], {}, 0));
  assert.equal(k.d.activeElement, d2);
  // eski düğmede: yeni kartın başlığına (düğme bekleme süresinde, aria-disabled) — kart içi
  const e = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  const b = e.dugme(1); b.focus(); e.tara(1, b);
  await coz(e, () => OK(e.durum.takipler[0].rakipler[0], {}, 0));
  assert.equal(e.d.activeElement.id, 'rr-t-1-b');
  assert.ok(!b.isConnected || !e.govde.contains(b), 'eski kart değişti');
  // body (eski düğme tarama sırasında yeniden çizimle gitti)
  const g = ortam({ takipler: [TAK(1, [RAK(11, 1), RAK(12, 1, { durum: { tara_ne_zaman: 0 } })])] });
  g.tara(1, g.dugme(1)); await bekleN(); g.ciz(); g.body.focus(); g.d.activeElement; // body
  Object.defineProperty(g.d, 'activeElement', { get: () => g.body });
  await coz(g, () => OK(g.durum.takipler[0].rakipler[0], {}, 0));
  await coz(g, () => OK(g.durum.takipler[0].rakipler[1], {}, 0));
  assert.equal(g.odaklar.at(-1).id, 'rr-t-1-b', 'body → karta');
  // kaynak kuralı
  const KY = kes(JS, '  function kartYenile(');
  assert.ok(KY.includes('tasi=!ak||ak===d.body||ak===b||!ak.isConnected||ic'));
  // rrux12: kart değişimi ortak kartDegis'te (yerinde replaceChild + araUygula; sil/ekle/geri al da onu kullanır)
  const KD = kes(JS, '  function kartDegis(');
  assert.ok(KY.includes('kartDegis(t)'));
  assert.ok(KD.includes('if(k)ls.replaceChild(y,k)') && KD.includes('araUygula(false)'));
});

test('rrux4 inceleme #2: kart içindeki odak bitişte yeni karttaki aynı öğeye döner (silme onayı Vazgeç, Son taramayı göster)', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  c.tara(1, c.dugme(1)); await bekleN();
  c.silSorAc(1);
  assert.equal(c.d.activeElement.getAttribute('data-rr'), 'sil-vazgec');
  await coz(c, () => OK(c.durum.takipler[0].rakipler[0], {}, 0));
  const v = c.d.activeElement;
  assert.equal(v.getAttribute('data-rr'), 'sil-vazgec', 'odak Vazgeç’te kalır (başlığa atlamaz)'); assert.ok(c.govde.contains(v), 'yeni karttaki öğe');
  // Son taramayı göster (summary)
  const k = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  k.tara(1, k.dugme(1)); await bekleN();
  const sm = hepsi(k.govde, '.rr-son')[0].firstChild; sm.focus();
  await coz(k, () => OK(k.durum.takipler[0].rakipler[0], {}, 0));
  const y = k.d.activeElement;
  assert.equal(y.tagName, 'SUMMARY'); assert.notEqual(y, sm, 'yeni kart'); assert.ok(k.govde.contains(y));
  // tanınmayan kart içi öğe (kimliksiz): Şimdi tara bekleme süresinde → başlık
  const e = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  e.tara(1, e.dugme(1)); await bekleN();
  const p = hepsi(e.govde, '.rr-takip__meta')[0]; p.focus();
  await coz(e, () => OK(e.durum.takipler[0].rakipler[0], {}, 0));
  assert.equal(e.d.activeElement.id, 'rr-t-1-b');
});

test('rrux4: tarama sürerken takip silindiyse sonda bildirim yok (Geri al bildirimi ezilmez); liste yenilendiyse sonuç yeni nesneye', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  c.tara(1, c.dugme(1)); await bekleN();
  c.durum.takipler = [];
  await coz(c, () => OK(RAK(11, 1), {}, 3));
  assert.deepEqual(c.bildirim, []); assert.equal(c.taraniyor[1], undefined);
  const k = ortam({ takipler: [TAK(1, [RAK(11, 1, { yeni7: 0 }), RAK(12, 1)])] });
  k.tara(1, k.dugme(1));
  await coz(k, () => OK(k.durum.takipler[0].rakipler[0], { yeni7: 2 }, 2));
  k.durum.takipler = [TAK(1, [RAK(11, 1), RAK(12, 1)])]; k.ciz(); // tarama ortasında GET
  assert.equal(k.dugme(1).getAttribute('aria-busy'), 'true', 'yeni listede de meşgul');
  await coz(k, () => OK(RAK(12, 1), { yeni7: 1 }, 1));
  assert.equal(k.durum.takipler[0].yeni7, 3);
  assert.equal(k.durum.takipler[0].rakipler[0].durum.son_tarama, N, 'ilk rakibin taraması yeni nesnede');
});

test('rrux4 kapsam: yeni dize TR + EN; sonuç kart içinde (rrux5; tara toast açmaz); ağ yalnız a.istek; HTML dizesi / stil yok; J ≤ 900; ?v f16', () => {
  assert.ok(JS.includes("agTara:L('Tarama sunucuda sürmüş olabilir; liste yenilendi.','The scan may have continued on the server; the list was refreshed.'),"));
  const yeni = ['taraMesgul', 'kartBul', 'ilerlemeYaz', 'atlaMetin', 'yarimMetin', 'sonucMetin', 'listeUygula', 'sessizYukle', 'tara', 'kartYenile'].map((a) => kes(JS, '  function ' + a + '(')).join('\n');
  assert.doesNotMatch(yeni, /fetch\(|innerHTML|insertAdjacentHTML|confirm\(|\.style\b|viral|kilitliMi|fiyat|iyzico|\.toast\(|toastVer\(/i);
  assert.ok(!/\\'/.test(yeni) && !/"[^"\n]*'[^"\n]*"/.test(kes(JS, '  function atlaMetin(')), 'düz kesme işareti yok');
  assert.ok(JS.split('\n').length <= 900);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/rakip-radar.js?v=f28" defer></script>'), d);
    assert.ok(!/rakip-radar\.js\?v=f(18|17|16|15|14|13|12|11|10)"/.test(h), d);
  }
});
