// SMC AI Video AX12 (23.12, YOL av2ux "AX12 [A] Üretim beklemesi II: ilerleme önizleme alanında"; ortak dil O4):
//   A 4.3: üretim süresince sağ sütundaki örnek çerçeve (aivideo-arayuz.js ornek) aynı boyda ck-iskelet tuvaline döner ve AX4'teki
//          aşama listesini (aivideo-asama.js) taşır; "Örnek" filmi durur, rozet ve alt satır gizli. Dar ekranda (<1024) liste eylem
//          satırında düğmenin hemen üstünde (≤860 yapışkan; B07 dışa aktarım ilerlemesiyle aynı yer). Vazgeç / hata / bitişte örnek film
//          geri gelir. Liste tek: aşama duyurusu yok, başlangıç duyurusu tek yerde (aivideo.js duyur(KB.u)).
//   Ek: üretimde yapışık maliyet özeti gizli (eski kural özgüllükte yeniliyordu; 390'da liste ile üst üste iki satır olurdu).
//   İnceleme (20ddf071): (1) ≥1024'te beklerken sağ sütun yapışkan (Ayrıntılar açık + kaydırılmış 1280'de liste ekran dışındaydı);
//   (2) forced-colors'ta iskelet katmanı Canvas (düz GrayText blok değil); (3) tek satır sıkışık liste yalnız ≤860; (4) genişlik dinleyicisi
//   yalnız basla–bitir arasında bağlı (yeni başlangıç ekranları eski örneği tutmaz); (5) maliyet özeti İstemi geliştir'de de gizli (yorum).
// aivideo.js f77, aivideo.css f56, aivideo-arayuz.js f22, aivideo-asama.js f4.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], parentNode: null, className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, type: '' }); const st = {}; this.style = { setProperty: (k, v) => { st[k] = v; } }; }
  ayir(c) { const e = c.parentNode; if (e) e.children = e.children.filter((x) => x !== c); }
  appendChild(c) { this.ayir(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { this.ayir(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  get isConnected() { for (let n = this; n; n = n.parentNode) if (n._belge) return true; return false; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(e) { (this.dinle[e.type] || []).forEach((f) => f.call(this, e)); return true; }
  click() { this.dispatchEvent({ type: 'click' }); }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  getContext() { return {}; }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  sinifli(s) { return this.hepsi((c) => (' ' + c.className + ' ').includes(' ' + s + ' ')); }
}
globalThis.document = { createElement: (ad) => new Dugum(ad), createElementNS: (ns, ad) => new Dugum(ad), activeElement: null };
const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const AR = req(KOK + 'assets/aivideo-arayuz.js'), AS = req(KOK + 'assets/aivideo-asama.js');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), ARS = oku('assets/aivideo-arayuz.js'), ASS = oku('assets/aivideo-asama.js');
const govde = () => { const g = new Dugum('body'); g._belge = true; return g; };

function ornekOrtam(ek = {}) {
  const kuyruk = [], dinle = {};
  const belge = { hidden: false, addEventListener: (t, f) => { dinle[t] = f; }, removeEventListener: (t, f) => { if (dinle[t] === f) delete dinle[t]; } };
  const S = { SABLONLAR: [{ id: 'kanca-3-madde' }], sablonUret: (id, v, o) => ({ ok: true, film: { id, dil: o.dil } }), sahneKareleri: () => [{ bas: 0, kare: 30 }, { bas: 30, kare: 60 }] };
  const M = { olcuSec: () => ({ w: 1080, h: 1920 }), ciz() {} };
  const o = AR.ornek(Object.assign({ M, S, raf: (f) => { kuyruk.push(f); return kuyruk.length; }, caf() {}, belge, genis: true }, ek));
  const g = govde(); g.appendChild(o.kok);
  return { o, f: o.kok, kuyruk, dinle, belge };
}

test('A 4.3 ornek.bekle(true): film durur, çerçeve aynı (tuval yerinde, boyu korunur) + ck-iskelet katmanı; Örnek rozeti ve alt satır gizli; figür aria-busy; yuva döner', () => {
  const r = ornekOrtam(), f = r.f;
  const cer = f.sinifli('av-ornek-cerceve')[0], cv = f.sinifli('av-tuval')[0], rz = f.sinifli('av-rozet')[0], cap = f.sinifli('av-ornek-alt')[0];
  assert.equal(r.o.calisiyor(), true, 'başta geniş ekranda oynar');
  assert.equal(f.sinifli('av-ornek-bekle').length, 0, 'katman ilk beklemede kurulur (başlangıç DOM\'u değişmez)');
  const y = r.o.bekle(true);
  assert.equal(r.o.calisiyor(), false, 'Örnek filmi durdu');
  assert.equal(f.getAttribute('data-av-bekle'), ''); assert.equal(f.getAttribute('aria-busy'), 'true');
  assert.equal(rz.hidden, true, 'önizlemede "Örnek" rozeti yok'); assert.equal(cap.hidden, true, 'alt satır (Örnek önizleme + oynat düğmesi) gizli');
  assert.equal(cv.parentNode, cer, 'tuval çerçevede kalır (aynı boy, CLS yok)'); assert.equal(cv.getAttribute('aria-hidden'), 'true', 'örnek tuvali ekran okuyucudan gizli');
  const bk = cer.sinifli('av-ornek-bekle')[0];
  assert.ok(bk && bk.parentNode === cer && bk.hidden === false, 'iskelet katmanı çerçevenin içinde');
  const isk = bk.children[0];
  assert.equal(isk.className, 'ck-iskelet av-ornek-isk'); assert.equal(isk.getAttribute('aria-hidden'), 'true');
  assert.equal(y, bk.children[1]); assert.equal(y.className, 'av-ornek-yuva');
  /* beklerken sekme dönüşü / görünürlük değişimi filmi yeniden başlatmaz */
  r.kuyruk.length = 0; r.belge.hidden = true; r.dinle.visibilitychange(); r.belge.hidden = false; r.dinle.visibilitychange();
  assert.equal(r.kuyruk.length, 0, 'beklerken kare istenmez'); assert.equal(r.o.gizDegisti(), undefined); assert.equal(r.kuyruk.length, 0);
  assert.equal(r.o.bekle(true), y, 'ikinci çağrı aynı yuvayı verir'); assert.equal(cer.sinifli('av-ornek-bekle').length, 1, 'tek katman');
});

test('A 4.3 ornek.bekle(false) (Vazgeç / hata / bitiş): katman gizlenir, rozet + alt satır + tuval geri gelir, oynayan film yeniden oynar; duraklatılmış film duran kare kalır', () => {
  const r = ornekOrtam(), f = r.f;
  r.o.bekle(true); r.kuyruk.length = 0;
  assert.equal(r.o.bekle(false), null);
  assert.equal(f.getAttribute('data-av-bekle'), null); assert.equal(f.getAttribute('aria-busy'), null);
  assert.equal(f.sinifli('av-rozet')[0].hidden, false); assert.equal(f.sinifli('av-ornek-alt')[0].hidden, false);
  assert.equal(f.sinifli('av-tuval')[0].getAttribute('aria-hidden'), null); assert.equal(f.sinifli('av-ornek-bekle')[0].hidden, true);
  assert.equal(r.o.calisiyor(), true, 'örnek film geri geldi'); assert.equal(r.kuyruk.length, 1);
  /* kullanıcı duraklattıysa bekleme sonrası kendiliğinden oynamaz */
  const p = ornekOrtam(); p.f.sinifli('av-ornek-dugme')[0].click(); assert.equal(p.o.calisiyor(), false);
  p.o.bekle(true); p.kuyruk.length = 0; p.o.bekle(false);
  assert.equal(p.o.calisiyor(), false); assert.equal(p.kuyruk.length, 0);
  /* hareket azaltmada da film başlamaz */
  const az = ornekOrtam({ AZ: true }); az.o.bekle(true); az.o.bekle(false); assert.equal(az.kuyruk.length, 0);
  /* bekleme hiç başlamadan bekle(false) zararsız; kapanmış örnek yeniden başlamaz */
  const k = ornekOrtam(); k.o.bekle(false); assert.equal(k.f.sinifli('av-ornek-bekle').length, 0); k.o.kapat(); k.kuyruk.length = 0; k.o.bekle(true); k.o.bekle(false); assert.equal(k.kuyruk.length, 0);
  /* şablon üretilemezse (figür gizli) bekle yuva vermez: liste eylem satırına gider */
  const o = AR.ornek({ S: { SABLONLAR: [], sablonUret: () => null, sahneKareleri: () => [] }, M: { olcuSec: () => ({ w: 1, h: 1 }), ciz() {} }, raf: () => 1, belge: {} });
  assert.equal(o.bekle(true), null);
});

function asamaOrtam(genis) {
  const d = { createElement: (ad) => new Dugum(ad) };
  const w = { setTimeout: () => 1, clearTimeout() {} };
  const a = AS.kur({ d, w });
  const g = govde(), f = g.appendChild(new Dugum('form')), sira = f.appendChild(new Dugum('div')), kisa = sira.appendChild(new Dugum('p'));
  const gonder = sira.appendChild(new Dugum('button')), iptal = sira.appendChild(new Dugum('button'));
  f.appendChild(a.kok); const adim = f.appendChild(new Dugum('p'));
  const yuva = g.appendChild(new Dugum('div')), cag = []; /* yuva örnek çerçevesinde: belgede */
  const on = { bekle: (v) => { cag.push(v); return v ? yuva : null; } };
  const mq = { matches: genis, l: [], addEventListener(t, h) { this.l.push(h); }, removeEventListener(t, h) { this.l = this.l.filter((x) => x !== h); }, degis(m) { this.matches = m; this.l.slice().forEach((h) => h({ matches: m })); } };
  a.onizleme({ on, sira, dugme: gonder, mq });
  return { a, g, f, sira, kisa, gonder, iptal, adim, yuva, cag, mq };
}

test('A 4.3 SmcAvAsama.onizleme: ≥1024 liste örnek çerçevesinin yuvasında; <1024 eylem satırında düğmenin hemen önünde (yapışkan satırda düğmenin üstü)', () => {
  const G = asamaOrtam(true);
  G.a.basla({ ust: 3 });
  assert.deepEqual(G.cag, [true], 'basla örneği bekleme kipine alır');
  assert.equal(G.a.kok.parentNode, G.yuva, 'geniş ekran: önizleme alanında');
  assert.equal(G.a.kok.hidden, false);
  const D = asamaOrtam(false);
  D.a.basla({ ust: 3 });
  assert.deepEqual(D.cag, [true], 'dar ekranda da örnek film durur (çerçeve iskelet)');
  assert.equal(D.a.kok.parentNode, D.sira);
  assert.deepEqual(D.sira.children, [D.kisa, D.a.kok, D.gonder, D.iptal], 'düğmenin hemen önünde (maliyet özetinden sonra)');
  assert.equal(D.yuva.children.length, 0, 'yuva boş kalır (CSS :empty ile görünmez)');
});

test('A 4.3 SmcAvAsama.onizleme: bekleme sürerken genişlik eşiği geçilirse liste yer değiştirir; bitir örneği geri açar ve listeyi formdaki yerine koyar', () => {
  const o = asamaOrtam(true);
  o.a.basla({ ust: 3 });
  o.mq.degis(false); assert.equal(o.a.kok.parentNode, o.sira, '1280 → 390: eylem satırına'); assert.equal(o.yuva.children.length, 0);
  o.mq.degis(true); assert.equal(o.a.kok.parentNode, o.yuva, '390 → 1280: önizlemeye');
  o.a.bitir();
  assert.equal(o.cag[o.cag.length - 1], false, 'bitir → bekle(false): örnek film geri');
  assert.equal(o.a.kok.hidden, true);
  assert.deepEqual(o.f.children.slice(1), [o.a.kok, o.adim], 'liste formdaki eski yerinde (sira ile adım metni arasında)');
  const n = o.cag.length; o.mq.degis(false); assert.equal(o.cag.length, n, 'gizliyken genişlik değişimi bir şey yapmaz'); assert.equal(o.a.kok.parentNode, o.f);
  /* yeni iş yeniden yerleştirir */
  o.a.basla({ ust: 3 }); assert.equal(o.a.kok.parentNode, o.sira);
  o.a.bitir();
  assert.equal(o.mq.l.length, 0, 'inceleme 4: bitir genişlik dinleyicisini hemen çözer');
  /* bekleme sürerken başlangıç ekranı kapandı (form DOM'dan çıktı): ilk genişlik değişiminde dinleyici kalkar */
  o.a.basla({ ust: 3 }); assert.equal(o.mq.l.length, 1, 'beklerken tek dinleyici');
  o.g.children = []; o.f.parentNode = null;
  o.mq.degis(true); assert.equal(o.mq.l.length, 0, 'sızıntı yok');
});

test('A 4.3 inceleme 4: genişlik dinleyicisi yalnız beklerken bağlı; onizleme yeniden çağrılınca eski dinleyici kalkar; pencere hiç boyutlanmasa da birikmez', () => {
  const o = asamaOrtam(true);
  assert.equal(o.mq.l.length, 0, 'onizleme tek başına dinleyici eklemez');
  for (let i = 0; i < 5; i++) { o.a.basla({ ust: 3 }); assert.equal(o.mq.l.length, 1, 'basla tek dinleyici'); o.a.bitir(); assert.equal(o.mq.l.length, 0, 'bitir çözer'); }
  o.a.basla({ ust: 3 }); o.a.basla({ ust: 3 }); assert.equal(o.mq.l.length, 1, 'üst üste basla birikmez');
  const mq2 = { matches: false, l: [], addEventListener(t, h) { this.l.push(h); }, removeEventListener(t, h) { this.l = this.l.filter((x) => x !== h); } };
  o.a.onizleme({ on: { bekle: () => null }, sira: o.sira, dugme: o.gonder, mq: mq2 });
  assert.equal(o.mq.l.length, 0, 'yeni onizleme eski sorgunun dinleyicisini çözer'); assert.equal(mq2.l.length, 0);
});

test('A 4.3 SmcAvAsama: onizleme yoksa (eski çağrı) davranış AX4 ile aynı; bitir onizlemesiz örneğe dokunmaz; canlı bölge yok', () => {
  const a = AS.kur({ d: { createElement: (ad) => new Dugum(ad) }, w: { setTimeout: () => 1, clearTimeout() {} } });
  const f = new Dugum('form'); f.appendChild(a.kok);
  a.basla({ ust: 3 }); assert.equal(a.kok.parentNode, f); a.bitir(); assert.equal(a.kok.parentNode, f); assert.equal(a.kok.hidden, true);
  assert.ok([a.kok, ...a.kok.hepsi(() => true)].every((x) => !x.hasAttribute('aria-live') && !x.hasAttribute('role')), 'liste nereye taşınırsa taşınsın duyuru yapmaz');
  assert.ok(!/innerHTML|insertAdjacentHTML|style=|\.style\./.test(ASS), 'HTML dizesi / satır içi stil yok');
  assert.ok(ASS.split('\n').length <= 60, 'aivideo-asama.js küçük');
});

test('A 4.3 aivideo.js: tek çağrı (onizleme) örnek oynatıcı kurulunca; genişlik sorgusu örnekle ortak; başlangıç duyurusu tek; satır sınırı', () => {
  assert.ok(JS.includes("var mqG=w.matchMedia?w.matchMedia('(min-width: 1024px)'):null,orn=AR.ornek({M:M,S:S,EN:EN,AZ:AZ,genis:!!(mqG&&mqG.matches),kap:kok});"));
  assert.ok(JS.includes('if(il)il.onizleme({on:orn,sira:sira,dugme:gonder,mq:mqG});'));
  assert.ok(JS.indexOf('var il=w.SmcAvAsama?') < JS.indexOf('il.onizleme('), 'liste örnekten önce kurulur');
  assert.equal(JS.split('il.onizleme(').length - 1, 1);
  assert.equal(JS.split('duyur(KB.u)').length - 1, 1, 'üretim başlangıcı yalnız bir kez duyurulur');
  assert.ok(!/bekle\((true|false)\)/.test(JS), 'aivideo.js örnek beklemesini doğrudan çağırmaz (bileşen basla/bitir ile)');
  const n = JS.split('\n').length - (JS.endsWith('\n') ? 1 : 0);
  assert.ok(n <= 889, 'aivideo-f13-2a satır sınırı: ' + n); assert.ok(n <= 796, 'AX12 net satır artırmadı');
  assert.ok(ARS.includes("const rz = el('span', 'av-rozet', T('Örnek', 'Sample'));"), 'örnek rozeti metni değişmedi');
  assert.ok(ARS.includes("cap.appendChild(el('span', null, T('Örnek önizleme · AI Video böyle oynar', 'Sample preview · AI Video plays like this')));"), 'alt satır metni değişmedi');
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(ARS.slice(ARS.indexOf('function bekle('), ARS.indexOf('return { kok: fig, kapat, calisiyor'))), 'bekle DOM\'u createElement ile kurar');
});

test('A 4.3 CSS: AX12 bölümü dosya sonunda; iskelet katmanı çerçeveyi kaplar, tuval görünmez ama yer tutar; yapışkan satırda tek satır liste; üretimde maliyet özeti gizli; ham renk yok', () => {
  const i = CSS.indexOf('/* ---------- AX12 (YOL av2ux A 4.3)');
  /* AX14: ardından yalnız sonraki AX bölümleri (AX13+) gelebilir; AX12 bölümü kendi sınırına kadar kesilir */
  const j = CSS.indexOf('/* ----------', i + 10);
  assert.ok(i > 0 && (j < 0 || /^\/\* ---------- AX1[3-9]\b/.test(CSS.slice(j))), 'AX12 bölümü dosya sonunda ya da yalnız sonraki AX bölümlerinden önce');
  const B = CSS.slice(i, j < 0 ? undefined : j), K = B.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const r of [
    '.av-ornek-alt[hidden]{display:none}',
    '.av-ornek-onizleme[data-av-bekle] .av-tuval{visibility:hidden}',
    '.av-ornek-bekle{position:absolute;inset:0;display:grid;align-content:end;padding:var(--s3);background:var(--surface)}',
    '.av-ornek-bekle[hidden]{display:none}',
    '.av-ornek-isk{position:absolute;inset:0;height:auto;border-radius:0}',
    '.av-ornek-yuva:empty{display:none}',
    '.av-ornek-yuva .av-asamalar{flex-direction:column;gap:var(--s2)}',
    '.av-eylem>.av-asama-kap{flex:1 0 100%}',
    '.av-eylem>.av-asama-kap .av-asama:not([data-durum="etkin"])>.av-asama-ad{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '.av-eylem:is(.av-uretiliyor,.av-gelistiriliyor)[data-av-yapisik]>.av-maliyet-kisa{display:none}',
    '@media (max-width:860px){.av-eylem>.av-asama-kap .av-asama:not([data-durum="etkin"])>.av-asama-ad{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}',
    '@media (forced-colors:active){.av-ornek-yuva{border-color:CanvasText}.av-ornek-isk{background:Canvas}}',
  ]) assert.ok(K.includes(r), r);
  /* AX15 inceleme #8: örnek figürü "Örneği oynat" açılırının içinde; beklerken yapışkan sağ sütun kuralı AX15 bölümünde (.av-bas-sag:has(>.av-ornek-ac>…)) */
  assert.ok(CSS.includes('@media (min-width:1024px){.av-bas-sag:has(>.av-ornek-ac>.av-ornek-onizleme[data-av-bekle]){position:sticky;top:calc(var(--st-ust,0px) + var(--s4))}}'), 'yapışkan sağ sütun AX15 bölümünde');
  /* inceleme 3: sıkışık tek satır 861–1023'te yok (yalnız ≤860 medya sorgusunda) */
  assert.equal(K.split('.av-asama:not([data-durum="etkin"])>.av-asama-ad').length - 1, 1, 'sıkışık kural tek ve medya içinde');
  assert.ok(/\.av-bas-izgara\{grid-template-columns:minmax\(0,1fr\) minmax\(16rem,22rem\);align-items:start\}/.test(CSS), 'inceleme 1: yapışkan sağ sütun ızgarada üstten hizalı (sticky çalışır)');
  assert.ok(CSS.includes('.av-sahnelik>.av-oynatici{position:relative;'), 'katman çerçeveye göre konumlanır');
  assert.ok(CSS.includes('.av-eylem[data-av-yapisik]>.av-maliyet-kisa:not([hidden]){display:block;'), 'gizleme kuralı bu kuraldan özgül (5 > 4 sınıf/öznitelik)');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|z-index|!important|--accent|--av-isaret|--ck-brand/i.test(K), 'ham renk / z-index / !important / vurgu rengi yok');
});

test('?v: aivideo.js f77, aivideo.css f56, aivideo-arayuz.js f22, aivideo-asama.js f4 (TR + EN); eski sürüm yok; asama başlığı', () => {
  for (const f of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(f);
    for (const s of ['<link rel="stylesheet" href="/assets/aivideo.css?v=f75">', '<script src="/assets/aivideo-arayuz.js?v=f32" defer></script>', '<script src="/assets/aivideo-asama.js?v=f4" defer></script>', '<script src="/assets/aivideo.js?v=f104" defer></script>']) assert.equal(H.split(s).length - 1, 1, f + ' ' + s);
    for (const e of ['aivideo.css?v=f54"', 'aivideo-arayuz.js?v=f20"', 'aivideo-asama.js?v=f2"', '/aivideo.js?v=f75"', 'aivideo.css?v=f55"', 'aivideo-arayuz.js?v=f21"', 'aivideo-asama.js?v=f3"', '/aivideo.js?v=f76"']) assert.ok(!H.includes(e), f + ' ' + e);
    assert.ok(H.indexOf('/assets/aivideo-arayuz.js?v=f32') < H.indexOf('/assets/aivideo-asama.js?v=f4') && H.indexOf('/assets/aivideo-asama.js?v=f4') < H.indexOf('/assets/aivideo.js?v=f104'), f + ': yükleme sırası');
  }
  assert.match(ASS, /^\/\* aivideo-asama\.js\?v=f4 /);
});
