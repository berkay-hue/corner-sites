// SMC AI Video AX15 (YOL av2ux "AX15 [A] Form ve ilk kullanım", 23.12):
//   A 2.2a — alan boşken 3 örnek textarea'nın hemen altında tek satır, yatay kayan çip (44 px); ilk karakterde gizlenir; ≥1024'te çip yok,
//            kart listesi kalır; <1024'te kart listesi yok (aynı örnek iki kez görünmez).
//   A 2.2b — ≤560 px'te 9:16 örnek film "Örneği oynat" açılırında (kapalı başlar, açılınca oynar); geniş ekranda açık, özetsiz.
//   A 3.2  — İstemi geliştir / gönderiden brif Ayrıntılar'ı kendiliğinden açmaz; özet "AI doldurdu (n alan)"; başarı şeridi ("… · Geri al")
//            textarea'nın hemen altında, "Bu istem nasıl?" onun altında; hata ve bilgi eski yerinde (düğme satırının üstünde).
//   A-5    — kayıt varsa textarea'nın üstünde "Projeler (n) ›" (sonTaslaklar); yapışkan satırdaki Taslak aç gizleme kuralı kalır.
//   A 6.1  — Brif "Yeni madde" girdisi st-girdi (16 px, --kontrol: dokunmatik/≤860 44 px), Ekle normal boy; aynı satır, aynı yükseklik.
//   A 6.2  — Pexels onay kutusu doğrudan kit ck-onay.   A 6.3 — "Daha fazla" dokunmatikte 44 px.
//   Ek     — Viral B-kanca düğmesinde btn temel sınıfı (Viral bayrağına dokunulmadı).
//   İnceleme — #1 uzun çip üç noktayla kısalır (en çok %72), #3 dinleyici/RO son ekranda bağlı, #4 AI alan sayısı önce/sonra farkı (n=0 şerit metni),
//            #6 açılır özeti "Örneği oynat/gizle", #7 etkisiz forced-colors kuralı kalktı, #8 eşleşmeyen AX12 kuralı kalktı, #10 Projeler optik hiza.
// aivideo.js f81, aivideo-arayuz.js f28, aivideo-brif.js f10, aivideo-klip-arayuz.js f13, aivideo-viral.js f16, aivideo.css f62.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], parentNode: null, className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, type: '', value: '', open: false, scrollLeft: 0, clientWidth: 0, scrollWidth: 0 }); }
  ayir(c) { const e = c.parentNode; if (e) e.children = e.children.filter((x) => x !== c); }
  appendChild(c) { this.ayir(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { this.ayir(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  after(c) { const p = this.parentNode; p.insertBefore(c, this.nextSibling); }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  get classList() { const e = this; return { add: (c) => { if (!(' ' + e.className + ' ').includes(' ' + c + ' ')) e.className = (e.className + ' ' + c).trim(); } }; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  olay(t, e = {}) { (this.dinle[t] || []).forEach((f) => f.call(this, e)); return e; }
  click() { this.olay('click', { type: 'click' }); }
  focus() { globalThis.document.activeElement = this; }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); if (c.hepsi) c.hepsi(f, o); }); return o; }
  querySelector(s) { const k = s.replace(/^\./, ''); return this.hepsi((x) => (' ' + x.className + ' ').includes(' ' + k + ' '))[0] || null; }
}
const metinDugum = (y) => ({ tagName: '#text', children: [], textContent: String(y), parentNode: null });
globalThis.document = { createElement: (ad) => new Dugum(ad), createElementNS: (ns, ad) => new Dugum(ad), createTextNode: metinDugum, activeElement: null };

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const AR = req(KOK + 'assets/aivideo-arayuz.js');
const BR = req(KOK + 'assets/aivideo-brif.js');
const KA = req(KOK + 'assets/aivideo-klip-arayuz.js');
const VR = req(KOK + 'assets/aivideo-viral.js');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), ARS = oku('assets/aivideo-arayuz.js');
const TR = oku('ai-video.html'), EN = oku('en/ai-video.html');
const AX = CSS.slice(CSS.indexOf('/* ---------- AX15 (YOL av2ux'));
const AXK = AX.replace(/\/\*[\s\S]*?\*\//g, '');
function kes(src, bas) {
  const i = src.indexOf(bas); assert.ok(i >= 0, 'bulunamadı: ' + bas.slice(0, 60));
  let j = src.indexOf('{', i), d = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    if (c === '/' && src[j + 1] === '*') { j = src.indexOf('*/', j + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const B = kes(JS, 'function baslangic(');
const sinifli = (k, s) => k.hepsi((x) => (' ' + x.className + ' ').includes(' ' + s + ' '));

test('ön koşul: aivideo.js f13-2a sınırı 889 (AX15 net satır eklemedi: 796); sözdizimi; AX15 CSS bölümü dosyanın sonunda, ham px/renk yok', () => {
  const n = JS.split('\n').length - (JS.endsWith('\n') ? 1 : 0);
  assert.ok(n <= 796, 'net satır artmadı: ' + n);
  assert.doesNotThrow(() => new Function(JS));
  assert.ok(AX.length > 800, 'AX15 bölümü var');
  const j = CSS.indexOf('/* ----------', CSS.indexOf('/* ---------- AX15') + 10);
  assert.ok(j < 0 || /^\/\* ---------- AX(1[6-9]|[2-9]\d) /.test(CSS.slice(j)), 'AX15 bölümü sonda (ardından yalnız AX16+)');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|z-index|\d+px(?!\))/i.test(AXK.replace(/var\(--st-ust,0px\)/g, '')), 'yalnız token');
});

test('A 2.2a çipler: üç örnek btn-cizgi (amber yok), grup adı "Bir örnekle dene", kısa etiket "Dene:" ekran okuyucudan gizli; tık yalnız sec(konu); EN', () => {
  for (const [en, ad, et] of [[false, 'Bir örnekle dene', 'Dene:'], [true, 'Try an example', 'Try:']]) {
    const secilen = [];
    const k = AR.ornekCip({ EN: en, sec: (x) => secilen.push(x) });
    assert.equal(k.className, 'av-ornek-cipler');
    assert.equal(k.getAttribute('role'), 'group'); assert.equal(k.getAttribute('aria-label'), ad);
    assert.equal(k.children[0].textContent, et); assert.equal(k.children[0].getAttribute('aria-hidden'), 'true');
    const b = k.children.slice(1);
    assert.equal(b.length, 3);
    b.forEach((x, i) => {
      assert.equal(x.tagName, 'BUTTON'); assert.equal(x.type, 'button');
      assert.equal(x.className, 'btn btn-cizgi av-ornek-cip', 'SMC btn sistemi; data-birincil yok');
      assert.ok(!x.hasAttribute('data-birincil'));
      assert.equal(x.getAttribute('data-konu'), AR.ORNEKLER[i][en ? 2 : 1]); assert.equal(x.textContent, AR.ORNEKLER[i][en ? 4 : 3], 'video3 F1: görünen yazı kısa etiket, istemin kendisi değil');
      assert.equal(x.children.length, 1); assert.equal(x.children[0].className, 'av-ornek-cip-yazi', 'inceleme #1: metin span\'de (üç nokta), ad tam');
    });
    b[1].click(); assert.deepEqual(secilen, [AR.ORNEKLER[1][en ? 2 : 1]], 'yalnız istemi doldurur');
  }
});

test('A 2.2a kenar solması: tasmaYaz ilerle ile ortak (kit data-tasma sözleşmesi); çip satırı kaydırınca yazılır', () => {
  const k = AR.ornekCip({ EN: false });
  const yaz = (sl, cw, sw) => { Object.assign(k, { scrollLeft: sl, clientWidth: cw, scrollWidth: sw }); k.olay('scroll'); return k.getAttribute('data-tasma'); };
  assert.equal(yaz(0, 300, 900), 'sag'); assert.equal(yaz(200, 300, 900), 'iki'); assert.equal(yaz(600, 300, 900), 'sol'); assert.equal(yaz(0, 300, 300), null);
  assert.equal(yaz(0, 0, 0), null, 'görünmüyorken öznitelik yok');
  assert.ok(ARS.includes('const tasma = () => tasmaYaz(k);'), 'ilerle aynı yardımcıyı kullanır');
});

test('A 2.2a bağlantılar: çip textarea alanının hemen ardından; ilk karakterde gizlenir (sayac her yolda çağrılır); kart listesiyle aynı ornSec', () => {
  assert.ok(B.includes("konuK.appendChild(ia);f.appendChild(konuK);/* AX15 (A 2.2a)"), 'çip textarea alanından hemen sonra');
  assert.ok(B.includes('var cip=AR.ornekCip({EN:EN,sec:ornSec});f.appendChild(cip);'));
  assert.ok(B.indexOf('f.appendChild(cip)') < B.indexOf("var ay=el('details','st-acilir av-ayrinti')"), 'Ayrıntılar\'dan önce');
  const sy = kes(B, 'function sayac(){');
  assert.equal(sy, "function sayac(){sy.textContent=[...konu.value].length+' / 300';cip.hidden=!!konu.value;if(istemYaz)istemYaz()}");
  const c = { sy: {}, konu: { value: '' }, cip: { hidden: true }, istemYaz: null }; vm.createContext(c); vm.runInContext(sy + ';sayac()', c);
  assert.equal(c.cip.hidden, false, 'boşken görünür');
  c.konu.value = 'H'; vm.runInContext('sayac()', c); assert.equal(c.cip.hidden, true, 'ilk karakterde gizli'); assert.equal(c.sy.textContent, '1 / 300');
  c.konu.value = ''; vm.runInContext('sayac()', c); assert.equal(c.cip.hidden, false, 'silince döner');
  assert.ok(B.includes('ornK=AR.ornekler({EN:EN,sec:ornSec});function ornSec(k){if(mesgul)return;konu.value=k;sayac();'), 'tek seçim işlevi; kilitliyken istem değişmez');
});

test('A 2.2a CSS: çip 44 px, tek satır yatay kayar (kaydırma çubuğu gizli), odak halkası içeride; ≥1024 çip yok, <1024 kart listesi yok', () => {
  for (const r of [
    '.av-ornek-cipler{display:flex;align-items:center;gap:var(--s2);min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scroll-padding-inline:var(--kenar-solma);scrollbar-width:none}',
    '.av-ornek-cipler[hidden]{display:none}',
    '.av-ornek-cipler>.btn.av-ornek-cip{flex:none;max-width:72%;min-height:var(--dokunma);border-radius:var(--r-hap);font-weight:var(--w-500)}',
    '.av-ornek-cip-yazi{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.av-ornek-cipler>.btn.av-ornek-cip:focus-visible{outline-offset:calc(-1 * var(--odak-kalin))}',
    '.av-ornek-cipler[data-tasma="sag"]{mask-image:linear-gradient(to right,currentColor calc(100% - var(--kenar-solma)),transparent)}',
    '.av-ornek-cipler[data-tasma="iki"]{mask-image:linear-gradient(to right,transparent,currentColor var(--kenar-solma),currentColor calc(100% - var(--kenar-solma)),transparent)}',
    '@media (min-width:1024px){.av-ornek-cipler{display:none}}',
    '@media (max-width:1023px){.av-bas-sol>.av-ornekler{display:none}}',
  ]) assert.ok(AXK.includes(r), r);
});

/* sahte matchMedia + örnek nesnesi */
function mqYap(v) { const m = { matches: v, f: [] }; m.addEventListener = (t, f) => m.f.push(f); m.removeEventListener = (t, f) => { m.f = m.f.filter((x) => x !== f); }; m.degis = (x) => { m.matches = x; m.f.forEach((f) => f()); }; return m; }
function ornYap() { const o = { kok: new Dugum('figure'), oynanan: [] }; o.kok.className = 'av-ornek-onizleme'; o.oynat = (v) => o.oynanan.push(v); return o; }

test('A 2.2b ornekKatla: ≤560 kapalı "Örneği oynat" açılırı (açıkken "Örneği gizle"); açınca oynar, kapatınca durur; geniş ekranda hep açık ve özetsiz; mq değişince kurulur', () => {
  for (const [en, oz, gz, alt] of [[false, 'Örneği oynat', 'Örneği gizle', 'AI Video’dan kısa bir örnek'], [true, 'Play sample', 'Hide sample', 'A short AI Video sample']]) {
    const mq = mqYap(true), o = ornYap();
    const d = AR.ornekKatla(o, { EN: en, mq });
    assert.equal(d.tagName, 'DETAILS'); assert.equal(d.className, 'st-acilir av-ornek-ac');
    assert.deepEqual(d.children.map((c) => c.tagName), ['SUMMARY', 'FIGURE']); assert.equal(d.children[1], o.kok);
    assert.equal(d.children[0].textContent, oz + alt); assert.equal(sinifli(d.children[0], 'st-ozet')[0].textContent, alt);
    assert.equal(d.open, false, 'dar ekranda kapalı başlar'); assert.ok(!d.hasAttribute('data-av-genis'));
    d.open = true; d.olay('toggle'); assert.deepEqual(o.oynanan.slice(-1), [true], 'açılınca oynar');
    assert.equal(sinifli(d.children[0], 'av-ornek-ac-ad')[0].textContent, gz, 'inceleme #6: açıkken özet kapatmayı söyler');
    d.open = false; d.olay('toggle'); assert.deepEqual(o.oynanan.slice(-1), [false], 'kapanınca durur');
    assert.equal(sinifli(d.children[0], 'av-ornek-ac-ad')[0].textContent, oz);
    mq.degis(false); assert.equal(d.open, true, 'genişleyince açık'); assert.ok(d.hasAttribute('data-av-genis'));
    d.open = false; d.olay('toggle'); assert.equal(d.open, true, 'geniş ekranda kapanmaz (özet zaten gizli)');
    mq.degis(true); assert.equal(d.open, false, 'daralınca kapanır'); assert.deepEqual(o.oynanan.slice(-1), [false]);
  }
  const g = AR.ornekKatla(ornYap(), { EN: false, mq: mqYap(false) });
  assert.equal(g.open, true); assert.ok(g.hasAttribute('data-av-genis'));
  const yok = ornYap(); yok.kok.hidden = true; assert.equal(AR.ornekKatla(yok, { mq: null }).hidden, true, 'film kurulamadıysa açılır da gizli');
});

test('inceleme #3: genişlik dinleyicisi yalnız son başlangıç ekranında; yeni ekran eskisini çözer, kopmuş açılır ilk olayda kendini çözer; çip RO aynı kural', () => {
  const mq = mqYap(true), o1 = ornYap(), d1 = AR.ornekKatla(o1, { EN: false, mq });
  assert.equal(mq.f.length, 1);
  const o2 = ornYap(), d2 = AR.ornekKatla(o2, { EN: false, mq });
  assert.equal(mq.f.length, 1, 'eski açılırın dinleyicisi çözüldü');
  mq.degis(false); assert.equal(d2.open, true); assert.equal(d1.open, false, 'eski açılır artık dinlemiyor'); assert.equal(o1.oynanan.length, 1, 'eski örnekte oynat çağrılmadı');
  d2.isConnected = false; mq.degis(true); assert.equal(mq.f.length, 0, 'kopmuş açılır kendini çözdü'); assert.equal(d2.open, true, 'kopmuşken kurulmadı');
  const RO0 = globalThis.ResizeObserver, kayit = [];
  globalThis.ResizeObserver = class { constructor(f) { this.f = f; this.bagli = true; kayit.push(this); } observe() {} disconnect() { this.bagli = false; } };
  try {
    const k1 = AR.ornekCip({ EN: false }); assert.equal(kayit.length, 1);
    kayit[0].f(); k1.isConnected = false; kayit[0].f(); assert.equal(kayit[0].bagli, false, 'kopmuş çip RO\'yu çözer');
    const k2 = AR.ornekCip({ EN: false }); AR.ornekCip({ EN: false });
    assert.equal(kayit[1].bagli, false, 'yeni çip satırı eskisinin RO\'sunu çözer'); assert.equal(kayit[2].bagli, true);
    k2.isConnected = false; kayit[1].f(); assert.equal(kayit[2].bagli, true, 'eski çözülmüş çip yenisine dokunmaz');
    const k4 = AR.ornekCip({ EN: false }); k4.isConnected = false; kayit[3].f(); assert.equal(kayit[3].bagli, true, 'henüz bağlanmamış (ilk ölçüm) çözülmez');
  } finally { globalThis.ResizeObserver = RO0; }
});

test('A 2.2b bağlantılar + CSS: ornek() oynat verir; baslangic filmi açılırla yerleştirir (≤560 mq); AX12 yapışkan bekleme açılır içinde de; iskelet tek satır', () => {
  assert.ok(ARS.includes('function oynat(v) { calis = !!v && !!raf; if (calis) basla(); else dur(); yaz(); }'));
  assert.ok(ARS.includes("tg.addEventListener('click', () => oynat(!calis));"), 'oynat düğmesi aynı yoldan');
  assert.ok(ARS.includes('return { kok: fig, kapat, calisiyor: () => !!id, gizDegisti, bekle, oynat };'));
  assert.ok(B.includes("AR.basIzgara(s,ornK,AR.ornekKatla(orn,{EN:EN,mq:w.matchMedia?w.matchMedia('(max-width: 560px)'):null}));"));
  assert.ok(B.includes('if(il)il.onizleme({on:orn,sira:sira,dugme:gonder,mq:mqG})'), 'AX12 bekleme örnek nesnesiyle aynen');
  for (const r of [
    '.av-ornek-ac[data-av-genis]{border-top:0;padding-top:0}',
    '.av-ornek-ac[data-av-genis]>summary{display:none}',
    '.av-ornek-ac>.av-ornek-onizleme{margin-top:var(--s2)}',
    '@media (min-width:1024px){.av-bas-sag:has(>.av-ornek-ac>.av-ornek-onizleme[data-av-bekle]){position:sticky;top:calc(var(--st-ust,0px) + var(--s4))}}',
    '@media (max-width:560px){.av-iskelet .av-isk-tuval{height:var(--dokunma)}}',
  ]) assert.ok(AXK.includes(r), r);
  assert.ok(!CSS.includes('.av-bas-sag:has(>.av-ornek-onizleme[data-av-bekle])'), 'inceleme #8: eşleşmeyen AX12 kuralı kalktı');
});

test('A 3.2 ayrintiOzet: "AI doldurdu (n alan)" / "Filled by AI (n fields)", data-av-ai; 0 → ilk metin geri gelir', () => {
  for (const [en, ilk, bir, uc] of [[false, 'Kitle, süre, stil, logo, dil ve ton', 'AI doldurdu (1 alan)', 'AI doldurdu (3 alan)'], [true, 'Audience, length, style, logo, language and tone', 'Filled by AI (1 field)', 'Filled by AI (3 fields)']]) {
    const sm = new Dugum('summary'); sm.textContent = 'Ayrıntılar'; const s = new Dugum('span'); s.className = 'st-ozet'; s.textContent = ilk; sm.appendChild(s);
    AR.ayrintiOzet(sm, 3, en); assert.equal(s.textContent, uc); assert.ok(sm.hasAttribute('data-av-ai'));
    AR.ayrintiOzet(sm, 1, en); assert.equal(s.textContent, bir);
    AR.ayrintiOzet(sm, 0, en); assert.equal(s.textContent, ilk); assert.ok(!sm.hasAttribute('data-av-ai'));
  }
  assert.doesNotThrow(() => AR.ayrintiOzet(null, 2, false));
});

test('A 3.2 aivideo.js: Ayrıntılar yalnız ayar hatasında açılır (istem ve posttan başarısında değil); aiSay alan sayısı; Geri al özeti sıfırlar', () => {
  assert.equal(B.split('ay.open=true').length - 1, 1, 'tek ay.open=true kaldı');
  assert.ok(B.includes('if(!v){ay.open=true;o.renk.ilk.focus();return}'), 'ayar hatası açar (değişmedi)');
  assert.ok(B.includes("onceki=anlik();var an=doldur(b,true),n=aiSay();AR.ayrintiOzet(sm,n,EN);if(puIst){puIst.sifirla();puIst.kok.hidden=false}gelOk(!n?(an?T('İstem geliştirildi; Akış da dolduruldu.','Prompt improved; Flow is filled in.'):T('İstem geliştirildi.','Prompt improved.')):an?"), 'inceleme #4: n=0 iken şerit Ayrıntılar demez');
  assert.ok(B.includes("var an=doldur(b,true),n=aiSay();AR.ayrintiOzet(sm,n,EN);if(typeof y.kaynak==='string'"), 'gönderiden brif de');
  assert.ok(B.includes("gelOk((!n?(an?T('Gönderiden brif hazırlandı; Akış da dolduruldu. Düzenle, sonra Video oluştur’a bas.'"));
  assert.ok(B.includes("function aiSay(){return AR.aiAlanSay(onceki,anlik(),{brif:!!(br&&!br.kok.hidden),pt:ptSecim,secim:{dil:o.dil.value,sure:o.sure.value,oran:o.oran.value}})}"));
  assert.ok(!B.includes('br.say'), 'elle eklenen brif maddeleri sayılmaz (önce/sonra farkı)');
  assert.ok(kes(B, 'function geriYukle(){').includes("AR.ayrintiOzet(sm,0,EN);yaz('not',T('Önceki istem geri yüklendi.','The previous prompt was restored.'));konuK.after(not);konu.focus()"), 'geri al: özet ilk metnine, bilgi yukarıda kalır');
});

test('inceleme #4 aiAlanSay: yalnız gerçekten değişen Ayrıntılar alanları; elle brif maddesi, yazılmayan stil sayılmaz; gönderiden brifte dil/süre/oran', () => {
  const L = (...m) => m.map((x) => ({ m: x, k: 'oneri' }));
  const once = { konu: 'a', kitle: '', amac: 'tanitim', ton: 'samimi', tarz: 'oto', akis: [1], brif: { ana_mesajlar: L('elle'), gorsel_oneriler: [], sekil_dili: 'oto', foto_hissi: 'yok', elle: { sekil_dili: true } } };
  const ayni = JSON.parse(JSON.stringify(once));
  assert.equal(AR.aiAlanSay(once, ayni, { brif: true }), 0, 'hiçbir şey değişmedi → 0');
  const s1 = Object.assign(JSON.parse(JSON.stringify(once)), { konu: 'b', kitle: 'KOBİ', amac: 'egitim', akis: [2] });
  assert.equal(AR.aiAlanSay(once, s1, {}), 2, 'konu ve Akış Ayrıntılar\'da değil; kitle + amaç');
  const s2 = JSON.parse(JSON.stringify(once)); s2.brif.gorsel_oneriler = L('pano'); s2.brif.sekil_dili = 'keskin';
  assert.equal(AR.aiAlanSay(once, s2, { brif: true }), 2, 'yalnız değişen brif listesi + şekil; elle liste aynı kaldı');
  assert.equal(AR.aiAlanSay(once, s2, { brif: false }), 0, 'brif gizliyken sayılmaz');
  assert.equal(AR.aiAlanSay(once, ayni, { pt: { dil: 'tr', sure: '30', oran: '9:16' }, secim: { dil: 'en', sure: '30', oran: '1:1' } }), 2, 'gönderiden brif: dil + oran');
  assert.equal(AR.aiAlanSay(once, ayni, { pt: null, secim: { dil: 'en' } }), 0, 'İstemi geliştir: seçimler sayılmaz');
  assert.equal(AR.aiAlanSay(null, null, null), 0);
});

test('A 3.2 şerit yeri: gelOk şeridi textarea alanının hemen altına, puanı onun altına taşır; yaz() hata/bilgiyi eski yerine (notY) döndürür', () => {
  const g = kes(B, 'function gelOk(m,od){');
  assert.ok(g.includes("not.classList.add('ck-uyari--ok');") && g.includes('konuK.after(not);if(puIst)not.after(puIst.kok);not.hidden=false;'));
  assert.ok(g.includes("try{not.scrollIntoView({block:'nearest'})}catch(_){}"), 'görünmüyorsa en yakın kenara');
  assert.ok(B.includes("var notY=el('span');notY.hidden=true;f.appendChild(notY);var not=el('div','not');"), 'yer tutucu not\'un önünde');
  assert.ok(kes(B, 'function yaz(sinif,m,r,fn){').includes('if(notY.nextSibling!==not)notY.after(not);'));
  /* küçük DOM'da: form [konuK, cip, ..., notY, not, puan, ml] → gelOk → [konuK, not, puan, cip, ...]; yaz → not notY'nin ardına döner */
  const f = new Dugum('form'), konuK = new Dugum('div'), cip = new Dugum('div'), ay = new Dugum('details'), notY = new Dugum('span'), not = new Dugum('div'), pu = new Dugum('div'), ml = new Dugum('p');
  [konuK, cip, ay, notY, not, pu, ml].forEach((x) => f.appendChild(x));
  const yazP = kes(B, 'function yaz(sinif,m,r,fn){');
  const c = { konuK, not, notY, puIst: { kok: pu }, f, d: globalThis.document, EN: false, T: (a) => a, geriAl: { hidden: true }, onceki: {}, duyur() {}, geriYukle() {},
    BR: { durum(k) { k.className = 'ck-uyari av-durum'; return k; } } };
  vm.createContext(c); vm.runInContext(g, c);
  vm.runInContext('gelOk("İstem geliştirildi")', c);
  assert.deepEqual(f.children, [konuK, not, pu, cip, ay, notY, ml]); assert.equal(not.className, 'ck-uyari av-durum ck-uyari--ok');
  const tas = c.notY.nextSibling !== c.not; assert.ok(tas);
  c.notY.after(c.not); assert.deepEqual(f.children, [konuK, pu, cip, ay, notY, not, ml], 'yaz yolu: hata/bilgi düğme satırının üstünde; puan yukarıda kalır');
  assert.ok(yazP.indexOf('notY.after(not)') < yazP.indexOf('not.hidden=false'), 'yerine döndükten sonra görünür');
});

test('A-5 projeGit: yalnız n > 0 görünür, "Projeler (n)" / "Projects (n)", metin düğmesi; tık ac(); › yalnız CSS (okunmaz)', () => {
  for (const [en, ad] of [[false, 'Projeler'], [true, 'Projects']]) {
    let acildi = 0;
    const p = AR.projeGit({ EN: en, n: 0, ac: () => acildi++ });
    assert.equal(p.kok.tagName, 'BUTTON'); assert.equal(p.kok.type, 'button'); assert.equal(p.kok.className, 'btn btn-metin av-projeler-git');
    assert.equal(p.kok.hidden, true, 'kayıt yokken yok');
    p.say(3); assert.equal(p.kok.hidden, false); assert.equal(p.kok.textContent, ad + ' (3)');
    p.kok.click(); assert.equal(acildi, 1);
    p.say(0); assert.equal(p.kok.hidden, true);
    assert.equal(AR.projeGit({ EN: en, n: 2 }).kok.textContent, ad + ' (2)');
    assert.equal(AR.projeGit({ EN: en, n: undefined }).kok.hidden, true);
  }
  assert.ok(AXK.includes('.av-projeler-git::after{content:"›";content:"›"/"";font-size:var(--fs-16);line-height:1}'));
  assert.ok(AXK.includes('.btn.av-projeler-git{justify-self:start;gap:var(--s1);margin-inline-start:calc(0% - var(--s2) - 1px)}'), 'inceleme #10: dolgu kalır (üzerine gelme zemini metne yapışmaz), metin alanın sol kenarıyla hizalı');
  assert.ok(!AXK.includes('LinkText'), 'inceleme #7: etkisiz forced-colors kuralı kalktı (düğme sistem rengi)');
});

test('A-5 bağlantılar: bağlantı açıklamanın altında textarea\'nın üstünde, kilitliyken açmaz; sayı açılışta önceden okunur ve sonL okuması tazeler; B3 kuralı kalır', () => {
  assert.ok(B.includes("var pj=AR.projeGit({EN:EN,n:projeN,ac:function(){if(!mesgul)taslaklar(brifAl())}});f.appendChild(pj.kok);"));
  assert.ok(B.indexOf('f.appendChild(pj.kok)') > B.indexOf("el('p','av-yazi av-tanim'") && B.indexOf('f.appendChild(pj.kok)') < B.indexOf('f.appendChild(konuK)'), 'açıklama → Projeler → alan');
  assert.ok(B.includes('if(w.indexedDB)sonTaslaklar().then(function(l){projeN=l.length;if(pj)pj.say(projeN);if(!l.length||!sonL.isConnected)return;'));
  assert.ok(JS.includes("var SON_TARZ='smc-av-son-tarz',projeN=0;"));
  assert.ok(JS.includes('else{var H=w.smcHak;if(w.indexedDB)sonTaslaklar().then(function(l){projeN=l.length},function(){});ciz(H&&H.aivideo);'), 'iskelet sürerken okunur: form kaymadan çizilir');
  assert.ok(CSS.includes('@media (max-width:480px){.av-eylem[data-av-yapisik]:not(:focus-within)>.av-tas-ac{display:none}}'), 'yapışkan satır kuralı aynen');
  assert.ok(B.includes("var tas=dugme(T('Proje aç','Open a project'),'btn-cizgi av-tas-ac',"), 'Proje aç (AX16 A 11.3: eski Taslak aç)');
});

test('A 6.1 brif: "Yeni madde" girdisi st-girdi, Ekle normal boy btn-cizgi; aynı satır aynı yükseklik (--kontrol); doldur dönüşü değişmedi', () => {
  const F = BR.form({ EN: false });
  const sat = sinifli(F.kok, 'av-brif-ekle');
  assert.equal(sat.length, 3);
  for (const s of sat) {
    assert.deepEqual(s.children.map((c) => c.tagName), ['INPUT', 'BUTTON']);
    assert.equal(s.children[0].className, 'st-girdi'); assert.equal(s.children[1].className, 'btn btn-cizgi'); assert.equal(s.children[1].textContent, 'Ekle');
  }
  assert.equal(BR.form({ EN: true }).kok.hepsi((x) => x.tagName === 'BUTTON' && x.textContent === 'Add').length, 3);
  const n = F.doldur({ ana_mesajlar: ['Beş dakikada karar'], gorsel_oneriler: ['Pano ekranı'], sekil_dili: 'keskin' });
  assert.equal(n, 3); assert.equal(F.say, undefined, 'say dışa açılmaz (sayım aiAlanSay\'de)');
  for (const r of ['.av-brif-ekle{flex-wrap:nowrap;align-items:stretch}', '.av-brif-ekle>.st-girdi,.av-brif-ekle>.btn{min-height:var(--kontrol)}', '.av-brif-ekle>.btn{flex:none}']) assert.ok(AXK.includes(r), r);
});

test('A 6.2 Pexels: "Gerçek video (Pexels)" kutusu doğrudan kit ck-onay (kitlestir çevirmesine bağlı değil); A 6.3 "Daha fazla" dokunmatikte 44 px', () => {
  const U = KA.kur({ w: {}, d: globalThis.document, EN: false, OZ: { K: () => ({ klip: true }) }, KL: {} });
  const kap = U.anahtar(), l = kap.children[0];
  assert.equal(kap.className, 'av-klip-anahtar'); assert.equal(l.tagName, 'LABEL'); assert.equal(l.className, 'ck-onay');
  assert.equal(l.children[0].type, 'checkbox'); assert.equal(l.textContent, 'Gerçek video (Pexels)');
  assert.ok(/Pexels’ten/.test(kap.textContent), 'tipografik kesme işareti');
  assert.ok(AXK.includes('@media (pointer:coarse){.av-viral-satir>.btn.av-viral-daha{min-height:var(--dokunma)}}'));
});

test('Ek: Viral B-kanca düğmesi SMC btn sisteminde (btn btn-cizgi btn-kucuk); Viral bayrağı/kipGoster değişmedi', () => {
  const d = { createElement: (ad) => new Dugum(ad) };
  const s = VR.kancaDugme(d, false, { kip: 'viral', kanca_b: ['B'], sahneler: [{ satirlar: ['A'] }] });
  assert.equal(s.children[0].className, 'btn btn-cizgi btn-kucuk');
  assert.equal(VR.kancaDugme(d, false, { kip: 'standart', sahneler: [] }), null, 'yalnız viral filmde');
});

test('?v: aivideo.js f81, aivideo-arayuz.js f28, aivideo-brif.js f10, aivideo-klip-arayuz.js f13, aivideo-viral.js f16, aivideo.css f62 (TR + EN); eski sürüm yok', () => {
  for (const [ad, h] of [['ai-video.html', TR], ['en/ai-video.html', EN]]) {
    for (const s of ['/assets/aivideo.js?v=f104"', '/assets/aivideo-arayuz.js?v=f32"', '/assets/aivideo-brif.js?v=f14"', '/assets/aivideo-klip-arayuz.js?v=f52"', '/assets/aivideo-viral.js?v=f18"', '/assets/aivideo.css?v=f75"']) assert.ok(h.includes(s), ad + ' ' + s);
    for (const s of ['/assets/aivideo.js?v=f79"', '/assets/aivideo.js?v=f80"', '/assets/aivideo-arayuz.js?v=f26"', '/assets/aivideo-arayuz.js?v=f27"', '/assets/aivideo-brif.js?v=f8"', '/assets/aivideo-brif.js?v=f9"', '/assets/aivideo-klip-arayuz.js?v=f11"', '/assets/aivideo-klip-arayuz.js?v=f12"', '/assets/aivideo-klip-arayuz.js?v=f13"', '/assets/aivideo-klip-arayuz.js?v=f14"', '/assets/aivideo-klip-arayuz.js?v=f15"', '/assets/aivideo-viral.js?v=f10"', '/assets/aivideo-viral.js?v=f11"', '/assets/aivideo.css?v=f60"', '/assets/aivideo.css?v=f61"']) assert.ok(!h.includes(s), ad + ' eski ' + s);
  }
});
