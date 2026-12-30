// node --test src/smc-editor-ux2-istemci.test.mjs — Editör UX adım 2 (E2: hata ve durum dili; I03–I05, I35, I53, I54, O1/O4/O5/O12).
// (1) durumKur: kit ck-durum--hata bölge / ck-uyari satır görünümü, kod yalnız .ck-durum__kod, tek eylem, eylemsiz metin, rolsüz kip;
// (2) listeHata: 5xx hata tonu, 429 uyarı tonu, genel metin tekrarlanmaz; liste hatasında "Yeni proje" pasif + nedeni yazılı;
// (3) I35: yükleme hatası satırda bir kez, bant yalnız satır görünmüyorsa (gorunurMu), odak sayfa başına kaymaz; satırda ad tek (O5);
// (4) I53/I54: pencerede tek eylem sözlüğü ve tek sıra, kodlama hatasında tek tık "720p ile yeniden dene", gövde başlığı tekrarlamaz,
//     hata/iptal bandı pencere açıkken yazılmaz, "Klip hazırlanıyor" katmanı dışa aktarma bitince kalkar;
// (5) O4: süren işte düğmede süren fiil (surenKur; düğmeyi genişletiyorsa etiket kalır) + kabuk mesgul (aria-busy). Ağ yok.
// İnceleme turu: alt çubuklu görünür alan (gorunurSinir), tek "Kaydediliyor…" duyurusu, kalite yalnız başlatma kesinleşince düşer,
// 'kayit' kodunda kalite önerilmez, düşürülmüş kalitede doğru metin, bölge başlık seviyeleri, liste hatası başlığı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const P = req(fileURLToPath(new URL('assets/editor-disa-pencere.js', kok)));
const D = req(fileURLToPath(new URL('assets/editor-disa.js', kok)));
const C = req(fileURLToPath(new URL('assets/editor-cizelge.js', kok)));
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const ED = oku('assets/editor.js');
const ciplak = yorumsuz(ED);
const PEN = oku('assets/editor-disa-pencere.js');
const CSS = oku('assets/editor.css');
const PCSS = oku('assets/editor-disa-pencere.css');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

/* ---------- küçük sahte DOM ---------- */
function sahteDom() {
  const kimlik = new Map();
  let odak = null;
  const belge = {
    body: { tag: 'BODY' },
    get activeElement() { return odak || belge.body; },
    getElementById: (id) => kimlik.get(id) || null,
    createElement: (t) => yeni(t),
    createElementNS: (_, t) => yeni(t)
  };
  function yeni(tag, id) {
    const oz = new Map(), din = {};
    const x = {
      tagName: String(tag).toUpperCase(), children: [], parentNode: null, hidden: false, disabled: false, tabIndex: -1, open: false,
      _metin: '', isConnected: true,
      get textContent() { return x._metin + x.children.map((c) => c.textContent).join(''); },
      set textContent(v) { x._metin = String(v); x.children.length = 0; },
      style: { setProperty() {} },
      get id() { return oz.get('id') || ''; },
      get className() { return oz.get('class') || ''; }, set className(v) { oz.set('class', String(v)); },
      get firstChild() { return x.children[0] || null; }, get lastChild() { return x.children[x.children.length - 1] || null; },
      get lastElementChild() { return x.lastChild; },
      get nextElementSibling() { const u = x.parentNode; return u ? u.children[u.children.indexOf(x) + 1] || null : null; },
      get childNodes() { return x.children; },
      classList: {
        contains: (c) => x.className.split(/\s+/).includes(c),
        add: (c) => { if (!x.classList.contains(c)) x.className = (x.className + ' ' + c).trim(); },
        remove: (c) => { x.className = x.className.split(/\s+/).filter((y) => y !== c).join(' '); },
        toggle: (c, on) => { if (on === undefined) on = !x.classList.contains(c); if (on) x.classList.add(c); else x.classList.remove(c); return on; }
      },
      setAttribute(k, v) { oz.set(k, String(v)); if (k === 'id') kimlik.set(String(v), x); },
      getAttribute: (k) => (oz.has(k) ? oz.get(k) : null),
      hasAttribute: (k) => oz.has(k),
      removeAttribute: (k) => oz.delete(k),
      appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = x; x.children.push(c); return c; },
      insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = x; const i = x.children.indexOf(ref); x.children.splice(i < 0 ? x.children.length : i, 0, c); return c; },
      removeChild(c) { const i = x.children.indexOf(c); if (i >= 0) x.children.splice(i, 1); c.parentNode = null; return c; },
      contains(c) { for (let y = c; y; y = y.parentNode) if (y === x) return true; return false; },
      closest() { return null; },
      querySelectorAll(s) {
        const r = [], m = s.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/), k = s.match(/^\.([\w-]+)$/);
        (function gez(n) { for (const c of n.children) { if ((m && (m[2] == null ? c.hasAttribute(m[1]) : c.getAttribute(m[1]) === m[2])) || (k && c.classList.contains(k[1]))) r.push(c); gez(c); } })(x);
        return r;
      },
      querySelector(s) { return x.querySelectorAll(s)[0] || null; },
      addEventListener(t, f) { (din[t] = din[t] || []).push(f); },
      dispatch(t, ek) { const e = Object.assign({ type: t, target: x, preventDefault() {}, stopImmediatePropagation() {} }, ek); (din[t] || []).forEach((f) => f(e)); return e; },
      click() { x.dispatch('click'); },
      focus() { odak = x; },
      getClientRects: () => [1],
      showModal() { x.open = true; },
      close() { if (!x.open) return; x.open = false; x.dispatch('close'); }
    };
    if (id) x.setAttribute('id', id);
    return x;
  }
  return { belge, yeni };
}
const sinif = (x) => x.className.split(/\s+/);
const bul = (x, c) => x.querySelector('.' + c);

/* ---------- (1) durumKur ---------- */
test('durumKur bölge hatası: kit ck-durum--hata + role=alert; ikon (aria-hidden), başlık, metin, tek eylem, kod en sonda (kit §14 sırası)', () => {
  const { belge } = sahteDom();
  let tik = 0;
  const k = E.durumKur(belge, 'tr', null, 'hata', 'Projelerin yüklenemedi. Yeniden dene.', 'server', { yazi: 'Yeniden dene', fn: () => tik++ }, { baslik: 'Editör şu an açılamadı' });
  assert.deepEqual(sinif(k), ['ck-durum', 'ck-durum--hata']);
  assert.equal(k.getAttribute('role'), 'alert');
  const ad = k.children.map((c) => c.className);
  assert.deepEqual(ad, ['ck-durum__ikon', 'ck-durum__baslik', 'ck-durum__metin', 'ck-durum__eylem', 'ck-durum__kod']);
  assert.equal(k.children[0].getAttribute('aria-hidden'), 'true');
  assert.equal(k.children[1].tagName, 'H2', 'inceleme: h1 "Editör" altında h2 (seviye atlamaz)');
  const k3 = E.durumKur(belge, 'tr', null, 'hata', 'a', '', null, { baslik: 'b', seviye: 3 });
  assert.equal(k3.children[1].tagName, 'H3', '"Projeler" h2 bölümünde h3');
  assert.equal(bul(k, 'ck-durum__metin').textContent, 'Projelerin yüklenemedi.', 'eylem varken sondaki "Yeniden dene." düşer');
  assert.equal(bul(k, 'ck-durum__kod').textContent, 'Kod: server', 'kod yalnız ck-durum__kod içinde');
  const b = bul(k, 'ck-durum__eylem').children;
  assert.equal(b.length, 1, 'tek eylem');
  assert.equal(b[0].tagName, 'BUTTON'); assert.equal(b[0].type, 'button');
  b[0].click(); assert.equal(tik, 1);
  assert.ok(!/server/.test(bul(k, 'ck-durum__metin').textContent), 'metin kod içermez (O12)');
});

test('durumKur satır/uyarı/bilgi: ck-uyari[--hata|--uyari], gövde içinde metin + kod + eylem; hata alert, öbürü status; rolsuz kipte rol yok', () => {
  const { belge } = sahteDom();
  const h = E.durumKur(belge, 'en', null, 'hata', 'Encoding stopped.', 'kodlama', null, { satir: true });
  assert.deepEqual(sinif(h), ['ck-uyari', 'ck-uyari--hata']);
  assert.equal(h.getAttribute('role'), 'alert');
  const g = h.children[0];
  assert.equal(g.className, 'ck-uyari__govde');
  assert.deepEqual(g.children.map((c) => c.className), ['ck-uyari__metin', 'ck-durum__kod']);
  assert.equal(g.children[1].textContent, 'Code: kodlama');
  const u = E.durumKur(belge, 'tr', null, 'uyari', 'Çok sık istek. Yeniden dene.', '429', { yazi: 'Yeniden dene', fn() {} });
  assert.deepEqual(sinif(u), ['ck-uyari', 'ck-uyari--uyari'], 'sınır/kota uyarı tonu');
  assert.equal(u.getAttribute('role'), 'status');
  assert.deepEqual(u.children[0].children.map((c) => c.className), ['ck-uyari__metin', 'ck-durum__kod', 'ck-uyari__eylem']);
  const bi = E.durumKur(belge, 'tr', null, 'bilgi', 'Dosya oluşturulmadı.', '', null, { satir: true, rolsuz: true });
  assert.deepEqual(sinif(bi), ['ck-uyari']);
  assert.equal(bi.hasAttribute('role'), false, 'kap canlı bölgeyse kutu ayrıca rol almaz (çift duyuru yok)');
  assert.equal(bul(bi, 'ck-durum__kod'), null, 'kodsuz durumda kod satırı yok');
  // aynı kap yeniden kullanılınca eski içerik temizlenir
  const kap = belge.createElement('div');
  E.durumKur(belge, 'tr', kap, 'hata', 'a', 'x', null);
  E.durumKur(belge, 'tr', kap, 'uyari', 'b', '', null);
  assert.equal(kap.textContent, 'b');
});

test('eylemsizMetin: yalnız sondaki ayrı "Yeniden dene." cümlesi düşer; cümle içindeki "yeniden dene" kalır; boş kalırsa metin aynen', () => {
  assert.equal(E.eylemsizMetin('Bir sorun oldu. Yeniden dene.'), 'Bir sorun oldu.');
  assert.equal(E.eylemsizMetin('Something went wrong. Try again.'), 'Something went wrong.');
  assert.equal(E.eylemsizMetin('Could not connect. Please try again.'), 'Could not connect.');
  assert.equal(E.eylemsizMetin('Bağlantını kontrol edip yeniden dene.'), 'Bağlantını kontrol edip yeniden dene.');
  assert.equal(E.eylemsizMetin('Yeniden dene.'), 'Yeniden dene.');
});

/* ---------- (2) I03 / I04 ---------- */
test('listeHata: 5xx hata tonu + kod; 429 uyarı tonu; genel metin "Projelerin yüklenemedi" ile tekrarlanmaz; ağ nedeni eklenir', () => {
  const s = E.listeHata({ _s: 500, error: 'server' }, 'tr');
  assert.deepEqual(s, { tur: 'hata', baslik: 'Projelerin yüklenemedi', metin: 'Liste şu an gelmedi; projelerin yerinde duruyor.', kod: 'server' }, 'kit §14: başlık + metin');
  const q = E.listeHata({ _s: 429, error: 'rate' }, 'tr');
  assert.equal(q.tur, 'uyari'); assert.equal(q.baslik, 'Projelerin yüklenemedi'); assert.ok(!q.metin.includes('Projelerin yüklenemedi'), 'başlık metinde tekrarlanmaz');
  const n = E.listeHata({ _s: 0 }, 'en');
  assert.equal(n.tur, 'hata'); assert.equal(n.baslik, 'Couldn’t load your projects'); assert.equal(n.metin, E.metin('en', 'ag')); assert.equal(n.kod, 'network');
  for (const dil of ['tr', 'en']) {
    assert.ok(!/[Yy]eniden dene|try again/i.test(E.M[dil].bayrak_hata), dil + ' bayrak_hata altında düğme var: metin "yeniden dene" demez');
  }
  for (const k of ['liste_hata', 'liste_hata_d', 'yeni_neden', 'olusturuluyor', 'siliniyor', 'aciliyor', 'bayrak_hata_b', 'yer_hata_n']) {
    assert.ok(E.M.tr[k] && E.M.en[k], k + ' TR/EN');
    assert.notEqual(E.M.tr[k], E.M.en[k], k + ' çevrildi');
  }
  assert.equal(E.metin('tr', 'yer_hata_n', { n: 2 }), '2 dosya eklenemedi; nedenleri Yüklenen dosyalar listesinde.');
});

test('I03 bayrak hatası: durumYaz bölge hatası (başlık + tek Yeniden dene + kod); I04 liste hatası durumYaz + "Yeni proje" pasif ve nedeni yazılı', () => {
  assert.match(ciplak, /hataEl=durumYaz\(null,'hata',T\('bayrak_hata'\),kod,\{yazi:T\('yeniden_dene'\),fn:function\(\)\{[\s\S]{0,200}\}\},\{baslik:T\('bayrak_hata_b'\)\}\);\s*hataEl\.className\+=' sheet ed-hata-kutu';/);
  const h = ciplak.slice(ciplak.indexOf('var lh=listeHata(j,DIL);'));
  assert.match(h, /^var lh=listeHata\(j,DIL\);\s*yeniKilit=true;yeniB\.setAttribute\('aria-disabled','true'\);yeniB\.setAttribute\('aria-describedby','ed-yeni-neden'\);/);
  assert.match(h, /var hs=durumYaz\(null,lh\.tur,lh\.metin,lh\.kod,\{yazi:T\('yeniden_dene'\),fn:function\(\)\{listeGoster\(true\)\}\},\{baslik:lh\.baslik,seviye:3\}\);/);
  assert.match(h, /bas\.appendChild\(el\('p','ince ed-yeni-neden',T\('yeni_neden'\),\{id:'ed-yeni-neden'\}\)\);/);
  assert.match(h, /if\(lh\.tur!=='hata'\)duyur\(lh\.baslik\+'\. '\+lh\.metin\);/, 'uyarı (status) metni duyurulur; hata kutusu alert kendisi okunur');
  // pasif "Yeni proje" tıklaması ve listeye bırakma nedeni söyler; yeni liste kilidi kaldırır
  assert.match(ciplak, /yeniKilit=false;\s*yeniB\.addEventListener\('click',function\(\)\{if\(yeniKilit\)\{duyur\(T\('yeni_neden'\)\);return\}yeniAc\(yeniB\)\}\);/); // UX adım 9 (E8): önce Yeni video penceresi
  assert.match(ciplak, /if\(yeniKilit\)\{a\.bildir\(T\('yeni_neden'\),'uyari'\);return\}/);
  assert.match(CSS, /\.ed-yeni-neden\{flex-basis:100%;max-inline-size:none;margin:0;text-align:end\}/);
});

/* ---------- (3) I35 / O5 ---------- */
test('gorunurMu: satırın tamamı üst bar ile alt sınır arasındaysa görünür; kısmen kesik, alt çubuğun arkasında, sıfır yükseklik ya da geçersiz → görünmez', () => {
  assert.equal(E.gorunurMu({ top: 100, bottom: 140 }, 800), true);
  assert.equal(E.gorunurMu({ top: -30, bottom: 10 }, 800), false, 'üstten kesik');
  assert.equal(E.gorunurMu({ top: 790, bottom: 830 }, 800), false, 'inceleme: alttan kesik (neden metni görünmüyor)');
  assert.equal(E.gorunurMu({ top: 30, bottom: 90 }, 800, 48), false, 'üst barın altında kalan');
  // inceleme ölçümü (390 px): alt çubuk üst kenarı 788
  assert.equal(E.gorunurMu({ top: 798, bottom: 864 }, 788, 48), false, 'tamamen alt çubuğun arkasında');
  assert.equal(E.gorunurMu({ top: 752, bottom: 818 }, 788, 48), false, 'kısmen alt çubuğun arkasında');
  assert.equal(E.gorunurMu({ top: 700, bottom: 766 }, 788, 48), true);
  assert.equal(E.gorunurMu({ top: -80, bottom: -40 }, 800), false);
  assert.equal(E.gorunurMu({ top: 820, bottom: 860 }, 800), false);
  assert.equal(E.gorunurMu({ top: 0, bottom: 0 }, 800), false, 'gizli öğe (0×0)');
  assert.equal(E.gorunurMu(null, 800), false);
  assert.equal(E.gorunurMu({ top: 10, bottom: 20 }, undefined), false);
});

test('gorunurSinir: üst = yapışkan üst bar alt kenarı; alt = ekranın dibine yapışık görünür çubukların (#ed-mb, .st-sekme, .ckb) en üstü', () => {
  const kutu = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) });
  const belge = (m) => ({ querySelector: (s) => m[s] || null });
  assert.deepEqual(E.ALT_CUBUK, ['#ed-mb', '.st-sekme', '.ckb']);
  // 390 px: üst bar 0–48, editör alt çubuğu 788–844 (ölçüm), kabuk sekmesi gizli (0×0)
  assert.deepEqual(E.gorunurSinir(belge({ '.st-ust': kutu(0, 48), '#ed-mb': kutu(788, 844), '.st-sekme': kutu(0, 0) }), 844), { ust: 48, alt: 788 });
  // çerez bandı alt çubuğun üstünde: en üstteki kazanır
  assert.deepEqual(E.gorunurSinir(belge({ '.st-ust': kutu(0, 48), '#ed-mb': kutu(788, 844), '.ckb': kutu(700, 788) }), 844), { ust: 48, alt: 788 }, 'dibe yapışık olmayan bant sayılmaz');
  assert.deepEqual(E.gorunurSinir(belge({ '.ckb': kutu(720, 844) }), 844), { ust: 0, alt: 720 });
  // 1280 px: alt çubuk yok, üst bar sayfayla kaymış (bottom ≤ 0)
  assert.deepEqual(E.gorunurSinir(belge({ '.st-ust': kutu(-100, -52) }), 900), { ust: 0, alt: 900 });
  assert.deepEqual(E.gorunurSinir(null, 900), { ust: 0, alt: 900 });
  // birlikte: ölçümdeki satır (798–864) alt çubuğun arkasında → görünmez → bant + satırı ortaya getirme yolu
  const g = E.gorunurSinir(belge({ '.st-ust': kutu(0, 48), '#ed-mb': kutu(788, 844) }), 844);
  assert.equal(E.gorunurMu({ top: 798, bottom: 864 }, g.alt, g.ust), false);
});

test('I35: hata satırda bir kez (r.hata), toplu özet yalnız hatalı satır görünmüyorsa banda; görünürse yalnız duyuru; odak başa kaydırmaz', () => {
  const ek = ciplak.slice(ciplak.indexOf('function dosyalarEkle('), ciplak.indexOf('function webmMi('));
  assert.match(ek, /function ilkYaz\(m,r\)\{hataSay\+\+;if\(!ilk\)ilk=m;if\(r\)hataliR\.push\(r\)\}/);
  assert.match(ek, /if\(m\)\{r\.hata\(m\);ilkYaz\(T\('yer_hata',\{ad:ad,neden:m\}\),r\);return\}/);
  assert.match(ek, /q\.r\.hata\(m\);ilkYaz\(T\('yer_hata',\{ad:q\.ad,neden:m\}\),q\.r\);/);
  assert.match(ek, /if\(ilk\)hataOzet\(hataSay>1\?T\('yer_hata_n',\{n:hataSay\}\):ilk,hataliR\);/);
  assert.equal((ek.match(/a\.bildir\([^)]*'hata'\)/g) || []).length, 0, 'dosyalarEkle doğrudan hata bandı yazmaz');
  assert.ok(!/T\('video_buyuk',\{ad:/.test(ek), 'boyut nedeni adı tekrarlamaz (ad satırda)');
  const oz = ciplak.slice(ciplak.indexOf('function hataOzet('), ciplak.indexOf('function dosyalarEkle('));
  assert.match(oz, /var g=gorunurSinir\(d,kok\.innerHeight\),gor=satirlar\.some\(/);
  assert.match(oz, /gorunurMu\(r\.li\.getBoundingClientRect\(\),g\.alt,g\.ust\)/);
  assert.match(oz, /if\(gor\)\{duyur\(m\);return\}/);
  assert.match(oz, /ilk\.li\.scrollIntoView\(\{block:'center'\}\)/, 'görünmeyen hata satırı ortaya getirilir (sayfa başına değil)');
  assert.match(oz, /ilkB\.focus\(\{preventScroll:true\}\)/, 'kabuk bant odağı sayfayı başa kaydırmasın diye odak kaydırmadan satıra');
  assert.ok(oz.indexOf('scrollIntoView') < oz.indexOf("a.bildir(m,'hata')"));
  assert.ok(oz.indexOf('preventScroll') < oz.indexOf("a.bildir(m,'hata')"));
  for (const dil of ['tr', 'en']) {
    const m = E.metin(dil, 'video_buyuk', { mb: '2,1 GB', max: '1 GB' });
    assert.ok(!/\{ad\}/.test(E.M[dil].video_buyuk) && !/\{/.test(m), dil + ' video_buyuk adsız');
  }
});

test('O5: yükleme satırında ad bir kez (durum "Yükleniyor…"; ad ilerleme etiketinde ekran okuyucu için kalır)', () => {
  assert.match(ciplak, /q\.r\.basladi=true;q\.r\.durum\(T\('yukleniyor'\)\);/);
  assert.ok(!/q\.r\.durum\(T\('yukleme',\{ad:/.test(ciplak));
  assert.match(ciplak, /el\('progress','ck-ilerleme ed6-yer-p',null,\{max:'1','aria-label':T\('yukleme',\{ad:ad\}\)\}\)/);
  assert.match(ciplak, /var r=\{iptal:false,bitti:false,basladi:false,li:li,b:b\};/);
});

/* ---------- (4) I53 / I54 ---------- */
test('dusukKalite: yalnız kodlama kaynaklı hatada bir basamak aşağı; 480p ve öbür kodlarda yok', () => {
  assert.equal(P.dusukKalite('1080', 'kodlama'), '720');
  assert.equal(P.dusukKalite('720', 'kodlama'), '480');
  assert.equal(P.dusukKalite('480', 'kodlama'), '');
  assert.equal(P.dusukKalite('1080', 'export_error'), '720');
  assert.equal(P.dusukKalite('1080', 'denetim'), '720');
  assert.deepEqual(P.DUSUK_KOD, ['kodlama', 'denetim', 'export_error']);
  for (const k of ['kayit', 'ag', 'arkaplan', 'varlik_yok', 'destek', 'iptal', '']) assert.equal(P.dusukKalite('1080', k), '', k);
});

test('sonucGovde: başlığı tekrarlamaz; genel hata → alt kaliteli ya da genel açıklama; özel neden eylemsiz; iptal → ne olduğu + ayarlar korundu', () => {
  for (const dil of ['tr', 'en']) {
    const genel = D.metin(dil, 'genel');
    const h = P.sonucGovde('hata', genel, dil, genel, '720');
    assert.equal(h, P.metin(dil, 'hata_dusuk', { k: '720' }));
    assert.ok(!h.includes(P.metin(dil, 'hata_b')), dil + ' hata başlığı gövdede yok');
    assert.equal(P.sonucGovde('hata', genel, dil, genel, ''), P.metin(dil, 'hata_d'));
    const dus = P.sonucGovde('hata', genel, dil, genel, '', '480');
    assert.equal(dus, P.metin(dil, 'hata_d_k', { k: '480' }), dil + ' kalite düşürüldüyse "ayarların korundu" denmez');
    assert.ok(dus.includes('480p'));
    assert.equal(P.sonucGovde('hata', genel, dil, genel, '480', '720'), P.metin(dil, 'hata_dusuk', { k: '480' }), 'alt kalite varsa onu önerir');
    const ozel = D.metin(dil, 'arkaplan');
    assert.equal(P.sonucGovde('hata', ozel, dil, genel, ''), ozel, 'özel neden aynen (cümle içi "yeniden dene" kalır)');
    assert.equal(P.sonucGovde('hata', D.metin(dil, 'klip_hata', { n: 2 }), dil, genel, ''), E.eylemsizMetin(D.metin(dil, 'klip_hata', { n: 2 })));
    const ip = P.sonucGovde('bilgi', D.metin(dil, 'iptal_edildi'), dil, genel, '');
    assert.equal(ip, P.metin(dil, 'iptal_d'));
    assert.notEqual(ip.replace(/\.$/, ''), P.metin(dil, 'iptal_b'), 'iptal gövdesi başlığı tekrarlamaz');
    assert.equal(P.sonucGovde('ok', 'a.mp4 hazır', dil, genel, ''), 'a.mp4 hazır');
  }
  assert.equal(P.metin('tr', 'yeniden_k', { k: '720' }), '720p ile yeniden dene');
  assert.equal(P.metin('en', 'yeniden_k', { k: '720' }), 'Try again at 720p');
  assert.ok(!('yeniden_baslat' in P.M.tr) && !('yeniden_baslat' in P.M.en), 'tek eylem sözlüğü: "Yeniden başlat" kalktı');
});

function pencereKur(ek) {
  const { belge, yeni } = sahteDom();
  const dlg = yeni('dialog', 'dlg-ed-disa');
  const id = (t, i, ust) => { const x = yeni(t, i); (ust || dlg).appendChild(x); return x; };
  id('h2', 'ed-dp-b');
  const ayar = id('div', 'ed-dp-ayar');
  const oranG = id('div', 'ed-dp-oran', ayar), kaliteG = id('div', 'ed-dp-kalite', ayar);
  for (const v of P.ORAN) { const b = yeni('button'); b.setAttribute('role', 'radio'); b.setAttribute('data-deger', v); oranG.appendChild(b); }
  for (const v of P.KALITE) { const b = yeni('button'); b.setAttribute('role', 'radio'); b.setAttribute('data-deger', v); kaliteG.appendChild(b); }
  id('ul', 'ed-dp-liste', ayar);
  const il = id('div', 'ed-dp-ilerleme');
  for (const i of ['ed-dp-yuzde', 'ed-dp-cubuk', 'ed-dp-asama', 'ed-dp-kalan']) id('p', i, il);
  const onay = id('div', 'ed-dp-onay'); id('button', 'ed-dp-devam', onay); id('button', 'ed-dp-iptal-onay', onay);
  const sonuc = id('div', 'ed-dp-sonuc'); id('h3', 'ed-dp-sonuc-b', sonuc); id('div', 'ed-dp-mesaj', sonuc);
  id('p', 'ed-dp-not'); id('div', 'ed-dp-kap'); id('p', 'ed-dp-canli');
  const alt = id('div', 'ed-dp-alt');
  for (const i of ['ed-dp-kapat', 'ed-dp-sonuca', 'ed-dp-ayarla', 'ed-dp-iptal', 'ed-dp-baslat']) id('button', i, alt);
  const panel = yeni('section', 'ed-disa-panel');
  const cagri = { baslat: [] };
  const inst = P.kur(Object.assign({
    belge, kok: { smcEditorDisa: D, setTimeout: (f) => f(), clearTimeout() {} }, dil: 'tr', C, tetik: yeni('button', 'ed-disa'),
    dlgAc: (d) => d.showModal(), baslat: (o) => { cagri.baslat.push(o); return true; }, iptal() {},
    proje: () => ({ json: { surum: 1, oran: '9:16', klipler: [{ kaynak: 'varlik:1', tur: 'video', bas: 0, bit: 10, sure: 60 }] } }),
    panel: () => panel,
    durumYaz: (kap, tur, m, kod, eylem, e2) => E.durumKur(belge, 'tr', kap, tur, m, kod, eylem, e2)
  }, ek || {}));
  return { inst, belge, cagri, $: (i) => belge.getElementById(i) };
}
const isaretli = ($) => $('ed-dp-kalite').children.find((b) => b.getAttribute('aria-checked') === 'true').getAttribute('data-deger');

test('I53 pencere: kodlama hatası → birincil "720p ile yeniden dene" (sonda, odakta); tek tık kaliteyi 720 yapıp aynı yoldan başlatır', () => {
  const { inst, belge, cagri, $ } = pencereKur();
  inst.ac(); $('ed-dp-baslat').click();
  assert.equal(cagri.baslat[0].kisa, 1080);
  inst.bitti('hata', D.metin('tr', 'genel'), 'kodlama');
  const bs = $('ed-dp-baslat'), ay = $('ed-dp-ayarla'), alt = $('ed-dp-alt');
  assert.equal(inst.durum(), 'hata');
  assert.equal(bs.textContent, '720p ile yeniden dene');
  assert.ok(bs.hasAttribute('data-ck-birincil') && bs.classList.contains('btn-ana'));
  assert.equal(ay.hasAttribute('data-ck-birincil'), false);
  assert.deepEqual(alt.children.filter((b) => !b.hidden).map((b) => b.id), ['ed-dp-kapat', 'ed-dp-ayarla', 'ed-dp-baslat'], 'Kapat · Ayarları değiştir · birincil');
  assert.equal(belge.activeElement, bs, 'odak tek tıklık kurtarmada');
  // gövde: başlığı tekrarlamaz, editörün durum görünümünde (ck-uyari--hata), kod yalnız ck-durum__kod'da, kutu rolsüz (mesaj zaten status)
  const kutu = $('ed-dp-mesaj').children[0];
  assert.deepEqual(sinif(kutu), ['ck-uyari', 'ck-uyari--hata']);
  assert.equal(kutu.hasAttribute('role'), false);
  assert.equal(bul(kutu, 'ck-uyari__metin').textContent, P.metin('tr', 'hata_dusuk', { k: '720' }));
  assert.equal(bul(kutu, 'ck-durum__kod').textContent, 'Kod: kodlama');
  assert.equal($('ed-dp-mesaj').children.length, 1, 'tek kutu');
  bs.click();
  assert.equal(inst.durum(), 'aktariliyor');
  assert.equal(cagri.baslat[1].kisa, 720, 'tek tık 720p');
  assert.equal(isaretli($), '720', 'kalite segmenti 720p gösterir');
  inst.bitti('hata', D.metin('tr', 'genel'), 'kodlama');
  assert.equal(bs.textContent, '480p ile yeniden dene', 'bir basamak daha');
  assert.equal($('ed-dp-mesaj').children.length, 1, 'ikinci hatada eski kutu kalmaz');
  bs.click(); inst.bitti('hata', D.metin('tr', 'genel'), 'kodlama');
  assert.equal(bs.textContent, 'Yeniden dene', 'en düşük kalitede aynı ayarla');
  assert.equal(bul($('ed-dp-mesaj').children[0], 'ck-uyari__metin').textContent, P.metin('tr', 'hata_d_k', { k: '480' }), 'inceleme: kalite düşürüldü, "ayarların korundu" denmez');
  assert.equal(P.metin('tr', 'hata_d_k', { k: '480' }), 'Kalite 480p\'ye düşürülmüştü; yeniden deneyebilir ya da ayarları değiştirebilirsin.');
});

test('I53 inceleme: başlatma olmazsa (sınır/destek metni) kalite düşmez, düğme "720p ile yeniden dene" kalır; sonraki tık yine 720 dener', () => {
  let ret = true;
  const cagri2 = [];
  const { inst, $ } = pencereKur({ baslat: (o) => { cagri2.push(o); return ret; } });
  inst.ac(); $('ed-dp-baslat').click();
  inst.bitti('hata', D.metin('tr', 'genel'), 'kodlama');
  ret = 'Bu cihaz dışa aktarmayı desteklemiyor.';
  $('ed-dp-baslat').click();
  assert.equal(cagri2[1].kisa, 720, '720 denendi');
  assert.equal(inst.durum(), 'hata');
  assert.equal(isaretli($), '1080', 'başlamadı: kalite segmenti değişmedi');
  assert.equal($('ed-dp-baslat').textContent, '720p ile yeniden dene');
  ret = true;
  $('ed-dp-baslat').click();
  assert.equal(cagri2[2].kisa, 720, '480\'e atlamaz');
  assert.equal(isaretli($), '720');
  assert.equal(inst.durum(), 'aktariliyor');
});

test('I53 inceleme: "kayit" (ses bağlamı / kayıt reddi) hatasında kalite önerilmez', () => {
  const { inst, cagri, $ } = pencereKur();
  inst.ac(); $('ed-dp-baslat').click();
  inst.bitti('hata', D.metin('tr', 'genel'), 'kayit');
  assert.equal($('ed-dp-baslat').textContent, 'Yeniden dene');
  assert.equal(bul($('ed-dp-mesaj').children[0], 'ck-uyari__metin').textContent, P.metin('tr', 'hata_d'));
  $('ed-dp-baslat').click();
  assert.equal(cagri.baslat[1].kisa, 1080);
});

test('I53 pencere: kalite kaynaklı olmayan hata → "Yeniden dene" aynı kaliteyle; özel neden aynen gövdede', () => {
  const { inst, cagri, $ } = pencereKur();
  inst.ac(); $('ed-dp-baslat').click();
  inst.bitti('hata', D.metin('tr', 'arkaplan'), 'arkaplan');
  assert.equal($('ed-dp-baslat').textContent, 'Yeniden dene');
  assert.equal(bul($('ed-dp-mesaj').children[0], 'ck-uyari__metin').textContent, D.metin('tr', 'arkaplan'));
  $('ed-dp-baslat').click();
  assert.equal(cagri.baslat[1].kisa, 1080);
});

test('I54 pencere: iptal → aynı sözlük ("Yeniden dene") ve aynı sıra; gövde ne olduğunu söyler (başlık tekrarı yok), bilgi tonu, kod yok', () => {
  const { inst, belge, $ } = pencereKur();
  inst.ac(); $('ed-dp-baslat').click();
  inst.bitti('bilgi', D.metin('tr', 'iptal_edildi'));
  assert.equal(inst.durum(), 'iptal');
  assert.equal($('ed-dp-sonuc-b').textContent, 'Dışa aktarma iptal edildi');
  const kutu = $('ed-dp-mesaj').children[0];
  assert.deepEqual(sinif(kutu), ['ck-uyari']);
  assert.equal(kutu.textContent, P.metin('tr', 'iptal_d'));
  assert.equal(bul(kutu, 'ck-durum__kod'), null);
  const bs = $('ed-dp-baslat');
  assert.equal(bs.textContent, 'Yeniden dene');
  assert.ok(bs.hasAttribute('data-ck-birincil'));
  assert.deepEqual($('ed-dp-alt').children.filter((b) => !b.hidden).map((b) => b.id), ['ed-dp-kapat', 'ed-dp-ayarla', 'ed-dp-baslat']);
  assert.equal(belge.activeElement, bs);
});

test('I53/I54 editor.js: pencere sonucu gösterirken hata/iptal bandı yazılmaz; "Klip hazırlanıyor" katmanı dışa aktarma bitince kalkar; durumYaz pencereye verilir', () => {
  const db = ciplak.slice(ciplak.indexOf('function disaBitir('), ciplak.indexOf('function disaBaslat('));
  assert.match(db, /if\(ayni&&U\.tNot&&!U\.tNot\.dataset\.hata\)\{U\.tNot\.hidden=true;if\(P&&!P\.oynuyorMu\(\)\)P\.git\(P\.t\(\)\)\}/, 'inceleme: katman gizlenir, oynatıcı gerçek bekleme durumunu yeniden yazar');
  assert.match(db, /dpGos=tur!=='ok'&&\(dpS==='aktariliyor'\|\|dpS==='onay'\);\s*disaDurum\(\);if\(!dpGos\)a\.bildir\(m,tur\);\s*if\(DP\)DP\.bitti\(tur,m,kod\);/);
  assert.ok(db.indexOf('dpGos') < db.indexOf('DP.bitti('), 'durum pencere geçişinden önce okunur');
  assert.match(ciplak, /kur\(\{belge:d,kok:kok,dil:DIL,C:C,tetik:disaB,dlgAc:a\.dlgAc,ornek:!!ORNEK,bildir:a\.bildir,durumYaz:durumYaz,/);
  for (const H of Object.values(SAYFA)) assert.match(H, /<h3 class="ed-dp-sonuc-b" id="ed-dp-sonuc-b"><\/h3><div class="ed-dp-mesaj" id="ed-dp-mesaj" role="status"><\/div>/);
  assert.ok(!/\.ed-dp-mesaj\{[^}]*background/.test(PCSS) && !/data-tur="hata"\] \.ed-dp-mesaj/.test(PCSS), 'eski kırmızı mesaj zemini kalktı (renk kitte)');
  assert.match(PEN, /else if \(durum === 'hata'\) h = U\.baslat;/);
});

/* ---------- (5) O4 ---------- */
test('surenKur: düğmede süren fiil + kabuk mesgul; bitince simgeli eski içerik geri gelir; yeni/sil/aç/Kütüphane bu yoldan', () => {
  const { belge } = sahteDom();
  const b = belge.createElement('button'), ik = belge.createElement('svg'), t = belge.createElement('span');
  t.textContent = 'Aç'; b.appendChild(ik); b.appendChild(t);
  const log = [];
  const a = { mesgul: (x, m) => { log.push(['mesgul', m]); x.setAttribute('aria-busy', 'true'); return () => { log.push(['bitir']); x.removeAttribute('aria-busy'); }; } };
  const bitir = E.surenKur ? E.surenKur(a, b, 'Açılıyor…') : null;
  assert.ok(bitir, 'surenKur dışa açık');
  assert.equal(b.textContent, 'Açılıyor…');
  assert.equal(b.getAttribute('aria-busy'), 'true');
  bitir();
  assert.equal(b.hasAttribute('aria-busy'), false);
  assert.deepEqual(b.children, [ik, t], 'simge + metin geri');
  assert.deepEqual(log, [['mesgul', 'Açılıyor…'], ['bitir']]);
  assert.match(ciplak, /var bitir=surenKur\(a,b,T\('olusturuluyor'\)\);/);
  assert.match(ciplak, /var bitir=surenKur\(a,silEvet,T\('siliniyor'\)\);/);
  assert.match(ciplak, /var bitir=b\?surenKur\(a,b,T\('aciliyor'\)\):function\(\)\{\},no=\+\+acSira;/);
  assert.match(ciplak, /var bitir=surenKur\(a,kayB,T\('kutuphane_suruyor'\)\);/);
  // Kaydet: genişliği E1'de sabit; süren fiil yanındaki sabit ölçülü durum alanında (tek canlı bölge: kabuk duyurusu boş), iş bitince gerçek durum geri
  // E10: otomatik / sessiz kayıtta Kaydet düğmesi meşgul olmaz (elle kayıt eskisi gibi)
  assert.match(ciplak, /var bitir=sessiz\?function\(\)\{\}:a\.mesgul\(b,''\);\s*if\(U\.kayitDurum\)U\.kayitDurum\.textContent=T\('kaydediliyor'\);/);
  assert.ok(!/a\.mesgul\(b,T\('kaydediliyor'\)\)/.test(ciplak), 'inceleme: "Kaydediliyor…" iki kez okunmaz');
  assert.match(ciplak, /function isle\(j,y\)\{\s*bitir\(\);\s*if\(y\.durum!=='ok'\)kirliKur\(\);/);
  assert.ok(!/a\.mesgul\([^)]*T\('yukleniyor'\)\)/.test(ciplak), 'eylem düğmesi genel "Yükleniyor…" demez');
});

test('surenKur inceleme: süren fiil düğmeyi genişletiyorsa görünür etiket yerinde kalır (satır kaymaz); duyuru + aria-busy yine gelir', () => {
  const { belge } = sahteDom();
  const b = belge.createElement('button'), t = belge.createElement('span');
  t.textContent = 'Aç'; b.appendChild(t);
  b.getBoundingClientRect = () => ({ width: b.textContent === 'Aç' ? 44 : 99 });
  const duyuru = [];
  const a = { mesgul: (x, m) => { duyuru.push(m); x.setAttribute('aria-busy', 'true'); return () => x.removeAttribute('aria-busy'); } };
  const bitir = E.surenKur(a, b, 'Açılıyor…');
  assert.equal(b.textContent, 'Aç', 'genişlik 44 → 99 olurdu: etiket kalır');
  assert.deepEqual(b.children, [t]);
  assert.equal(b.getAttribute('aria-busy'), 'true');
  assert.deepEqual(duyuru, ['Açılıyor…'], 'süren fiil kabuk duyurusundan okunur');
  bitir();
  assert.equal(b.hasAttribute('aria-busy'), false);
  assert.deepEqual(b.children, [t]);
  // sığıyorsa (aynı genişlik) süren fiil yazılır
  const s2 = belge.createElement('button'), t2 = belge.createElement('span'); t2.textContent = 'Evet, sil'; s2.appendChild(t2);
  s2.getBoundingClientRect = () => ({ width: 120 });
  const b2 = E.surenKur(a, s2, 'Siliniyor…');
  assert.equal(s2.textContent, 'Siliniyor…');
  b2(); assert.equal(s2.textContent, 'Evet, sil');
});

test('CSS + sürüm: yeni kurallar editor.css sonunda "UX adım 2 (E2)" başlığı altında; ?v başlıkları', () => {
  const i = CSS.indexOf('/* ---------------- UX adım 2 (E2) ---------------- */');
  assert.ok(i > CSS.indexOf('/* ---------------- UX adım 1 (E1) ---------------- */'), 'E1 bölümünden sonra');
  assert.ok(CSS.slice(i).includes('.ed-yeni-neden{'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(CSS.slice(i)), 'renk sabiti yok');
  assert.ok(CSS.startsWith('/* editor.css?v=f31 '));
  assert.ok(ED.startsWith('/* editor.js?v=f48 '));
  assert.ok(PEN.startsWith('/* editor-disa-pencere.js?v=f13 '));
  assert.ok(PCSS.startsWith('/* editor-disa-pencere.css?v=f6 '));
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)/.test(yorumsuz(ED.slice(ED.indexOf('function eylemsizMetin('), ED.indexOf('function kayitYorum(')))), 'HTML dizesi / satır içi stil yok');
});
