// 23.12 LinkedIn gönderisi L4 — Yayınla kartı: hızlı paylaş sadeleşir (liux YOL §1 L4).
// C1-1 otomatik kanal yokken kanal grubu gizli; kartta tek durum satırı "Metni kopyalar, LinkedIn'i yeni sekmede açar; orada yapıştırıp
// paylaşırsın." (+ ek varsa ne ineceği); giriş paragrafı ve "Hızlı paylaşım hemen olur." yok; tek başlık "Paylaş". C1-2 kartın üst kenarı
// --line, rozet nötr; amber kartta yalnız paylaş düğmesinde. C2-1/C2-2 hızlı paylaşım sonucu kit bilgi kutusu (varsayılan ck-uyari;
// kitte --bilgi yok): "LinkedIn’i açtık; sekme gelmediyse aşağıdan aç" (li2ux2: noopener ile açılıp açılmadığı bilinmez) + 2/3 adım (ek bulunamadıysa uyarı ikinci adım, tek duyuru), h4 yok, eylemler tek satırda (kopya ikonu araç çubuğundaki Kopyala ile aynı); li2ux2: "LinkedIn’i yeniden aç" kutunun altında kartın birincili, görünür dis ikonuyla.
// C8-1 karusel biçimi seçilirken açıklama tek satır, seçili biçime göre; medP yazılmaz. C-M1 "hızlı paylaşımı", C-M2 EN tek ad "Auto-post".
// L7 notu: MOV videoda otomatik paylaşım uyarısı biçimin adını söyler. Değişmeyen: kopyalama/yeni sekme eşzamanlılığı, ek indirme yarış koruması.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const YY = oku('assets/studyo-linkedin-yayin.js');
const CSS = oku('assets/studyo-linkedin.css');
const TR = oku('index.html');
const EN = oku('en/index.html');
const SAYFA = [['TR', TR], ['EN', EN]];
const KURAL_CSS = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}

/* ---------- küçük sahte DOM: yy.js'in kullandığı kadarı ---------- */
class N {
  constructor(tag, belge) { this.tagName = String(tag).toUpperCase(); this.ownerDocument = belge; this.children = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this._t = ''; this.dinle = {}; this.id = ''; this.checked = false; this.disabled = false; this.value = '';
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
  tetik(t, ev = {}) { for (const f of this.dinle[t] || []) f({ button: 0, preventDefault() {}, ...ev }); }
  click() { this.tetik('click'); }
  focus() { this.ownerDocument.activeElement = this; }
  select() {}
  tum() { return this.children.flatMap((c) => [c, ...c.tum()]); }
  closest(sec) { const m = /^\[role="(\w+)"\]$/.exec(sec); for (let a = this; a && a.getAttribute; a = a.parentNode) if (m && a.getAttribute('role') === m[1]) return a; return null; }
  contains(x) { for (let a = x; a; a = a.parentNode) if (a === this) return true; return false; }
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
const LISTE_KILIT = { ok: true, platforms: ['linkedin'], plan_required: true, jobs: [] };

/* o: {en, liste, ek, foto, kopyaOk (execCommand sonucu), panoOk (S.kopyala sonucu), ekDosya (Promise üreten), metin} */
function kur(o = {}) {
  const log = [], durum = [], indirilen = [];
  const belge = { activeElement: null };
  const yap = (t) => new N(t, belge);
  const body = yap('body'), kap = yap('div'), cn = yap('p'); cn.id = 'cubuk-not'; kap.appendChild(cn); body.appendChild(kap);
  const meta = yap('meta'); meta.setAttribute('content', o.liste ? 'https://api.ornek.test' : '');
  Object.assign(belge, {
    body, createElement: yap, createElementNS: (ns, t) => yap(t), createTextNode: (t) => { const x = yap('#text'); x._t = String(t); return x; },
    querySelector: (s) => (s === 'meta[name="api-base"]' ? meta : null),
    getElementById: (id) => [body, ...body.tum()].find((x) => x.id === id) || null,
    execCommand: (c) => { log.push('kopya:' + c); return o.kopyaOk !== false; }, addEventListener() {}
  });
  let ek = o.ek || null, nesil = 1, sira = 0;
  const k = {
    var: () => true, metin: () => (o.metin != null ? o.metin : 'Geçen çeyrek 9 müşteri kaybettik.'), sira: () => sira, taslakId: () => 9101, nesil: () => nesil,
    ek: () => ek, foto: () => o.foto || null, farkli: () => false,
    ekDosya: () => { log.push('ekDosya'); return o.ekDosya ? o.ekDosya() : Promise.resolve({ blob: { size: 10 }, ad: 'musteri-kaybi-karusel.pdf', tur: 'karusel' }); },
    indir: (b, ad) => { log.push('indir:' + ad); indirilen.push(ad); }
  };
  const S = { liKopru: k, T: (a, b) => (o.en ? b : a), dil: () => (o.en ? 'en' : 'tr'), oturumJeton: () => 'tok',
    el: (t, c, ic) => { const e = yap(t); if (c) e.className = c; if (ic != null) e.textContent = ic; return e; },
    durum: (m) => durum.push(m), kopyala: (t, ok, hata) => { log.push('pano'); if (o.panoOk) ok(); else if (hata) hata(); } };
  const win = { Studyo: S, open: (u) => { log.push('ac:' + u); return null; } };
  const fetch = () => Promise.resolve({ status: 200, ok: true, text: () => Promise.resolve(JSON.stringify(o.liste || { ok: true, platforms: [] })) });
  const c = { window: win, document: belge, location: { pathname: '/', href: '' }, fetch, clearTimeout: () => {}, setTimeout: (f, ms) => (ms >= 5000 ? 0 : f()), crypto: { getRandomValues: (a) => a }, btoa: (s) => Buffer.from(s, 'binary').toString('base64'), console };
  vm.createContext(c);
  vm.runInContext(YY, c);
  const kart = belge.getElementById('li-yayin');
  const id = (x) => kart.tum().find((y) => y.id === x);
  return { kart, k, S, log, durum, indirilen, belge, id,
    ekKoy(e) { ek = e; k.yenile(); }, nesilArttir() { nesil++; k.yenile(); },
    /* L5: paylaşım yolu segment düğmesi (role=radio, tıklama grupta) ya da çip radyosu (change) */
    sec(x) { const r = id(x); if (r.getAttribute('role') === 'radio') { r.parentNode.tetik('click', { target: r }); return; }
      for (const y of kart.tum()) if (y.tagName === 'INPUT' && y.name === r.name) y.checked = false; r.checked = true; r.tetik('change'); } };
}
const bekle = () => new Promise((r) => setImmediate(r));
const KAR = { id: 'ek-k', tur: 'karusel', sayfa: 5, ad: 'musteri-kaybi-karusel', mime: 'image/png' };
const HIZLI_TR = 'Metni kopyalar, LinkedIn’i yeni sekmede açar; orada yapıştırıp paylaşırsın.';
const HIZLI_EN = 'Copies the text and opens LinkedIn in a new tab; paste it there and post.';
const OTO_TR = 'Bağlı LinkedIn hesabında kendiliğinden yayınlanır.', OTO_EN = 'Posted automatically on your connected LinkedIn account.';

test('C1-1: otomatik kanal yokken kanal grubu gizli; kartta tek başlık "Paylaş" ve tek paragraf (durum satırı); giriş ve "hemen olur" yok', () => {
  for (const en of [false, true]) {
    const { kart } = kur({ en });
    assert.equal(kart.hidden, false);
    assert.deepEqual(metinler(kart, 'h3'), [en ? 'Share' : 'Paylaş']);
    assert.equal(kart.querySelector('div.li-yy-yol').hidden, true, 'tek seçenekli grup gizli (L5: segment)');
    assert.deepEqual(metinler(kart, 'p').concat(metinler(kart, 'legend')), [en ? HIZLI_EN : HIZLI_TR], 'kartta görünür tek paragraf');
    assert.equal(kart.querySelectorAll('h4').length, 0);
    const dugmeler = kart.querySelectorAll('button').filter(gorunur).map((b) => b.textContent);
    assert.deepEqual(dugmeler, [en ? 'Share on LinkedIn' : 'LinkedIn’de paylaş'], 'kartta tek düğme (L5: kuyruk "Diğer ⋯" menüsünde, liste gelene kadar menü yok)');
  }
  assert.ok(!YY.includes('li-yy-giris') && !YY.includes('hzZaman') && !YY.includes('li-yy-hz-zaman'));
  assert.ok(!YY.includes('Hızlı paylaşım hemen olur.') && !YY.includes('Quick share happens right away.'));
  assert.ok(!YY.includes("'Yayınla / Paylaş'") && !YY.includes("'Publish / Share'"));
  assert.ok(!YY.includes('Bu taslakta medya yok; yalnız metin kopyalanır.'), 'medya yoksa ek cümle yok');
});

test('C1-1: durum satırı medyaya göre tek cümleye ek alır (karusel PDF, görsel, video, PDF belgesi, stok fotoğraf); medya yoksa ek yok', () => {
  const vakalar = [
    [null, null, '', ''],
    [KAR, null, ' Ekli karusel PDF olarak iner.', ' The attached carousel downloads as a PDF.'],
    [{ ...KAR, sayfa: 1 }, null, ' Ekli görsel iner.', ' The attached image downloads.'],
    [{ id: 'g', tur: 'gorsel', sayfa: 1 }, null, ' Ekli görsel iner.', ' The attached image downloads.'],
    [{ id: 'v', tur: 'video', mime: 'video/mp4' }, null, ' Ekli video iner.', ' The attached video downloads.'],
    [{ id: 'b', tur: 'belge', sayfa: 3 }, null, ' Ekli PDF belgesi iner.', ' The attached PDF document downloads.'],
    [null, { src: 'https://images.pexels.com/x.jpg' }, ' Stok fotoğrafı, paylaşınca çıkan “Fotoğrafı aç” bağlantısından kaydedersin.', ' Save the stock photo from the “Open the photo” link that appears after you share.']
  ];
  for (const [ek, foto, tr, en] of vakalar) {
    for (const dil of [false, true]) {
      const { kart } = kur({ en: dil, ek, foto });
      const p = kart.querySelector('p.li-yy-medya');
      assert.equal(p.hidden, false);
      assert.equal(p.textContent, (dil ? HIZLI_EN + en : HIZLI_TR + tr), JSON.stringify(ek || foto));
      assert.equal(metinler(kart, 'p').length, 1);
    }
  }
});

test('C1-1: liste LinkedIn\'i döndürünce (açık ya da plan kilitli) kanal grubu görünür; hızlı seçiliyken durum satırı aynı', async () => {
  for (const liste of [LISTE_ACIK, LISTE_KILIT]) {
    const { kart } = kur({ liste });
    await bekle(); await bekle(); await bekle();
    assert.equal(kart.querySelector('div.li-yy-yol').hidden, false);
    assert.equal(kart.querySelector('p.li-yy-medya').textContent, HIZLI_TR);
  }
  const g = govde(YY, 'function listeYaz(');
  assert.match(g, /liste=v;yf\.hidden=false;/);
  assert.match(YY, /var yf=el\('div','li-yy-yol'\);yf\.hidden=true;/);
});

test('C8-1: otomatikte karusel biçimi seçilirken açıklama tek satır, seçili biçime göre; medP\'de yalnız yolun giriş cümlesi (L5 C3-2)', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, liste: LISTE_ACIK, ek: KAR });
    await bekle(); await bekle(); await bekle();
    t.sec('li-yy-k-oto');
    const bf = t.kart.querySelector('fieldset.li-yy-bicim'), ip = t.kart.querySelector('p.li-yy-bicim-ip'), med = t.kart.querySelector('p.li-yy-medya');
    assert.equal(bf.hidden, false);
    // inceleme #4: açıklama radyolarda (fieldset'te değil): grupta iki kez okunmaz, seçim değişince yeni açıklama okunur
    assert.equal(bf.getAttribute('aria-describedby'), null);
    for (const r of ['li-yy-b-pdf', 'li-yy-b-coklu']) assert.equal(t.id(r).getAttribute('aria-describedby'), ip.id);
    assert.equal(med.textContent, en ? OTO_EN : OTO_TR, 'biçim seçimi görünürken medP yalnız giriş cümlesi (medya açıklaması bIp\'de)');
    const hepsi = () => metinler(t.kart, 'p').join(' | ');
    // L6 C8-2: "Belge başlığı metnin ilk satırıdır." cümlesi kalktı; başlığın kendisi ayrı salt okunur satırda (p.li-yy-belge)
    assert.equal(ip.textContent, en ? 'The images are combined into one PDF document and uploaded; it shows as a swipeable carousel on LinkedIn.'
      : 'Görseller tek PDF belgeye çevrilip yüklenir; LinkedIn’de kaydırmalı karusel olarak görünür.');
    assert.equal((hepsi().match(en ? /swipeable carousel/g : /kaydırmalı karusel/g) || []).length, 1, 'biçim açıklaması 1 kez');
    t.sec('li-yy-b-coklu');
    assert.equal(ip.textContent, en ? 'The 5 images are uploaded as a multi-image post.' : '5 görsel çoklu görsel gönderisi olarak yüklenir.');
    assert.equal((hepsi().match(en ? /swipeable carousel/g : /kaydırmalı karusel/g) || []).length, 0);
    assert.equal(med.textContent, en ? OTO_EN : OTO_TR);
    // hızlıya dönünce biçim seçimi gizli, durum satırı hızlı cümlesi
    t.sec('li-yy-k-hizli');
    assert.equal(bf.hidden, true);
    assert.equal(med.hidden, false);
    assert.equal(med.textContent, en ? HIZLI_EN + ' The attached carousel downloads as a PDF.' : HIZLI_TR + ' Ekli karusel PDF olarak iner.');
  }
  assert.ok(!YY.includes('çoklu görsel en çok 10 görsel alır'), 'sabit iki biçimli açıklama yok');
});

test('C2-1/C2-2: hızlı paylaşım sonucu kit bilgi kutusu (ck-uyari, --bilgi değiştiricisi yok); başlık "LinkedIn’i açtık; …", 2 adım, h4 yok; eylem tek satır kapsayıcısında', async () => {
  for (const en of [false, true]) {
    for (const kopyaOk of [true, false]) {
      const t = kur({ en, kopyaOk });
      t.kart.querySelector('button.li-yy-gonder').click();
      await bekle();
      const hz = t.kart.querySelector('div.li-yy-hizli');
      assert.equal(hz.hidden, false);
      assert.ok(hz.classList.contains('ck-uyari') && !/ck-uyari--/.test(hz.className), 'kitte ck-uyari--bilgi yok; varsayılan bilgi tonu');
      assert.equal(hz.querySelectorAll('h4').length, 0);
      const bas = hz.querySelector('p.ck-uyari__baslik');
      assert.equal(bas.textContent, en ? 'We opened LinkedIn; if the tab didn’t appear, open it below' : 'LinkedIn’i açtık; sekme gelmediyse aşağıdan aç');
      assert.equal(hz.getAttribute('aria-labelledby'), bas.id);
      const adim = metinler(hz, 'li');
      assert.equal(adim.length, 2);
      assert.equal(adim[0], kopyaOk ? (en ? 'Paste the copied text into the “Start a post” box.' : 'Kopyalanan metni “Gönderi başlat” kutusuna yapıştır.')
        : (en ? 'Press “Copy the text”, then paste it into the “Start a post” box.' : 'Önce “Metni kopyala”ya bas, sonra metni “Gönderi başlat” kutusuna yapıştır.'));
      assert.equal(adim[1], en ? 'Post it.' : 'Gönderiyi paylaş.');
      const sira = hz.querySelectorAll('div.li-yy-hz-sira');
      assert.equal(sira.length, 1);
      assert.ok(sira[0].classList.contains('ck-uyari__eylem'));
      const ey = sira[0].children.filter((x) => x.tagName === 'BUTTON' || x.tagName === 'A');
      assert.equal(ey.length, 1, 'eylem tek kapsayıcıda, ayrı liste yok; LinkedIn’i yeniden aç kartın birincili');
      assert.equal(hz.querySelectorAll('ul').length, 0);
      assert.equal(ey[0].tagName, 'BUTTON');
      assert.equal(metinler(ey[0], 'span')[0], kopyaOk ? (en ? 'Copy the text again' : 'Metni tekrar kopyala') : (en ? 'Copy the text' : 'Metni kopyala'));
      const yb = t.kart.querySelector('a.li-yy-yeniden');
      assert.equal(yb.hidden, false);
      assert.equal(metinler(yb, 'span')[0], en ? 'Open LinkedIn again' : 'LinkedIn’i yeniden aç');
      // tek duyuru (L3): uyarısız dalda S.durum bir kez; kutu canlı bölge değil
      assert.equal(t.durum.length, 1);
      assert.equal(hz.getAttribute('role'), 'group');
      assert.equal(hz.getAttribute('aria-live'), null);
    }
  }
});

test('C2-2: kopya ikonu araç çubuğundaki Kopyala ile aynı yol; "LinkedIn’i yeniden aç" görünür dis ikonu + yeni sekme bilgisi ekran okuyucuya', async () => {
  const t = kur({});
  t.kart.querySelector('button.li-yy-gonder').click();
  await bekle();
  const hz = t.kart.querySelector('div.li-yy-hizli');
  const kb = hz.querySelector('button.li-yy-kopya'), la = t.kart.querySelector('a.li-yy-yeniden');
  const IK = YY.match(/var IK=\{[^\n]*\};/)[0];
  const kopyaYol = IK.match(/kopya:'([^']+)'/)[1], disYol = IK.match(/dis:'([^']+)'/)[1];
  assert.equal(kb.querySelector('path').getAttribute('d'), kopyaYol);
  // index #li-kopya: rect x9 y9 12×12 rx2 + path — aynı çizim (rect yol olarak)
  for (const [, s] of SAYFA) {
    const sat = s.match(/<button type="button" class="btn btn-cizgi btn-kucuk" id="li-kopya">(<svg[^]*?<\/svg>)/)[1];
    assert.match(sat, /<rect x="9" y="9" width="12" height="12" rx="2"\/>/);
    const p = sat.match(/<path d="([^"]+)"/)[1];
    assert.ok(kopyaYol.endsWith(p), 'path kısmı aynı');
  }
  assert.ok(kopyaYol.startsWith('M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z'), 'rect 9,9,12,12 rx2');
  assert.ok(!IK.includes('aciklama'), 'konuşma balonu ikonu kalktı');
  assert.equal(la.getAttribute('href') || la.href, 'https://www.linkedin.com/feed/?shareActive=true');
  assert.equal(la.target, '_blank');
  assert.equal(la.rel, 'noopener');
  assert.equal(la.querySelector('svg').getAttribute('aria-hidden'), 'true');
  assert.equal(la.querySelector('path').getAttribute('d'), disYol);
  assert.equal(la.querySelector('span.sr').textContent, ' (yeni sekmede açılır)');
  // görünen ad erişilebilir adın başı (WCAG 2.5.3)
  assert.ok(la.textContent.startsWith('LinkedIn’i yeniden aç'));
  assert.ok(la.classList.contains('btn') && la.classList.contains('btn-ana'));
});

test('C2-1: ekli karuselde 3 adım ve iki eylem tek satırda (kopyala, dosyayı tekrar indir); stok fotoğrafta Fotoğrafı aç ↗', async () => {
  const t = kur({ ek: KAR });
  t.kart.querySelector('button.li-yy-gonder').click();
  await bekle(); await bekle();
  const hz = t.kart.querySelector('div.li-yy-hizli');
  assert.deepEqual(metinler(hz, 'li'), ['Kopyalanan metni “Gönderi başlat” kutusuna yapıştır.', 'İnen dosyayı (musteri-kaybi-karusel.pdf) medya düğmesiyle ekle.', 'Gönderiyi paylaş.']);
  const ey = hz.querySelector('div.li-yy-hz-sira').children;
  assert.deepEqual(ey.map((x) => x.className), ['btn btn-cizgi li-yy-kopya', 'btn btn-cizgi li-yy-indir']);
  assert.deepEqual(t.indirilen, ['musteri-kaybi-karusel.pdf']);
  ey[1].click();
  assert.deepEqual(t.indirilen, ['musteri-kaybi-karusel.pdf', 'musteri-kaybi-karusel.pdf']);

  const f = kur({ en: true, foto: { src: 'https://images.pexels.com/p/1.jpg' } });
  f.kart.querySelector('button.li-yy-gonder').click();
  await bekle();
  const hz2 = f.kart.querySelector('div.li-yy-hizli');
  assert.deepEqual(metinler(hz2, 'li'), ['Paste the copied text into the “Start a post” box.', 'Save the stock photo with “Open the photo” and add it with the media button.', 'Post it.']);
  const ey2 = hz2.querySelector('div.li-yy-hz-sira').children;
  assert.deepEqual(ey2.map((x) => x.className), ['btn btn-cizgi li-yy-kopya', 'btn btn-cizgi li-yy-ac']);
  assert.equal(ey2[1].href, 'https://images.pexels.com/p/1.jpg');
  assert.ok(ey2.slice(1).every((a) => a.querySelector('svg') && a.querySelector('span.sr')));
  const f2 = kur({ foto: { src: 'https://images.pexels.com/p/1.jpg' } });
  f2.kart.querySelector('button.li-yy-gonder').click();
  await bekle();
  assert.equal(metinler(f2.kart.querySelector('div.li-yy-hizli'), 'li')[1], 'Stok fotoğrafı “Fotoğrafı aç” ile kaydedip medya düğmesiyle ekle.');
});

test('C2-1: eşzamanlı kopya geç gelirse ilk adım "Kopyalanan metni…"ne döner, düğme "Metni tekrar kopyala" olur', async () => {
  let ok = null;
  const t = kur({ kopyaOk: false });
  t.S.kopyala = (m, basari) => { ok = basari; };
  t.kart.querySelector('button.li-yy-gonder').click();
  await bekle();
  const hz = t.kart.querySelector('div.li-yy-hizli');
  assert.equal(metinler(hz, 'li')[0], 'Önce “Metni kopyala”ya bas, sonra metni “Gönderi başlat” kutusuna yapıştır.');
  ok();
  assert.equal(metinler(hz, 'li')[0], 'Kopyalanan metni “Gönderi başlat” kutusuna yapıştır.');
  assert.equal(metinler(hz.querySelector('button.li-yy-kopya'), 'span')[0], 'Metni tekrar kopyala');
});

test('Değişmeyen: kopyalama ve yeni sekme tıklamayla aynı anda (ek hazırlanmadan önce); ek hazırlanırken taslak değişirse dosya inmez, kutu çizilmez', async () => {
  let coz = null;
  const t = kur({ ek: KAR, ekDosya: () => new Promise((r) => { coz = r; }) });
  t.kart.querySelector('button.li-yy-gonder').click();
  assert.deepEqual(t.log.slice(0, 3), ['kopya:copy', 'ac:https://www.linkedin.com/feed/?shareActive=true', 'ekDosya'], 'önce kopya, sonra sekme, sonra ek');
  t.nesilArttir();
  coz({ blob: { size: 1 }, ad: 'eski.pdf', tur: 'karusel' });
  await bekle(); await bekle();
  assert.deepEqual(t.indirilen, [], 'eski dosya inmez');
  assert.equal(t.kart.querySelector('div.li-yy-hizli').hidden, true);
  const h = govde(YY, 'function hizliPaylas(');
  assert.ok(h.indexOf('kopyalaHemen(t)') < h.indexOf("window.open(PAYLAS,'_blank','noopener')"));
  assert.ok(h.indexOf("window.open(PAYLAS,'_blank','noopener')") < h.indexOf('k.ekDosya()'));
  assert.match(h, /if\(anahtar!==bas\)\{bitti\(null,null\);return\}/);
  assert.match(govde(YY, 'function bitti('), /if\(anahtar!==bas\)return;/);
  assert.match(YY, /var PAYLAS='https:\/\/www\.linkedin\.com\/feed\/\?shareActive=true';/);
});

test('inceleme #2: ek bulunamadı / hazırlanamadı uyarısı bilgi kutusunda ikinci adım; ayrı uyarı kutusu yok, tek duyuru', async () => {
  const vaka = [
    [() => Promise.resolve(null), 'Ek dosya bu tarayıcıda bulunamadı; medyayı LinkedIn’de kendin ekle.', 'The attachment was not found in this browser; add the media on LinkedIn yourself.'],
    [() => Promise.reject(new Error('idb')), 'Ek dosya hazırlanamadı; medyayı LinkedIn’de kendin ekle.', 'The attachment could not be prepared; add the media on LinkedIn yourself.']
  ];
  for (const [ekDosya, tr, enM] of vaka) {
    for (const en of [false, true]) {
      for (const kopyaOk of [true, false]) {
        const t = kur({ en, ek: KAR, ekDosya, kopyaOk, foto: { src: 'https://images.pexels.com/p/1.jpg' } });
        t.kart.querySelector('button.li-yy-gonder').click();
        await bekle(); await bekle();
        const hz = t.kart.querySelector('div.li-yy-hizli'), cik = t.kart.querySelector('div.li-yy-cikti');
        assert.equal(hz.hidden, false);
        const adim = metinler(hz, 'li');
        assert.equal(adim.length, 3);
        assert.equal(adim[1], en ? enM : tr, 'uyarı ikinci adım');
        assert.equal(hz.querySelector('li.li-yy-hz-uyari').textContent, en ? enM : tr);
        assert.equal(cik.textContent, '', 'ayrı uyarı kutusu (cikti) yazılmaz');
        assert.ok(!cik.className.includes('not-uyari'));
        assert.deepEqual(t.indirilen, []);
        // inen dosya yok: "Dosyayı tekrar indir" ve stok "Fotoğrafı aç" yok; yalnız kopyala + LinkedIn'i aç
        assert.deepEqual(hz.querySelector('div.li-yy-hz-sira').children.map((x) => x.className), [kopyaOk ? 'btn btn-cizgi li-yy-kopya' : 'btn btn-ana li-yy-bir li-yy-kopya']); // dalga1a: kopya olmadıysa birincil kopyala
        // tek duyuru: ana bilgi + uyarı bir S.durum'da; ikinci (gizli) duyuru yok
        assert.equal(t.durum.length, 1);
        assert.ok(t.durum[0].endsWith(' ' + (en ? enM : tr)), t.durum[0]);
        assert.equal(hz.querySelector('p.li-yy-hz-ses').textContent, '');
      }
    }
  }
});

test('inceleme #8: kopyalama tamamen başarısızsa tek duyuru (bitti); ayrı "otomatik kopyalanamadı" duyurusu yok', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, kopyaOk: false, panoOk: false });
    t.kart.querySelector('button.li-yy-gonder').click();
    await bekle();
    assert.ok(t.log.includes('pano'), 'pano API denendi');
    assert.deepEqual(t.durum, [en ? 'We opened LinkedIn; press “Copy the text”, then paste it. If the tab didn’t appear, press “Open LinkedIn again”.' : 'LinkedIn’i açtık; “Metni kopyala”ya basıp metni yapıştır. Sekme gelmediyse “LinkedIn’i yeniden aç”a bas.']);
    assert.equal(t.kart.querySelector('p.li-yy-hz-ses').textContent, '');
  }
  assert.ok(!YY.includes('otomatik kopyalanamadı') && !YY.includes('could not be copied automatically'));
});

test('C1-2: kartın üst kenarı --line, rozet nötr; kart kurallarında amber yalnız paylaş düğmesinde', () => {
  const kart = KURAL_CSS.match(/(?<!>)\.li-yayin\{[^}]*\}/)[0];
  assert.ok(!/accent/.test(kart) && !/border-top/.test(kart), kart);
  assert.match(kart, /border:1px solid var\(--line\)/);
  assert.match(KURAL_CSS, /\.li-yayin \.li-yy-rozet\{[^}]*background:var\(--sunken\);color:var\(--ink2\)\}/);
  // L9 B2-1: dolgu kart CSS'inden kalktı; amber yalnız sayfanın tek birincili olunca panel.css [data-ck-birincil]'den gelir
  const amber = KURAL_CSS.split('}').filter((r) => /\.li-yayin/.test(r) && /--accent/.test(r));
  assert.equal(amber.length, 0, amber.join(' | '));
  assert.match(YY, /gb\.setAttribute\('data-birincil',''\);/);
});

test('C2-1 CSS: eski gömük kutu ve h4/ul kuralları kalktı; eylemler genişte tek satır, dar ekranda tam genişlik', () => {
  assert.ok(!/\.li-yy-hz-bag/.test(KURAL_CSS));
  assert.ok(!/\.li-yy-hz-baslik\{/.test(KURAL_CSS));
  assert.ok(!/\.li-yayin \.li-yy-hizli\{[^}]*background:var\(--sunken\)/.test(KURAL_CSS));
  const l4 = CSS.slice(CSS.indexOf('L4 · Yayınla kartı'));
  assert.match(l4, /\.li-yayin \.li-yy-hz-sira\{display:flex;flex-wrap:wrap;gap:var\(--s2\);margin-top:var\(--s2\)\}/);
  // inceleme #7: tablette (600–768) eylemler sığdığı kadar yan yana; alt alta tam genişlik yalnız 600 altında
  assert.match(l4, /@media \(max-width:599px\)\{\s*\.li-yayin \.li-yy-hz-sira \.btn\{flex:1 1 100%;justify-content:center\}/);
  assert.ok(!/@media \(max-width:768px\)\{\s*\.li-yayin \.li-yy-hz-sira/.test(l4));
  assert.ok(!/accent/.test(l4.replace(/\/\*[\s\S]*?\*\//g, '')), 'L4 kurallarında amber yok');
});

test('C-M1 / C-M2: hata metinleri seçeneği görünen adıyla anar (L5: “Kendin paylaş”ı seç / choose “Post yourself”), EN otomatik paylaşımın tek adı "Auto-post"', () => {
  assert.ok(!/hızlı paylaşı seç/.test(YY) && !/hızlı paylaşımı seç/.test(YY) && !/choose quick share/.test(YY));
  assert.equal((YY.match(/“Kendin paylaş”ı seç/g) || []).length, 4, 'size, rate, hazirla, MP4 değil');
  assert.equal((YY.match(/choose “Post yourself”/g) || []).length, 4);
  assert.ok(!/Auto-sharing/i.test(YY));
  assert.match(YY, /plan_required:T\('Otomatik paylaşım Pro planda\. Planını yükselttikten sonra yeniden dene\.','Auto-post is on the Pro plan\. Upgrade your plan, then try again\.'\)/);
  for (const [, s] of SAYFA) assert.ok(!/Auto-sharing/i.test(s));
});

test('L7 notu: MOV / WebM video otomatik paylaşımda biçimin adıyla uyarılır; MP4 yüklenir', async () => {
  const vaka = [
    [{ id: 'm', tur: 'video', mime: 'video/quicktime', ad: 'klip.mov' }, 'Bu video MOV, MP4 değil; LinkedIn otomatik paylaşımı yalnız MP4 alır, bu yüzden yalnız metin gider. Videoyu MP4 olarak dışa aktar ya da “Kendin paylaş”ı seç.', 'This video is a MOV file, not MP4; LinkedIn auto-post only takes MP4, so only the text goes. Export the video as MP4 or choose “Post yourself”.'],
    [{ id: 'w', tur: 'video', mime: 'video/webm', ad: 'kayit.webm' }, 'Bu video WebM, MP4 değil; LinkedIn otomatik paylaşımı yalnız MP4 alır, bu yüzden yalnız metin gider. Videoyu MP4 olarak dışa aktar ya da “Kendin paylaş”ı seç.', 'This video is a WebM file, not MP4; LinkedIn auto-post only takes MP4, so only the text goes. Export the video as MP4 or choose “Post yourself”.'],
    [{ id: 'x', tur: 'video', mime: '', ad: 'video' }, 'Bu video MP4 değil; LinkedIn otomatik paylaşımı yalnız MP4 alır, bu yüzden yalnız metin gider. Videoyu MP4 olarak dışa aktar ya da “Kendin paylaş”ı seç.', null],
    [{ id: 'v', tur: 'video', mime: 'video/mp4', ad: 'tanitim.mp4' }, 'Ekli video (MP4) gönderiyle birlikte yüklenir.', 'The attached video (MP4) is uploaded with the post.']
  ];
  for (const [ek, tr, en] of vaka) {
    for (const dil of en ? [false, true] : [false]) {
      const t = kur({ en: dil, liste: LISTE_ACIK, ek });
      await bekle(); await bekle(); await bekle();
      t.sec('li-yy-k-oto');
      assert.equal(t.kart.querySelector('p.li-yy-medya').textContent, (dil ? OTO_EN : OTO_TR) + ' ' + (dil ? en : tr), 'L5 C3-2: yolun giriş cümlesi + medya cümlesi tek satırda');
    }
  }
});

test('L4+L5 ?v: studyo-linkedin.css f62, -yayin.js f30 (TR + EN tek sürüm, eski sürüm yok)', () => {
  for (const [ad, s] of SAYFA) {
    for (const [d, v] of [['studyo-linkedin.css', 'f62'], ['studyo-linkedin-yayin.js', 'f30']]) {
      const hepsi = s.match(new RegExp(d.replace(/[.-]/g, '\\$&') + '\\?v=[a-z0-9]+', 'g')) || [];
      assert.deepEqual(hepsi, [d + '?v=' + v], ad + ' ' + d);
    }
  }
});
