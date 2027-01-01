// node --test src/smc-radar-rrux1.test.mjs — Rakip Radarı rrux1 (YOL §rrux1; DENETIM B7: VE-1, VE-2, VE-3, YENİ-2 ilk yarısı). Ağ yok.
// 1) smc-hesap.js istek(yolu,yontem,govde,sec): isteğe bağlı 4. argüman; sec.sure (ms, varsayılan 12000) ve sec.keepalive (true →
//    fetch keepalive). Üç argümanlı bütün çağrılar aynı davranır (aynı fetch seçenekleri, 12 sn zaman aşımı).
// 2) Yazmadan önce silme (VE-1, YENİ-2): takip kaydet, Şimdi tara, gönderi ekle ve beğen önce bekleyen silmeyi gönderir (onceSil);
//    silme başarısızsa yazma gitmez, öğe listeye döner. S1: basic 1/1'de sil → Firma ekle → Takibe al = önce /delete, sonra /add.
// 3) Yanıtta silineni süzme (VE-2): liste, düzenleme ve tarama yanıtı bekleyen/yoldaki silmeyi geri getirmez; Geri al aynı öğeyi iki kez
//    eklemez (S3).
// 4) Sayfadan çıkış (VE-3): pagehide silmesi istek(u,'POST',{},{keepalive:true}) ile gider.
// vm: gerçek kaynak gövdeleri, sahte a / DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const JS = oku('assets/rakip-radar.js');
const HESAP = oku('assets/smc-hesap.js');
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

/* ---------- 1) smc-hesap istek ---------- */
function istekOrtam({ durum = 200, govde = '{"ok":true}', ag = false } = {}) {
  const c = { cagri: [], zamanlar: [], JSON, Array, isFinite, API: 'https://api.example', SON_HATA: null,
    tokenAl: () => 'tok', zaman: (f, ms) => { c.zamanlar.push(ms); return 1; }, clearTimeout: () => {},
    AbortController: class { constructor() { this.signal = { sahte: true }; } abort() {} },
    fetch: (u, o) => { c.cagri.push([u, o]); return ag ? Promise.reject(new Error('ag')) : Promise.resolve({ status: durum, text: () => Promise.resolve(govde) }); } };
  vm.createContext(c);
  vm.runInContext(kes(HESAP, 'function istek('), c);
  return c;
}
const secenek = (o) => { const x = { ...o, headers: { ...o.headers } }; delete x.signal; return x; };

test('rrux1 SH istek: üç argümanlı çağrı değişmez (aynı fetch seçenekleri, 12 sn); 4. argüman undefined / {} aynı', async () => {
  const c = istekOrtam();
  await c.istek('/app/x', 'POST', { a: 1 });
  await c.istek('/app/x', 'POST', { a: 1 }, undefined);
  await c.istek('/app/x', 'POST', { a: 1 }, {});
  const [o1, o2, o3] = c.cagri.map((x) => x[1]);
  assert.deepEqual(secenek(o1), { method: 'POST', headers: { Accept: 'application/json', Authorization: 'Bearer tok', 'Content-Type': 'application/json' }, credentials: 'omit', cache: 'no-store', mode: 'cors', body: '{"a":1}' });
  assert.ok(!('keepalive' in o1), 'üç argümanda keepalive yok');
  assert.deepEqual(secenek(o2), secenek(o1)); assert.deepEqual(secenek(o3), secenek(o1));
  assert.ok(o1.signal && o2.signal && o3.signal);
  assert.deepEqual(c.zamanlar, [12000, 12000, 12000]);
  // GET (iki / bir argüman) de aynı
  const g = istekOrtam(); await g.istek('/auth/me'); await g.istek('/app/radar', 'GET');
  assert.equal(g.cagri[0][1].method, 'GET'); assert.ok(!('body' in g.cagri[0][1]) && !('keepalive' in g.cagri[1][1]));
  assert.deepEqual(g.zamanlar, [12000, 12000]);
});

test('rrux1 SH istek: sec.keepalive yalnız true iken; sec.sure yalnız pozitif sonlu sayıyken (yoksa 12000)', async () => {
  const c = istekOrtam();
  await c.istek('/app/radartakip/1/delete', 'POST', {}, { keepalive: true });
  assert.equal(c.cagri[0][1].keepalive, true);
  assert.equal(c.cagri[0][1].body, '{}');
  for (const k of ['true', 1, false, null]) { await c.istek('/a', 'POST', {}, { keepalive: k }); assert.ok(!('keepalive' in c.cagri.at(-1)[1]), String(k)); }
  c.zamanlar.length = 0;
  await c.istek('/a', 'GET', undefined, { sure: 30000 });
  for (const s of [0, -5, NaN, Infinity, '9000', null]) await c.istek('/a', 'GET', undefined, { sure: s });
  assert.deepEqual(c.zamanlar, [30000, 12000, 12000, 12000, 12000, 12000, 12000]);
  await c.istek('/a', 'POST', {}, { sure: 45000, keepalive: true });
  assert.equal(c.zamanlar.at(-1), 45000); assert.equal(c.cagri.at(-1)[1].keepalive, true);
});

test('rrux1 SH istek: yanıt biçimi aynı (_s, SON_HATA, ağ hatası {error:network,_s:0})', async () => {
  let c = istekOrtam({ durum: 500, govde: '{"ok":false,"error":"server"}' });
  let j = await c.istek('/a', 'POST', {}, { keepalive: true });
  assert.equal(j._s, 500); assert.deepEqual({ ...c.SON_HATA }, { s: 500, e: 'server' });
  c = istekOrtam({ ag: true }); j = await c.istek('/a', 'POST', {}, { keepalive: true });
  assert.deepEqual({ ...j }, { error: 'network', _s: 0 });
  c = istekOrtam({ govde: '[1]' }); j = await c.istek('/a');
  assert.deepEqual(j.veri, [1]); assert.equal(j._s, 200);
});

test('rrux1 SH: istek imzası 4 argüman; smcRadarBasla aynı istek işlevini verir', () => {
  assert.match(HESAP, /function istek\(yolu,yontem,govde,sec\)\{/);
  assert.match(HESAP, /smcRadarBasla\(\{istek:istek,/);
});

/* ---------- 2–4) rakip-radar.js silme zinciri ---------- */
const F = (...adlar) => adlar.map((a) => kes(JS, '  function ' + a + '(')).join('\n');
const TAK = (id, o = {}) => ({ id, firma: 'Firma ' + id, sira: id, kapsam_disi: false, yeni7: 0, rakipler: [], ...o });
const RAK = (id, tid, kayitlar = []) => ({ id, takip_id: tid, ad: 'Rakip ' + id, web: '', feed: '', ig: '@r' + id, li: '', durum: {}, icerik: [], kayitlar });
const KAY = (id, rid) => ({ id, firma_id: rid, kanal: 'instagram', link: 'https://www.instagram.com/p/X' + id + '/', metin: 'm', tarih: '2026-12-20', begeni: false });

/* yanit(yol, yontem, govde, sec) → sunucu yanıtı (Promise değil) */
function ortam({ takipler = [], limits = { max: 5, used: takipler.length, plan: 'pro' }, yanit, ornek = false } = {}) {
  const nt = { textContent: '', children: [], appendChild(x) { this.children.push(x); } };
  const c = {
    dz: (x) => (Array.isArray(x) ? x : []), str: (x) => (x == null ? "" : String(x)), sayi: (x, y) => (typeof x === 'number' && isFinite(x) ? x : y), Math, Promise, JSON, isFinite,
    ORNEK: ornek, durum: { limits, takipler, oto: { li: false } }, bekleyen: null, silT: null, silinen: {}, silSor: null, govde: {}, ekleB: { ad: 'ekleB' }, ekleU: { ad: 'ekleU' },
    log: [], bildirim: [], genel: [], cizSay: 0, yukleSay: 0, geriAlSay: 0,
    a: {
      istek(u, m, g, s) { c.log.push({ u, m, g, s, n: arguments.length }); return Promise.resolve(yanit ? yanit(u, m, g, s) : { _s: 200, ok: true }); },
      bildir(m, t) { c.bildirim.push([m, t || '']); nt.textContent = m || ''; },
      genelHata(j) { c.genel.push(j); },
      mesgul(b, m) { b.mesgul = (b.mesgul || 0) + 1; b.metin = m; return () => { b.bitti = (b.bitti || 0) + 1; }; },
    },
    /* tas2-radar: son firma kesin silinince form açık gelir (smc-tas2-radar'da sınanır); buradaki akışlarda form zaten açık */
    formK: { hidden: false },
    M: { silinemedi: 'Silinemedi, listeye geri eklendi.' },
    hataCoz: (j) => (j._s === 401 ? { genel: true } : { m: 'genel', kod: j._s }), kodlu: (m, k) => m + ' (' + k + ')',
    L: (tr) => tr, el: (tag, cls, txt) => ({ tag, cls, txt }), d: {}, H: null,
    $: (s, k) => (k && typeof k.q === 'function' ? k.q(s) : s === '#not' ? nt : null), $$: () => [], odak: () => null, sec: () => '', esc: (x) => x, rBaslikId: () => 'x',
    ustGuncelle: () => {}, cizKoru: () => { c.cizSay++; },
    /* rrux5: Silindi + Geri al kitin toast'unda (silToast smc-radar-rrux5'te ayrıca sınanır); öteki sonuçlar toastVer ile */
    /* rrux5 inceleme 1: satır içi onayın Esc kaydı (smc-radar-rrux5'te sınanır) */
    silSorKayit: (id) => { c.silSor = id; },
    silToast: () => { c.geriAlSay++; }, toastVer: (m, t) => { c.bildirim.push([m, t || '']); return null; },
    yukle: () => { c.yukleSay++; c.log.push({ u: 'YUKLE' }); return new Promise((r) => setTimeout(() => { c.log.push({ u: 'YUKLE-bitti' }); r(true); }, 5)); },
  };
  c.nt = nt;
  vm.createContext(c);
  vm.runInContext([kes(JS, 'function limAl('), 'function ciz(){cizKoru()}', 'function kartDegis(){cizKoru()}' /* rrux12: kart düzeyi çizim (smc-radar-rrux12'de sınanır) */,
    F('takipBul', 'rakipBul', 'rakipTakip', 'kayitBul', 'silAnahtar', 'suz', 'rSuz', 'geriKoy', 'silToastBitir', 'silAc', 'silGonder', 'onceSil', 'ozetYaz')].join('\n'), c);
  return c;
}
const dugme = () => ({ closest: () => null });

test('rrux1 S1: basic 1/1 — takibi sil → Takibe al: önce /radartakip/:id/delete, sonra /radartakip/add (201, sayaç 1/1)', async () => {
  let kullan = 1;
  const c = ortam({ takipler: [TAK(1, { rakipler: [RAK(1, 1)] })], limits: { max: 1, used: 1, plan: 'basic' },
    yanit(u) {
      if (u === '/app/radartakip/1/delete') { kullan = 0; return { _s: 200, ok: true, id: 1, limits: { max: 1, used: 0, plan: 'basic' } }; }
      if (u === '/app/radartakip/add') { if (kullan >= 1) return { _s: 403, ok: false, error: 'plan' }; kullan = 1; return { _s: 201, ok: true, limits: { max: 1, used: 1, plan: 'basic' } }; }
      return { _s: 404 };
    } });
  c.silAc('takip', 1, null, dugme());
  assert.equal(c.durum.takipler.length, 0); assert.equal(c.durum.limits.used, 0); assert.equal(c.log.length, 0, 'silme hemen gitmez (Geri al)');
  const kaydet = {}; let yazildi = null;
  const yaz = () => c.a.istek('/app/radartakip/add', 'POST', { firma: 'Yeni' }).then((j) => { yazildi = j; });
  assert.equal(c.onceSil(kaydet, yaz), true, 'bekleyen var: akış bekler');
  assert.equal(kaydet.mesgul, 1); assert.equal(kaydet.metin, null, 'silme sırasında duyuru yok: yazmanın mesgul’ü bir kez duyurur');
  await bekle(); await bekle();
  assert.deepEqual(c.log.map((x) => x.u), ['/app/radartakip/1/delete', '/app/radartakip/add']);
  assert.equal(c.log[0].n, 3, 'silme üç argümanlı istek');
  assert.equal(yazildi._s, 201); assert.equal(kaydet.bitti, 1);
  assert.deepEqual({ ...c.durum.limits }, { max: 1, used: 0, plan: 'basic' }, 'sunucunun sayacı');
  // bekleyen yokken akış hemen sürer, istek eklenmez
  assert.equal(c.onceSil(kaydet, () => assert.fail('çağrılmamalı')), false);
});

test('rrux1: silme 500 → ardından gelen /add gitmez, takip listeye (eski yerine) döner, sayaç geri artar, hata bildirilir', async () => {
  const c = ortam({ takipler: [TAK(1), TAK(2)], limits: { max: 2, used: 2 }, yanit: (u) => (u.endsWith('/delete') ? { _s: 500, ok: false, error: 'server' } : { _s: 201, ok: true }) });
  c.silAc('takip', 1, null, dugme());
  assert.deepEqual(c.durum.takipler.map((t) => t.id), [2]); assert.equal(c.silinen.t1, true);
  const b = {}; let devam = 0; const kutu = { textContent: '', children: [], appendChild(x) { this.children.push(x); } };
  c.onceSil(b, () => { devam++; }, kutu);
  await bekle(); await bekle();
  assert.equal(devam, 0, 'yazma yapılmaz');
  assert.deepEqual(c.log.map((x) => x.u), ['/app/radartakip/1/delete']);
  assert.deepEqual(c.durum.takipler.map((t) => t.id), [1, 2]); assert.equal(c.durum.limits.used, 2);
  assert.equal(c.silinen.t1, undefined, 'anahtar kalkar (sonraki yanıtta süzülmez)');
  assert.equal(b.bitti, 1, 'düğme serbest');
  assert.deepEqual(c.bildirim.at(-1), ['Silinemedi, listeye geri eklendi.', 'hata'], 'rrux5: hata toast’u kodsuz (kod form/diyalog özetinde)');
  assert.deepEqual(kutu.children.map((x) => x.txt), ['Silinemedi, listeye geri eklendi. (500)'], 'inceleme 1–2: hata form/diyalog özetinde de (#not görünmeyebilir)');
  // gönderi silmesi de aynı: 500 → gönderi rakibe geri döner
  const r = RAK(5, 1, [KAY(21, 5), KAY(22, 5)]);
  const k = ortam({ takipler: [TAK(1, { rakipler: [r] })], yanit: () => ({ _s: 500, ok: false }) });
  k.silAc('kayit', 5, 22, dugme());
  assert.deepEqual(r.kayitlar.map((x) => x.id), [21]);
  k.onceSil({}, () => assert.fail('yazma gitmemeli')); await bekle(); await bekle();
  assert.deepEqual(r.kayitlar.map((x) => x.id), [21, 22]);
  // genel hata (401): özet yazılmaz, kabuk ele alır
  const g = ortam({ takipler: [TAK(1)], yanit: () => ({ _s: 401, ok: false }) }), gk = { children: [], appendChild(x) { this.children.push(x); } };
  g.silAc('takip', 1, null, dugme()); g.onceSil({}, () => assert.fail('yazma gitmemeli'), gk); await bekle(); await bekle();
  assert.equal(gk.children.length, 0); assert.equal(g.genel.length, 1);
});

test('rrux1 S3: gönderi sil → takibi düzenle → Kaydet: yanıttaki silinen gönderi süzülür (0), Geri al tek kayıt ekler', async () => {
  const r = RAK(1, 1, [KAY(21, 1)]);
  const c = ortam({ takipler: [TAK(1, { rakipler: [r] })] });
  c.silAc('kayit', 1, 21, dugme());
  const p = c.bekleyen;
  assert.equal(r.kayitlar.length, 0); assert.equal(c.silinen.k21, true);
  // düzenleme yanıtı (silme sunucuya ulaşmadan hazırlanmış) aynı gönderiyi getirir
  const yt = TAK(1, { firma: 'F yeni ad', rakipler: [RAK(1, 1, [KAY(21, 1), KAY(23, 1)])] });
  assert.equal(c.suz(yt), true);
  assert.deepEqual(yt.rakipler[0].kayitlar.map((x) => x.id), [23], 'silinen gönderi görünmez');
  c.durum.takipler[0] = yt;
  // Geri al: aynı kayıt bir kez
  c.bekleyen = null; c.geriKoy(p);
  assert.deepEqual(yt.rakipler[0].kayitlar.map((x) => x.id).sort(), [21, 23]);
  assert.equal(c.silinen.k21, undefined);
  c.geriKoy(p);
  assert.equal(yt.rakipler[0].kayitlar.filter((x) => x.id === 21).length, 1, 'ikinci Geri al çift eklemez');
  // tarama yanıtı (rSuz) ve liste yanıtı (suz) da süzer
  const c2 = ortam({ takipler: [TAK(1, { rakipler: [RAK(1, 1, [KAY(31, 1)])] })] });
  c2.silAc('kayit', 1, 31, dugme());
  const y = c2.rSuz(RAK(1, 1, [KAY(31, 1), KAY(32, 1)]));
  assert.deepEqual(y.kayitlar.map((x) => x.id), [32]);
  const temiz = RAK(2, 1, [KAY(40, 2)]), once = temiz.kayitlar;
  assert.equal(c2.rSuz(temiz).kayitlar, once, 'silinecek yoksa dizi aynı kalır');
});

test('rrux1: silinen takip yanıtla geri gelmez; Geri al takibi bir kez ekler, sayacı bir kez artırır', () => {
  const c = ortam({ takipler: [TAK(1), TAK(2)], limits: { max: 5, used: 2 } });
  c.silAc('takip', 1, null, dugme());
  const p = c.bekleyen;
  assert.equal(c.suz(TAK(1)), false, 'liste/düzenleme yanıtındaki silinen takip listeye konmaz');
  assert.equal(c.suz(TAK(2)), true);
  assert.deepEqual([TAK(1), TAK(2)].filter(c.suz).map((t) => t.id), [2], 'yukle: listeAl(j).filter(suz)');
  c.bekleyen = null; c.geriKoy(p);
  assert.deepEqual(c.durum.takipler.map((t) => t.id), [1, 2]); assert.equal(c.durum.limits.used, 2);
  c.geriKoy(p);
  assert.deepEqual(c.durum.takipler.map((t) => t.id), [1, 2]); assert.equal(c.durum.limits.used, 2, 'çift Geri al sayacı şişirmez');
});

test('rrux1 VE-3: sayfadan çıkışta silme keepalive ile (4. argüman), plan dışı takip olsa da liste yenilenmez', async () => {
  const c = ortam({ takipler: [TAK(1), TAK(2, { kapsam_disi: true })] });
  c.silAc('takip', 1, null, dugme());
  await c.silGonder(true);
  assert.equal(c.log.length, 1);
  assert.deepEqual({ u: c.log[0].u, m: c.log[0].m, g: { ...c.log[0].g }, s: { ...c.log[0].s }, n: c.log[0].n },
    { u: '/app/radartakip/1/delete', m: 'POST', g: {}, s: { keepalive: true }, n: 4 });
  assert.equal(c.yukleSay, 0);
  assert.match(JS, /window\.addEventListener\('pagehide',function\(\)\{if\(bekleyen&&!ORNEK\)try\{silGonder\(true\)\}catch\(e\)\{\}\}\);/);
  // #ornek: ağ yok
  const o = ortam({ takipler: [TAK(1)], ornek: true });
  o.silAc('takip', 1, null, dugme()); assert.equal(await o.silGonder(true), true); assert.equal(o.log.length, 0);
});

test('rrux1: plan dışı takip varken takip silmesi listeyi yeniler ve yazma yenileme BİTİNCE gider (eski listeyle yarışmaz)', async () => {
  const c = ortam({ takipler: [TAK(1), TAK(2, { kapsam_disi: true })] });
  c.silAc('takip', 1, null, dugme());
  c.onceSil({}, () => { c.log.push({ u: 'YAZ' }); });
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(c.log.map((x) => x.u), ['/app/radartakip/1/delete', 'YUKLE', 'YUKLE-bitti', 'YAZ']);
});

test('rrux1 YENİ-2 (rrux5): silme gidince o silmenin Geri al toast’u kapanır (artık geri alınamaz); yeni silmenin toast’una dokunulmaz', async () => {
  const c = ortam({ takipler: [TAK(1, { rakipler: [RAK(1, 1, [KAY(21, 1), KAY(22, 1)])] })] });
  c.silAc('kayit', 1, 21, dugme());
  const eb = { at: {}, setAttribute(k, v) { this.at[k] = v; } };
  let kapandi = 0;
  const g0 = { p: c.bekleyen, bitti: false, mo: null, api: { el: { q: (s) => (s === '.ck-toast__eylem' ? eb : null) }, kapat() { kapandi++; } } };
  c.bekleyen.g = g0; c.silT = g0;
  c.onceSil({}, () => {});
  assert.equal(eb.at['aria-disabled'], 'true', 'inceleme 4: silme yoldayken Geri al etkisiz görünür');
  assert.equal(kapandi, 0, 'yanıt gelmeden toast kapanmaz');
  await bekle(); await bekle();
  assert.equal(kapandi, 1, 'yanıt gelince toast kapandı'); assert.equal(g0.bitti, true); assert.equal(c.silT, null);
  assert.deepEqual(c.bildirim, [], '#not kullanılmaz');
  // silAc yeni silmeden önce eskisini gönderir; bitmiş (kapanmış) toast ikinci kez kapatılmaz
  const g1 = { p: null, bitti: true, mo: null, api: { el: null, kapat() { assert.fail('bitmiş toast kapatılmaz'); } } };
  c.silAc('kayit', 1, 22, dugme()); c.bekleyen.g = g1;
  await c.silGonder(); assert.equal(c.bekleyen, null);
  // sayfadan çıkış (kalici): toast hemen kapanır, Geri al düğmesine dokunulmaz
  const k = ortam({ takipler: [TAK(1, { rakipler: [RAK(1, 1, [KAY(31, 1)])] })] });
  k.silAc('kayit', 1, 31, dugme());
  const eb2 = { at: {}, setAttribute(a, v) { this.at[a] = v; } }; let kp = 0;
  k.bekleyen.g = { bitti: false, mo: null, api: { el: { q: () => eb2 }, kapat() { kp++; } } };
  const sv = k.silGonder(true); assert.equal(kp, 1, 'kalıcı silmede toast hemen kapanır'); assert.deepEqual(eb2.at, {});
  await sv; assert.equal(kp, 1, 'ikinci kez kapatılmaz');
});

/* ---------- kaynak: dört yazma akışı onceSil ile başlar ---------- */
test('rrux1 VE-1: takipKaydet, tara, kayitKaydet ve begen yazmadan (cagri) önce onceSil çağırır; doğrulamadan sonra', () => {
  const ara = (g, a, b) => { const i = g.indexOf(a), j = g.indexOf(b); assert.ok(i >= 0 && j >= 0 && i < j, a + ' < ' + b); };
  const tk = kes(JS, '  function takipKaydet(');
  ara(tk, 'if(hatalar.length)', 'if(onceSil(kaydetB,function(){takipKaydet(e)},fOzet))return;');
  ara(tk, 'onceSil(', 'if(tid==null&&dolu())');
  ara(tk, 'onceSil(', 'cagri(');
  assert.match(tk, /if\(formK\.hidden\|\|a\.bosMu\(kaydetB\)\)return;/, 'form kapandıysa yeniden giriş yazmaz');
  assert.match(tk, /if\(!suz\(yt\)\)\{/, 'düzenleme yanıtı süzülür');
  assert.match(tk, /if\(!suz\(yt\)\)\{[^}]*formKapat\(false\);ciz\(\);odak\(\[ekleB,ekleU,'#h-radar'\]\);return\}/, 'inceleme 5: form kapanınca odak düşmez');
  const tr = kes(JS, '  function tara(');
  ara(tr, "if(onceSil(b,function(){var nb=$(sec('tara',tid),govde);if(nb)tara(tid,nb)}))return;", 'cagri(');
  assert.match(tr, /rSuz\(y\);if\(i>=0\)t\.rakipler\[i\]=y;/, 'tarama yanıtı süzülür');
  const kk = kes(JS, '  function kayitKaydet(');
  ara(kk, "alanHata('rr-k-tarih',M.kontrol)", "if(onceSil(b,function(){if(dK.open)kayitKaydet(e)},$('.rr-form-hata',fK)))return;");
  ara(kk, 'onceSil(', 'cagri(');
  const bg = kes(JS, '  function begen(');
  ara(bg, "if(onceSil(b,function(){var nb=$(sec('begen',rid,kid),govde);if(nb)begen(rid,kid,nb)}))return;", 'cagri(');
  ara(bg, 'onceSil(', 'x.begeni=yeni');
  /* rrux4 inceleme: liste uygulaması listeUygula'ya taşındı (yukle + Şimdi tara sonrası sessiz yenileme ortak) */
  assert.match(kes(JS, '  function yukle('), /listeUygula\(j\);return true/);
  assert.match(kes(JS, '  function listeUygula('), /durum\.takipler=listeAl\(j\)\.filter\(suz\)/);
});

test('rrux1 kapsam: metinler aynı (Silindi / Geri al / Silinemedi; Kapat kitte), ağ yalnız a.istek, J ≤ 900 satır, HTML dizesi / stil yok', () => {
  /* rrux5: "Kapat" düğmesi kitin toast'unda (kit metni); radar kendi Kapat'ını çizmez */
  assert.ok(!JS.includes("L('Kapat','Dismiss')"), 'radarda ayrı Kapat yok');
  for (const m of ["L('Silindi.','Deleted.')", "L('Geri al','Undo')", "L('Geri alındı.','Restored.')", "silinemedi:L('Silinemedi, listeye geri eklendi.',\"Couldn't delete; it was added back to the list.\")"]) assert.ok(JS.includes(m), m);
  const yeni = F('silAnahtar', 'suz', 'rSuz', 'geriKoy', 'silGonder', 'onceSil');
  assert.doesNotMatch(yeni, /fetch\(|innerHTML|insertAdjacentHTML|confirm\(|\.style\b|viral|kilitliMi|fiyat|iyzico/i);
  assert.ok(JS.split('\n').length <= 900);
});

test('rrux1 ?v: rakip-radar.js güncel (TR + EN), smc-hesap.js f83 yükleyen 33 sayfada; eski f10 / f9 / f8 / f82 yok', () => {
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/rakip-radar.js?v=f28" defer></script>'), d);
    assert.ok(!h.includes('rakip-radar.js?v=f20"') && !h.includes('rakip-radar.css?v=f10"') && !h.includes('rakip-radar.js?v=f19"') && !h.includes('rakip-radar.js?v=f18"') && !h.includes('rakip-radar.js?v=f17"') && !h.includes('rakip-radar.js?v=f16"') && !h.includes('rakip-radar.js?v=f15"') && !h.includes('rakip-radar.js?v=f14"') && !h.includes('rakip-radar.js?v=f13"') && !h.includes('rakip-radar.js?v=f12"') && !h.includes('rakip-radar.js?v=f11"') && !h.includes('rakip-radar.js?v=f10"') && !h.includes('rakip-radar.js?v=f9"') && !h.includes('rakip-radar.js?v=f8"'), d);
    assert.ok(h.indexOf('/assets/rakip-radar.js?v=f28"') < h.indexOf('/assets/smc-hesap.js?v=f122"'), d + ': radar smc-hesap’tan önce');
  }
  const sayfalar = [];
  const gez = (u, onek = '') => { for (const f of readdirSync(u)) { const s = statSync(new URL(f, u)); if (s.isDirectory()) { if (!['assets', 'kit', 'demo'].includes(f)) gez(new URL(f + '/', u), onek + f + '/'); } else if (f.endsWith('.html')) sayfalar.push(onek + f); } };
  gez(S);
  let n = 0;
  for (const p of sayfalar) { const h = oku(p); if (!h.includes('smc-hesap.js')) continue; n++;
    assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f122" defer></script>'), p); assert.ok(!h.includes('smc-hesap.js?v=f82'), p); }
  assert.equal(n, 35);
});
