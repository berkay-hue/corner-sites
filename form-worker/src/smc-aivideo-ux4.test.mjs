// SMC AI Video UX bölüm 4 (22.12): İstemi geliştir (A08, A09; ortak dil O4, O5, O7).
//   G5-1: geliştirme sürerken düğme süren fiil ("İstem geliştiriliyor…") + aria-busy, altında kısa adım metni; satırda yalnız o ve Vazgeç
//         (Video oluştur, Taslak aç, maliyet satırı gizli); panel.css:185 dolgu koruması değişmez.
//   G5-2: sonuçtan sonra 4 düğme yerine 3 (Video oluştur tek birincil); Geri al sonuç şeridinin (ck-uyari--ok) tek eylemi; istem puanı
//         şeridin altında tek satır (av-puan--satir), çip/not "Ayrıntı ekle" açılırında; aynı bilgi bir kez (metinde "geri al" yok).
//   G5-3: ölçüm (A09-klavye): grup soluk + pointer-events:none, düğmeler klavyeyle odaklanıp basılabiliyor, hiçbir şey olmuyordu →
//         kilitliyken yerel disabled + tek satır neden; başlık cümle düzeninde (O7).
// aivideo.js f54, aivideo.css f34, aivideo-arayuz.js f12, aivideo-puan.js f5 (inceleme turunda bir kez daha artırıldı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, disabled: false, open: false, type: '', parentNode: null }); }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  get classList() { const n = this; return { add: (...s) => s.forEach((x) => { if (!n.classList.contains(x)) n.className = (n.className + ' ' + x).trim(); }), remove: (...s) => s.forEach((x) => { n.className = n.className.split(' ').filter((y) => y && y !== x).join(' '); }), contains: (x) => n.className.split(' ').includes(x) }; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f.call(this, {})); }
  focus() { globalThis.document.activeElement = this; }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  contains(x) { return x === this || this.hepsi((c) => c === x).length > 0; }
  closest(s) { let n = this; while (n) { if (s === 'form' && n.tagName === 'FORM') return n; if (s === '[hidden]' && n.hidden) return n; n = n.parentNode; } return null; }
  sec(s) { const m = s.match(/^\.([\w-]+)$/); return m ? this.hepsi((c) => (' ' + c.className + ' ').includes(' ' + m[1] + ' ')) : this.hepsi((c) => c.tagName === s.toUpperCase()); }
  querySelector(s) { return this.sec(s)[0] || null; }
  querySelectorAll(s) { return s === '[data-ck-yukselt]' ? this.hepsi((c) => c.hasAttribute('data-ck-yukselt')) : this.sec(s); }
}
globalThis.document = { createElement: (ad) => new Dugum(ad), createElementNS: (_, ad) => new Dugum(ad), activeElement: null };

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), PANEL = oku('assets/panel.css');
const BR = req(KOK + 'assets/aivideo-brif.js');
const AR = req(KOK + 'assets/aivideo-arayuz.js');
const PU = req(KOK + 'assets/aivideo-puan.js');
const ET = req(KOK + 'assets/aivideo-puan-etiket.js');
const sinifli = (k, s) => k.hepsi((x) => (' ' + x.className + ' ').includes(' ' + s + ' '));

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    /* AX2: yorumlar atlanır (yorumdaki tek kesme işareti, ör. "E3'", dizge sanılmaz) */
    if (c === '/' && src[j + 1] === '*') { const e = src.indexOf('*/', j + 2); j = e < 0 ? src.length : e + 1; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const B = kes(JS, 'function baslangic(');
const SABIT = JS.match(/var GEL=\{[^;]*\]\]\},PT=\{[^;]*\]\]\};/);

/* mesgulYap + bitir sahte bağlamda: zamanlayıcı elle ilerler */
function mesgulOrtam(EN = false) {
  const yap = (ad) => { const e = new Dugum('button'); e.ad = ad; return e; };
  const ctx = {
    EN, T: (tr, en) => (EN ? en : tr), gonder: yap('gonder'), gel: yap('gel'), iptal: yap('iptal'), sira: new Dugum('div'), f: new Dugum('form'),
    adim: new Dugum('p'), il: { biten: 0, bitir() { this.biten++; } }, kilitler: [], planNot: '', aiNot: '', KB: { g: 'KBG', u: 'KBU' },
    aiAcik: () => true, hakYok: () => false, hakNot: () => '', pnYaz() {}, saat: [], silinen: [],
  };
  ctx.adim.hidden = true; ctx.iptal.hidden = true;
  ctx.kilit = (k, m) => ctx.kilitler.push([k, m]);
  ctx.setInterval = (f) => { ctx.saat.push(f); return ctx.saat.length; };
  ctx.clearInterval = (t) => ctx.silinen.push(t);
  vm.createContext(ctx);
  vm.runInContext('var adimSaat=0,mesgul=false,planAlindi=false;' + SABIT[0] + kes(B, 'function bitir(){') + kes(B, 'function mesgulYap(b,G){'), ctx);
  return ctx;
}

test('G5-1 İstemi geliştir sürerken: süren fiil + aria-busy, satırda yalnız o ve Vazgeç, kısa adım metni zamanla ilerler, bitir hepsini geri alır', () => {
  assert.ok(SABIT, 'GEL/PT adım tablosu');
  const c = mesgulOrtam();
  c.mesgulYap(c.gel);
  assert.equal(c.gel.textContent, 'İstem geliştiriliyor…');
  assert.equal(c.gel.getAttribute('aria-busy'), 'true');
  assert.equal(c.gonder.getAttribute('aria-disabled'), 'true', 'Video oluştur pasif (ve CSS ile gizli)');
  assert.ok(c.sira.classList.contains('av-gelistiriliyor') && !c.sira.classList.contains('av-uretiliyor'));
  assert.equal(c.adim.hidden, false); assert.equal(c.adim.textContent, 'Fikrin okunuyor…');
  assert.equal(c.iptal.hidden, false, 'Vazgeç görünür');
  assert.deepEqual(c.kilitler, [[true, 'KBG']], 'form kilidi geliştirme metniyle');
  c.saat[0](); assert.equal(c.adim.textContent, 'Kitle, amaç ve ton seçiliyor…');
  c.saat[0](); c.saat[0](); c.saat[0](); assert.equal(c.adim.textContent, 'Brif yazılıyor…', 'son adımda durur (sahte ilerleme yok)');
  c.bitir();
  assert.equal(c.gel.textContent, 'İstemi geliştir'); assert.equal(c.gel.getAttribute('aria-busy'), null);
  assert.ok(!c.sira.classList.contains('av-gelistiriliyor'));
  assert.equal(c.adim.hidden, true); assert.equal(c.iptal.hidden, true);
  assert.deepEqual(c.silinen, [1], 'adım zamanlayıcısı durur');
  assert.equal(c.gonder.getAttribute('aria-disabled'), null);
});

test('G5-1 gönderiden brif kendi fiilini ve adımlarını söyler (EN); Video oluştur yolu değişmedi', () => {
  const c = mesgulOrtam(true);
  c.mesgulYap(c.gel, c.PT);
  assert.equal(c.gel.textContent, 'Drafting the brief…'); assert.equal(c.adim.textContent, 'Reading the post…');
  c.bitir(); assert.equal(c.gel.textContent, 'Improve prompt');
  const g = mesgulOrtam(true);
  g.gel.textContent = 'Improve prompt';
  g.mesgulYap(g.gonder);
  assert.equal(g.gonder.textContent, 'Creating video…'); assert.equal(g.gel.textContent, 'Improve prompt');
  assert.ok(g.sira.classList.contains('av-uretiliyor') && !g.sira.classList.contains('av-gelistiriliyor'));
  assert.equal(g.saat.length, 0, 'üretim aşamaları submit işleyicisinde (AX4: SmcAvAsama; mesgulYap zamanlayıcı kurmaz)');
  assert.deepEqual(g.kilitler, [[true, 'KBU']]);
  assert.ok(B.includes('function posttanDoldur(pk){if(mesgul)return;notGizle(gel);mesgulYap(gel,PT);'));
  for (const [tr, en] of [...c.GEL.a, ...c.PT.a, c.GEL.d, c.PT.d]) { assert.match(tr, /…$/); assert.match(en, /…$/); assert.ok(tr.length < 40 && en.length < 40, tr); }
});

test('G5-1 CSS: geliştirmede yalnız süren düğme + Vazgeç, maliyet satırı gizli, meşgul imleci; panel.css:185 dolgu koruması aynen', () => {
  const i = CSS.indexOf('/* ---------- UX bölüm 4');
  assert.ok(i > 0); const blok = CSS.slice(i);
  assert.ok(blok.includes('.av-eylem.av-gelistiriliyor>.btn:not(.av-gel,.av-vazgec){display:none}'));
  assert.ok(blok.includes('.av-form:has(>.av-eylem.av-gelistiriliyor)>.av-maliyet{display:none}'));
  assert.ok(blok.includes('.btn.av-gel[aria-busy="true"]{cursor:progress}'));
  assert.ok(B.includes("var gel=dugme(T('İstemi geliştir','Improve prompt'),'btn-cizgi av-gel',gelistir)"));
  assert.ok(PANEL.includes(':is(.btn,.ck-btn,button,input)[data-ck-birincil]:is(:disabled,[aria-disabled="true"]:not([aria-busy="true"])){background:var(--disabled-alan,var(--sunken));'), 'G5-1: dolgu koruması değişmez');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|z-index|style=/i.test(blok), 'ham renk / z-index / satır içi stil yok');
});

/* gelOk sahte bağlamda: gerçek BR.durum ile */
function okOrtam({ br = BR, odakDisarida = false } = {}) {
  const f = new Dugum('form'), not = new Dugum('div'), geriAl = new Dugum('button'), dis = new Dugum('button');
  not.hidden = true; geriAl.hidden = true; f.appendChild(not); f.appendChild(geriAl);
  const ctx = { EN: false, T: (tr) => tr, BR: br, not, f, geriAl, d: globalThis.document, duyulan: [], yazilan: [], geri: 0, puIst: null };
  ctx.konuK = { after: (x) => { ctx.tasindi = x; } }; /* AX15 (A 3.2): şerit textarea'nın hemen altına taşınır */
  ctx.duyur = (m) => ctx.duyulan.push(m); ctx.yaz = (s, m) => ctx.yazilan.push([s, m]); ctx.geriYukle = () => { ctx.geri++; };
  globalThis.document.activeElement = odakDisarida ? dis : geriAl;
  vm.createContext(ctx);
  vm.runInContext(kes(B, 'function gelOk(m,od){'), ctx);
  return ctx;
}

test('G5-2 gelOk: sonuç şeridi ck-uyari--ok + tek eylem "Geri al" (geriYukle), satırdaki Geri al gizli kalır; odak düşmüşse şeride', () => {
  const c = okOrtam();
  c.gelOk('İstem geliştirildi; Ayrıntılar da dolduruldu.');
  assert.equal(c.not.className, 'ck-uyari av-durum ck-uyari--ok');
  assert.equal(c.not.hidden, false); assert.equal(c.geriAl.hidden, true, 'düğme satırı 3 öğede kalır');
  assert.equal(c.tasindi, c.not, 'AX15: başarı şeridi textarea alanının hemen altında');
  const b = sinifli(c.not, 'ck-uyari__eylem')[0].children[0];
  assert.equal(b.textContent, 'Geri al'); assert.equal(b.className, 'btn btn-cizgi btn-kucuk');
  b.click(); assert.equal(c.geri, 1);
  assert.deepEqual(c.duyulan, ['İstem geliştirildi; Ayrıntılar da dolduruldu.']);
  assert.equal(sinifli(c.not, 'ck-uyari__metin')[0].textContent, 'İstem geliştirildi; Ayrıntılar da dolduruldu.');
  const o = okOrtam({ odakDisarida: true });
  o.gelOk('x', true); assert.equal(globalThis.document.activeElement, sinifli(o.not, 'ck-uyari__eylem')[0].children[0], 'odak sayfa gövdesine düşmez');
  const p = okOrtam({ odakDisarida: true }), once = globalThis.document.activeElement;
  p.gelOk('gönderiden'); assert.equal(globalThis.document.activeElement, once, 'inceleme: gönderiden brif (sayfa açılışı) odağı Geri al\'a taşımaz');
  const g = okOrtam(); g.geriAl.hidden = false; g.gelOk('ikinci'); assert.equal(g.geriAl.hidden, true, 'şerit Geri al taşırken satırdaki gizlenir');
  const y = okOrtam({ br: {} });
  y.gelOk('m'); assert.equal(y.geriAl.hidden, false, 'durum bileşeni yoksa eski düğme'); assert.deepEqual(y.yazilan, [['not', 'm']]);
});

test('G5-2 bağlantılar: İstemi geliştir ve gönderiden brif gelOk kullanır; metinde "geri al" tekrar edilmez; puan şeridin altında tek satır', () => {
  assert.equal(B.split('geriAl.hidden=false').length - 1, 1, 'Geri al düğmesi elle yalnız yedek yolda açılır; şerit yokken onceki ile (inceleme)');
  /* AX15 inceleme #4: AI Ayrıntılar'da alan değiştirmediyse (n=0) şerit "Ayrıntılar" demez; n>0 metinleri aynen */
  assert.ok(B.includes(":an?T('İstem geliştirildi; Ayrıntılar ve Akış da dolduruldu.','Prompt improved; Details and Flow are filled in.'):T('İstem geliştirildi; Ayrıntılar da dolduruldu.','Prompt improved; Details are filled in.'),true);"));
  assert.ok(B.includes('kaynakUrl(y.kaynak);gelOk((!n?'), 'gönderiden brif de şeritte Geri al verir');
  assert.ok(B.includes("'Prompt improved; Details are filled in.'),true);"), 'yalnız kullanıcının başlattığı geliştirmede odak şeride');
  assert.ok(!/Videoyu oluştur|create the video/.test(B) && B.includes("Düzenle, sonra Video oluştur’a bas.") && B.includes('Edit it, then press Create video.'), 'düğme adı metinde aynen');
  assert.ok(!/İstersen düzenle ya da geri al|Edit it or undo/.test(JS), 'O5: Geri al düğmesi şeritteyken metin aynı şeyi söylemez');
  assert.ok(B.includes("PU.kart({hedef:'istem',satir:true,pid:function(){return null}})") && B.includes('f.insertBefore(puIst.kok,ml)'), 'puan düğme satırının üstünde (maliyet satırından önce)');
  assert.ok(B.indexOf('f.insertBefore(puIst.kok,ml)') > B.indexOf('f.appendChild(sira)'), 'sira kurulduktan sonra eklenir, sıra: şerit → puan → maliyet → düğmeler');
  assert.ok(!B.includes('f.appendChild(puIst.kok)'));
  assert.ok(B.includes("gonder=el('button','btn btn-ana',T('Video oluştur','Create video'));gonder.type='submit';gonder.setAttribute('data-birincil','')"), 'tek birincil Video oluştur (yaptığı işi söyler)');
});

test('İnceleme: şerit gizlenince ya da ezilince Geri al satıra döner (onceki doluysa); doğrulama hatası şeridi silmez', () => {
  const kur = (onceki, odakNotta) => {
    const not = new Dugum('div'), geriAl = new Dugum('button'), gel = new Dugum('button'), ic = new Dugum('button');
    not.appendChild(ic); not.hidden = false; geriAl.hidden = true;
    const ctx = { not, geriAl, onceki, d: globalThis.document, vurgu() {} };
    globalThis.document.activeElement = odakNotta ? ic : null;
    vm.createContext(ctx); vm.runInContext(kes(B, 'function notGizle(b){'), ctx);
    ctx.notGizle(gel); return { ctx, gel };
  };
  const a = kur({ konu: 'eski' }, true);
  assert.equal(a.ctx.not.hidden, true); assert.equal(a.ctx.geriAl.hidden, false, 'onceki dolu: satırda Geri al');
  assert.equal(globalThis.document.activeElement, a.gel, 'odak şeritten düşmez');
  const b = kur(null, false); assert.equal(b.ctx.geriAl.hidden, true, 'geri alınacak bir şey yoksa gizli');
  assert.ok(B.includes('function yaz(sinif,m,r,fn){/* UX bölüm 4 inceleme: şerit ezilince Geri al satıra döner (onceki doluysa) */geriAl.hidden=!onceki;'), 'hata / bilgi yazısı şeridi ezince de');
  assert.ok(B.indexOf('var k=konuDogru();if(!k)return;notGizle(gonder);') > B.indexOf("f.addEventListener('submit'"), 'submit: önce doğrulama, sonra şerit gizlenir');
  assert.ok(B.includes("function geriYukle(){if(!onceki)return;doldur(onceki);onceki=null;"), 'Geri al sonrası onceki boşalır, yeniden görünmez');
});

test('İnceleme: kilit satırı düğmeyi tekrar etmez (O5); EN düğme ve duyuru aynı fiil', () => {
  assert.ok(B.includes("g:T('Form, sonuç hazır olunca yeniden açılır.','The form unlocks again when the result is ready.')"));
  assert.ok(!/İstem geliştiriliyor; form/.test(B));
  assert.ok(SABIT[0].includes("d:['İstem geliştiriliyor…','Improving the prompt…']") && B.includes("duyur(T('İstem geliştiriliyor…','Improving the prompt…'))"));
});

test('G5-2 puan kartı satir: çerçevesiz tek satır, çip/not "Ayrıntı ekle" açılırında; sifirla kapatır; varsayılan kart aynen', () => {
  const w = { document: globalThis.document, setTimeout: () => 0, clearTimeout() {} };
  for (const [EN, ozet] of [[false, 'Ayrıntı ekle (isteğe bağlı)'], [true, 'Add details (optional)']]) {
    const P = PU.kur({ w, d: globalThis.document, EN, E: ET, zaman: { kur: () => 0, sil() {} } });
    const k = P.kart({ hedef: 'istem', satir: true, pid: () => null });
    assert.equal(k.kok.className, 'av-puan av-puan--satir');
    const [h, y, ek] = k.kok.children;
    assert.equal(h.tagName, 'H3'); assert.equal(y.getAttribute('role'), 'radiogroup');
    assert.equal(ek.className, 'av-puan-ek'); assert.equal(ek.hidden, true);
    const ac = ek.children[0];
    assert.equal(ac.tagName, 'DETAILS'); assert.equal(ac.className, 'st-acilir av-puan-ayrinti');
    assert.equal(ac.children[0].tagName, 'SUMMARY'); assert.equal(ac.children[0].textContent, ozet);
    assert.ok(sinifli(ac, 'av-puan-cip').length > 0 && ac.hepsi((x) => x.tagName === 'TEXTAREA').length === 1, 'çipler ve not açılırın içinde');
    y.children[3].click(); assert.equal(ek.hidden, false, 'yıldız seçilince açılır satırı görünür');
    ac.open = true; k.sifirla(); assert.equal(ac.open, false); assert.equal(ek.hidden, true);
    const v = P.kart({ hedef: 'film', pid: () => 'p1' });
    assert.equal(v.kok.className, 'av-puan'); assert.equal(v.kok.hepsi((x) => x.tagName === 'DETAILS').length, 0, 'düzenleyici kartı değişmedi');
  }
  const i = CSS.indexOf('/* ---------- UX bölüm 4');
  assert.ok(CSS.slice(i).includes('.av-puan.av-puan--satir{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s1) var(--s2);padding:0;border:0;background:transparent}'), '390 EN\'de yıldızlar taşmaz, alt satıra iner');
  assert.ok(CSS.slice(i).includes('.av-puan--satir>:not(.av-puan-baslik,.av-puan-yildiz){flex:1 1 100%;min-width:0}'));
});

test('G5-3 örnekler: kilitliyken yerel disabled + tek satır neden (aria-describedby), açılınca geri; başlık cümle düzeni (TR/EN)', () => {
  for (const [EN, bas, neden] of [[false, 'Bir örnekle dene', 'İş bitince bir örnek seçebilirsin.'], [true, 'Try an example', 'You can pick an example once this finishes.']]) {
    const sec = [];
    const k = AR.ornekler({ EN, sec: (x) => sec.push(x) });
    const [h, n] = k.children, D = sinifli(k, 'av-ornek');
    assert.equal(h.textContent, bas); assert.equal(n.className, 'ipucu av-ornek-neden'); assert.equal(n.textContent, neden);
    assert.equal(n.hidden, true, 'boştayken neden satırı yok'); assert.equal(D.length, 3);
    AR.ornekKilit(k, true);
    assert.ok(D.every((b) => b.disabled === true), 'yerel disabled: sekme sırası dışında, ekran okuyucu soluk der');
    assert.equal(n.hidden, false); assert.equal(k.getAttribute('aria-describedby'), n.id);
    assert.equal(k.getAttribute('aria-disabled'), null, 'grup aria-disabled\'ı kalktı');
    AR.ornekKilit(k, false);
    assert.ok(D.every((b) => b.disabled === false)); assert.equal(n.hidden, true); assert.equal(k.getAttribute('aria-describedby'), null);
    D[0].click(); assert.equal(sec.length, 1, 'açıkken çalışır');
  }
  AR.ornekKilit(null, true); /* örnek kökü yoksa sessiz */
  assert.ok(B.includes("if(k)f.setAttribute('data-av-kilit','');else f.removeAttribute('data-av-kilit');AR.ornekKilit(ornK,k);"));
  assert.ok(!B.includes("ornK.setAttribute('aria-disabled'"));
});

test('G5-3 + O7 CSS: disabled örnek soluk ve "izin yok" imleci, üstüne gelince değişmez; neden satırı soluk değil; başlık büyük harf değil', () => {
  assert.ok(CSS.includes('.av-ornek:disabled{opacity:.55;cursor:not-allowed}'));
  assert.ok(CSS.includes('@media (hover:hover) and (pointer:fine){.av-ornek:not(:disabled):hover{'));
  assert.ok(!CSS.includes('.av-ornekler[aria-disabled="true"]'), 'grup opaklığı neden satırını da soluklaştırıyordu');
  assert.ok(CSS.includes('.av-ornek-neden[hidden]{display:none}'));
  const r = CSS.match(/\.av-ornek-baslik\{[^}]*\}/)[0];
  assert.ok(!/uppercase|letter-spacing/.test(r), r);
});

test('aivideo.js satır bütçesi korunur (≤889) ve ?v sabitleri TR/EN aynı', () => {
  assert.ok(JS.split('\n').length <= 890, 'aivideo.js ' + JS.split('\n').length);
  for (const h of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(h);
    for (const s of ['/assets/aivideo.js?v=f105"', '/assets/aivideo.css?v=f75"', '/assets/aivideo-arayuz.js?v=f33"', '/assets/aivideo-puan.js?v=f14"']) assert.ok(H.includes(s), h + ' ' + s);
    for (const s of ['/assets/aivideo.js?v=f52"', '/assets/aivideo.css?v=f32"', '/assets/aivideo-arayuz.js?v=f10"', '/assets/aivideo-puan.js?v=f3"', '/assets/aivideo.js?v=f53"', '/assets/aivideo.css?v=f33"', '/assets/aivideo-arayuz.js?v=f11"', '/assets/aivideo-puan.js?v=f4"']) assert.ok(!H.includes(s), h + ' eski ' + s);
  }
});
