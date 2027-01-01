// node --test src/smc-radar-rrux5.test.mjs — Rakip Radarı rrux5 (YOL §rrux5; B5: HI-2, UX-19, UX-20; YENİ-2'nin ikinci yarısı). Ağ yok.
// 1) Şimdi tara sonucu kartın içinde, eylem şeridinin altında: kit ck-uyari (--ok / --uyari / --hata), role status (hata: alert), en çok iki
//    satır (sonuç + okunamayan kaynağa giden bağlantı; gerekirse elle eklenecek kanal + Gönderi ekle). Takip kimliğine göre harita: kart
//    yeniden çizilince korunur, sonraki taramada (iskelet) ya da sayfa yenilenince kalkar. Tarama sürerken yer iskeletle ayrılır (CLS).
// 2) Silindi + Geri al kitin eylemli toast'unda (kendiliğinden kapanmaz); toast kapanınca (Kapat / Esc) silme gider; Geri al sonrası odak
//    geri konan öğeye. Takibe alındı / Kaydedildi / Gönderi eklendi ayrı başarı toast'u (Geri al'ı ezmez). #not yalnız sayfa düzeyi hatalar.
// 3) Ertelenenler: rrux1 "Sonraki iş" (Şimdi tara / Beğen silme hatası görünür: toast), rrux4 #6 ("Bu taramada yeni içerik yok."), #7
//    (tarama özeti başka takibin Geri al'ını ezmez: sonuç kartta, Geri al toast'ta).
// vm: gerçek kaynak gövdeleri, küçük sahte DOM ve sahte kit (window.ck.toast) + MutationObserver.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const JS = oku('assets/rakip-radar.js');
const CSS = oku('assets/rakip-radar.css');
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
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.a = {}; this.children = []; this.parentNode = null; this._t = ''; this.hidden = false; this.dinle = []; }
  get isConnected() { for (let n = this; n; n = n.parentNode) if (n.kok) return true; return false; }
  setAttribute(k, v) { this.a[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.a ? this.a[k] : null; }
  hasAttribute(k) { return k in this.a; }
  removeAttribute(k) { delete this.a[k]; }
  get className() { return this.a.class || ''; }
  set className(v) { this.a.class = v; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  replaceChild(y, e) { const i = this.children.indexOf(e); if (y.parentNode) y.parentNode.removeChild(y); y.parentNode = this; this.children[i] = y; e.parentNode = null; return e; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  closest(s) { for (let n = this; n && n instanceof El; n = n.parentNode) if (eslesir(n, s)) return n; return null; }
  addEventListener(t, f, y) { this.dinle.push([t, f, y]); }
  focus() { this.belge.aktif = this; }
}
const metin = (t) => ({ nodeType: 3, textContent: t, parentNode: null });
function eslesir(e, s) {
  return s.split(',').some((q) => {
    /* soy birleştiricisi (boşluk): son parça öğede, öncekiler atalarda */
    const ps = q.trim().split(/\s+/), son = ps.pop();
    if (!tek(e, son)) return false;
    let n = e.parentNode;
    for (let i = ps.length - 1; i >= 0; i--) { while (n && !(n instanceof El && tek(n, ps[i]))) n = n.parentNode; if (!n) return false; n = n.parentNode; }
    return true;
  });
}
function tek(e, p) {
  {
    const t = /^[a-z0-9]+/i.exec(p);
    if (t && e.tagName !== t[0].toUpperCase()) return false;
    for (const m of p.matchAll(/\.([\w-]+)/g)) if (!(' ' + e.className + ' ').includes(' ' + m[1] + ' ')) return false;
    for (const m of p.matchAll(/#([\w-]+)/g)) if (e.id !== m[1]) return false;
    for (const m of p.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) if (m[2] == null ? !(m[1] in e.a) : e.getAttribute(m[1]) !== m[2]) return false;
    return true;
  }
}
function hepsi(k, s, l = []) { for (const c of k.children) { if (c instanceof El) { if (eslesir(c, s)) l.push(c); hepsi(c, s, l); } } return l; }

/* sahte kit: ck.toast eylemli/hata toast'ları kalıcı (sure yok), öteki 6 sn; kapat() data-cikis koyar, sonra öğe kalkar */
function kit(bolge, c) {
  return {
    toast(o) {
      const t = new El('div'); t.setAttribute('class', 'ck-toast ck-toast--' + (o.tur || 'bilgi')); t.textContent = o.metin;
      let eb = null;
      if (o.eylem) { eb = new El('button'); eb.setAttribute('class', 'ck-toast__eylem'); eb.textContent = o.eylem; t.appendChild(eb); }
      bolge.appendChild(t);
      const api = { el: t, o, kapandi: 0,
        kapat() { if (!t.parentNode) return; api.kapandi++; t.setAttribute('data-cikis', ''); c.moTetik(t); const p = t.parentNode; p.removeChild(t); c.moTetik(p); },
        eylem() { if (eb && eb.getAttribute('aria-disabled') === 'true') return; o.eylemFn(); api.kapat(); } };
      c.toastlar.push(api);
      return api;
    },
  };
}

const UST = ['function L(', 'function str(', 'function sayi(', 'function kes(', 'function dz(', 'function idK(', 'function el(', 'function ekle(', 'function ikon('];
/* rrux5 inceleme 2: iskelet elle eklenecek kanalı tarama başında bilir (elleKanallar ve yardımcıları gerçek) */
const SOSYAL = ['function guvenli(', 'function igAdres(', 'function liAdres(', 'function liEtkin(', 'function liOtoOk(', 'function elleKanallar('];
const M_SATIR = () => 'var M={' + kes(JS, 'var M={').slice('var M={'.length);
const F = (...adlar) => adlar.map((a) => kes(JS, '  function ' + a + '(')).join('\n');
const TAK = (id, rakipler = [], o = {}) => ({ id, firma: 'Firma ' + id, sira: id, kapsam_disi: false, yeni7: 0, rakipler, ...o });
const RAK = (id, tid, kayitlar = [], o = {}) => ({ id, takip_id: tid, ad: 'Rakip ' + id, web: 'https://r' + id + '.example', feed: '', ig: '', li: '', otomatik: true, durum: {}, icerik: [], kayitlar, ...o });
const KAY = (id, rid) => ({ id, firma_id: rid, kanal: 'instagram', link: 'https://www.instagram.com/p/X' + id + '/', metin: 'm', tarih: '2026-12-20', begeni: false });

/* ortam: silme + toast + kart içi sonuç gerçek gövdeler; liste çizimi sade (her takip bir .rr-takip, içinde Sil düğmeleri) */
function ortam({ takipler = [], en = false, kitYok = false, moYok = false, yanit } = {}) {
  const belge = { aktif: null }; El.prototype.belge = belge;
  const body = new El('body'); body.kok = true;
  const govde = new El('div'), bolge = new El('div'), not = new El('div'), hRadar = new El('h1'), ekleB = new El('button'), ekleU = new El('button');
  hRadar.setAttribute('id', 'h-radar'); not.setAttribute('id', 'not');
  [not, hRadar, ekleB, govde, bolge].forEach((x) => body.appendChild(x));
  const d = { createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createTextNode: metin, body, get activeElement() { return belge.aktif || body; } };
  const MOS = [];
  const c = {
    /* tas2-radar: son firma silinince form açılır (smc-tas2-radar'da sınanır); burada form zaten açık */
    formK: { hidden: false },
    EN: en, d, govde, body, not, ekleB, ekleU, JSON, Array, Object, isFinite, Promise, Math, Date, encodeURIComponent, String, setTimeout, URL, IG_KOK: 'https://www.instagram.com/',
    SVG: 'svg', IKON: { arti: ['M'], sil: ['M'] }, ORNEK: false, H: null,
    durum: { limits: { max: 5, used: takipler.length, plan: 'pro' }, takipler, oto: { li: false } },
    bekleyen: null, silinen: {}, silSor: null, silSorEsc: null, silT: null, sonuclar: {}, acikMap: {}, taraniyor: {}, acik: null,
    istekler: [], bildirim: [], genel: [], odaklar: [], toastlar: [], cizSay: 0, yukleSay: 0,
    esc: (x) => String(x),
    $: (s, k) => hepsi(k || body, s)[0] || null, $$: (s, k) => hepsi(k || body, s),
    odak: (l) => { for (const x of l) { const e = typeof x === 'string' ? hepsi(body, x)[0] : x; if (e && e.isConnected) { e.focus(); c.odaklar.push(e); return e; } } return null; },
    ustGuncelle: () => {}, cizKoru: () => { c.ciz(); }, yukle: () => { c.yukleSay++; return Promise.resolve(true); },
    a: {
      istek(u, m, g, s) { c.istekler.push({ u, m, n: arguments.length, s }); return new Promise((coz) => { const y = yanit ? yanit(u) : { _s: 200, ok: true }; setTimeout(() => coz(y), 0); }); },
      bildir(m, t) { c.bildirim.push([m, t || '']); not.textContent = m || ''; },
      genelHata(j) { c.genel.push(j); },
    },
    window: {},
    moTetik: (hedef) => { for (const m of MOS.slice()) if (!m.kapali && m.hedefler.includes(hedef)) m.cb([]); },
  };
  if (!moYok) c.window.MutationObserver = class { constructor(cb) { this.cb = cb; this.hedefler = []; MOS.push(this); } observe(x) { this.hedefler.push(x); } disconnect() { this.kapali = true; } };
  if (!kitYok) c.window.ck = kit(bolge, c);
  c.MOS = MOS;
  vm.createContext(c);
  vm.runInContext([...UST.map((b) => kes(JS, b)), M_SATIR(), kes(JS, 'function limAl('), ...SOSYAL.map((b) => kes(JS, b)),
    'function baslikId(t){return \'rr-t-\'+idK(t.id)+\'-b\'}', 'function rBaslikId(r){return \'rr-r-\'+idK(r.id)+\'-b\'}',
    "function sec(rr,id,kid){return '[data-rr=\"'+rr+'\"][data-id=\"'+esc(id)+'\"]'+(kid!=null?'[data-kid=\"'+esc(kid)+'\"]':'')}",
    /* sade çizim: takip başlığı + Sil; rakip bloğu + gönderi satırları (rrux13: Sil "Diğer" menüsünde; odak menünün tetiğine) */
    `function ciz(){cizSay++;govde.textContent='';durum.takipler.forEach(function(t){var s=el('section','rr-takip',null,{'data-takip':str(t.id)}),bas=el('div','rr-takip__bas');
      bas.appendChild(el('h2',null,t.firma,{id:baslikId(t),tabindex:'-1'}));bas.appendChild(el('button',null,'Sil',{'data-rr':'takip-sil','data-id':str(t.id)}));s.appendChild(bas);
      var so=sonuclar[str(t.id)];if(so&&so.v){if(so.el.getAttribute('role')==='alert')so.el.setAttribute('role','status');s.appendChild(so.el)}
      t.rakipler.forEach(function(r){var w=el('div','rr-rakip',null,{'data-rakip':str(r.id)});w.appendChild(el('h3',null,r.ad,{id:rBaslikId(r),tabindex:'-1'}));
        r.kayitlar.forEach(function(k){var li=el('li','rr-satir'),o={'data-id':str(r.id),'data-kid':str(k.id)};li.appendChild(el('button',null,'Diğer',Object.assign({'data-rr':'diger'},o)));li.appendChild(el('button',null,'Sil',Object.assign({'data-rr':'kayit-sil'},o)));w.appendChild(li)});s.appendChild(w)});
      govde.appendChild(s)})}`,
    'function kartBul(id){return $(\'.rr-takip[data-takip="\'+esc(id)+\'"]\',govde)}',
    F('takipBul', 'rakipBul', 'kayitBul', 'silAnahtar', 'geriKoy', 'silSecici', 'toastVer', 'sayfaHatasi', 'hataCoz', 'erkenMetin', 'hataGoster', 'ilkOge', 'silToast', 'silToastBitir',
      'geriAl', 'silAc', 'silGonder', 'onceSil', 'ozetYaz', 'kodlu', 'rakipTakip', 'sonucKutu', 'sonucBekle', 'sonucYaz', 'sonucGoster', 'sonucSil', 'sonucCiz', 'rakipGit',
      'escKaydol', 'silSorKayit', 'silSorAc', 'silSorKapat', 'kartDegis')].join('\n'), c);
  c.ciz();
  c.dugme = (s) => hepsi(govde, s)[0];
  c.aktif = () => belge.aktif;
  c.toastEl = () => hepsi(bolge, '.ck-toast');
  return c;
}

/* ---------- 2) Silindi + Geri al toast'u ---------- */
test('rrux5 silme: "Silindi." + "Geri al" eylemli kit toast’u (süre verilmez: kalıcı); #not kullanılmaz; istek toast kapanana dek gitmez', async () => {
  for (const en of [false, true]) {
    const c = ortam({ en, takipler: [TAK(1), TAK(2)] });
    c.silAc('takip', 1, null, c.dugme('[data-rr="takip-sil"][data-id="1"]'));
    assert.equal(c.toastlar.length, 1);
    const t = c.toastlar[0];
    assert.equal(t.o.metin, en ? 'Deleted.' : 'Silindi.'); assert.equal(t.o.tur, 'basari'); assert.equal(t.o.eylem, en ? 'Undo' : 'Geri al');
    assert.ok(!('sure' in t.o), 'eylemli toast kendiliğinden kapanmaz (kit: eylem varsa sure yok sayılır; biz de vermeyiz)');
    assert.deepEqual(c.bildirim, [], '#not boş'); assert.equal(c.not.textContent, '');
    await bekle(5);
    assert.equal(c.istekler.length, 0, 'Geri al süresince istek yok');
    assert.equal(c.bekleyen.g.api, t, 'bekleyen silme toast’a bağlı'); assert.equal(c.silT, c.bekleyen.g);
    /* odak: silinen kartın yerindeki başlık (sonraki kart) */
    assert.equal(c.aktif().id, 'rr-t-2-b');
  }
});

test('rrux5 silme: toast kapanınca (Kapat / Esc → data-cikis) silme isteği gider; toast bir kez kapanır', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(5, 1, [KAY(21, 5), KAY(22, 5)])])] });
  c.silAc('kayit', 5, 21, c.dugme('[data-rr="kayit-sil"][data-kid="21"]'));
  const t = c.toastlar[0];
  t.kapat();
  assert.equal(c.bekleyen, null, 'silGonder çağrıldı');
  await bekle(5);
  assert.deepEqual(c.istekler.map((x) => [x.u, x.n]), [['/app/radarkayit/21/delete', 3]]);
  assert.equal(t.kapandi, 1);
  assert.ok(c.MOS.every((m) => m.kapali), 'gözlemci kapandı');
  /* odak: aynı sıradaki gönderinin Diğer düğmesi (silinenin yerine gelen; rrux13: Sil menüde) */
  assert.equal(c.aktif().getAttribute('data-kid'), '22'); assert.equal(c.aktif().getAttribute('data-rr'), 'diger');
});

test('rrux5 Geri al: öğe yerine döner, istek gitmez, odak geri konan öğenin Sil düğmesine, "Geri alındı." başarı toast’u', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(5, 1, [KAY(21, 5), KAY(22, 5)])])] });
  c.silAc('kayit', 5, 21, c.dugme('[data-rr="kayit-sil"][data-kid="21"]'));
  const t = c.toastlar[0];
  t.eylem();
  await bekle(5);
  assert.equal(c.istekler.length, 0, 'silme gitmedi');
  assert.deepEqual(c.durum.takipler[0].rakipler[0].kayitlar.map((x) => x.id), [21, 22]);
  assert.equal(c.aktif().getAttribute('data-kid'), '21', 'odak geri konan gönderinin Diğer düğmesinde (rrux13: Sil menüde)'); assert.equal(c.aktif().getAttribute('data-rr'), 'diger');
  assert.equal(t.kapandi, 1, 'Geri al toast’u kapandı');
  assert.equal(c.toastlar.length, 2); assert.equal(c.toastlar[1].o.metin, 'Geri alındı.'); assert.equal(c.toastlar[1].o.tur, 'basari');
  assert.equal(c.bekleyen, null); assert.equal(c.silT, null);
  /* takip geri al: odak takip Sil düğmesine; kit odakGeri (toast kapanırken) geri konan yerden hesaplanır */
  const k = ortam({ takipler: [TAK(1), TAK(2)] });
  k.silAc('takip', 2, null, k.dugme('[data-rr="takip-sil"][data-id="2"]'));
  assert.equal(k.toastlar[0].o.odakGeri.id, 'rr-t-1-b', 'son kart silinince bir önceki başlık');
  k.toastlar[0].eylem(); await bekle(5);
  assert.deepEqual(k.durum.takipler.map((x) => x.id), [1, 2]);
  assert.equal(k.aktif().getAttribute('data-rr'), 'takip-sil'); assert.equal(k.aktif().getAttribute('data-id'), '2');
});

test('rrux5 silme yoldayken Geri al etkisiz (aria-disabled, tık yakalanır); yanıt gelince toast kapanır; sonraki silme öncekini gönderir', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(5, 1, [KAY(21, 5), KAY(22, 5)])])] });
  c.silAc('kayit', 5, 21, c.dugme('[data-rr="kayit-sil"][data-kid="21"]'));
  const t = c.toastlar[0], eb = hepsi(t.el, '.ck-toast__eylem')[0];
  /* yazma akışı (gönderi ekle / tara / beğen) önce silmeyi gönderir */
  let yazdi = 0; c.onceSil(null, () => { yazdi++; });
  assert.equal(eb.getAttribute('aria-disabled'), 'true');
  const yakala = t.el.dinle.find((x) => x[0] === 'click' && x[2] === true);
  assert.ok(yakala, 'tık yakalama (capture) dinleyicisi');
  let durdu = 0; yakala[1]({ target: { closest: () => eb }, preventDefault() { durdu++; }, stopPropagation() { durdu++; } });
  assert.equal(durdu, 2, 'etkisiz Geri al tıkı kite ulaşmaz');
  await bekle(5);
  assert.equal(yazdi, 1); assert.equal(t.kapandi, 1, 'silme sunucuya ulaştı: toast kalktı (artık geri alınamaz)');
  assert.deepEqual(c.istekler.map((x) => x.u), ['/app/radarkayit/21/delete'], 'silme yazmadan önce (rrux1)');
  /* iki silme art arda: ilki gider, ilk toast kapanır; ikincinin toast’u durur */
  c.silAc('kayit', 5, 22, c.dugme('[data-rr="kayit-sil"][data-kid="22"]'));
  const t2 = c.toastlar.at(-1);
  const r = c.durum.takipler[0].rakipler[0]; r.kayitlar.push(KAY(23, 5)); c.ciz();
  c.silAc('kayit', 5, 23, c.dugme('[data-rr="kayit-sil"][data-kid="23"]'));
  assert.equal(t2.kapandi, 1, 'önceki silmenin toast’u kapandı'); assert.equal(c.toastlar.at(-1).kapandi, 0, 'yeni toast duruyor');
  await bekle(5);
  assert.deepEqual(c.istekler.map((x) => x.u), ['/app/radarkayit/21/delete', '/app/radarkayit/22/delete']);
});

test('rrux5 silme hatası (rrux1 Sonraki iş): Şimdi tara / Beğen öncesi silme 500 → hata toast’u (kodsuz, kalıcı), öğe geri döner; #not boş', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(5, 1, [KAY(21, 5)])])], yanit: () => ({ _s: 500, ok: false, error: 'server' }) });
  c.silAc('kayit', 5, 21, c.dugme('[data-rr="kayit-sil"][data-kid="21"]'));
  let yazdi = 0; c.onceSil(null, () => { yazdi++; });
  await bekle(5);
  assert.equal(yazdi, 0);
  assert.deepEqual(c.durum.takipler[0].rakipler[0].kayitlar.map((x) => x.id), [21]);
  const h = c.toastlar.at(-1);
  assert.equal(h.o.metin, 'Silinemedi, listeye geri eklendi.'); assert.equal(h.o.tur, 'hata'); assert.ok(!('sure' in h.o));
  assert.equal(c.toastlar[0].kapandi, 1, 'Silindi toast’u kalktı'); assert.deepEqual(c.bildirim, []);
});

test('rrux5 kit yoksa (eski önbellek / kit yüklenmedi): silme hemen gider, "Silindi." bildirim kutusunda; toastVer bildirime düşer', async () => {
  const c = ortam({ takipler: [TAK(1), TAK(2)], kitYok: true });
  c.silAc('takip', 1, null, c.dugme('[data-rr="takip-sil"][data-id="1"]'));
  assert.deepEqual(c.bildirim, [['Silindi.', 'ok']]);
  await bekle(5); assert.deepEqual(c.istekler.map((x) => x.u), ['/app/radartakip/1/delete']);
  c.toastVer('Takibe alındı.', 'basari'); c.toastVer('Eksik', 'bilgi', 0); c.toastVer('Olmadı', 'hata');
  assert.deepEqual(c.bildirim.slice(1), [['Takibe alındı.', 'ok'], ['Eksik', 'uyari'], ['Olmadı', 'hata']]);
  const m = ortam({ takipler: [TAK(1)], moYok: true });
  m.silAc('takip', 1, null, m.dugme('[data-rr="takip-sil"][data-id="1"]'));
  assert.equal(m.toastlar.length, 0); assert.equal(m.bekleyen, null, 'MutationObserver yoksa da silme kaybolmaz');
});

/* ---------- #not yalnız sayfa düzeyi ---------- */
test('rrux5 hataGoster: oturum/ağ → genelHata; deneme ve plan → #not (sayfa düzeyi); öteki hatalar toast (kodsuz)', () => {
  const c = ortam();
  c.hataGoster({ _s: 401 }); assert.equal(c.genel.length, 1);
  c.hataGoster({ _s: 403, error: 'trial_ended' }); c.hataGoster({ _s: 403, error: 'plan' });
  assert.deepEqual(c.bildirim, [[c.M.deneme, 'hata'], [c.M.plan, 'hata']]);
  c.hataGoster({ _s: 500, error: 'server' }); c.hataGoster({ _s: 404, yok: 'rakip' });
  assert.deepEqual(c.toastlar.map((t) => [t.o.metin, t.o.tur]), [[c.M.genel, 'hata'], [c.M.yok, 'hata']]);
  assert.ok(!c.toastlar.some((t) => /Kod|server|\(/.test(t.o.metin)), 'toast kod yazmaz');
  assert.equal(c.bildirim.length, 2);
});

test('rrux5 başarı toast’ları: Takibe alındı / Kaydedildi / Gönderi eklendi ayrı toast; eksik rakip uyarısı kalıcı bilgi toast’u; a.bildir yalnız sayfa düzeyi', () => {
  const tk = kes(JS, '  function takipKaydet(');
  assert.ok(tk.includes("toastVer(eski?L('Kaydedildi.','Saved.'):L('Takibe alındı.','Tracking started.'),'basari');return}"), 'takip kaydı başarı toast’u');
  assert.ok(tk.includes("if(sayi(j.eksik,0)>0){toastVer(L('Kaydedildi; '+j.eksik+' yeni rakip eklenemedi (en çok 6). Listeyi kontrol et.'") && tk.includes("'bilgi',0);return}"), 'eksik rakip: kalıcı bilgi toast’u (sure 0)');
  const kk = kes(JS, '  function kayitKaydet(');
  assert.ok(kk.includes("toastVer(L('Gönderi eklendi.','Post added.'),'basari')"));
  /* a.bildir yalnız: hataGoster'in sayfa düzeyi dalı + kit yoksa yedek (toastVer, silToast) */
  const bildir = JS.match(/a\.bildir\(/g) || [];
  assert.equal(bildir.length, 3, 'a.bildir üç yerde');
  assert.ok(kes(JS, '  function hataGoster(').includes("if(sayfaHatasi(h)){a.bildir(h.m,'hata');return}toastVer(h.m,'hata')"));
  assert.ok(kes(JS, '  function sayfaHatasi(').includes('return !!(h.genel||h.plan||h.m===M.deneme)'));
  /* metinler aynı (yeni dize yok): */
  for (const m of ["L('Silindi.','Deleted.')", "L('Geri al','Undo')", "L('Geri alındı.','Restored.')", "L('Gönderi eklendi.','Post added.')"]) assert.ok(JS.includes(m), m);
});

/* ---------- 1) Kart içi sonuç ---------- */
test('rrux5 kart içi sonuç: tarama başında iskelet (aria-busy, yer ayrılır); bitişte ck-uyari --ok, role status, eylem şeridinin altında', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1)]), TAK(2)] });
  const t = c.durum.takipler[0];
  c.sonucBekle(t);
  const k = c.dugme('.rr-takip[data-takip="1"]'), x = hepsi(k, '.rr-sonuc')[0];
  assert.ok(x, 'kartta bölge'); assert.equal(k.children.indexOf(x), 1, 'eylem şeridinden (rr-takip__bas) hemen sonra');
  assert.equal(x.getAttribute('aria-busy'), 'true'); assert.match(x.className, /rr-sonuc--bekle/);
  assert.equal(hepsi(x, '.ck-iskelet').length, 2, 'iki satırlık iskelet (dar ekranda iki satır; geniş ekranda ikincisi CSS ile gizli)');
  assert.ok(hepsi(x, '.ck-iskelet').every((s) => s.getAttribute('aria-hidden') === 'true'));
  c.sonucYaz(t, { tur: 'ok', m: 'Tarama bitti: 1 rakip tarandı. Bu taramada yeni içerik yok.' });
  assert.match(x.className, /rr-sonuc--bekle/, 'içerik 50 ms sonra (kart çizildikten sonra) yazılır');
  await bekle(70);
  assert.equal(x.className, 'ck-uyari rr-sonuc ck-uyari--ok'); assert.equal(x.getAttribute('role'), 'status'); assert.equal(x.getAttribute('aria-busy'), null);
  assert.equal(x.textContent, 'Tarama bitti: 1 rakip tarandı. Bu taramada yeni içerik yok.');
  assert.equal(hepsi(x, 'button').length, 0, 'ikinci satır yalnız gerekirse');
});

test('rrux6 (inceleme 2): hiç taranmamış takipte tarama başlayınca ilk tarama notu kalkar, düğme ona bağlı kalmaz; bekleme kutusu yerine geçer', () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1)]), TAK(2)] });
  const t = c.durum.takipler[0], k = c.dugme('.rr-takip[data-takip="1"]');
  const tb = c.el('button', null, 'Şimdi tara', { 'data-rr': 'tara', 'data-id': '1', 'aria-describedby': 'rr-t-1-tara' });
  k.children[0].appendChild(tb);
  const nt = c.el('p', 'ince rr-not', 'İlk tarama sırada. Beklemek istemezsen “Şimdi tara”.', { id: 'rr-t-1-tara' });
  k.appendChild(nt);
  c.sonucBekle(t);
  assert.equal(nt.parentNode, null, 'not kalktı'); assert.equal(tb.getAttribute('aria-describedby'), null, 'meşgul düğme nota bağlı değil');
  assert.equal(k.children.indexOf(hepsi(k, '.rr-sonuc')[0]), 1, 'bekleme kutusu eylem şeridinin hemen altında');
  // notu olmayan kartta (ya da ikinci çağrıda) bir şey bozulmaz
  c.sonucBekle(t); assert.equal(hepsi(k, '.rr-sonuc').length, 1);
});

test('rrux5 kart içi sonuç: kart yeniden çizilince korunur (aynı öğe), sonraki taramada iskelete döner, sonucSil ile kalkar', async () => {
  const c = ortam({ takipler: [TAK(1), TAK(2)] });
  const t = c.durum.takipler[0];
  c.sonucBekle(t); c.sonucYaz(t, { tur: 'ok', m: 'Bitti.' }); await bekle(70);
  const x = c.sonuclar['1'].el;
  c.ciz();
  assert.equal(hepsi(c.dugme('.rr-takip[data-takip="1"]'), '.rr-sonuc')[0], x, 'yeni kartta aynı bölge');
  assert.equal(x.textContent, 'Bitti.');
  assert.equal(hepsi(c.dugme('.rr-takip[data-takip="2"]'), '.rr-sonuc').length, 0, 'öteki kartta sonuç yok');
  c.sonucBekle(t); assert.match(x.className, /rr-sonuc--bekle/); assert.equal(x.textContent, '', 'yeni tarama eski sonucu kaldırır');
  c.sonucSil(t); assert.equal(c.sonuclar['1'], undefined); assert.equal(x.parentNode, null);
  c.ciz(); assert.equal(hepsi(c.govde, '.rr-sonuc').length, 0);
  /* sayfa yenilenince harita boş başlar */
  assert.match(JS, /,sonuclar=\{\},silT=null,kayitTetik=null,formEsc=null,silSorEsc=null;/);
});

test('rrux5 kart içi sonuç: okunamayan kaynak → --uyari + ilgili rakibe giden bağlantı; ikinci satır + Gönderi ekle; hata → --hata, role alert, kod ayrı satırda', async () => {
  for (const en of [false, true]) {
    const c = ortam({ en, takipler: [TAK(1, [RAK(11, 1), RAK(13, 1)])] });
    const t = c.durum.takipler[0];
    c.sonucBekle(t);
    c.sonucYaz(t, { tur: 'uyari', m: 'Tarama bitti.', git: [{ m: en ? 'Couldn’t read the source for 1 competitor.' : '1 rakibin kaynağı okunamadı.', rid: 13 }], ek: 'Atlandı.', m2: en ? 'You can add Instagram posts yourself.' : 'Instagram gönderilerini elle ekleyebilirsin.', rid: 11, ad: 'Rakip 11' });
    await bekle(70);
    const x = c.sonuclar['1'].el;
    assert.equal(x.className, 'ck-uyari rr-sonuc ck-uyari--uyari'); assert.equal(x.getAttribute('role'), 'status');
    const p = hepsi(x, 'p.ck-uyari__metin');
    assert.equal(p.length, 2, 'en çok iki satır');
    const a = hepsi(p[0], 'a.rr-sonuc__git')[0];
    assert.equal(a.getAttribute('href'), '#rr-r-13-b'); assert.equal(a.getAttribute('data-rr'), 'sonuc-git'); assert.equal(a.getAttribute('data-id'), '13');
    assert.equal(p[0].textContent, 'Tarama bitti. ' + a.textContent + ' Atlandı.');
    const b = hepsi(x, '.ck-uyari__eylem button')[0];
    assert.equal(b.getAttribute('class'), 'btn btn-cizgi btn-kucuk', 'birincil değil (amber tek)');
    assert.equal(b.getAttribute('data-rr'), 'sonuc-kayit'); assert.equal(b.getAttribute('data-id'), '11');
    assert.equal(b.getAttribute('aria-label'), (en ? 'Add post: ' : 'Gönderi ekle: ') + 'Rakip 11');
    assert.equal(b.textContent, en ? 'Add post' : 'Gönderi ekle');
  }
  const c = ortam({ takipler: [TAK(1)] });
  const t = c.durum.takipler[0];
  c.sonucBekle(t); c.sonucYaz(t, { tur: 'hata', m: 'Bir sorun oldu. Biraz sonra yeniden dene.', kod: 'server' }); await bekle(70);
  const x = c.sonuclar['1'].el;
  assert.equal(x.className, 'ck-uyari rr-sonuc ck-uyari--hata'); assert.equal(x.getAttribute('role'), 'alert');
  assert.equal(hepsi(x, 'p.ck-durum__kod')[0].textContent, 'Kod: server', 'kod yalnız ck-durum__kod satırında');
  assert.equal(hepsi(x, 'p.ck-uyari__metin')[0].textContent, 'Bir sorun oldu. Biraz sonra yeniden dene.');
});

test('rrux5 bağlantı: rakibe gider (kapalı "Son tarama" açılır), adres çubuğu değişmez; olay devri sonuc-git / sonuc-kayit', () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  const k = c.dugme('.rr-takip[data-takip="1"]'), dt = new El('details'); dt.setAttribute('class', 'rr-son'); dt.open = false; k.appendChild(dt);
  c.rakipGit(11);
  assert.equal(dt.open, true); assert.equal(c.acikMap['1'], true); assert.equal(c.aktif().id, 'rr-r-11-b');
  assert.ok(JS.includes("else if(rr==='sonuc-git'){e.preventDefault();rakipGit(id)}"));
  /* Gönderi ekle (sonuçtaki) diyaloğu açar; kayıttan sonra odak açan düğmeye (kayitTetik) */
  assert.ok(kes(JS, '  function kayitAc(').includes("kayitTetik=tetik&&tetik.getAttribute?tetik.getAttribute('data-rr'):null;"));
  assert.ok(kes(JS, '  function kayitKaydet(').includes("kapatOdak(dK,function(){return (kayitTetik&&$(sec(kayitTetik,r.id),govde))||$(sec('kayit-ekle',r.id),govde)})"));
});

test('rrux5 tara: sonuç kart içinde (sonucYaz), başta iskelet (sonucBekle); hiç taranmadıysa sayfa düzeyi hata #not, öteki tek hata kartta; takip silindiyse sessiz', () => {
  const T = kes(JS, '  function tara(');
  assert.ok(T.includes('ilerlemeYaz(t);sonucBekle(t);'), 'yer baştan ayrılır (CLS)');
  assert.ok(T.includes('if(!g){sonucSil(t);return}'), 'rrux4 #7: takip silindiyse (Geri al toast’u duruyor) sonuç yazılmaz');
  assert.ok(T.includes("else if(dur&&!ok){if(!sayfaHatasi(dur.h))v={tur:dur.h.kod!=null?'hata':'uyari',m:dur.h.m,kod:dur.h.kod}}"));
  assert.ok(T.includes('if(v)sonucYaz(t,v);else if(dur)hataGoster(dur.j,dur.h);'), 'sayfa düzeyi hata (oturum/plan/deneme) #not’ta');
  assert.ok(!/a\.bildir\(|\.toast\(|toastVer\(/.test(T), 'tara toast / #not yazmaz (sonuç başka takibin Geri al’ını ezmez)');
  /* rrux4 #6: "Yeni: n" (7 gün) rozetiyle çelişmesin */
  assert.ok(kes(JS, '  function sonucMetin(').includes("'Tarama bitti: '+ok+' rakip tarandı. Bu taramada yeni içerik yok.'"));
  /* takipCiz bölgeyi eylem şeridinin altına taşır */
  assert.ok(kes(JS, '  function takipCiz(').includes("ekle(bas,sol,ey);s.appendChild(bas);"));
  assert.ok(kes(JS, '  function takipCiz(').includes("var so=sonuclar[id];if(so&&so.v){if(so.el.getAttribute('role')==='alert')so.el.setAttribute('role','status');s.appendChild(so.el)}"));
});

test('rrux5 sonucGoster: sonuç görünmüyorsa en yakın kenara kaydırılır; yalnız odak bu kartta / body’de iken (arama kutusundaki kullanıcı yerinde kalır)', async () => {
  const c = ortam({ takipler: [TAK(1), TAK(2)] });
  const kay = []; El.prototype.scrollIntoView = function (o) { kay.push([this, o]); };
  c.window.matchMedia = () => ({ matches: true });
  try {
    const t = c.durum.takipler[1];
    c.sonucBekle(t); c.sonucYaz(t, { tur: 'ok', m: 'Bitti.' }); await bekle(70);
    assert.equal(kay.length, 1); assert.deepEqual({ ...kay[0][1] }, { block: 'nearest', behavior: 'auto' }, 'azaltılmış hareket: anında');
    const ara = new El('input'); c.body.appendChild(ara); ara.focus();
    c.sonucBekle(t); c.sonucYaz(t, { tur: 'ok', m: 'Bitti.' }); await bekle(70);
    assert.equal(kay.length, 1, 'odak arama kutusundayken kaydırılmaz');
    c.dugme('[data-rr="takip-sil"][data-id="2"]').focus();
    c.sonucBekle(t); c.sonucYaz(t, { tur: 'ok', m: 'Bitti.' }); await bekle(70);
    assert.equal(kay.length, 2, 'odak kartın içindeyken kaydırılır');
  } finally { delete El.prototype.scrollIntoView; }
});

/* ---------- inceleme düzeltmeleri ---------- */
test('rrux5 inceleme 1: satır içi silme onayı Esc zincirine kaydolur (yalnız odak içindeyken açık); kapanış yeniden çizmez, tetik yerinde kalır, odak ona', () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1, [KAY(31, 11)])]), TAK(2)] });
  const kayit = [];
  c.window.ckOdak = { aciklik(tetik, panel, o) { const k = { tetik, panel, o, sil: 0 }; kayit.push(k); return () => { k.sil++; }; } };
  c.silSorAc('1');
  assert.equal(c.silSor, '1'); assert.equal(kayit.length, 1);
  const k = kayit[0], tb = c.dugme('[data-rr="takip-sil"][data-id="1"]');
  assert.equal(k.tetik, tb, 'tetik: kartın Sil düğmesi'); assert.equal(k.panel, '.rr-sil-sor');
  /* sahte onay grubu (sade çizim çizmez) */
  const sq = new El('div'); sq.setAttribute('class', 'rr-sil-sor'); const vz = new El('button'); sq.appendChild(vz); tb.parentNode.parentNode.appendChild(sq);
  vz.focus(); assert.equal(k.o.acikMi(), true, 'odak onaydayken açık');
  c.dugme('[data-rr="takip-sil"][data-id="2"]').focus(); assert.equal(k.o.acikMi(), false, 'başka yerdeki Esc onayı kapatmaz (eski davranış)');
  vz.focus();
  const cs = c.cizSay;
  k.o.kapat();
  assert.equal(c.silSor, null); assert.equal(k.sil, 1, 'kayıt silinir');
  assert.equal(c.cizSay, cs, 'kapanış yeniden çizmez: zincirin kapatmadan önce bulduğu tetik bağlı kalır');
  assert.equal(sq.parentNode, null, 'onay kalktı'); assert.ok(tb.isConnected); assert.equal(c.aktif(), tb, 'odak Sil düğmesine');
  /* takip silinince (Evet, sil) kayıt da silinir */
  c.silSorAc('1'); assert.equal(kayit.length, 2);
  c.silAc('takip', '1', null, c.dugme('[data-rr="takip-sil"][data-id="1"]'));
  assert.equal(kayit[1].sil, 1); assert.equal(c.silSor, null);
});

test('rrux5 inceleme 1: Benzerini oluştur menüsü ve takip formu Esc zincirine kaydolur; kök Esc kapattığını kite iletmez (kalıcı toast açık kalır), arama kutusu yalnız yazıyı siler', () => {
  const BA = kes(JS, '  function benzerAc('), BK = kes(JS, '  function benzerKapat('), FA = kes(JS, '  function formAc('), FK = kes(JS, '  function formKapat(');
  assert.ok(BA.includes("acik.esc=escKaydol(b,m,function(){benzerKapat(true)},function(){return !!acik&&acik.m===m});"));
  assert.ok(BK.includes('if(o.esc)o.esc();'), 'menü kapanınca kayıt silinir');
  assert.ok(FA.includes("formEsc=escKaydol(formTetik,formK,function(){formKapat(true)},function(){return !formK.hidden&&durum.takipler.length>0&&formK.contains(d.activeElement)});"),
    'form: yalnız odak içindeyken; boş durumda (tetik kapanışta yeniden çizilir) kök dinleyicisine kalır');
  assert.ok(FK.includes('if(formEsc){formEsc();formEsc=null}'));
  /* tetiklerin id'si: zincir yeniden çizilen tetiği id ile bulur */
  const TC = kes(JS, '  function takipCiz(');
  assert.ok(TC.includes("dzB.id='rr-t-'+idK(id)+'-duzenle';tsB.id='rr-t-'+idK(id)+'-sil';"));
  assert.ok(JS.includes("{type:'button',id:'rr-ekle','data-rr':'ekle',") && JS.includes("{type:'button',id:'rr-ekle-bos','data-rr':'ekle',"));
  /* kök dinleyicisi defaultPrevented'a bakmaz (zincirin 4. adımı yalnız preventDefault eder); kapattıysa stopPropagation */
  const KD = JS.slice(JS.indexOf("kok.addEventListener('keydown'"), JS.indexOf("d.addEventListener('click'"));
  assert.ok(!/defaultPrevented/.test(KD));
  assert.ok(KD.includes("if(e.target===araI){if(araI.value){araI.value='';sorgu='';araUygula(true)}else kapandi=false}"));
  assert.ok(KD.includes('if(kapandi){e.preventDefault();e.stopPropagation()}'));
});

test('rrux5 inceleme 2: elle eklenecek kanal varsa (Instagram ya da otomatik okunmayan LinkedIn) iskelet ikinci satırı ve Gönderi ekle yerini de ayırır', () => {
  const durumlar = [
    [RAK(11, 1, [], { ig: '@ornek' }), true],
    [RAK(12, 1, [], { li: 'https://www.linkedin.com/company/x/', durum: { li_oto: false } }), true],
    [RAK(13, 1, [], { li: 'https://www.linkedin.com/company/x/', durum: { li_oto: true, li_hata: 'authwall' } }), true],
    [RAK(14, 1, [], { li: 'https://www.linkedin.com/company/x/', durum: { li_oto: true, li_hata: '' } }), false],
    [RAK(15, 1), false],
  ];
  for (const [r, elle] of durumlar) {
    const c = ortam({ takipler: [TAK(1, [r])] });
    c.sonucBekle(c.durum.takipler[0]);
    const x = c.sonuclar['1'].el;
    assert.equal(hepsi(x, '.ck-iskelet.rr-sonuc__isk').length, elle ? 3 : 2, r.id);
    assert.equal(hepsi(x, '.rr-sonuc__isk--m2').length, elle ? 1 : 0, r.id);
    const ey = hepsi(x, '.ck-uyari__eylem')[0];
    assert.equal(!!ey, elle, r.id);
    if (ey) { const b = hepsi(ey, '.ck-iskelet.rr-sonuc__isk-btn')[0]; assert.ok(b); assert.equal(b.getAttribute('aria-hidden'), 'true'); }
  }
});

test('rrux5 inceleme 3: hata sonucu bir kez duyurulur (role alert); kart yeniden çizilince aynı öğe status olur (yeniden okunmaz)', async () => {
  const c = ortam({ takipler: [TAK(1), TAK(2)] });
  const t = c.durum.takipler[0];
  c.sonucBekle(t); c.sonucYaz(t, { tur: 'hata', m: 'Bir sorun oldu. Biraz sonra yeniden dene.', kod: 'server' }); await bekle(70);
  const x = c.sonuclar['1'].el;
  assert.equal(x.getAttribute('role'), 'alert');
  c.ciz();
  assert.equal(hepsi(c.dugme('.rr-takip[data-takip="1"]'), '.rr-sonuc')[0], x);
  assert.equal(x.getAttribute('role'), 'status'); assert.match(x.className, /ck-uyari--hata/, 'görünüm aynı');
  c.sonucBekle(t); c.sonucYaz(t, { tur: 'hata', m: 'Yine.', kod: 'server' }); await bekle(70);
  assert.equal(x.getAttribute('role'), 'alert', 'yeni hata yine duyurulur');
});

test('rrux5 inceleme 6: "k rakibin kaynağı okunamadı." bağlantısındaki rakip artık yoksa liste yenilenir ve "artık yok" hata toast’u çıkar', async () => {
  const c = ortam({ takipler: [TAK(1, [RAK(11, 1)])] });
  c.rakipGit(99);
  assert.equal(c.yukleSay, 1);
  await bekle(5);
  const t = c.toastlar.at(-1);
  assert.equal(t.o.metin, 'Bu kayıt artık yok; liste yenilendi.'); assert.equal(t.o.tur, 'hata');
});

/* ---------- CSS + kapsam + ?v ---------- */
test('rrux5 CSS: kart içi sonuç kit ck-uyari üstüne yalnız aralık; iskelet; dar ekranda düğme alta; dokunmatikte ≥ 44 px; renk sabiti yok', () => {
  const kurallar = CSS.split('}').filter((k) => /rr-sonuc/.test(k));
  assert.ok(kurallar.length >= 6);
  for (const k of kurallar) assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|!important/i.test(k), k);
  assert.match(CSS, /\.rr-sonuc__isk\{width:100%;height:var\(--ck-s12\);margin-block:var\(--ck-s4\)\}/);
  assert.match(CSS, /@media \(min-width:561px\) and \(max-width:1023px\)\{\.rr-sonuc__isk--2\{display:none\}\}/); /* tas2-radar: masaüstünde firma kartı dar panelde, sonuç yine iki satır */
  assert.match(CSS, /\.rr-sonuc\{flex-wrap:wrap;[\s\S]*\.rr-sonuc>\.ck-uyari__eylem\{flex:1 0 100%;/); /* tas2-radar: panel dar, düğme her genişlikte altta */
  assert.match(CSS, /@media \(pointer:coarse\),\(max-width:560px\)\{\s*\.rr-sonuc__git\{display:inline-block;padding-block:var\(--ck-s12\);margin-block:calc\(0px - var\(--ck-s12\)\)\}/);
  assert.match(CSS, /\.rr-sonuc \.btn/, 'kaba işaretçide düğme min-height listesinde');
  /* inceleme 2, 5, 7 */
  assert.match(CSS, /\.ck-uyari\.rr-sonuc--bekle\{border-color:var\(--line\);background:var\(--yuzey-2\)\}/, 'bekleme zemini nötr');
  assert.match(CSS, /\.rr-sonuc__isk--m2\{width:80%;margin-top:calc\(var\(--ck-s4\) \+ var\(--ck-s2\)\)\}/);
  assert.match(CSS, /\.rr-sonuc__isk-btn\{width:8\.5rem;height:var\(--kontrol-k\)\}/);
  assert.match(CSS, /\.rr-sonuc__git:has\(~\.rr-sonuc__git\)\{padding-bottom:0;margin-bottom:0\}\s*\.rr-sonuc__git~\.rr-sonuc__git\{padding-top:0;margin-top:0\}\s*\.rr-sonuc__isk-btn\{height:var\(--dokunma\)\}/);
});

test('rrux5 kapsam: yeni dizeler TR + EN; ağ yalnız a.istek; HTML dizesi / satır içi stil yok; J ≤ 900; kit / smc-hesap değişmedi', () => {
  const yeni = F('toastVer', 'sayfaHatasi', 'ilkOge', 'silToast', 'silToastBitir', 'geriAl', 'elleSatir', 'sonucKutu', 'sonucBekle', 'sonucYaz', 'sonucGoster', 'sonucSil', 'sonucCiz', 'rakipGit');
  assert.doesNotMatch(yeni, /fetch\(|innerHTML|insertAdjacentHTML|confirm\(|\.style\b|viral|kilitliMi|fiyat|iyzico/i);
  assert.ok(!/\\'/.test(yeni) && !/"[^"\n]*'[^"\n]*"/.test(yeni), 'düz kesme işareti yok (’)');
  for (const m of [" Bu taramada yeni içerik yok.'", " No new content in this scan.'", "L(hz+' rakibin kaynağı okunamadı.','Couldn’t read the source for '", "L(liHz+' rakibin LinkedIn sayfası okunamadı.','Couldn’t read the LinkedIn page for '",
    "L('Gönderi ekle: ','Add post: ')", "L('Kod: ','Code: ')", "L(kn+' gönderilerini elle ekleyebilirsin.','You can add '+kn+' posts yourself.')"]) assert.ok(JS.includes(m), m);
  assert.ok(JS.split('\n').length <= 900);
  assert.ok(!/data-rr-not|L\('Kapat','Dismiss'\)/.test(JS), 'eski #not düğmeleri (Kapat, Gönderi ekle) kalktı');
});

test('rrux5 ?v: rakip-radar.js + rakip-radar.css güncel (TR + EN); eski f18 / f17 / f16 / f15 / f8 / f7 yok', () => {
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/rakip-radar.js?v=f28" defer></script>'), d);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/rakip-radar.css?v=f16">'), d);
    assert.ok(!/rakip-radar\.js\?v=f1[5678]"|rakip-radar\.css\?v=f[78]"/.test(h), d + ': eski sürüm yok');
  }
});
