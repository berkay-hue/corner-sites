// SMC AI Video UX bölüm 9 (23.12): düzenleyici sol sütunu (YOL B01-1, B01-4, B01-5; ortak dil O5, O6, O9).
//   B01-1: Ayarlar kartında Başlık · En-boy oranı · Hedef süre üstte; altında kit sekmeleri Görünüm · Ses · Dışa aktar (APG Tabs, ck.baslat;
//          ← → Home End kitten). Masaüstünde de sekmeli. Seçili sekme oturumda hatırlanır (sessionStorage, yalnız kullanıcı seçimi).
//          Dışa aktarma başlayınca Dışa aktar sekmesi odak çalmadan açılır (sonuç + "Videoyu indir" görünür); ses dosyası eksikse Ses sekmesi.
//          Yapışkan önizleme çubuğu ve sayfadaki tek data-birincil ("Videoyu dışa aktar") aynen kalır.
//   B01-4 (O9): logo zaten #1003 deseninde (logoAlani ortak); sütundaki son yerel "Dosya Seç" ("Kendi ses dosyam") aynı düğme + dosya adına geçti.
//   B01-5: "Seslendirme · yakında" tam boy pasif kart → tek satır: ad + nötr ck-rozet "Yakında" (cümle yalnız ekran okuyucuda).
//   Ayar değerleri, render/motor, kredi, Viral bayrağı, kilitliMi değişmez; yalnız yerleşim.
// aivideo-ayar-sekme.js f2 (yeni), aivideo-ayrinti.js f4, aivideo.js f64, aivideo.css f46 (inceleme turu: 1, 2, 4, 6, 7 uygulandı; 3 testle sabit).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
const gozcu = []; // { h, f }
const bildir = (h) => gozcu.filter((g) => g.h === h).forEach((g) => g.f([]));
class Dugum {
  constructor(ad, doc) {
    Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, _hidden: false, _disabled: false,
      type: '', parentNode: null, ownerDocument: doc, tabIndex: 0, tiklandi: 0, nodeType: 1, odak: 0 });
  }
  get hidden() { return this._hidden; }
  set hidden(v) { this._hidden = !!v; bildir(this); }
  get disabled() { return this._disabled; }
  set disabled(v) { this._disabled = !!v; bildir(this); }
  _ayir(c) { if (c.parentNode) { const p = c.parentNode; p.children = p.children.filter((x) => x !== c); } }
  appendChild(c) { this._ayir(c); this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { this._ayir(c); const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  setAttribute(k, v) { this.attrs[k] = String(v); bildir(this); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; bildir(this); }
  focus() { this.odak++; doc.activeElement = this; }
  get classList() {
    const n = this;
    return { add: (x) => { if (!(' ' + n.className + ' ').includes(' ' + x + ' ')) n.className = (n.className + ' ' + x).trim(); },
      contains: (x) => (' ' + n.className + ' ').includes(' ' + x + ' ') };
  }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(e) { let n = this; while (n) { (n.dinle[e.type] || []).forEach((f) => f.call(n, e)); n = n.parentNode; } return true; }
  click() { this.tiklandi++; (this.dinle.click || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  querySelector(s) {
    if (s === 'h2') return this.hepsi((x) => x.tagName === 'H2')[0] || null;
    if (s === '.av-sv-yakinda') return this.hepsi((x) => x.classList.contains('av-sv-yakinda'))[0] || null;
    if (s === '.av-sv-kutu input') return this.hepsi((x) => x.tagName === 'INPUT' && x.parentNode && x.parentNode.classList.contains('av-sv-kutu'))[0] || null;
    throw new Error('desteklenmeyen seçici ' + s);
  }
}
const doc = { createElement: (ad) => new Dugum(ad, doc), activeElement: null };
const depo = new Map(), baglanan = [];
globalThis.window = globalThis;
globalThis.sessionStorage = { getItem: (k) => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, String(v)) };
globalThis.MutationObserver = class { constructor(f) { this.f = f; } observe(h) { gozcu.push({ h, f: this.f }); } };
globalThis.ck = { baslat: (k) => baglanan.push(k) };
globalThis.CustomEvent = class { constructor(type, o) { this.type = type; this.detail = o && o.detail; } };

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const AS = req(KOK + 'assets/aivideo-ayar-sekme.js');
const AY = req(KOK + 'assets/aivideo-ayrinti.js');
const SRC = oku('assets/aivideo-ayar-sekme.js'), JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), AYS = oku('assets/aivideo-ayrinti.js'), SV = oku('assets/aivideo-seslendir.js');
const el = (ad, sinif, ek) => { const e = doc.createElement(ad); if (sinif) e.className = sinif; return Object.assign(e, ek || {}); };

/* aivideo.js düzenleyicinin taklidi: Ayarlar section'ı (başlık, oran, süre, Görünüm grubu, Ses ve müzik grubu) + ayrı Kapak ve dışa aktar section'ı */
function duzen() {
  const fa = el('section', 'ck-kart av-kart av-film'), h = el('h2', 'av-baslik'); h.textContent = 'Ayarlar'; fa.appendChild(h);
  const bas = el('div', 'alan-k'), oran = el('fieldset', 'av-secici'), sure = el('fieldset', 'av-secici');
  const gor = el('div', 'av-grup'), gh = el('h3', 'av-grup-baslik'); gh.textContent = 'Görünüm'; gor.appendChild(gh);
  const ses = el('div', 'av-grup'), sh = el('h3', 'av-grup-baslik'); sh.textContent = 'Ses ve müzik'; ses.appendChild(sh);
  const svk = el('section', 'ck-kart av-kart av-sv'), svh = el('h2', 'av-baslik'); svh.textContent = 'Seslendirme'; svk.appendChild(svh); ses.appendChild(svk);
  [bas, oran, sure, gor, ses].forEach((x) => fa.appendChild(x));
  const disa = el('section', 'ck-kart av-kart av-disa'), dh = el('h2', 'av-baslik'); dh.textContent = 'Kapak ve dışa aktar'; disa.appendChild(dh);
  const kp = el('select'); disa.appendChild(kp);
  return { fa, bas, oran, sure, gor, ses, disa, dh, kp, svh };
}
const tablar = (S) => S.kok.children[0].children[0].children[0].children;

test('kur: kit APG sekmeleri (tablist + 3 tab + 3 tabpanel), TR/EN adlar, gruplar sırayla panellere taşınır; üst alanlar yerinde', () => {
  for (const EN of [false, true]) {
    depo.clear(); baglanan.length = 0;
    const D = duzen(), S = AS.kur({ EN, kap: D.fa, gruplar: [D.gor, D.ses, D.disa] });
    assert.ok(S && typeof S.ac === 'function' && typeof S.sec === 'function');
    assert.deepEqual(D.fa.children.slice(0, 4), [D.fa.children[0], D.bas, D.oran, D.sure], 'Başlık · oran · süre sekmelerin üstünde');
    assert.equal(D.fa.children[4], S.kok); assert.equal(S.kok.className, 'av-ayar-sekme');
    const ust = S.kok.children[0], sar = ust.children[0], liste = sar.children[0];
    assert.equal(ust.className, 'av-ayar-sekme-ust'); assert.equal(sar.className, 'ck-sekmeler av-ayar-sekmeler'); assert.equal(liste.className, 'ck-sekmeler__liste');
    assert.equal(liste.getAttribute('role'), 'tablist'); assert.equal(liste.getAttribute('aria-label'), EN ? 'Setting groups' : 'Ayar grupları');
    const T = liste.children, P = S.kok.children.slice(1);
    assert.deepEqual(T.map((t) => t.textContent), EN ? ['Appearance', 'Sound', 'Export'] : ['Görünüm', 'Ses', 'Dışa aktar']);
    T.forEach((t, i) => {
      assert.equal(t.tagName, 'BUTTON'); assert.equal(t.type, 'button'); assert.equal(t.className, 'ck-sekme'); assert.equal(t.getAttribute('role'), 'tab');
      assert.equal(t.getAttribute('aria-controls'), P[i].id); assert.equal(P[i].getAttribute('aria-labelledby'), t.id);
      assert.equal(P[i].className, 'ck-sekme-panel av-ayar-panel'); assert.equal(P[i].getAttribute('role'), 'tabpanel'); assert.equal(P[i].tabIndex, 0);
    });
    assert.deepEqual(T.map((t) => t.getAttribute('aria-selected')), ['true', 'false', 'false'], 'varsayılan Görünüm');
    assert.deepEqual(T.map((t) => t.tabIndex), [0, -1, -1], 'gezici tabindex');
    assert.deepEqual(P.map((p) => p.hidden), [false, true, true]);
    assert.deepEqual(P.map((p) => p.children[0]), [D.gor, D.ses, D.disa], 'gruplar olduğu gibi taşınır (değer/dinleyici yerinde)');
    assert.equal(D.kp.parentNode, D.disa, 'dışa aktar içeriği bölümünde kalır');
    assert.equal(D.dh.getAttribute('aria-level'), '3', 'taşınan bölümün h2si Ayarlar altında 3. düzey');
    assert.equal(D.svh.getAttribute('aria-level'), '4', 'inceleme 6: Ses ve müzik (h3) içindeki Seslendirme h2si 4. düzey');
    assert.deepEqual(baglanan, [ust], 'kit yalnız şerit kabına bağlanır (paneldeki seçicilere ikinci kez değil)');
    assert.equal(S.secili(), 'gorunum');
  }
  const D2 = duzen(), S2 = AS.kur({ kap: D2.fa, gruplar: [D2.gor, D2.ses, D2.disa] }), D3 = duzen(), S3 = AS.kur({ kap: D3.fa, gruplar: [D3.gor, D3.ses, D3.disa] });
  const idler = [...tablar(S2), ...tablar(S3)].map((t) => t.id);
  assert.equal(new Set(idler).size, 6, 'her düzenleyicide yeni kimlikler');
});

test('kur: kit ya da grup yoksa null (çağıran eski tek sütunu korur, dp.b sol sütuna)', () => {
  const D = duzen(), ck = globalThis.ck;
  globalThis.ck = undefined;
  assert.equal(AS.kur({ kap: D.fa, gruplar: [D.gor, D.ses, D.disa] }), null);
  globalThis.ck = ck;
  assert.equal(AS.kur({ kap: D.fa, gruplar: [D.gor, null, D.disa] }), null);
  assert.equal(AS.kur({ kap: null, gruplar: [D.gor, D.ses, D.disa] }), null);
  assert.equal(D.gor.parentNode, D.fa, 'başarısızlıkta hiçbir şey taşınmaz');
  assert.ok(JS.includes('P.sk=AS?AS.kur({EN:EN,kap:fa,gruplar:[gor,sesG,dp.b]}):null;if(!P.sk)sol.appendChild(dp.b);'));
});

test('hatırlama: kullanıcı seçimi (kit ck-sekme olayı) oturumda saklanır, sonraki düzenleyici o sekmeyle açılır; programla açma saklanmaz', () => {
  depo.clear();
  const D = duzen(), S = AS.kur({ kap: D.fa, gruplar: [D.gor, D.ses, D.disa] }), T = tablar(S);
  T[2].dispatchEvent(new CustomEvent('ck-sekme', { detail: { sekme: T[2] } }));
  assert.equal(depo.get(AS.ANAHTAR), 'disa'); assert.equal(AS.ANAHTAR, 'smc-av-ayar-sekme');
  const D2 = duzen(), S2 = AS.kur({ kap: D2.fa, gruplar: [D2.gor, D2.ses, D2.disa] }), T2 = tablar(S2);
  assert.deepEqual(T2.map((t) => t.getAttribute('aria-selected')), ['false', 'false', 'true']);
  assert.deepEqual(S2.kok.children.slice(1).map((p) => p.hidden), [true, true, false]);
  S2.sec('ses'); assert.equal(depo.get(AS.ANAHTAR), 'disa', 'programla seçim kullanıcı tercihini ezmez');
  depo.set(AS.ANAHTAR, 'bozuk');
  const D3 = duzen(), S3 = AS.kur({ kap: D3.fa, gruplar: [D3.gor, D3.ses, D3.disa] });
  assert.equal(S3.secili(), 'gorunum', 'tanınmayan değer → Görünüm');
  const ss = globalThis.sessionStorage; globalThis.sessionStorage = { getItem: () => { throw new Error('kapalı'); }, setItem: () => { throw new Error('kapalı'); } };
  const D4 = duzen(), S4 = AS.kur({ kap: D4.fa, gruplar: [D4.gor, D4.ses, D4.disa] });
  assert.equal(S4.secili(), 'gorunum', 'depolama kapalıysa da kurulur');
  tablar(S4)[1].dispatchEvent(new CustomEvent('ck-sekme', { detail: { sekme: tablar(S4)[1] } }));
  globalThis.sessionStorage = ss;
});

test('ac(el): gizli paneldeki öğe için o sekmeyi odak çalmadan açar; açık panelde ya da dışarıda dokunmaz. aivideo.js: dışa aktarma ve eksik ses dosyası', () => {
  depo.clear();
  const D = duzen(), S = AS.kur({ kap: D.fa, gruplar: [D.gor, D.ses, D.disa] }), T = tablar(S), P = S.kok.children.slice(1);
  doc.activeElement = null;
  assert.equal(S.ac(D.kp), true);
  assert.deepEqual(T.map((t) => t.getAttribute('aria-selected')), ['false', 'false', 'true']);
  assert.deepEqual(T.map((t) => t.tabIndex), [-1, -1, 0]); assert.deepEqual(P.map((p) => p.hidden), [true, true, false]);
  assert.equal(doc.activeElement, null, 'odak çalınmaz'); assert.ok(T.every((t) => t.odak === 0));
  assert.equal(S.ac(D.kp), false, 'zaten açık'); assert.equal(S.ac(D.bas), false, 'panel dışı'); assert.equal(S.ac(null), false);
  assert.equal(S.sec('yok'), false);
  // aivideo.js bağları
  assert.ok(JS.includes('iptal.hidden=false;kal.disabled=ses.disabled=true;IL.goster(true);/* UX 9: sonuç ve "Videoyu indir" Dışa aktar sekmesinde; odak çalınmaz */if(P.sk)P.sk.ac(b);'));
  assert.ok(JS.includes("if(s==='dosya'&&!dosya){alanHata(dos,T('Önce bir ses dosyası seç.','Choose an audio file first.'));if(P.sk)P.sk.ac(dK);(dsy?dsy.dugme:dos).focus();return}"));
});

test('inceleme 1/2/4: iş sürerken başka sekmeye geçilse de sonuç Dışa aktar sekmesinde açılır; bileşen yoksa Dışa aktar sekmesi açık başlar; "Ses kaynağı"', () => {
  depo.clear();
  const D = duzen(), S = AS.kur({ kap: D.fa, gruplar: [D.gor, D.ses, D.disa] }), son = el('div', 'av-disa-son'); D.disa.appendChild(son);
  S.ac(D.kp); assert.equal(S.secili(), 'disa', 'başla: Dışa aktar açılır');
  S.sec('ses'); assert.equal(S.secili(), 'ses', 'kullanıcı iş sürerken Ses sekmesine geçti');
  doc.activeElement = null;
  assert.equal(S.ac(son), true); assert.equal(S.secili(), 'disa', 'bitince sonuç ve "Videoyu indir" görünür sekmede');
  assert.equal(doc.activeElement, null, 'ac odak çalmaz (odağı sonuc() verir)');
  assert.ok(JS.includes("son.appendChild(e);yayinKur(r,s,anl);/* UX 9 inceleme 1: iş sürerken başka sekmeye geçildiyse sonuç ve \"Videoyu indir\" görünür olsun */if(P.sk)P.sk.ac(son);notYaz('not not-ok',T('Video hazır: ','Video ready: ')+bil+'.');/* AX6 (A 8.1): bitince odak paylaş kartına; inceleme 3: \"Editör’de düzenle\" başlattıysa odak sonuçta (Kütüphane yüklemesi bu sekmede) */if(PY)PY.altan();if(PY&&!edaB)PY.git();else a.focus();edaB=false}"),
    'sekme açıldıktan sonra odak paylaş kartına (AX6; modül yoksa indirme bağlantısına)');
  assert.ok(JS.includes("duz.appendChild(cb.kok);/* UX 9 inceleme 2:") && JS.includes("*/if(dp.hata&&P.sk)P.sk.sec('disa');"),
    'bileşen yoksa hata metni görünür: Dışa aktar sekmesi açık başlar');
  depo.clear(); const D2 = duzen(), S2 = AS.kur({ kap: D2.fa, gruplar: [D2.gor, D2.ses, D2.disa] }); S2.sec('disa');
  assert.equal(S2.secili(), 'disa'); assert.equal(depo.has(AS.ANAHTAR), false, 'programla açılış kullanıcı tercihi olarak saklanmaz');
  assert.ok(JS.includes("var ses=AR.segment({EN:EN,baslik:T('Ses kaynağı','Audio source'),liste:[['sentez',T('Müzik','Music')],['dosya',T('Kendi ses dosyam','My own audio file')],['yok',T('Ses yok','No audio')]],deger:'sentez'});"),
    'Ses sekmesinin ilk alanı sekme adını tekrar etmez; seçenek değerleri aynen');
});

test('sayfadaki tek birincil ve yapışkan çubuk aynen: Dışa aktar düğmesi çubuğa taşınır, sekmeler yalnız yerleşim', () => {
  assert.equal((JS.match(/setAttribute\('data-birincil',''\)/g) || []).length, 3, 'birincil sayısı taban (b0f73bb0) 4 idi; AX6 sonuçtaki indirin birincilini çubuğa taşıdı (aivideo-arayuz.js cubuk.indir)');
  assert.ok(!/birincil/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')), 'sekme modülü birincil işaretlemez');
  assert.ok(JS.includes("var cb=AR.cubuk({EN:EN,kd:kd,hedef:kutu.id,dokun:function(){dokun()},git:dp.git,iptal:dp.iptal,ilerleme:dp.il,hata:dp.hata});duz.appendChild(cb.kok);"));
  assert.ok(!/kilitliMi|viral|AIVIDEO_F18|kredi/i.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')), 'kilit, Viral bayrağı ve krediye dokunulmaz');
  assert.ok(JS.split('\n').length <= 889, 'aivideo.js satır sınırı');
});

/* ---------- B01-5 Seslendirme tek satır ---------- */
function svKart(EN) {
  const k = el('section', 'ck-kart av-kart av-sv'), h = el('h2', 'av-baslik'); h.textContent = EN ? 'Voiceover' : 'Seslendirme'; k.appendChild(h);
  const yazi = el('p', 'av-yazi'); k.appendChild(yazi);
  const ac = el('div', 'av-sv-ac'), lb = el('label', 'av-sv-kutu'), kut = el('input'); kut.type = 'checkbox'; lb.appendChild(kut); ac.appendChild(lb); k.appendChild(ac);
  const hak = el('p', 'av-hak'); hak.hidden = true; k.appendChild(hak);
  const yk = el('p', 'ipucu av-sv-yakinda'); yk.textContent = EN ? 'Loading voices…' : 'Sesler yükleniyor…'; k.appendChild(yk);
  const gv = el('div', 'av-sv-govde'); gv.hidden = true; k.appendChild(gv);
  kut.disabled = true;
  return { k, h, kut, yk, gv, yazi };
}
test('svKisa: yakında iken tek satır (ad + nötr ck-rozet "Yakında"); yüklenirken ve açıkken kart olduğu gibi; DOM değişince kendini eşitler', () => {
  for (const EN of [false, true]) {
    const K = svKart(EN), R = AS.svKisa({ EN, kok: K.k });
    const n = R.kok;
    assert.equal(n.tagName, 'P'); assert.equal(n.className, 'av-sv-kisa'); assert.equal(K.k.children[1], n, 'başlığın hemen ardında');
    assert.deepEqual(n.children.map((c) => c.className), ['av-sv-kisa-ad', 'ck-rozet av-sv-kisa-rozet', 'av-sv-kisa-metin']);
    assert.equal(n.children[0].textContent, EN ? 'Voiceover' : 'Seslendirme'); assert.equal(n.children[0].getAttribute('aria-hidden'), 'true', 'başlık h2 ekran okuyucuda kalır');
    assert.equal(n.children[1].textContent, EN ? 'Soon' : 'Yakında'); assert.ok(!/ck-rozet--/.test(n.children[1].className), 'nötr rozet');
    assert.equal(n.children[2].textContent, EN ? '. For now you can make videos with music.' : '. Şimdilik müzikli video oluşturabilirsin.', 'inceleme 7: rozetten ayraçla ayrılır');
    // yükleniyor: kart olduğu gibi
    assert.equal(n.hidden, true); assert.equal(K.k.hasAttribute('data-av-kisa'), false);
    // seslendirme bileşeni erisim(): kapalı → yakında metni
    K.yk.textContent = EN ? 'Voiceover is coming soon. For now you can make videos with music.' : 'Seslendirme yakında. Şimdilik müzikli video oluşturabilirsin.';
    K.yk.hidden = false;
    assert.equal(n.hidden, false); assert.equal(K.k.getAttribute('data-av-kisa'), '');
    // açık → kart geri gelir
    K.kut.disabled = false; K.yk.hidden = true;
    assert.equal(n.hidden, true); assert.equal(K.k.hasAttribute('data-av-kisa'), false);
    assert.equal(R.esitle(), false);
  }
  assert.equal(AS.svKisa({ kok: el('section') }), null, 'beklenen DOM yoksa dokunmaz');
  assert.equal(AS.svKisa({}), null);
  // yükleniyor metni seslendirme bileşeniyle eş (aivideo-seslendir.js değişmez; Editör de yükler)
  assert.ok(SV.includes("T('Sesler yükleniyor…', 'Loading voices…')") && SV.includes("'ipucu av-sv-yakinda'") && SV.includes("'av-sv-kutu'"));
  assert.equal(AS.METIN.tr.yukleniyor, 'Sesler yükleniyor…'); assert.equal(AS.METIN.en.yukleniyor, 'Loading voices…');
  // inceleme 3: modülün METIN'i bileşenin iki yükleniyor çağrısıyla (ilk kurulum + durum değişimi) birebir eş; biri değişirse bu test düşer
  const yk = "T('" + AS.METIN.tr.yukleniyor + "', '" + AS.METIN.en.yukleniyor + "')";
  assert.equal(SV.split(yk).length - 1, 2, 'aivideo-seslendir.js yükleniyor dizesi ' + yk);
  assert.ok(JS.includes('if(AS&&sv)AS.svKisa({EN:EN,kok:sv.kok});'));
});

/* ---------- B01-4 (O9) ses dosyası ---------- */
test('dosya tur ses: "Kendi ses dosyam" girdisi logo deseninde (gizli girdi + "Ses dosyası seç" + dosya adı); logo metinleri aynen', () => {
  for (const EN of [false, true]) {
    const i = el('input', null, { id: 'a7', type: 'file' }), k = el('div', 'alan-k'), l = el('label'); k.appendChild(l); k.appendChild(i);
    const D = AY.dosya({ EN, i, k, tur: 'ses' });
    assert.deepEqual(k.children[1].children, [i, D.dugme, D.ad], 'Kaldır düğmesi yok');
    assert.match(i.className, /\bck-gizli\b/); assert.equal(i.tabIndex, -1);
    assert.equal(D.dugme.className, 'btn btn-cizgi btn-kucuk av-dosya-sec');
    assert.equal(D.dugme.textContent, EN ? 'Choose audio file' : 'Ses dosyası seç');
    assert.equal(D.ad.textContent, EN ? 'No file chosen' : 'Dosya seçilmedi');
    D.dugme.click(); assert.equal(i.tiklandi, 1);
    D.esitle({ name: 'jingle.mp3' }); assert.equal(D.dugme.textContent, EN ? 'Change audio file' : 'Ses dosyasını değiştir'); assert.equal(D.ad.textContent, 'jingle.mp3');
    D.esitle({}); assert.equal(D.ad.textContent, EN ? 'Audio file selected' : 'Ses dosyası seçildi');
    D.esitle(null); assert.equal(D.ad.textContent, EN ? 'No file chosen' : 'Dosya seçilmedi');
    const i2 = el('input', null, { id: 'a8', type: 'file' }), k2 = el('div', 'alan-k'); k2.appendChild(i2);
    assert.equal(AY.dosya({ EN, i: i2, k: k2 }).dugme.textContent, EN ? 'Choose logo' : 'Logo seç', 'logo varsayılanı değişmez');
  }
  assert.ok(JS.includes("var dosK=alanK(T('Ses dosyası','Audio file'),dos,MT.dosyaIpucu);dK.appendChild(dosK);sk.appendChild(dK);"));
  assert.ok(JS.includes("var dsy=AY&&AY.dosya?AY.dosya({EN:EN,i:dos,k:dosK,tur:'ses'}):null;"));
  assert.ok(JS.includes("if(dosya){var c=SS.dosyaDenetle(dosya);if(!c.ok){alanHata(dos,MT.hata[c.kod]||'');dosya=null}}if(dsy)dsy.esitle(dosya);sesD()});"), 'seçilen/geçersiz dosya adı eşitlenir');
  assert.ok(JS.includes('dos.accept=SS.KABUL;'), 'kabul edilen biçimler aynen');
  assert.match(AYS, /^\/\* aivideo-ayrinti\.js\?v=f4 /);
});

/* ---------- CSS ---------- */
test('CSS UX bölüm 9: dosya sonunda; sekme paneli, sekme adıyla aynı başlık yalnız ekran okuyucuda, kart içinde kart yok, tek satır seslendirme, forced-colors; yalnız belirteç', () => {
  const i = CSS.indexOf('/* UX bölüm 9');
  assert.ok(i > CSS.indexOf('/* UX bölüm 10') && i > 0, 'sona eklenmiş');
  const B = CSS.slice(i);
  for (const s of ['.av-ayar-panel[hidden]{display:none}', '.av-ayar-panel>.av-grup{padding-top:0;border-top:0}',
    '.av-ayar-panel>.av-disa{padding:0;border:0;border-radius:0;background:none;box-shadow:none}',
    '.av-ayar-panel>.av-grup>.av-grup-baslik,.av-ayar-panel>.av-disa>.av-baslik,.av-sv[data-av-kisa]>.av-baslik,.av-sv-kisa-metin{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '.av-sv[data-av-kisa]>:not(.av-sv-kisa):not(.av-baslik){display:none}', '.av-sv-kisa[hidden]{display:none}',
    '@media (forced-colors:active){.av-ayar-sekmeler .ck-sekme:not([aria-selected="true"]){border-bottom-color:Canvas}']) assert.ok(B.includes(s), s);
  const kural = B.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|!important|z-index|url\(/i.test(kural), 'ham renk / !important / z-index / url yok');
  assert.ok(!/accent|amber/i.test(kural), 'amber yok (tek birincil sayfada)');
});

/* ---------- HTML ?v ---------- */
test('?v: ayar-sekme f2 sahne-kart ile aivideo.js f64 arasında, ayrinti f4, aivideo.css f46; eski ?v yok (TR+EN)', () => {
  for (const f of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(f);
    assert.ok(H.includes('<script src="/assets/aivideo-sahne-kart.js?v=f2" defer></script>\n<script src="/assets/aivideo-ayar-sekme.js?v=f2" defer></script>\n<script src="/assets/aivideo-asama.js?v=f4" defer></script>\n<script src="/assets/aivideo-paylas.js?v=f2" defer></script>\n<script src="/assets/aivideo.js?v=f103" defer></script>'), f);
    assert.ok(H.includes('<script src="/assets/aivideo-ayrinti.js?v=f4" defer></script>'), f);
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f74">'), f);
    assert.equal((H.match(/aivideo-ayar-sekme\.js/g) || []).length, 1, f);
    for (const e of ['aivideo.js?v=f62"', 'aivideo.js?v=f63"', 'aivideo.css?v=f44"', 'aivideo.css?v=f45"', 'aivideo-ayrinti.js?v=f2"', 'aivideo-ayrinti.js?v=f3"', 'aivideo-ayar-sekme.js?v=f1"']) assert.ok(!H.includes(e), f + ' ' + e);
  }
  assert.match(SRC, /^\/\* aivideo-ayar-sekme\.js\?v=f2 /);
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\./.test(SRC), 'HTML dizesi ve satır içi stil yok');
});
