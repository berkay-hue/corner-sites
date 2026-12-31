// 23.12 LinkedIn gönderisi L5 — Yayınla kartı: paylaşım yolu segmenti, kilit, planla adları (liux YOL §1 L5).
// C3-1 + C-M3: iki tek çipli grup yerine tek kit segmenti (role=radiogroup) "Nasıl paylaşılsın?" [Kendin paylaş] [Otomatik]; seçili nötr
// (kalın --edge kenar, amber yok); seçili yolun tek yardım satırı (medP, aria-describedby). C5-1 + C-M4: plan kilidinde Otomatik kilit
// ikonu + nötr ck-rozet "Pro", aria-disabled ama odaklanabilir; denenince kit bilgi kutusu + mevcut yolBag bağlantısı; opacity yok;
// "…sonra yeniden dene" yalnız iş açılırken dönen plan_required'da. C3-2: otomatikte giriş ve medya satırı çelişmez, medya yoksa medya
// cümlesi yok. C3-3: birincil fiil + sonuç ("Şimdi yayınla" / "24 Ara 10:00’da yayınla"). C1-3: kuyruk girişi "Diğer ⋯" kit açılırında
// "Yayın kuyruğunda aç". C5-2: plan_required iken kuyruk öğesi (ve menü) yok. L4 notları: ek bulunamadıysa durum satırı "Ekli … iner"
// demez; MOV ek listesinde WebM gibi işaretlenir. Değişmeyen: planlama sınırları (5 dk–180 gün), cihaz saati, yolBag metinleri, PRO_CAGRI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const YY = oku('assets/studyo-linkedin-yayin.js');
const LI = oku('assets/studyo-linkedin.js');
const CSS = oku('assets/studyo-linkedin.css');
const TR = oku('index.html');
const EN = oku('en/index.html');
const SAYFA = [['TR', TR], ['EN', EN]];
const KURAL_CSS = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const L5_CSS = CSS.slice(CSS.lastIndexOf('/*', CSS.indexOf('L5 · Yayınla kartı')), CSS.indexOf('/* ================= tas3 · Sahne önde'));

function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}

/* ---------- küçük sahte DOM (L4 testindeki gibi) + closest/contains (segment tıklaması) ---------- */
class N {
  constructor(tag, belge) { this.tagName = String(tag).toUpperCase(); this.ownerDocument = belge; this.children = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this._t = ''; this.dinle = {}; this.id = ''; this.checked = false; this.disabled = false; this.value = ''; this.tabIndex = 0;
    const self = this; this.classList = { add(c) { const s = self.className.split(/\s+/).filter(Boolean); if (!s.includes(c)) s.push(c); self.className = s.join(' '); }, contains(c) { return self.className.split(/\s+/).includes(c); } }; }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  appendChild(x) { if (x.parentNode) x.parentNode.removeChild(x); x.parentNode = this; this.children.push(x); return x; }
  removeChild(x) { const i = this.children.indexOf(x); if (i >= 0) this.children.splice(i, 1); x.parentNode = null; return x; }
  insertBefore(x, ref) { if (x.parentNode) x.parentNode.removeChild(x); x.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(x); else this.children.splice(i, 0, x); return x; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  get textContent() { return this.tagName === '#TEXT' ? this._t : this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { for (const c of this.children) c.parentNode = null; this.children = []; this._t = String(v); }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tetik(t, ev = {}) { const e = { button: 0, target: this, varsayilan: false, preventDefault() { this.varsayilan = true; }, ...ev }; for (const f of this.dinle[t] || []) f(e); return e; }
  click() { this.tetik('click'); }
  focus() { this.ownerDocument.activeElement = this; this.tetik('focus'); }
  select() {}
  closest(sec) { const m = /^\[role="(\w+)"\]$/.exec(sec); for (let a = this; a && a.getAttribute; a = a.parentNode) if (m && a.getAttribute('role') === m[1]) return a; return null; }
  contains(x) { for (let a = x; a; a = a.parentNode) if (a === this) return true; return false; }
  tum() { return this.children.flatMap((c) => [c, ...c.tum()]); }
  uyar(p) { const m = /^([a-z0-9]*)((?:\.[\w-]+)*)$/i.exec(p); const tag = m[1], cls = m[2].split('.').filter(Boolean);
    return (x) => x.tagName !== '#TEXT' && (!tag || x.tagName === tag.toUpperCase()) && cls.every((c) => x.classList.contains(c)); }
  querySelectorAll(s) { const parca = s.trim().split(/\s+/).map((p) => this.uyar(p)); const son = parca.pop();
    return this.tum().filter((x) => { if (!son(x)) return false; let i = parca.length - 1, a = x.parentNode; while (i >= 0 && a && a !== this.parentNode) { if (parca[i](a)) i--; a = a.parentNode; } return i < 0; }); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
const gizliMi = (x) => { for (let a = x; a; a = a.parentNode) if (a.hidden) return true; return false; };
const gorunur = (x) => !gizliMi(x) && !(function sr(a) { for (; a; a = a.parentNode) if (a.classList && a.classList.contains('sr')) return true; return false; })(x);
const metinler = (kok2, sec) => kok2.querySelectorAll(sec).filter(gorunur).map((x) => x.textContent);

const LISTE_ACIK = { ok: true, platforms: ['linkedin'], media_upload: true, li_formats: ['image', 'video', 'document', 'multi_image'], jobs: [] };
const LISTE_KILIT = { ok: true, platforms: ['linkedin'], plan_required: 'pro', jobs: [] };

/* o: {en, liste (GET /publish/jobs gövdesi; null → API yok), yanit (POST yolu → [durum, gövde]), ek, foto, ekDosya, farkli, ck} */
function kur(o = {}) {
  const durum = [], istek = [], baslat = [], uzun = [];
  const belge = { activeElement: null };
  const yap = (t) => new N(t, belge);
  const body = yap('body'), kap = yap('div'), cn = yap('p'); cn.id = 'cubuk-not'; kap.appendChild(cn); body.appendChild(kap);
  const meta = yap('meta'); meta.setAttribute('content', o.liste === null ? '' : 'https://api.ornek.test');
  Object.assign(belge, {
    body, createElement: yap, createElementNS: (ns, t) => yap(t), createTextNode: (t) => { const x = yap('#text'); x._t = String(t); return x; },
    querySelector: (s) => (s === 'meta[name="api-base"]' ? meta : null),
    getElementById: (id) => [body, ...body.tum()].find((x) => x.id === id) || null,
    execCommand: () => o.kopyaOk !== false, addEventListener() {}
  });
  let ek = o.ek || null, nesil = 1;
  const k = {
    var: () => true, metin: () => 'Geçen çeyrek 9 müşteri kaybettik.', sira: () => 0, taslakId: () => 9101, nesil: () => nesil,
    ek: () => ek, foto: () => o.foto || null, farkli: () => !!o.farkli,
    ekDosya: () => (o.ekDosya ? o.ekDosya() : Promise.resolve({ blob: { size: 10 }, ad: 'musteri-kaybi-karusel.pdf', tur: 'karusel' })),
    indir: () => {}
  };
  const S = { liKopru: k, T: (a, b) => (o.en ? b : a), dil: () => (o.en ? 'en' : 'tr'), oturumJeton: () => (o.anon ? null : 'tok'),
    el: (t, c, ic) => { const e = yap(t); if (c) e.className = c; if (ic != null) e.textContent = ic; return e; },
    durum: (m) => durum.push(m), kopyala: (t, ok) => ok() };
  const win = { Studyo: S, open: () => null };
  if (o.ck) win.ck = { baslat: (x) => baslat.push(x) };
  const fetch = (u, opt) => {
    const yol = String(u).replace('https://api.ornek.test', ''), y = (opt && opt.method) || 'GET';
    istek.push(y + ' ' + yol);
    if (y === 'GET' && o.listeHata) return Promise.reject(new Error('ag'));
    if (y === 'GET' && o.listeAsili) return new Promise(() => {});
    const [st, g] = y === 'GET' ? [200, o.liste || { ok: true, platforms: [] }] : ((o.yanit && o.yanit(yol)) || [200, yol === '/publish/jobs' ? { ok: true, job: { id: 77 } } : { ok: true }]);
    return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) });
  };
  const c = { window: win, document: belge, location: { pathname: '/', href: '' }, fetch, clearTimeout: () => {}, setTimeout: (f, ms) => (ms >= 5000 ? uzun.push(f) : f()), crypto: { getRandomValues: (a) => a }, btoa: (s) => Buffer.from(s, 'binary').toString('base64'), console, Date, Intl };
  vm.createContext(c);
  vm.runInContext(YY, c);
  const kart = belge.getElementById('li-yayin');
  const id = (x) => kart.tum().find((y) => y.id === x);
  const seg = kart.querySelector('div.li-yy-seg');
  return { kart, k, S, durum, istek, belge, id, seg, baslat, zamanAsimi() { uzun.splice(0).forEach((f) => f()); },
    ekKoy(e) { ek = e; k.yenile(); }, nesilArttir() { nesil++; k.yenile(); },
    tikla(x) { const r = typeof x === 'string' ? id(x) : x; return seg.tetik('click', { target: r }); },
    tus(key) { return seg.tetik('keydown', { key }); },
    sec(x) { const r = id(x); for (const y of kart.tum()) if (y.tagName === 'INPUT' && y.name === r.name) y.checked = false; r.checked = true; r.tetik('change'); } };
}
const bekle = () => new Promise((r) => setImmediate(r));
const bekle3 = async () => { await bekle(); await bekle(); await bekle(); };
const KAR = { id: 'ek-k', tur: 'karusel', sayfa: 5, ad: 'musteri-kaybi-karusel', mime: 'image/png' };
const HIZLI_TR = 'Metni kopyalar, LinkedIn’i yeni sekmede açar; orada yapıştırıp paylaşırsın.';
const HIZLI_EN = 'Copies the text and opens LinkedIn in a new tab; paste it there and post.';
const OTO_TR = 'Bağlı LinkedIn hesabında kendiliğinden yayınlanır.', OTO_EN = 'Posted automatically on your connected LinkedIn account.';
const secili = (t) => [t.id('li-yy-k-hizli'), t.id('li-yy-k-oto')].map((b) => b.getAttribute('aria-checked') + '/' + b.tabIndex).join(' ');
const gb = (t) => t.kart.querySelector('button.li-yy-gonder');
const gbMetin = (t) => gb(t).querySelector('span').textContent;

test('C3-1 / C-M3: tek kit segmenti "Nasıl paylaşılsın?" [Kendin paylaş] [Otomatik]; eski iki grup ve "Kanallar" yok', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, liste: LISTE_ACIK });
    await bekle3();
    const yf = t.kart.querySelector('div.li-yy-yol');
    assert.equal(yf.hidden, false);
    assert.ok(t.seg.classList.contains('ck-seg'));
    assert.equal(t.seg.getAttribute('role'), 'radiogroup');
    assert.equal(t.id(t.seg.getAttribute('aria-labelledby')).textContent, en ? 'How do you want to post?' : 'Nasıl paylaşılsın?');
    // kit segBagla aria-disabled seçeneği atlar: gezinme kartta, kit ikinci kez bağlamaz
    assert.equal(t.seg.getAttribute('data-ck-seg'), '1');
    const ops = t.seg.children;
    assert.deepEqual(ops.map((b) => [b.tagName, b.getAttribute('role'), b.type, b.textContent]),
      [['BUTTON', 'radio', 'button', en ? 'Post yourself' : 'Kendin paylaş'], ['BUTTON', 'radio', 'button', en ? 'Auto-post' : 'Otomatik']]);
    assert.equal(secili(t), 'true/0 false/-1', 'gezici tabindex: seçili 0, öteki -1');
    // seçili yolun tek yardım satırı
    const med = t.kart.querySelector('p.li-yy-medya');
    for (const b of ops) assert.equal(b.getAttribute('aria-describedby'), med.id);
    assert.equal(med.textContent, en ? HIZLI_EN : HIZLI_TR);
    assert.equal(t.kart.querySelectorAll('fieldset').filter(gorunur).length, 0, 'otomatik seçilmeden fieldset yok');
  }
  for (const s of ['li-yy-kanal', "'Kanallar'", "'Channels'", "T('Hızlı paylaş','Quick share')", "'LinkedIn (otomatik)'", 'li-yy-grup', 'li-yy-oto-ip']) assert.ok(!YY.includes(s), s);
  assert.ok(!/\.li-yy-grup|\.li-yy-oto\b|\.li-yy-oto-ip/.test(KURAL_CSS), 'eski grup kuralları kalktı');
});

test('C3-1: segment tıklaması seçer; seçim değişince Ne zaman? ve yardım satırı izler; aynı seçenek yeniden yazmaz', async () => {
  const t = kur({ liste: LISTE_ACIK });
  await bekle3();
  const zf = t.kart.querySelector('fieldset.li-yy-zaman'), med = t.kart.querySelector('p.li-yy-medya');
  assert.equal(zf.hidden, true);
  t.tikla('li-yy-k-oto');
  assert.equal(secili(t), 'false/-1 true/0');
  assert.equal(t.belge.activeElement, t.id('li-yy-k-oto'));
  assert.equal(zf.hidden, false);
  assert.equal(med.textContent, OTO_TR);
  // span'e tıklama da seçeneği bulur (closest)
  t.tikla(t.id('li-yy-k-hizli').children[0]);
  assert.equal(secili(t), 'true/0 false/-1');
  assert.equal(zf.hidden, true);
  assert.equal(med.textContent, HIZLI_TR);
});

test('C3-1: klavye (APG radio group) — ok tuşları seçip odaklar, uçta başa sarar; Home/End; Space/Enter odaktakini seçer', async () => {
  const t = kur({ liste: LISTE_ACIK });
  await bekle3();
  const [h, o] = [t.id('li-yy-k-hizli'), t.id('li-yy-k-oto')];
  h.focus();
  let e = t.tus('ArrowRight');
  assert.ok(e.varsayilan, 'sayfa kaymaz');
  assert.equal(t.belge.activeElement, o); assert.equal(secili(t), 'false/-1 true/0');
  t.tus('ArrowRight'); assert.equal(t.belge.activeElement, h, 'uçta başa sarar'); assert.equal(secili(t), 'true/0 false/-1');
  t.tus('ArrowLeft'); assert.equal(t.belge.activeElement, o);
  t.tus('ArrowUp'); assert.equal(t.belge.activeElement, h);
  t.tus('End'); assert.equal(t.belge.activeElement, o); assert.equal(secili(t), 'false/-1 true/0');
  t.tus('Home'); assert.equal(t.belge.activeElement, h); assert.equal(secili(t), 'true/0 false/-1');
  e = t.tus(' '); assert.ok(e.varsayilan); assert.equal(secili(t), 'true/0 false/-1');
  // odak segment dışındaysa tuşlar karışmaz
  t.belge.activeElement = null;
  e = t.tus('ArrowRight'); assert.equal(e.varsayilan, false); assert.equal(secili(t), 'true/0 false/-1');
});

test('C3-2: otomatikte tek yardım satırı — medya yoksa medya cümlesi yok; varsa giriş + medya tek satırda, çelişki yok', async () => {
  const vaka = [
    [{}, OTO_TR, OTO_EN],
    [{ foto: { src: 'https://images.pexels.com/p/1.jpg' } }, OTO_TR + ' Stok fotoğraf otomatik paylaşımda gönderilmez; yalnız metin gider.', OTO_EN + ' The stock photo is not sent by auto-post; only the text goes.'],
    [{ ek: { id: 'v', tur: 'video', mime: 'video/mp4' } }, OTO_TR + ' Ekli video (MP4) gönderiyle birlikte yüklenir.', OTO_EN + ' The attached video (MP4) is uploaded with the post.'],
    [{ ek: { id: 'g', tur: 'karusel', sayfa: 1 } }, OTO_TR + ' Ekli görsel gönderiyle birlikte yüklenir.', OTO_EN + ' The attached image is uploaded with the post.'],
    [{ ek: { id: 'v', tur: 'video', mime: 'video/mp4' }, liste: { ...LISTE_ACIK, media_upload: false } }, OTO_TR + ' LinkedIn’e medya gönderimi henüz açık değil; otomatik paylaşımda yalnız metin gider.', OTO_EN + ' Sending media to LinkedIn is not open yet; auto-post sends the text only.']
  ];
  for (const [o, tr, enM] of vaka) {
    for (const en of [false, true]) {
      const t = kur({ liste: LISTE_ACIK, ...o, en });
      await bekle3();
      t.tikla('li-yy-k-oto');
      assert.deepEqual(metinler(t.kart, 'p.li-yy-medya'), [en ? enM : tr]);
      const hepsi = metinler(t.kart, 'p').join(' | ');
      assert.ok(!/Metin ve ekli medya|The text and attached media/.test(hepsi), 'eski giriş cümlesi yok');
    }
  }
  assert.ok(!YY.includes('Otomatik paylaşımda yalnız metin gider.') && !YY.includes('Auto-post sends the text only.'), 'medya yokken "yalnız metin gider" yazılmaz');
  assert.ok(!YY.includes('Metin ve ekli medya seçtiğin saatte') && !YY.includes('Yalnız metin gider; seçtiğin saatte'));
  // yardım satırı segmentin hemen ardında (seçili seçeneğin altında); biçim açıklaması kendi grubunda
  assert.ok(YY.indexOf('kart.appendChild(yf);') < YY.indexOf("var medP=el('p','ipucu li-yy-medya');medP.id=on+'medya';kart.appendChild(medP);"));
  assert.ok(YY.indexOf("kart.appendChild(medP);") < YY.indexOf("var zf=el('fieldset','cipler li-yy-zaman')"));
});

test('C5-1 / C-M4: plan kilidinde Otomatik kilit ikonu + nötr "Pro" rozeti, aria-disabled, odaklanabilir; opacity yok', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, liste: LISTE_KILIT });
    await bekle3();
    const o = t.id('li-yy-k-oto'), kb = t.kart.querySelector('div.li-yy-kilit');
    assert.equal(t.kart.querySelector('div.li-yy-yol').hidden, false);
    assert.equal(o.getAttribute('aria-disabled'), 'true');
    assert.equal(o.disabled, false, 'gerçek disabled değil: odak alabilir');
    assert.equal(o.children[0].tagName, 'SVG', 'kilit ikonu başta');
    assert.equal(o.children[0].getAttribute('aria-hidden'), 'true');
    assert.equal(o.children[0].querySelector('path').getAttribute('d'), YY.match(/IK\.kilit='([^']+)'/)[1]);
    const rz = o.querySelector('span.ck-rozet');
    assert.ok(rz && rz.classList.contains('li-yy-pro'));
    assert.equal(rz.textContent, 'Pro');
    assert.ok(!/ck-rozet--/.test(rz.className), 'nötr rozet (renk değiştiricisi yok)');
    // görünen ad erişilebilir adın başı (WCAG 2.5.3), rozetle arasında boşluk
    assert.equal(o.textContent, (en ? 'Auto-post' : 'Otomatik') + ' Pro');
    assert.equal(o.getAttribute('aria-describedby'), kb.id);
    assert.equal(kb.hidden, true, 'denenmeden bilgi kutusu yok');
    assert.equal(secili(t), 'true/0 false/-1');
    assert.ok(!/yeniden dene|try again/.test(metinler(t.kart, 'p').join(' ')), 'kullanıcı denemeden "yeniden dene" yok');
  }
  assert.ok(!YY.includes('cip-kapali') && !CSS.includes('cip-kapali'));
  assert.ok(!/\.li-yayin[^{]*\{[^}]*opacity:\.55/.test(KURAL_CSS), 'kilit opaklıkla gösterilmez');
});

test('C5-1: kilitli seçenek denenince (dokunma, odak, ok tuşu) bilgi kutusu + mevcut yolBag bağlantısı; seçim değişmez, otomatik açılmaz', async () => {
  for (const yol of ['pointerdown', 'focus', 'ok', 'tik']) {
    for (const en of [false, true]) {
      const t = kur({ en, liste: LISTE_KILIT });
      await bekle3();
      const o = t.id('li-yy-k-oto'), kb = t.kart.querySelector('div.li-yy-kilit');
      if (yol === 'pointerdown') o.tetik('pointerdown');
      else if (yol === 'focus') o.focus();
      else if (yol === 'ok') { t.id('li-yy-k-hizli').focus(); t.tus('ArrowRight'); assert.equal(t.belge.activeElement, o, 'kilitli seçenek odak alır'); }
      else t.tikla(o);
      assert.equal(kb.hidden, false, yol);
      assert.equal(secili(t), 'true/0 false/-1', 'kendin paylaş seçili kalır');
      assert.equal(t.kart.querySelector('fieldset.li-yy-zaman').hidden, true, 'Ne zaman? açılmaz');
      assert.equal(gbMetin(t), en ? 'Share on LinkedIn' : 'LinkedIn’de paylaş');
      assert.ok(kb.classList.contains('ck-uyari') && !/ck-uyari--/.test(kb.className), 'kit bilgi kutusu (varsayılan ton)');
      assert.equal(kb.getAttribute('role'), null, 'ayrı canlı bölge yok (aria-describedby okur)');
      assert.deepEqual(metinler(kb, 'p'), [en ? 'Auto-post is on the Pro plan: it publishes to your connected LinkedIn account at the time you pick.'
        : 'Otomatik paylaşım Pro planda: bağlı LinkedIn hesabında, seçtiğin saatte kendiliğinden yayınlanır.']);
      const a = kb.querySelector('a.li-yy-bag');
      assert.equal(a.textContent, en ? 'Upgrade to Pro' : 'Pro’ya geç', 'yolBag metni aynen');
      assert.equal(a.href, en ? '/en/pricing#pl-pro' : '/fiyatlar#pl-pro');
      assert.ok(!/yeniden dene|try again/.test(kb.textContent));
      // kendin paylaşa dönünce kutu kapanır
      if (yol === 'ok') { t.tus('ArrowLeft'); assert.equal(kb.hidden, true); assert.equal(t.belge.activeElement, t.id('li-yy-k-hizli')); }
    }
  }
  assert.match(govde(YY, 'function yolBag('), /if\(kod==='plan_required'\)\{h=PRO_BAG;m=T\('Pro’ya geç','Upgrade to Pro'\)\}/);
});

test('C5-1 / C-M4: "…sonra yeniden dene" yalnız iş açılırken dönen plan_required hatasında (metin aynen)', async () => {
  const t = kur({ liste: LISTE_ACIK, yanit: (yol) => (yol === '/publish/jobs' ? [403, { ok: false, error: 'plan_required', plan: 'pro' }] : null) });
  await bekle3();
  t.tikla('li-yy-k-oto');
  gb(t).click();
  await bekle3(); await bekle3();
  const cik = t.kart.querySelector('div.li-yy-cikti');
  // L6 C4-2: metin hata kutusunun ilk satırı (ck-uyari__metin), ardından kod ve tek eylem
  assert.equal(cik.querySelector('p.ck-uyari__metin').textContent, 'Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.');
  assert.ok(cik.textContent.startsWith('Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.'), cik.textContent);
  assert.equal(cik.querySelector('a.li-yy-bag').textContent, 'Pro’ya geç');
  assert.match(YY, /plan_required:T\('Otomatik paylaşım Pro planda\. Planını yükselttikten sonra yeniden dene\.','Auto-post is on the Pro plan\. Upgrade your plan, then try again\.'\)/);
  // kilit kutusu iş hatasını taşımaz
  assert.ok(!govde(YY, 'function kilitKur(').includes('hataMetni'));
  // inceleme #3: plan oturum içinde düştü → kart kilide geçer (C5-1 + C5-2): Kendin paylaş seçili, Otomatik kilitli, kuyruk menüsü yok; hata kalır
  assert.equal(secili(t), 'true/0 false/-1');
  const o = t.id('li-yy-k-oto');
  assert.equal(o.getAttribute('aria-disabled'), 'true');
  assert.equal(o.querySelectorAll('span.ck-rozet.li-yy-pro').length, 1);
  assert.equal(t.kart.querySelector('div.li-yy-diger').hidden, true, 'C5-2: kuyruk menüsü gizli');
  assert.equal(t.kart.querySelector('a.li-yy-kuyruk').getAttribute('href'), null);
  assert.equal(gbMetin(t), 'LinkedIn’de paylaş');
  assert.ok(cik.textContent.startsWith('Otomatik paylaşım Pro planda.'), 'hata satırı silinmez');
  // ikinci kez kilit kurulmaz (rozet/ikon çoğalmaz)
  t.tikla('li-yy-k-oto');
  assert.equal(o.querySelectorAll('span.ck-rozet.li-yy-pro').length, 1);
  // başka hatada kilit kurulmaz
  const t2 = kur({ liste: LISTE_ACIK, yanit: (yol) => (yol === '/publish/jobs' ? [409, { ok: false, error: 'not_connected' }] : null) });
  await bekle3();
  t2.tikla('li-yy-k-oto'); gb(t2).click();
  await bekle3(); await bekle3();
  assert.equal(t2.id('li-yy-k-oto').getAttribute('aria-disabled'), null);
  assert.equal(t2.kart.querySelector('div.li-yy-diger').hidden, false);
});

// li2ux4: düğme artık yalnız geçerli tarihte tarih söyler; örnek gün "24 Ara" her zaman ileride kalsın diye saat 1 Aralık 2026'da sabit
const SABIT = Date.parse('2026-12-01T09:00:00+03:00');
async function sabitSaatte(f) { const g = Date.now; Date.now = () => SABIT; try { return await f(2026); } finally { Date.now = g; } }

test('C3-3: birincil fiil + sonuç — Kendin: "LinkedIn’de paylaş"; Otomatik hemen: "Şimdi yayınla"; planla: "24 Ara 10:00’da yayınla"', () => sabitSaatte(async (y) => {
  for (const en of [false, true]) {
    const t = kur({ en, liste: LISTE_ACIK });
    await bekle3();
    assert.equal(gbMetin(t), en ? 'Share on LinkedIn' : 'LinkedIn’de paylaş');
    t.tikla('li-yy-k-oto');
    assert.equal(gbMetin(t), en ? 'Publish now' : 'Şimdi yayınla');
    t.sec('li-yy-z-plan');
    const ti = t.id('li-yy-tarih');
    assert.ok(ti.value, 'varsayılan tarih (1 saat sonra) aynen');
    ti.value = `${y}-12-24T10:00`; ti.tetik('input');
    assert.equal(gbMetin(t), en ? 'Publish on 24 Dec at 10:00' : '24 Ara 10:00’da yayınla');
    ti.value = ''; ti.tetik('input');
    assert.equal(gbMetin(t), en ? 'Schedule' : 'Planla', 'li2ux4 CK-14: tarih geçersizken yalnız "Planla"');
    assert.equal(ti.value, '', 'kullanıcı silerken girdi yeniden doldurulmaz');
    ti.value = `${y + 1}-01-05T08:00`; ti.tetik('change');
    assert.equal(gbMetin(t), en ? `Publish on 5 Jan ${y + 1} at 08:00` : `5 Oca ${y + 1} 08:00’de yayınla`, 'başka yılda yıl da yazılır');
    t.sec('li-yy-z-hemen');
    assert.equal(gbMetin(t), en ? 'Publish now' : 'Şimdi yayınla');
    t.tikla('li-yy-k-hizli');
    assert.equal(gbMetin(t), en ? 'Share on LinkedIn' : 'LinkedIn’de paylaş');
  }
  assert.ok(!YY.includes("T('Planla','Schedule'):T('Yayınla','Publish')"), 'geçerli tarihte birincil "Planla" değil');
  assert.equal((YY.match(/T\('Planla','Schedule'\)/g) || []).length, 2, 'Ne zaman? seçeneği + li2ux4 CK-14 geçersiz tarih');
}));

test('C3-3: TR bulunma eki saatin okunuşuna göre (ünsüz benzeşmesi + ünlü uyumu)', () => sabitSaatte(async (y) => {
  const t = kur({ liste: LISTE_ACIK });
  await bekle3();
  t.tikla('li-yy-k-oto'); t.sec('li-yy-z-plan');
  const ti = t.id('li-yy-tarih');
  const vaka = { '10:00': 'da', '09:15': 'te', '13:40': 'ta', '12:00': 'de', '18:30': 'da', '00:00': 'da', '14:20': 'de', '08:03': 'te', '11:06': 'da', '15:09': 'da', '16:50': 'de', '07:00': 'de', '04:00': 'te', '21:07': 'de' };
  for (const [s, ek] of Object.entries(vaka)) {
    ti.value = `${y}-12-24T${s}`; ti.tetik('input');
    assert.equal(gbMetin(t), `24 Ara ${s}’${ek} yayınla`, s);
  }
}));

test('C1-3: kuyruk girişi kart ayağında kit açılırı "Diğer ⋯" içinde "Yayın kuyruğunda aç"; ayakta [Diğer] [birincil]', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, liste: LISTE_ACIK, ck: true });
    const dm = t.kart.querySelector('div.li-yy-diger');
    assert.equal(dm.hidden, true, 'oturum varken liste gelene kadar menü yok');
    await bekle3();
    assert.equal(dm.hidden, false);
    assert.deepEqual(t.baslat, [dm], 'kit yalnız bu menüyü bağlar (segment değil)');
    assert.ok(dm.classList.contains('ck-acilir'));
    const da = dm.querySelector('button.li-yy-diger-ac'), dp = dm.querySelector('div.ck-acilir__panel');
    assert.ok(da.hasAttribute('data-ck-acilir') && da.getAttribute('data-ck-acilir') === '', 'data-ck-acilir değersiz');
    assert.ok(da.hasAttribute('data-ck-acilir-liste'));
    assert.equal(da.getAttribute('aria-controls'), dp.id);
    assert.equal(da.querySelector('span').textContent, en ? 'More' : 'Diğer');
    assert.ok(da.getAttribute('aria-label').startsWith(en ? 'More' : 'Diğer'), 'görünen ad erişilebilir adın başı');
    assert.equal(da.querySelector('path').getAttribute('d'), YY.match(/IK\.diger='([^']+)'/)[1], '⋯ ikonu');
    assert.equal(dp.hidden, true);
    assert.ok(dp.classList.contains('ck-acilir__panel--sol'));
    const a = dp.querySelector('a.ck-acilir__oge');
    assert.ok(a.classList.contains('li-yy-kuyruk'));
    assert.equal(a.querySelector('span').textContent, en ? 'Open in the publish queue' : 'Yayın kuyruğunda aç');
    assert.equal(a.getAttribute('aria-label'), null);
    assert.equal(a.href, en ? '/en/publish-queue?draft=9101' : '/yayin-kuyrugu?taslak=9101');
    const ey = t.kart.querySelector('div.li-yy-eylem');
    assert.deepEqual(ey.children.map((x) => x.className), ['ipucu li-yy-asama', 'ck-acilir li-yy-diger', 'btn btn-ana li-yy-gonder', 'btn btn-ana li-yy-bir li-yy-kuyrukta', 'btn btn-ana li-yy-bir li-yy-yeniden']);
    assert.deepEqual(ey.children.slice(2).map((x) => !!x.hidden), [false, true, true], 'li2ux2: tek birincil görünür');
    // ek varsa kimliği taşır (değişmeyen davranış)
    t.ekKoy(KAR);
    assert.equal(a.href, (en ? '/en/publish-queue?draft=9101' : '/yayin-kuyrugu?taslak=9101') + '&ek=ek-k');
  }
  // ek yalnız bellekteyse tıklamada önce kalıcı yazılır (değişmeyen)
  assert.match(YY, /kq\.addEventListener\('click',function\(ev\)\{\s*var e=k\.ek\(\);if\(!e\|\|!k\.ekKalici/);
  assert.match(YY, /if\(window\.ck&&typeof window\.ck\.baslat==='function'\)window\.ck\.baslat\(dm\);/);
});

test('C1-3 / L3: kuyruk notu menüde öğenin ardında; yalnız taslak farklıysa', async () => {
  const t = kur({ liste: LISTE_ACIK, farkli: true });
  await bekle3();
  const not = t.kart.querySelector('p.li-yy-kuyruk-not'), a = t.kart.querySelector('a.li-yy-kuyruk');
  assert.equal(not.parentNode, t.kart.querySelector('div.li-yy-diger-panel'));
  assert.equal(not.hidden, false);
  assert.equal(a.getAttribute('aria-describedby'), not.id);
  const t2 = kur({ liste: LISTE_ACIK });
  await bekle3();
  assert.equal(t2.kart.querySelector('p.li-yy-kuyruk-not').hidden, true);
  assert.equal(t2.kart.querySelector('a.li-yy-kuyruk').getAttribute('aria-describedby'), null);
});

test('C5-2: plan kilidinde (Basic) kuyruk öğesi ve menü yok; platform listesi LinkedIn içermese de; liste okunamazsa ya da oturum yoksa önceki gibi', async () => {
  for (const liste of [LISTE_KILIT, { ok: true, platforms: [], plan_required: 'pro', jobs: [] }]) {
    const t = kur({ liste, farkli: true });
    await bekle3();
    const dm = t.kart.querySelector('div.li-yy-diger'), a = t.kart.querySelector('a.li-yy-kuyruk');
    assert.equal(dm.hidden, true);
    assert.equal(a.getAttribute('href'), null, 'bağlantı adresi de yok');
    assert.equal(t.kart.querySelector('p.li-yy-kuyruk-not').hidden, true);
    assert.equal(t.kart.querySelectorAll('a').filter(gorunur).filter((x) => /kuyru|queue/.test(x.href || '')).length, 0);
  }
  const t = kur({ listeHata: true });
  await bekle3();
  assert.equal(t.kart.querySelector('div.li-yy-diger').hidden, false, 'liste okunamazsa kuyruk önceki gibi açık');
  const an = kur({ anon: true });
  assert.equal(an.kart.querySelector('div.li-yy-diger').hidden, false, 'oturum yoksa liste beklenmez');
  assert.ok(!an.istek.length);
  // inceleme #10: liste isteği asılı kalırsa 8 sn sonra okunamamış sayılır, kuyruk girişi görünür
  const as = kur({ listeAsili: true });
  await bekle3();
  assert.equal(as.kart.querySelector('div.li-yy-diger').hidden, true, 'beklerken gizli');
  as.zamanAsimi();
  assert.equal(as.kart.querySelector('div.li-yy-diger').hidden, false, 'zaman aşımında görünür');
  assert.match(YY, /var listeP=null,LISTE_BEKLE=8000;/);
  // liste zamanında gelirse zaman aşımı bir şey değiştirmez (Basic gizli kalır)
  const kz = kur({ liste: LISTE_KILIT });
  await bekle3(); kz.zamanAsimi();
  assert.equal(kz.kart.querySelector('div.li-yy-diger').hidden, true);
});

test('L4 notu: ek bu tarayıcıda bulunamadıysa durum satırı "Ekli … iner" demez; taslak/ek değişince eski haline döner', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, ek: KAR, ekDosya: () => Promise.resolve(null), liste: null });
    const med = t.kart.querySelector('p.li-yy-medya');
    assert.equal(med.textContent, en ? HIZLI_EN + ' The attached carousel downloads as a PDF.' : HIZLI_TR + ' Ekli karusel PDF olarak iner.');
    gb(t).click();
    await bekle3();
    assert.equal(med.textContent, en ? HIZLI_EN : HIZLI_TR);
    assert.equal(t.kart.querySelector('li.li-yy-hz-uyari').textContent, en ? 'The attachment was not found in this browser; add the media on LinkedIn yourself.' : 'Ek dosya bu tarayıcıda bulunamadı; medyayı LinkedIn’de kendin ekle.');
    t.ekKoy({ ...KAR, id: 'ek-yeni' });
    assert.equal(med.textContent, en ? HIZLI_EN + ' The attached carousel downloads as a PDF.' : HIZLI_TR + ' Ekli karusel PDF olarak iner.');
  }
  // hazırlanamadıysa (geçici hata) cümle kalır: yeniden denemede iner
  const t = kur({ ek: KAR, ekDosya: () => Promise.reject(new Error('idb')), liste: null });
  gb(t).click();
  await bekle3();
  assert.equal(t.kart.querySelector('p.li-yy-medya').textContent, HIZLI_TR + ' Ekli karusel PDF olarak iner.');
});

test('inceleme #9: MOV/WebM ölçütü ek listesi ile kartta aynı — adı .mov olan dosya mime video/mp4 görünse de otomatikte MP4 sayılmaz', async () => {
  for (const [ad, bc] of [['tanitim.mov', 'MOV'], ['tanitim.webm', 'WebM']]) {
    const t = kur({ liste: LISTE_ACIK, ek: { id: 'ek-v', tur: 'video', ad, mime: 'video/mp4' } });
    await bekle3();
    t.tikla('li-yy-k-oto');
    const m = t.kart.querySelector('p.li-yy-medya').textContent;
    assert.ok(m.includes('Bu video ' + bc + ', MP4 değil'), m);
    assert.ok(!m.includes('Ekli video (MP4)'), m);
  }
  const t = kur({ liste: LISTE_ACIK, ek: { id: 'ek-v', tur: 'video', ad: 'tanitim.mp4', mime: 'video/mp4' } });
  await bekle3();
  t.tikla('li-yy-k-oto');
  assert.ok(t.kart.querySelector('p.li-yy-medya').textContent.includes('Ekli video (MP4) gönderiyle birlikte yüklenir.'));
  // ek listesi de adla bakar (WebM için de)
  assert.ok(LI.includes("if(mime.indexOf('webm')>=0||/\\.webm$/i.test(String(e.ad||'')))k.push('video-webm');"));
});
test('inceleme #8: segment kitin iç bağlama anahtarına (dataset ckSeg) dayanır; kit tarafı da pinli', () => {
  const KIT = oku('kit/js/bilesenler.js');
  assert.match(KIT, /function bagli\(el, ad\) \{\s*var k = 'ck' \+ ad;\s*if \(el\.dataset\[k\]\) return true;/, 'kit bagli() dataset ck+ad anahtarı');
  assert.match(KIT, /if \(bagli\(grup, 'Seg'\)\) return;/, 'kit segBagla Seg anahtarı');
  assert.ok(YY.includes("seg.setAttribute('data-ck-seg','1')"));
});
test('L4 notu: MOV ek listesinde WebM gibi işaretlenir (otomatik paylaşımda gitmez)', () => {
  const win = {};
  vm.runInNewContext(LI, { window: win });
  const SAF = win.SmcLiSaf;
  const duz = (v) => JSON.parse(JSON.stringify(v));
  assert.deepEqual(duz(SAF.ekKural({ tur: 'video', mime: 'video/quicktime', ad: 'klip.mov' })), ['video-mov']);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'video', mime: '', ad: 'KLIP.MOV' })), ['video-mov']);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'video', mime: 'video/webm', ad: 'a.webm' })), ['video-webm']);
  assert.deepEqual(duz(SAF.ekKural({ tur: 'video', mime: 'video/mp4', ad: 'a.mp4' })), []);
  assert.match(LI, /'video-mov':T\('MOV: LinkedIn MP4 ister\. Otomatik paylaşımda bu video gitmez, yalnız metin gider\.','MOV: LinkedIn expects MP4\. With auto-post this video isn’t sent; only the text goes\.'\),/);
});

test('CSS: segment seçili nötr (2 px --edge, kalın, amber/brand-mark yok), kartın çipleri aynı dil; kilitli yazı --ink2; menü yukarı açılır; forced-colors', () => {
  const k = L5_CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(k, /\.li-yayin \.li-yy-seg>\[role="radio"\]\[aria-checked="true"\],\.li-yayin \.cip input:checked\+label\{background:var\(--segment-secili\);border-color:var\(--edge\);color:var\(--ink\);font-weight:var\(--w-600\);box-shadow:var\(--yuk-1\)\}/);
  assert.match(k, /\.li-yayin \.li-yy-seg>\[role="radio"\]\{[^}]*border:2px solid transparent;[^}]*box-shadow:none\}/, 'kitin amber alt çizgisi (inset brand-mark) ezilir');
  assert.match(k, /\.li-yayin \.cip label\{border-width:2px\}/);
  assert.match(k, /\.li-yayin \.li-yy-seg>\[role="radio"\]\[aria-disabled="true"\],\.li-yayin \.li-yy-seg>\[role="radio"\]\[aria-disabled="true"\]:hover\{color:var\(--ink2\);cursor:not-allowed\}/);
  assert.ok(!/accent|brand-mark|opacity/.test(k), 'L5 kurallarında amber ve opaklık yok');
  // inceleme #1: panel dar ekranda görünüm alanına sığar
  assert.match(k, /\.li-yayin \.li-yy-diger-panel\{top:auto;bottom:calc\(100% \+ var\(--s1\)\);transform-origin:bottom left;min-width:min\(240px,calc\(100vw - 2\*var\(--s4\)\)\)\}/);
  assert.match(k, /\.li-yayin \.btn\.li-yy-diger-ac\{[^}]*min-height:var\(--dokunma\)/);
  const fc = k.slice(k.indexOf('@media (forced-colors:active){'));
  assert.match(fc, /\.li-yayin \.li-yy-seg>\[role="radio"\]\[aria-checked="true"\],\.li-yayin \.cip input:checked\+label\{forced-color-adjust:none;background:Highlight;color:HighlightText;border-color:Highlight\}/);
  assert.match(fc, /\[aria-disabled="true"\]:not\(\[aria-checked="true"\]\),\.li-yayin \.li-yy-seg>\[role="radio"\]\[aria-disabled="true"\]:not\(\[aria-checked="true"\]\) span:not\(\.ck-rozet\),\.li-yayin \.cip input:disabled:not\(:checked\)\+label\{color:GrayText;border-color:GrayText\}/, 'inceleme #7: yazı da GrayText');
  // ayak: iki düğmeli ızgara ve kuyruk düğmesi kuralları kalktı; dar ekranda birincil kalan genişliği doldurur
  assert.ok(!/\.btn\.li-yy-kuyruk/.test(KURAL_CSS));
  // inceleme #1: 320 px'te [Diğer] + birincil tek satırda (min-width:0), uzun tarih etiketi iki satıra iner
  assert.match(KURAL_CSS, /@media \(max-width:768px\)\{\s*\.li-yayin\{padding:var\(--s3b\)\}\s*\.li-yayin \.btn\.li-yy-gonder\{flex:1 1 0;min-width:0;white-space:normal\}\s*\}/);
});

test('Değişmeyen: planlama sınırları (5 dk–180 gün), saat ipucu (ykux6: İstanbul saati), yolBag yolları, kuyruk adresleri', () => {
  assert.match(YY, /var LIM=3000,GECIKME=2\*60000,GUN=180,GUN_MS=86400000,ERKEN=5\*60000,/);
  assert.match(YY, /T\('İstanbul saati \(GMT\+3\)\. En erken 5 dakika sonrası, en geç 180 gün içinde\.','Istanbul time \(GMT\+3\)\. At least 5 minutes from now, at most 180 days ahead\.'\)/);
  // li2ux4: sınır tek yerde (tarihNeden); alt pay (1 dk) aynı, üst sınır medyasızda yine 180 gün
  assert.match(YY, /if\(ms<s\+ERKEN-60000\)return 'yakin';\s*return ms>s\+\(medyaliMi\(\)\?medyaGun:GUN\)\*GUN_MS-60000\?'uzak':'';/);
  assert.match(YY, /var neden=tarihNeden\(\);if\(neden\)\{sinirYaz\(\);gbEtiket\(\);hataYaz\(tarihMetni\(neden\),ti,true\);return\}/);
  assert.match(YY, /var PRO_BAG=\(EN\?'\/en\/pricing':'\/fiyatlar'\)\+'#pl-pro',BAGLA=EN\?'\/en\/hesap\/connections':'\/hesap\/baglantilar',KUYRUK=EN\?'\/en\/publish-queue':'\/yayin-kuyrugu';/);
  const yb = govde(YY, 'function yolBag(');
  for (const m of ["T('Hesap bağla','Connect account')", "T('Ayarlar sayfasına git','Go to Settings')", "T('Giriş yap','Sign in')"]) assert.ok(yb.includes(m), m);
});

test('L5 ?v: studyo-linkedin.css f64, .js f59, -yayin.js f30 (TR + EN tek sürüm, eski sürüm yok)', () => {
  for (const [ad, s] of SAYFA) {
    for (const [d, v] of [['studyo-linkedin.css', 'f75'], ['studyo-linkedin.js', 'f71'], ['studyo-linkedin-yayin.js', 'f36']]) {
      const hepsi = s.match(new RegExp(d.replace(/[.-]/g, '\\$&') + '\\?v=[a-z0-9]+', 'g')) || [];
      assert.deepEqual(hepsi, [d + '?v=' + v], ad + ' ' + d);
    }
  }
});
