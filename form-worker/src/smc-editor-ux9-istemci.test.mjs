// node --test src/smc-editor-ux9-istemci.test.mjs — Editör UX adım 9 (YOL E9 + E8; I10–I12, I20; O13, O15, O6): assets/editor-liste.js.
// (A) saf işlevler: göreli tarih ("dün 14:05"), süre, arama (Türkçe, aksansız), sıralama (son düzenlenen · ad), tepe kart, 8 eşiği,
//     tarih adı ("Video · 22 Ara"), dosya adından proje adı, "(kopya)" adı, son oran;
// (B) O13 satırı: küçük resim (kapak_varlik → küçük resim ucu; yoksa oran şekilli yer tutucu), ad, nötr oran rozeti, süre, tarih; satırın
//     tamamı Aç (genişletilmiş hedef, iç içe etkileşimli öğe yok); ⋯ menüsü Yeniden adlandır · Kopyala · Sil; saklama satırı (O15);
// (C) 8 üstünde arama + sıralama, arama boş sonucu, tepe kart "Kaldığın yerden devam et" (≥2 proje, tek birincil);
// (D) menü eylemleri: yeniden adlandır (GET + PUT json/surum/created_at), kopyala (GET + POST "X (kopya)"), sil (mevcut onaylı pencere);
// (E) E8 Yeni video penceresi: oran ck-seg + ad; yalnız Oluştur proje açar ('close' olayına bağlı değil); ad boşsa tarih adı + adOto;
//     editor.js ?yeni=1 / Yeni proje pencereyi açar (POST yok), Oluştur seçimle POST eder; ilk eklenen dosya adı (adOtoUygula);
// (F) sunucu sözleşmesi (liste alanları D1'de, JSON worker'da ayrıştırılmaz), CSS bölümü, ?v, kaynak (innerHTML/stil yok).
// Ağ yok: sahte DOM + vm; gerçek istek, AI üretimi, kredi yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const req = createRequire(import.meta.url);
const A = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');
const L = req(A + 'assets/editor-liste.js');
const C = req(A + 'assets/editor-cizelge.js');
const O = req(A + 'assets/editor-oynat.js');
const LS_SRC = oku('assets/editor-liste.js');
const ED_SRC = oku('assets/editor.js');
const CSS = oku('assets/editor.css');
const SUNUCU = readFileSync(new URL('./editor.js', import.meta.url), 'utf8');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
const islev = (src, ad) => {
  const i = src.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad + ' bulunamadı');
  let n = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') n++;
    else if (src[k] === '}' && --n === 0) return src.slice(i, k + 1);
  }
  throw new Error(ad + ' kapanmadı');
};

/* ---------- sahte DOM (seçici: etiket, .sınıf, [öz], [öz="değer"], alt öğe boşlukla) ---------- */
let BELGE = null;
class Dugum {
  constructor(tag) { this.tagName = String(tag || 'div').toUpperCase(); this.children = []; this.parentNode = null; this.attr = {}; this.dinle = {}; this.hidden = false; this._text = ''; this.className = ''; this.value = ''; this.tabIndex = 0; this.open = false; }
  get childNodes() { return this.children; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  get id() { return this.attr.id || ''; }
  set id(v) { this.attr.id = String(v); }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return !!BELGE && n === BELGE.body; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._text = String(v); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; }
  get classList() {
    const o = this, l = () => o.className.split(/\s+/).filter(Boolean);
    return { add: (...k) => { o.className = [...new Set([...l(), ...k])].join(' '); }, remove: (...k) => { o.className = l().filter((x) => !k.includes(x)).join(' '); },
      toggle: (k, z) => { const v = z === undefined ? !l().includes(k) : !!z; if (v) o.classList.add(k); else o.classList.remove(k); return v; }, contains: (k) => l().includes(k) };
  }
  setAttribute(k, v) { this.attr[k] = String(v); if (k === 'class') this.className = String(v); }
  getAttribute(k) { if (k === 'class') return this.className; return Object.prototype.hasOwnProperty.call(this.attr, k) ? this.attr[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attr, k); }
  removeAttribute(k) { delete this.attr[k]; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.splice(this.children.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  removeEventListener(t, f) { this.dinle[t] = (this.dinle[t] || []).filter((g) => g !== f); }
  olay(t, ek = {}) { const ev = { type: t, target: this, detail: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...ek };
    for (let n = this; n; n = n.parentNode) (n.dinle[t] || []).slice().forEach((f) => f(ev)); return ev; }
  click() { return this.olay('click'); }
  focus() { if (BELGE) BELGE.activeElement = this; }
  select() {}
  showModal() { this.open = true; }
  close() { this.open = false; }
  getBoundingClientRect() { return { width: 0, height: 0, top: 0, bottom: 0 }; }
  getClientRects() { return []; }
  closest(s) { for (let n = this; n; n = n.parentNode) if (n.esles && n.esles(s)) return n; return null; }
  esles(sec) { return sec.split(',').some((x) => eslesZincir(this, x.trim().split(/\s+/))); }
  hepsi() { return this.children.flatMap((c) => [c, ...(c.hepsi ? c.hepsi() : [])]); }
  querySelectorAll(s) { return this.hepsi().filter((x) => x.esles && x.esles(s)); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
function tekEsles(n, s) {
  const m = s.match(/^([a-z0-9]*)((?:\.[\w-]+|\[[\w-]+(?:="[^"]*")?\])*)$/i);
  if (!m) throw new Error('seçici: ' + s);
  if (m[1] && n.tagName !== m[1].toUpperCase()) return false;
  for (const p of m[2].match(/\.[\w-]+|\[[^\]]+\]/g) || []) {
    if (p[0] === '.') { if (!n.classList.contains(p.slice(1))) return false; continue; }
    const a = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(p);
    if (!n.hasAttribute(a[1]) && !(a[1] === 'id' && n.id)) return false;
    if (a[2] !== undefined && n.getAttribute(a[1]) !== a[2]) return false;
  }
  return true;
}
function eslesZincir(n, parca) {
  if (!tekEsles(n, parca[parca.length - 1])) return false;
  let i = parca.length - 2;
  for (let p = n.parentNode; p && i >= 0; p = p.parentNode) if (p.esles && tekEsles(p, parca[i])) i--;
  return i < 0;
}
function belgeKur() {
  const body = new Dugum('body');
  const d = { body, activeElement: null, documentElement: new Dugum('html'),
    createElement: (t) => new Dugum(t), createElementNS: (_, t) => new Dugum(t), createTextNode: (t) => ({ textContent: String(t) }),
    getElementById: (id) => [body, ...body.hepsi()].find((x) => x.id === id) || null,
    querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s), addEventListener() {}, removeEventListener() {} };
  BELGE = d;
  return d;
}
const yap = (d, tag, oz = {}, ...cocuk) => { const x = d.createElement(tag); for (const [k, v] of Object.entries(oz)) x.setAttribute(k, v); cocuk.forEach((c) => x.appendChild(c)); return x; };
/* editor.html'deki iki pencerenin işlevsel iskeleti (kimlikler aynı; metin denetimi aşağıda HTML'den) */
function pencereler(d) {
  const seg = yap(d, 'div', { id: 'ed-yeni-oran', role: 'radiogroup', class: 'ck-seg ck-seg--tam ed-pl-oran-seg' },
    ...['9:16', '4:5', '1:1', '16:9'].map((o, i) => yap(d, 'button', { type: 'button', role: 'radio', 'data-deger': o, 'aria-checked': i ? 'false' : 'true' })));
  const yAd = yap(d, 'input', { id: 'ed-yeni-ad', type: 'text', maxlength: '80' });
  const yForm = yap(d, 'form', { id: 'ed-yeni-form' }, seg, yAd, yap(d, 'button', { type: 'button', 'data-kapat': '' }), yap(d, 'button', { id: 'ed-yeni-olustur', type: 'submit' }));
  const yDlg = yap(d, 'dialog', { id: 'dlg-ed-yeni' }, yForm);
  const aGir = yap(d, 'input', { id: 'ed-ad-yeni', type: 'text' }), aHata = yap(d, 'p', { id: 'ed-ad-yeni-hata', class: 'alan-hata' }), aUy = yap(d, 'div', { id: 'ed-ad-uyari' });
  aUy.hidden = true;
  const aKay = yap(d, 'button', { id: 'ed-ad-kaydet', type: 'submit' });
  const aForm = yap(d, 'form', { id: 'ed-ad-form' }, aGir, aHata, aUy, aKay);
  const aDlg = yap(d, 'dialog', { id: 'dlg-ed-ad' }, aForm);
  d.body.appendChild(yDlg); d.body.appendChild(aDlg);
  return { yDlg, yForm, yAd, seg, aDlg, aForm, aGir, aHata, aUy, aKay };
}
/* window bağlamında modül (vm): zamanlayıcı anında, IntersectionObserver yok (ilk 12 satırın küçük resmi), localStorage sahte */
function modul(win) { vm.runInNewContext(LS_SRC, { window: win }); return win.smcEditorListe; }
const SIMDI = new Date(2026, 11, 22, 18, 30);
const sqlT = (t) => t.toISOString().slice(0, 19).replace('T', ' ');
const saatOnce = (h) => sqlT(new Date(SIMDI.getTime() - h * 3600e3));
function projeler(n) {
  const ad = ['Kış menüsü tanıtımı', 'Spor salonu açılış reeli', 'B2B demo daveti', 'Yeni şube duyurusu', 'Müşteri yorumu', 'Ürün kutu açılışı', 'Ekip tanıtımı', 'Haftalık ipucu 12', 'Haftalık ipucu 2', 'Etkinlik özeti', 'Barista eğitimi', 'Yılbaşı indirimi'];
  return ad.slice(0, n).map((a, i) => ({ id: 101 + i, ad: a, surum: 2, updated_at: saatOnce([1, 26, 50, 80, 100, 130, 160, 200, 300, 400, 500, 900][i]),
    oran: ['9:16', '1:1', '16:9', '4:5'][i % 4], kapak_varlik: i % 4 === 3 ? null : 10 + i, sure: i % 5 === 4 ? null : 12.4 + i }));
}
function listeKur({ n = 3, dil = 'tr', ornek = false, yanit = {}, depo } = {}) {
  const d = belgeKur(), p = pencereler(d), olay = [], istek = [], kucuk = [];
  const win = { document: d, setTimeout: (f) => { f(); return 1; }, clearTimeout() {}, localStorage: depo, smcBirincil: () => olay.push('birincil') };
  const LSm = modul(win);
  const S = { liste: projeler(n) };
  const kok = new Dugum('section'), bas = new Dugum('div'), durum = new Dugum('p'), ul = new Dugum('ul'), yeniB = new Dugum('button');
  bas.appendChild(yeniB); kok.appendChild(bas); kok.appendChild(durum); kok.appendChild(ul); d.body.appendChild(kok);
  let cizSay = 0;
  const kap = { bol: kok, bas, ul, durum, yeniB };
  const inst = LSm.kur({ belge: d, dil, ornek, simdi: () => SIMDI,
    istek: (y, m, g) => { istek.push([y, m, g]); const f = yanit[m + ' ' + y]; return Promise.resolve(typeof f === 'function' ? f(g) : (f || { _s: 500, error: 'server' })); },
    dlgAc: (x, t) => { olay.push(['dlgAc', x.id, t]); x.showModal(); }, bosMu: () => false, bildir: (m, t) => olay.push(['bildir', m, t]), duyur: (m) => olay.push(['duyur', m]),
    durumYaz: (k, tur, m, kod) => { k.textContent = m + ' Kod: ' + kod; k.setAttribute('data-tur', tur); return k; }, surenKur: (b, m) => { olay.push(['suren', m]); return () => olay.push(['bitir', m]); },
    hataBildir: (j) => olay.push(['hataBildir', j._s]), hataMetin: (j) => 'hata ' + j._s, hataKod: (j) => j.error || String(j._s),
    kucukUrl: (id) => { kucuk.push(id); return id === 12 ? Promise.reject(new Error('404')) : Promise.resolve('blob:k' + id); }, kucukBirak: (ids) => olay.push(['birak', ids]),
    liste: () => S.liste, listeYaz: (l) => { S.liste = l; cizSay++; inst.ciz(kap); }, ac: (pr, b) => olay.push(['ac', pr.id, b]), sil: (pr, b) => olay.push(['sil', pr.id, b]) });
  inst.ciz(kap);
  return { d, p, win, inst, S, kap, kok, ul, durum, olay, istek, kucuk, cizSay: () => cizSay };
}
const tik = () => new Promise((r) => setImmediate(r));
const duz = (x) => JSON.parse(JSON.stringify(x)); // vm alanından gelen nesneler (başka realm)
const satirlar = (r) => r.ul.children.filter((x) => x.classList.contains('ed-pl-satir'));

/* ================= (A) saf işlevler ================= */
test('A1 göreli tarih: az önce · bugün 14:05 · dün 14:05 · hafta içi gün adı · aynı yıl "18 Ara" · eski yıl yıllı (TR + EN)', () => {
  const s = new Date(2026, 11, 22, 18, 30);
  assert.equal(L.goreli(new Date(2026, 11, 22, 18, 29, 40), s, 'tr'), 'az önce');
  assert.equal(L.goreli(new Date(2026, 11, 22, 14, 5), s, 'tr'), 'bugün 14:05');
  assert.equal(L.goreli(new Date(2026, 11, 21, 14, 5), s, 'tr'), 'dün 14:05');
  assert.equal(L.goreli(new Date(2026, 11, 21, 23, 59), new Date(2026, 11, 22, 0, 10), 'tr'), 'dün 23:59', 'gece yarısı sınırı takvim gününe göre');
  assert.equal(L.goreli(new Date(2026, 11, 18, 9, 0), s, 'tr'), 'Cuma 09:00');
  assert.equal(L.goreli(new Date(2026, 11, 1, 9, 0), s, 'tr'), '1 Ara');
  assert.equal(L.goreli(new Date(2025, 10, 3, 9, 0), s, 'tr'), '3 Kas 2025');
  assert.equal(L.goreli(new Date(2026, 11, 22, 14, 5), s, 'en'), 'today 14:05');
  assert.equal(L.goreli(new Date(2026, 11, 21, 14, 5), s, 'en'), 'yesterday 14:05');
  assert.equal(L.goreli(new Date(2026, 11, 18, 9, 0), s, 'en'), 'Friday 09:00');
  assert.equal(L.goreli(new Date(2026, 11, 1, 9, 0), s, 'en'), '1 Dec');
  assert.equal(L.goreli(new Date(2026, 11, 22, 19, 0), s, 'tr'), 'bugün 19:00', 'saat kayması (gelecek) bugün');
  assert.equal(L.goreli(null, s, 'tr'), '');
  assert.equal(L.tarihCoz('2026-12-22 11:05:00').toISOString(), '2026-12-22T11:05:00.000Z', 'sunucu UTC');
  assert.equal(L.tarihCoz('bozuk'), null);
});

test('A2 süre: 0:12 · 1:02 · 1:02:03; null/0/negatif boş; 1 sn altı 0:01', () => {
  assert.deepEqual([12.4, 62, 3723, 0.3, 0, -1, null, NaN, '12'].map(L.sureYaz), ['0:12', '1:02', '1:02:03', '0:01', '', '', '', '', '']);
});

test('A3 arama: Türkçe büyük/küçük ve aksan duyarsız, ada göre; sıralama son düzenlenen (eşitse yeni id) · ad (doğal sayı); 8 eşiği', () => {
  assert.equal(L.aramaNorm('  İSTANBUL  Şube '), 'istanbul sube');
  assert.equal(L.aramaNorm('ıĞÜÖÇ'), 'iguoc');
  const l = projeler(12);
  assert.deepEqual(L.suz(l, 'TANITIM', 'tr').map((x) => x.id), [101, 107]);
  assert.deepEqual(L.suz(l, 'musteri', 'tr').map((x) => x.id), [105]);
  assert.deepEqual(L.suz(l, '', 'tr').length, 12);
  assert.deepEqual(L.suz([{ id: 1, ad: '' }], 'adsız', 'tr').map((x) => x.id), [1], 'adsız proje görünen adıyla aranır');
  const kar = [...l].reverse();
  assert.deepEqual(L.sirala(kar, 'son', 'tr').map((x) => x.id), l.map((x) => x.id), 'son düzenlenen önce');
  assert.deepEqual(L.sirala([{ id: 1, updated_at: '2026-12-22 10:00:00' }, { id: 2, updated_at: '2026-12-22 10:00:00' }], 'son').map((x) => x.id), [2, 1]);
  const ad = L.sirala(l, 'ad', 'tr').map((x) => x.ad);
  assert.ok(ad.indexOf('Haftalık ipucu 2') < ad.indexOf('Haftalık ipucu 12'), 'sayılar doğal sırada');
  assert.ok(ad.indexOf('Ürün kutu açılışı') > ad.indexOf('Spor salonu açılış reeli') && ad.indexOf('Ürün kutu açılışı') < ad.indexOf('Yeni şube duyurusu'), 'Türkçe harf sırası (Ü, S ile Y arasında)');
  assert.notStrictEqual(L.sirala(l, 'son'), l, 'yeni dizi');
  assert.equal(L.ESIK, 8);
  assert.equal(L.aramaGerek(projeler(8)), false, '8 projede arama yok');
  assert.equal(L.aramaGerek(projeler(9)), true, '8i geçince var');
  assert.equal(L.tepe(projeler(1)), null, 'tek projede tepe kart yok');
  assert.equal(L.tepe([...projeler(3)].reverse()).id, 101, 'en son düzenlenen');
});

test('A4 adlar: "Video · 22 Ara" / "Video · 22 Dec"; dosyadan ad (uzantısız, alt çizgi boşluk, 80); "(kopya)" eki 80 içinde; ad doğrulama', () => {
  assert.equal(L.tarihAd(SIMDI, 'tr'), 'Video · 22 Ara');
  assert.equal(L.tarihAd(SIMDI, 'en'), 'Video · 22 Dec');
  assert.equal(L.dosyaAd('kis_menusu_tanitim.mp4'), 'kis menusu tanitim');
  assert.equal(L.dosyaAd('  Barista  yakın çekim.MOV '), 'Barista yakın çekim');
  assert.equal(L.dosyaAd('.mp4'), '');
  assert.equal(L.dosyaAd(null), '');
  assert.equal(Array.from(L.dosyaAd('ş'.repeat(120) + '.webm')).length, 80);
  assert.equal(L.kopyaAd('Kış menüsü', 'tr'), 'Kış menüsü (kopya)');
  assert.equal(L.kopyaAd('Winter', 'en'), 'Winter (copy)');
  const uzun = L.kopyaAd('a'.repeat(80), 'tr');
  assert.equal(Array.from(uzun).length, 80); assert.ok(uzun.endsWith(' (kopya)'));
  assert.equal(L.kopyaAd('', 'tr'), 'Adsız proje (kopya)');
  assert.equal(L.adGecerli('  x  '), 'x'); assert.equal(L.adGecerli('   '), null); assert.equal(L.adGecerli('a'.repeat(81)), null);
  const depo = { v: {}, getItem(k) { return this.v[k] ?? null; }, setItem(k, v) { this.v[k] = v; } };
  assert.equal(L.sonOranOku(depo), '9:16', 'varsayılan');
  L.sonOranYaz(depo, '16:9'); assert.equal(L.sonOranOku(depo), '16:9');
  L.sonOranYaz(depo, '3:2'); assert.equal(L.sonOranOku(depo), '16:9', 'geçersiz yazılmaz');
  depo.v[L.ORAN_ANAHTAR] = 'bozuk'; assert.equal(L.sonOranOku(depo), '9:16');
  assert.equal(L.sonOranOku({ getItem() { throw new Error('kapalı'); } }), '9:16', 'depolama kapalıysa varsayılan');
  assert.deepEqual(L.ORANLAR, C.SABIT.ORAN, 'oranlar çizelgeyle (sunucu EDITOR_ORAN) aynı');
});

/* ================= (B) O13 satırı + saklama ================= */
test('B1 satır: küçük resim (oran şekilli, kapak varsa istenir) · ad · rozet/süre/tarih · Aç (genişletilmiş hedef) · ⋯ (3 öğe); iç içe etkileşimli öğe yok', async () => {
  const r = listeKur({ n: 3 });
  const s = satirlar(r);
  assert.equal(s.length, 3);
  const [k, m, e] = s[0].children;
  assert.ok(s[0].classList.contains('ed-proje-satir'));
  assert.equal(s[0].getAttribute('data-id'), '101');
  // küçük resim kutusu: süs (aria-hidden), oran şekli, kapak kimliği; yer tutucu simge
  assert.ok(k.classList.contains('ed-pl-kucuk'));
  assert.equal(k.getAttribute('aria-hidden'), 'true');
  assert.equal(k.getAttribute('data-oran'), '9:16');
  assert.equal(k.getAttribute('data-kapak'), '10');
  assert.ok(k.firstChild.classList.contains('ed-pl-kucuk-i'));
  // ad + meta: nötr rozet (modifiyersiz ck-rozet) · süre · göreli tarih (time datetime)
  assert.equal(m.children[0].textContent, 'Kış menüsü tanıtımı');
  const meta = m.children[1];
  assert.equal(meta.id.startsWith('ed-pl-meta-'), true);
  const roz = meta.querySelector('.ck-rozet');
  assert.equal(roz.className, 'ck-rozet ed-pl-oran', 'nötr rozet: renk değiştirici yok');
  // oran/süre: genel span'da aria-label yok (adlandırma yasak, axe aria-prohibited-attr); okunan önek görünmez .sr
  assert.equal(roz.textContent, 'oran 9:16');
  assert.equal(roz.hasAttribute('aria-label'), false);
  assert.equal(roz.firstChild.className, 'sr');
  const su = meta.querySelector('.ed-pl-sure');
  assert.equal(su.textContent, 'süre 0:12');
  assert.equal(su.hasAttribute('aria-label'), false);
  assert.equal(su.firstChild.className, 'sr');
  const t = meta.querySelector('time');
  assert.equal(t.textContent, 'bugün 17:30');
  assert.equal(t.getAttribute('datetime'), new Date(SIMDI.getTime() - 3600e3).toISOString());
  assert.equal(t.getAttribute('aria-label'), 'son değişiklik bugün 17:30', 'time adlandırılabilir');
  assert.equal(meta.textContent, 'oran 9:16 · süre 0:12 · bugün 17:30');
  // eylemler: Aç (satırın genişletilmiş hedefi) + ⋯
  const ac = e.children[0];
  assert.equal(ac.tagName, 'BUTTON');
  assert.equal(ac.className, 'btn btn-cizgi btn-kucuk ed-pl-ac');
  assert.equal(ac.textContent, 'Aç');
  assert.equal(ac.getAttribute('aria-label'), 'Aç: Kış menüsü tanıtımı');
  assert.equal(ac.getAttribute('aria-describedby'), meta.id, 'oran/süre/tarih ekran okuyucuda');
  const mb = e.children[1].children[0], mp = e.children[1].children[1];
  assert.ok(e.children[1].classList.contains('ck-acilir'));
  assert.ok(mb.hasAttribute('data-ck-acilir') && mb.hasAttribute('data-ck-acilir-liste'));
  assert.equal(mb.getAttribute('data-ck-acilir'), '', 'değersiz (kit bağlama işareti)');
  assert.equal(mb.getAttribute('aria-label'), 'Diğer işlemler: Kış menüsü tanıtımı');
  assert.equal(mb.getAttribute('aria-controls'), mp.id);
  assert.equal(mp.hidden, true);
  assert.deepEqual(mp.querySelectorAll('.ck-acilir__oge').map((x) => x.textContent), ['Yeniden adlandır', 'Kopyala', 'Sil']);
  assert.ok(mp.querySelector('.ed-pl-m-sil').classList.contains('ck-acilir__oge--tehlike'), 'Sil en altta, tehlike');
  // iç içe etkileşimli öğe yok: satırın kendisi ve kapsayıcıları düğme/bağlantı değil, Aç ile ⋯ kardeş
  assert.equal(s[0].tagName, 'LI');
  assert.equal(ac.querySelector('button'), null);
  for (const x of [s[0], k, m, e]) assert.ok(!['BUTTON', 'A'].includes(x.tagName) && !x.hasAttribute('tabindex') && !x.hasAttribute('role'));
  // Aç → proje açılır (satırın her yerine tıklama da bu düğmeye düşer: CSS ::after, aşağıda)
  ac.click();
  assert.deepEqual(r.olay.find((x) => x[0] === 'ac'), ['ac', 101, ac]);
  // küçük resimler: kapak varsa istenir (IO yoksa ilk 12), kapaksız satır yer tutucuda kalır; gelen resim alt'sız süs
  await tik();
  assert.deepEqual(r.kucuk, [10, 10, 11, 12], 'tepe kart + 3 satır (kapaklı olanlar)');
  const img = k.querySelector('img');
  assert.equal(img.getAttribute('alt'), '');
  assert.equal(img.src, 'blob:k10');
  img.olay('load');
  assert.ok(k.firstChild.classList.contains('ed-pl-kucuk-i--resim'));
  assert.equal(s[2].firstChild.querySelector('img'), null, '404 küçük resim: yer tutucu kalır');
  assert.deepEqual(duz(r.olay.find((x) => x[0] === 'birak')), ['birak', [10, 10, 11, 12]], 'görünen küçük resimler LRU\'da korunur');
  // inceleme: gelmeyen (404) küçük resim bu oturumda yeniden istenmez (her yeniden çizimde / arama tuşunda istek yok)
  r.inst.ciz(r.kap); await tik();
  assert.deepEqual(r.kucuk.filter((x) => x === 12).length, 1, '404 kapak tek kez istenir');
  assert.ok(r.kucuk.filter((x) => x === 10).length >= 3, 'gelen kapak her çizimde önbellekten (blobUrl) istenir');
});

test('B2 kapaksız / oransız / süresiz satır: oran şekilsiz yer tutucu, rozet ve süre yok, tarih kalır; ÖRNEK kipte küçük resim istenmez', async () => {
  const r = listeKur({ n: 0 });
  r.S.liste = [{ id: 7, ad: '', surum: 1, updated_at: saatOnce(30), oran: null, kapak_varlik: null, sure: null }, { id: 8, ad: 'x', surum: 1, updated_at: 'bozuk', oran: '3:2', kapak_varlik: 0, sure: 0 }];
  r.inst.ciz(r.kap);
  const [a, b] = satirlar(r);
  assert.equal(a.firstChild.getAttribute('data-oran'), '');
  assert.equal(a.firstChild.hasAttribute('data-kapak'), false);
  assert.equal(a.querySelector('.ed-proje-ad').textContent, 'Adsız proje');
  assert.equal(a.querySelector('.ed-pl-meta').textContent, 'dün 12:30');
  assert.equal(a.querySelector('.ed-pl-sure'), null);
  assert.equal(b.querySelector('.ed-pl-meta').textContent, '', 'geçersiz oran/süre/tarih yazılmaz');
  const o = listeKur({ n: 3, ornek: true });
  await tik();
  assert.deepEqual(o.kucuk, []);
});

test('B3 O15 saklama satırı projeler varken başlığın hemen altında; boş listede gizli', () => {
  const r = listeKur({ n: 2 });
  const s = r.kok.querySelector('.ed-pl-sakla');
  assert.equal(s.textContent, 'Projeler sen silene kadar saklanır.');
  assert.equal(r.kok.children[1], s, 'başlık satırının altında');
  assert.equal(s.hidden, false);
  r.S.liste = []; r.inst.ciz(r.kap);
  assert.equal(s.hidden, true);
  assert.equal(r.kok.querySelectorAll('.ed-pl-sakla').length, 1, 'tek kez');
  const e = listeKur({ n: 2, dil: 'en' });
  assert.equal(e.kok.querySelector('.ed-pl-sakla').textContent, 'Projects are kept until you delete them.');
});

/* ================= (C) tepe kart, arama/sıralama ================= */
test('C1 tepe kart: ≥2 projede en son düzenlenen; büyük küçük resim + başlık (h3) + ad + meta + birincil Aç (tek data-birincil); tek projede yok', () => {
  const r = listeKur({ n: 3 });
  const k = r.kok.querySelector('.ed-pl-devam');
  assert.ok(k);
  assert.equal(r.kok.children.indexOf(k), r.kok.children.indexOf(r.ul) - 1, 'listeden önce');
  assert.equal(k.getAttribute('data-id'), '101');
  assert.ok(k.children[0].classList.contains('ed-pl-kucuk--buyuk'));
  const h = k.querySelector('h3');
  assert.equal(h.textContent, 'Kaldığın yerden devam et');
  assert.equal(k.getAttribute('aria-labelledby'), h.id);
  assert.equal(k.querySelector('.ed-pl-devam-ad').textContent, 'Kış menüsü tanıtımı');
  const ac = k.querySelector('.ed-pl-devam-ac');
  assert.equal(ac.className, 'btn btn-ana ed-pl-ac ed-pl-devam-ac');
  assert.ok(ac.hasAttribute('data-birincil'), 'sayfanın birincili (panel.js [data-birincil] önce seçer)');
  assert.equal(r.kok.querySelectorAll('[data-birincil]').length, 1, 'tek birincil');
  assert.equal(r.ul.querySelectorAll('.btn-ana').length, 0, 'satırlardaki Aç ikincil görünümde');
  assert.ok(r.olay.includes('birincil'), 'smcBirincil yeniden çalıştı');
  ac.click();
  assert.equal(r.olay.find((x) => x[0] === 'ac')[1], 101);
  const t = listeKur({ n: 1 });
  assert.equal(t.kok.querySelector('.ed-pl-devam'), null);
  assert.equal(t.kok.querySelectorAll('[data-birincil]').length, 0, 'tek projede birincil Yeni proje (editor.js) kalır');
});

test('C2 8 projede arama/sıralama yok; 9+ projede arama (etiketli type=search) + sıralama ck-seg (Son düzenlenen · Ad)', () => {
  const r8 = listeKur({ n: 8 });
  assert.equal(r8.kok.querySelector('.ed-pl-arac'), null);
  const r = listeKur({ n: 12 });
  const arac = r.kok.querySelector('.ed-pl-arac');
  assert.ok(arac);
  assert.ok(r.kok.children.indexOf(arac) < r.kok.children.indexOf(r.ul));
  const dv = r.kok.querySelector('.ed-pl-devam');
  assert.ok(r.kok.children.indexOf(arac) < r.kok.children.indexOf(dv), 'inceleme: araç satırı tepe kartın üstünde (aramada kart kalkınca girdi sıçramaz)');
  assert.equal(r.kok.children.indexOf(dv), r.kok.children.indexOf(r.ul) - 1, 'tepe kart listenin hemen üstünde');
  const i = arac.querySelector('input');
  assert.equal(i.getAttribute('type'), 'search');
  assert.equal(arac.querySelector('label').getAttribute('for'), i.id);
  assert.equal(arac.querySelector('label').textContent, 'Projelerde ara');
  const g = arac.querySelector('[role="radiogroup"]');
  assert.ok(g.classList.contains('ck-seg'));
  assert.ok(g.classList.contains('ck-seg--tam'), 'dar ekranda girdiyle aynı genişlik');
  assert.equal(g.getAttribute('aria-labelledby'), 'ed-pl-sirala-b');
  assert.equal(r.d.getElementById('ed-pl-sirala-b').textContent, 'Sırala');
  assert.deepEqual(g.children.map((x) => [x.textContent, x.getAttribute('aria-checked')]), [['Son düzenlenen', 'true'], ['Ad', 'false']]);
  assert.equal(satirlar(r).length, 12);
  // sıralama: Ad
  g.children[1].click();
  assert.equal(g.children[1].getAttribute('aria-checked'), 'true');
  const adlar = satirlar(r).map((x) => x.querySelector('.ed-proje-ad').textContent);
  assert.equal(adlar[0], 'B2B demo daveti');
  assert.ok(adlar.indexOf('Haftalık ipucu 2') < adlar.indexOf('Haftalık ipucu 12'));
  assert.ok(r.kok.querySelector('.ed-pl-devam'), 'sıralama tepe kartı kaldırmaz');
  // EN
  const e = listeKur({ n: 9, dil: 'en' });
  assert.deepEqual(e.kok.querySelector('[role="radiogroup"]').children.map((x) => x.textContent), ['Last edited', 'Name']);
  assert.equal(e.kok.querySelector('.ed-pl-arac label').textContent, 'Search projects');
});

test('C3 arama: yazdıkça yalnız satırlar süzülür (araç yeniden kurulmaz, odak girdide), tepe kart gizlenir, sonuç sayısı duyurulur (görünür durum satırına yazılmaz); boş sonuç + Aramayı temizle; Esc temizler', () => {
  const r = listeKur({ n: 12 });
  const i = r.kok.querySelector('.ed-pl-arac input');
  i.focus(); i.value = 'İPUCU'; i.olay('input');
  assert.deepEqual(satirlar(r).map((x) => x.getAttribute('data-id')), ['108', '109']);
  assert.equal(r.kok.querySelector('.ed-pl-arac input'), i, 'aynı girdi');
  assert.equal(r.d.activeElement, i);
  assert.equal(r.kok.querySelector('.ed-pl-devam'), null, 'aramada tepe kart yok');
  assert.deepEqual(duz(r.olay.filter((x) => x[0] === 'duyur').pop()), ['duyur', '2 proje bulundu.']);
  assert.equal(r.durum.textContent, '', 'görünür durum satırına yazılmaz');
  i.value = 'yok böyle'; i.olay('input');
  assert.equal(satirlar(r).length, 0);
  const y = r.kok.querySelector('.ed-pl-yok');
  assert.equal(y.querySelector('.ed-pl-yok-m').textContent, '“yok böyle” ile eşleşen proje yok.');
  assert.deepEqual(duz(r.olay.filter((x) => x[0] === 'duyur').pop()), ['duyur', '“yok böyle” ile eşleşen proje yok.']);
  y.querySelector('.ed-pl-yok-temizle').click();
  assert.equal(i.value, '');
  assert.equal(satirlar(r).length, 12);
  assert.equal(r.kok.querySelector('.ed-pl-yok'), null);
  assert.equal(r.d.activeElement, i, 'odak aramaya döner');
  assert.ok(r.kok.querySelector('.ed-pl-devam'));
  assert.ok(r.kok.children.indexOf(r.kok.querySelector('.ed-pl-arac')) < r.kok.children.indexOf(r.kok.querySelector('.ed-pl-devam')), 'kart yine araçların altında');
  i.value = 'tanıtım'; i.olay('input');
  assert.equal(satirlar(r).length, 2);
  const esc = i.olay('keydown', { key: 'Escape' });
  assert.ok(esc.defaultPrevented);
  assert.equal(i.value, ''); assert.equal(satirlar(r).length, 12);
  // liste 8'e inerse araç kalkar, arama sıfırlanır
  i.value = 'tanıtım'; i.olay('input');
  r.S.liste = r.S.liste.slice(0, 8); r.inst.ciz(r.kap);
  assert.equal(r.kok.querySelector('.ed-pl-arac'), null);
  assert.equal(satirlar(r).length, 8);
});

/* ================= (D) menü eylemleri ================= */
test('D1 Yeniden adlandır: pencere ad dolu açılır; boş ad alan hatası; GET + PUT {ad, json, surum, created_at}; liste güncellenir, odak satıra', async () => {
  const json = { surum: 1, oran: '9:16', klipler: [{ kaynak: 'varlik:10', bas: 0, bit: 4 }] };
  const r = listeKur({ n: 3, yanit: {
    'GET /app/editor/102': { _s: 200, proje: { id: 102, ad: 'Spor salonu açılış reeli', json, surum: 4, created_at: '2026-12-01 10:00:00', updated_at: saatOnce(26) } },
    'PUT /app/editor/102': (g) => ({ _s: 200, proje: { id: 102, ad: g.ad, surum: 5, updated_at: sqlT(SIMDI) } }) } });
  const s = satirlar(r)[1], mb = s.querySelector('.ed-pl-menu');
  const oge = s.querySelector('.ed-pl-m-ad');
  assert.equal(oge.getAttribute('aria-haspopup'), 'dialog');
  oge.click();
  const dl = r.olay.find((x) => x[0] === 'dlgAc');
  assert.deepEqual([dl[1], dl[2]], ['dlg-ed-ad', mb], 'odak dönüşü ⋯ düğmesine');
  assert.equal(r.p.aGir.value, 'Spor salonu açılış reeli');
  assert.equal(r.d.activeElement, r.p.aGir);
  r.p.aGir.value = '   '; r.p.aForm.olay('submit');
  assert.equal(r.p.aHata.textContent, 'Proje adını yaz.');
  assert.equal(r.p.aGir.getAttribute('aria-invalid'), 'true');
  assert.equal(r.istek.length, 0);
  r.p.aGir.value = ' Açılış reeli v2 '; r.p.aGir.olay('input');
  assert.equal(r.p.aGir.hasAttribute('aria-invalid'), false, 'geçerli yazınca hata kalkar');
  r.p.aForm.olay('submit');
  await tik(); await tik();
  assert.deepEqual(r.istek.map((x) => x[1] + ' ' + x[0]), ['GET /app/editor/102', 'PUT /app/editor/102']);
  assert.deepEqual(duz(r.istek[1][2]), { ad: 'Açılış reeli v2', json, surum: 4, created_at: '2026-12-01 10:00:00' });
  assert.equal(r.p.aDlg.open, false);
  const y = r.S.liste.find((x) => x.id === 102);
  assert.deepEqual([y.ad, y.surum, y.updated_at, y.oran, y.kapak_varlik], ['Açılış reeli v2', 5, sqlT(SIMDI), '1:1', 11], 'liste alanları korunur');
  assert.ok(r.olay.some((x) => x[0] === 'duyur' && x[1] === 'Proje adı değişti: Açılış reeli v2'));
  assert.equal(r.d.activeElement.closest('.ed-pl-satir').getAttribute('data-id'), '102', 'odak yeni satırın Aç düğmesinde');
  assert.equal(r.kok.querySelector('.ed-pl-devam').getAttribute('data-id'), '102', 'yeniden adlandırılan en son düzenlenen olur');
});

test('D2 Yeniden adlandır hatası: 409 pencerede açıklama + kod (pencere açık); aynı ad istek atmaz; ÖRNEK kipte istek yok', async () => {
  const r = listeKur({ n: 2, yanit: {
    'GET /app/editor/101': { _s: 200, proje: { id: 101, ad: 'Kış menüsü tanıtımı', json: { surum: 1, oran: '9:16', klipler: [] }, surum: 2, created_at: 'x' } },
    'PUT /app/editor/101': { _s: 409, error: 'surum', surum: 3 } } });
  satirlar(r)[0].querySelector('.ed-pl-m-ad').click();
  r.p.aForm.olay('submit');
  assert.equal(r.p.aDlg.open, false, 'ad değişmediyse yalnız kapanır');
  assert.equal(r.istek.length, 0);
  satirlar(r)[0].querySelector('.ed-pl-m-ad').click();
  r.p.aGir.value = 'Yeni ad'; r.p.aForm.olay('submit');
  await tik(); await tik();
  assert.equal(r.p.aDlg.open, true);
  assert.equal(r.p.aUy.hidden, false);
  assert.equal(r.p.aUy.getAttribute('data-tur'), 'hata');
  assert.equal(r.p.aUy.textContent, 'Bu proje az önce başka yerde değişti. Kaydet\'e yeniden basarsan yeni ad son hâline uygulanır. Kod: surum');
  assert.doesNotMatch(L.M.tr.ad_cakisma + L.M.en.ad_cakisma, /yenileyip|Refresh the list/, 'listede yenileme denetimi yok');
  assert.ok(r.olay.some((x) => x[0] === 'suren' && x[1] === 'Kaydediliyor…') && r.olay.some((x) => x[0] === 'bitir'));
  const o = listeKur({ n: 2, ornek: true });
  satirlar(o)[0].querySelector('.ed-pl-m-ad').click();
  o.p.aGir.value = 'Başka'; o.p.aForm.olay('submit');
  assert.equal(o.istek.length, 0);
  assert.ok(o.olay.some((x) => x[0] === 'bildir' && x[2] === 'bilgi'));
});

test('D3 Kopyala: GET + POST {ad: "X (kopya)", json} (kotaya sayılır); yeni satır en üstte, odak orada; 429 limit hataBildir; ⋯ meşgul', async () => {
  const json = { surum: 1, oran: '16:9', klipler: [{ kaynak: 'varlik:12', bas: 0, bit: 8 }], metinler: [{ metin: 'Merhaba', konum: 'alt', bas: 0, sure: 3 }] };
  const r = listeKur({ n: 3, yanit: {
    'GET /app/editor/103': { _s: 200, proje: { id: 103, ad: 'B2B demo daveti', json, surum: 2 } },
    'POST /app/editor': (g) => ({ _s: 200, proje: { id: 140, ad: g.ad, surum: 1, updated_at: sqlT(SIMDI), created_at: sqlT(SIMDI) } }) } });
  const s = satirlar(r)[2], oge = s.querySelector('.ed-pl-m-kopya');
  assert.equal(oge.hasAttribute('aria-haspopup'), false, 'pencere açmaz; kit paneli kapatır');
  oge.click();
  assert.equal(r.d.activeElement, s.querySelector('.ed-pl-menu'), 'odak ⋯ düğmesine (panel kapanınca kaybolmaz)');
  assert.ok(r.olay.some((x) => x[0] === 'suren' && x[1] === 'Kopyalanıyor…'));
  await tik(); await tik();
  assert.deepEqual(r.istek.map((x) => x[1] + ' ' + x[0]), ['GET /app/editor/103', 'POST /app/editor']);
  assert.deepEqual(duz(r.istek[1][2]), { ad: 'B2B demo daveti (kopya)', json });
  assert.deepEqual(duz(r.S.liste.map((x) => x.id)), [140, 101, 102, 103]);
  assert.deepEqual(duz([r.S.liste[0].oran, r.S.liste[0].kapak_varlik, r.S.liste[0].sure]), ['16:9', 12, 14.4], 'liste alanları kaynaktan');
  assert.equal(r.d.activeElement.closest('.ed-pl-satir').getAttribute('data-id'), '140');
  assert.ok(r.olay.some((x) => x[0] === 'bildir' && x[1] === 'Kopya oluşturuldu: B2B demo daveti (kopya)' && x[2] === 'ok'));
  const l = listeKur({ n: 2, yanit: { 'GET /app/editor/101': { _s: 200, proje: { id: 101, ad: 'a', json, surum: 1 } }, 'POST /app/editor': { _s: 429, error: 'limit', max: 50 } } });
  satirlar(l)[0].querySelector('.ed-pl-m-kopya').click();
  await tik(); await tik();
  assert.deepEqual(duz(l.olay.find((x) => x[0] === 'hataBildir')), ['hataBildir', 429]);
  assert.equal(l.S.liste.length, 2);
  const g = listeKur({ n: 2, yanit: { 'GET /app/editor/101': { _s: 404, error: 'not_found' } } });
  satirlar(g)[0].querySelector('.ed-pl-m-kopya').click();
  await tik(); await tik();
  assert.deepEqual(duz(g.S.liste.map((x) => x.id)), [102], 'silinmiş proje listeden düşer');
  assert.equal(g.istek.filter((x) => x[1] === 'POST').length, 0);
});

test('D4 Sil: mevcut onaylı silme penceresine (editor.js silSor) proje + ⋯ tetiği ile gider (çöp kutusu E17)', () => {
  const r = listeKur({ n: 3 });
  const s = satirlar(r)[1], oge = s.querySelector('.ed-pl-m-sil');
  assert.equal(oge.getAttribute('aria-haspopup'), 'dialog');
  oge.click();
  assert.deepEqual(r.olay.find((x) => x[0] === 'sil'), ['sil', 102, s.querySelector('.ed-pl-menu')]);
  assert.equal(r.istek.length, 0, 'onaysız istek yok');
  const ED = yorumsuz(ED_SRC);
  assert.ok(ED.includes('ac:function(p,b){projeAc(p.id,b)},sil:function(p,b){silSor(p,b)}}):null;'));
  assert.ok(ED.includes("a.istek('/app/editor/'+p.id+'/sil','POST')"), 'silme ucu aynı');
});

/* ================= (E) E8 Yeni video penceresi ================= */
test('E1 yeniAc: pencere açılır (oran son seçim, ad boş + tarih yer tutucusu, odak seçili orana); iptal proje açmaz; tekrar açılış sıfırdan kurulur', () => {
  const depo = { v: { 'smc-ed-oran': '1:1' }, getItem(k) { return this.v[k] ?? null; }, setItem(k, v) { this.v[k] = v; } };
  const r = listeKur({ n: 1, depo });
  const tamam = [];
  const tetik = new Dugum('button');
  r.inst.yeniAc(tetik, (o) => tamam.push(o));
  assert.equal(r.p.yDlg.open, true);
  assert.deepEqual(r.olay.find((x) => x[0] === 'dlgAc').slice(1), ['dlg-ed-yeni', tetik]);
  assert.equal(r.p.yAd.value, '');
  assert.equal(r.p.yAd.getAttribute('placeholder'), 'Video · 22 Ara');
  assert.deepEqual(r.p.seg.children.map((x) => x.getAttribute('aria-checked')), ['false', 'false', 'true', 'false']);
  assert.equal(r.d.activeElement, r.p.seg.children[2]);
  // iptal (Vazgeç / Esc): yalnız kapanır; 'close' olayı gelmese de durum bozulmaz
  r.p.yAd.value = 'Yarım'; r.p.yDlg.close();
  assert.equal(tamam.length, 0);
  r.p.yForm.olay('submit');
  assert.equal(tamam.length, 0, 'kapalı pencerede gönderim iş yapmaz');
  r.inst.yeniAc(tetik, (o) => tamam.push(o));
  assert.equal(r.p.yAd.value, '', 'yeniden açılışta temiz');
  // oran seç + ad yaz → Oluştur
  r.p.seg.children[3].click();
  r.p.yAd.value = '  Kampanya filmi  ';
  const ev = r.p.yForm.olay('submit');
  assert.ok(ev.defaultPrevented);
  assert.equal(r.p.yDlg.open, false);
  assert.deepEqual(duz(tamam), [{ oran: '16:9', ad: 'Kampanya filmi', adOto: false }]);
  assert.equal(depo.v['smc-ed-oran'], '16:9', 'son oran hatırlanır');
  // ad boş: tarih adı + adOto (ilk eklenen dosya adı)
  r.inst.yeniAc(tetik, (o) => tamam.push(o));
  assert.deepEqual(r.p.seg.children.map((x) => x.getAttribute('aria-checked')), ['false', 'false', 'false', 'true']);
  r.p.yForm.olay('submit');
  assert.deepEqual(duz(tamam[1]), { oran: '16:9', ad: 'Video · 22 Ara', adOto: true });
  // EN
  const e = listeKur({ n: 1, dil: 'en' }), te = [];
  e.inst.yeniAc(tetik, (o) => te.push(o));
  assert.equal(e.p.yAd.getAttribute('placeholder'), 'Video · 22 Dec');
  e.p.yForm.olay('submit');
  assert.deepEqual(duz(te), [{ oran: '9:16', ad: 'Video · 22 Dec', adOto: true }]);
});

test('E2 pencere kaynağı: kapanış mantığı close olayına bağlı değil; AI Video kartı yok; oranlar ck-seg (nötr seçili, amber yok)', () => {
  const k = yorumsuz(LS_SRC);
  assert.doesNotMatch(k, /addEventListener\('close'/, "'close' olayı dinlenmez (#1000 notu)");
  assert.doesNotMatch(k, /ai-video|aivideo|AI Video/i, 'AI Video yok (§10)');
  for (const [f, dil] of [['editor.html', 'tr'], ['en/editor.html', 'en']]) {
    const h = oku(f), dlg = h.slice(h.indexOf('<dialog class="dlg-k ed-pl-dlg" id="dlg-ed-yeni"'), h.indexOf('</dialog>', h.indexOf('id="dlg-ed-yeni"')));
    assert.ok(dlg.length > 100, f);
    assert.match(dlg, /<form class="sheet dlg ed-pl-pencere" id="ed-yeni-form" novalidate>/);
    assert.match(dlg, /<div class="ck-seg ck-seg--tam ed-pl-oran-seg" role="radiogroup" id="ed-yeni-oran" aria-labelledby="ed-yeni-oran-b">/);
    assert.deepEqual([...dlg.matchAll(/data-deger="([^"]+)"/g)].map((m) => m[1]), ['9:16', '4:5', '1:1', '16:9']);
    assert.equal((dlg.match(/aria-checked="true"/g) || []).length, 1);
    assert.match(dlg, /<label class="etiket" for="ed-yeni-ad">/);
    assert.match(dlg, /<input class="kutu" id="ed-yeni-ad" type="text" maxlength="80" autocomplete="off" aria-describedby="ed-yeni-ad-ipucu">/);
    assert.match(dlg, /<div class="dlg-alt"><button type="button" class="btn btn-cizgi" data-kapat>[^<]+<\/button><button type="submit" class="btn btn-ana" id="ed-yeni-olustur" data-ck-birincil>[^<]+<\/button><\/div>/, 'Vazgeç solda, Oluştur sağda');
    assert.doesNotMatch(dlg, /AI|aivideo|ai-video/, 'AI Video kartı yok');
    assert.doesNotMatch(dlg, /Yeni video|New video/, 'inceleme: tek terim — açan düğme "Yeni proje", pencere de');
    const m = dil === 'en' ? ['>New project</h2>', 'Aspect ratio', 'Project name', 'Cancel', 'Create', 'Vertical', 'Landscape', 'Leave it empty and it takes the name of the first file you add.']
      : ['>Yeni proje</h2>', 'En-boy oranı', 'Proje adı', 'Vazgeç', 'Oluştur', 'Dikey', 'Yatay', 'Boş bırakırsan ilk eklediğin dosyanın adını alır.'];
    for (const x of m) assert.ok(dlg.includes(x), f + ' ' + x);
    const ad = h.slice(h.indexOf('id="dlg-ed-ad"'), h.indexOf('</dialog>', h.indexOf('id="dlg-ed-ad"')));
    assert.match(ad, /<input class="kutu" id="ed-ad-yeni" type="text" maxlength="80" autocomplete="off" aria-describedby="ed-ad-yeni-hata"><p class="alan-hata" id="ed-ad-yeni-hata"><\/p>/);
    assert.match(ad, /<div class="ed-pl-ad-uyari" id="ed-ad-uyari" hidden><\/div>/);
    assert.ok(ad.includes(dil === 'en' ? 'Rename project' : 'Projeyi yeniden adlandır'));
    assert.ok(!/\sstyle=|\son[a-z]+=/i.test(h), 'satır içi stil/olay yok');
  }
});

/* editor.js + gerçek editor-liste.js (vm): ?yeni=1 ve Yeni proje pencereyi açar; Oluştur seçimle POST eder */
function editorKur({ search = '?yeni=1', liste = { _s: 200, projeler: [] }, ornek = false, depo } = {}) {
  const d = belgeKur(), p = pencereler(d), istekler = [], dlg = [];
  for (const id of ['ed-kok', 'ed-kapali', 'ed-kilit']) { const x = new Dugum('div'); x.id = id; d.body.appendChild(x); }
  d.getElementById('ed-kapali').hidden = true; d.getElementById('ed-kilit').hidden = true;
  const win = { document: d, smcHak: { editor: { acik: true } }, location: { search, pathname: '/editor', hash: '' },
    history: { replaceState: (_, __, u) => { const q = u.indexOf('?'); win.location.search = q < 0 ? '' : u.slice(q); } },
    addEventListener() {}, removeEventListener() {}, setTimeout: () => 0, clearTimeout() {}, fetch() {}, innerHeight: 800, localStorage: depo,
    smcEditorCizelge: C, smcEditorOynat: O, smcVarlik: {} };
  win.window = win;
  modul(win);
  vm.runInNewContext(ED_SRC, { window: win, setTimeout: () => 0, clearTimeout() {}, Intl, Promise, Map, URL });
  win.smcEditorBasla({
    istek: (yol, yontem, g) => { istekler.push([yol, yontem, g]); if (yol === '/app/editor' && yontem === 'GET') return Promise.resolve(liste);
      return new Promise(() => {}); },
    bildir() {}, genelHata() {}, mesgul: () => () => {}, bosMu: () => false, dlgAc: (x, t) => { dlg.push([x.id, t && t.id]); x.showModal(); }, ORNEK: ornek, dil: 'tr', kullanici: null,
  });
  return { d, p, win, istekler, dlg };
}

test('E3 editor.js ?yeni=1: liste gelince Yeni video penceresi açılır, POST yok; Oluştur seçilen oran + adla TEK POST (sabit 9:16 / "Adsız proje" yok)', async () => {
  const r = editorKur();
  await tik(); await tik();
  assert.deepEqual(duz(r.dlg), [['dlg-ed-yeni', 'ed-yeni']], 'pencere, tetik Yeni proje');
  assert.equal(r.istekler.filter(([, m]) => m === 'POST').length, 0, 'pencere iptal edilirse proje açılmaz');
  r.p.seg.children[1].click(); r.p.yAd.value = 'Ürün tanıtımı';
  r.p.yForm.olay('submit');
  const post = r.istekler.filter(([, m]) => m === 'POST');
  assert.equal(post.length, 1);
  assert.deepEqual(duz(post[0][2]), { ad: 'Ürün tanıtımı', json: { surum: 1, oran: '4:5', klipler: [] } });
  // ad boş: tarih adı (Video · gg Ay)
  const r2 = editorKur();
  await tik(); await tik();
  r2.p.yForm.olay('submit');
  const g = r2.istekler.find(([, m]) => m === 'POST')[2];
  assert.match(g.ad, /^Video · \d{1,2} \S+$/);
  assert.equal(g.json.oran, '9:16');
});

test('E4 editor.js "Yeni proje" düğmesi pencereyi açar (proje listesi varken), Vazgeç sonrası istek yok; kaynak: E:1197 sabit oran/ad kalktı', async () => {
  const r = editorKur({ search: '', liste: { _s: 200, projeler: projeler(3) } });
  await tik(); await tik();
  const yb = r.d.getElementById('ed-yeni');
  assert.ok(yb);
  assert.equal(r.d.body.querySelectorAll('.ed-pl-satir').length, 3, 'liste editor-liste.js ile çizildi');
  assert.ok(r.d.body.querySelector('.ed-pl-devam'));
  assert.equal(r.d.body.querySelector('.ed-pl-sakla').textContent, 'Projeler sen silene kadar saklanır.');
  yb.click();
  assert.deepEqual(r.dlg, [['dlg-ed-yeni', 'ed-yeni']]);
  r.p.yDlg.close();
  assert.equal(r.istekler.filter(([, m]) => m === 'POST').length, 0);
  const k = yorumsuz(ED_SRC);
  assert.doesNotMatch(k, /\{ad:T\('adsiz'\),json:C\.yeniProje\('9:16'\)\}/, 'sabit 9:16 + Adsız proje POST kalktı');
  assert.ok(k.includes("a.istek('/app/editor','POST',{ad:C.adDogrula(o.ad)||T('adsiz'),json:C.yeniProje(o.oran)})"));
  assert.ok(k.includes('if(LS){LS.yeniAc(t,function(o){yeniProje(b,o)});return}'));
  assert.ok(k.includes("if(LS){LS.ciz({bol:bol,bas:bas,ul:ul,durum:durum,yeniB:yeniB});return}"));
  assert.ok(k.includes('bekleyen={dosyalar:dosyalar,id:null};yeniProje(yb,null);'), 'listeye bırakma pencere açmaz');
});

test('E5 adOtoUygula: ad boş bırakılan yeni projede ilk eklenen dosyanın adı bir kez yazılır (kutu + başlık + kayıt); elle yazılan ada dokunmaz', () => {
  const kod = islev(yorumsuz(ED_SRC), 'adOtoUygula');
  const els = { 'ed-ad': { value: 'Video · 22 Ara' }, 'ed-proje-b': { textContent: 'Video · 22 Ara' } };
  let kirli = 0;
  let klip = [];
  const ctx = { S: { proje: { ad: 'Video · 22 Ara', adOto: true } }, LS: { dosyaAd: L.dosyaAd }, d: { getElementById: (id) => els[id] || null }, kirliKur: () => kirli++, kl: () => klip };
  vm.runInNewContext(kod, ctx);
  vm.runInNewContext('adOtoUygula("barista_yakin_cekim.mp4")', ctx);
  assert.deepEqual([ctx.S.proje.ad, ctx.S.proje.adOto, els['ed-ad'].value, els['ed-proje-b'].textContent, kirli], ['barista yakin cekim', false, 'barista yakin cekim', 'barista yakin cekim', 1]);
  vm.runInNewContext('adOtoUygula("ikinci.mp4")', ctx);
  assert.equal(ctx.S.proje.ad, 'barista yakin cekim', 'bir kez');
  ctx.S.proje = { ad: 'Elle', adOto: false };
  vm.runInNewContext('adOtoUygula("x.mp4")', ctx);
  assert.equal(ctx.S.proje.ad, 'Elle');
  ctx.S.proje = { ad: 'Video · 22 Ara', adOto: true };
  vm.runInNewContext('adOtoUygula(".mp4")', ctx);
  assert.deepEqual([ctx.S.proje.ad, ctx.S.proje.adOto], ['Video · 22 Ara', false], 'boş dosya adında tarih adı kalır');
  // inceleme: ilk klipler başka yoldan (AI, jsonKur) geldiyse sonraki Kütüphane eklemesi dolu projenin adını değiştirmez
  ctx.S.proje = { ad: 'Video · 22 Ara', adOto: true }; klip = [{ kaynak: 'varlik:1' }];
  vm.runInNewContext('adOtoUygula("barista.mp4")', ctx);
  assert.deepEqual([ctx.S.proje.ad, ctx.S.proje.adOto], ['Video · 22 Ara', false], 'dolu projede ad değişmez, adOto kapanır');
  const k = yorumsuz(ED_SRC);
  assert.ok(k.includes("adI.addEventListener('input',function(){if(S.proje===p){p.ad=adI.value;p.adOto=false;kirliKur()}});"), 'elle yazınca kapanır');
  assert.ok(k.includes('if(!k.length)adOtoUygula(adlar[0]);'), 'bilgisayardan: ilk başarılı dosya');
  assert.ok(k.includes('secDlg.close();adOtoUygula(ilkAd);'), 'Kütüphaneden çoklu');
  assert.ok(k.includes('adOtoUygula(x.ad);\n        if(klipEkle(k))'), 'Kütüphaneden tek');
  assert.ok(k.includes('adOto:!ORNEK&&!!adOtoId&&adOtoId===p.id&&!js.klipler.length};adOtoId=0;'), 'yalnız o yeni proje, boşken');
  assert.ok(k.includes('adOtoId=o.adOto?j.proje.id:0;projeAc(j.proje.id,null);'));
});

/* ================= (F) sunucu, CSS, ?v, kaynak ================= */
test('F1 sunucu: liste alanları D1 SQL tarafında (json_valid / json_extract / json_each), liste() JSON.parse etmez; göç yok', () => {
  const l = islev(SUNUCU, 'liste');
  assert.doesNotMatch(l, /JSON\.parse/, 'worker CPU: proje JSON\'u ayrıştırılmaz');
  for (const x of ['json_valid(p.json)', "json_extract(p.json, '$.oran')", 'AS oran', 'AS kapak_varlik', 'AS sure', "json_each(p.json, '$.klipler')"]) assert.ok(l.includes(x), x);
  assert.match(SUNUCU, /const LISTE_KAPAK = "json_extract\(p\.json, '\$\.klipler\[0\]\.kaynak'\)";/);
  assert.match(l, /SELECT p\.id, p\.ad, p\.surum, p\.updated_at,/, 'eski alanlar aynı sırada');
});

test('F2 CSS: E9 bölümü dosya sonunda; genişletilmiş hedef (::after inset 0, satır konumlu), ⋯ örtünün üstünde (z-index sayısı yok); oran şekilleri; renk yok', () => {
  const bas = '/* ---------------- UX adım 9 (E9 + E8) · proje listesi 2.0, Yeni video penceresi ---------------- */';
  const i = CSS.indexOf(bas);
  const i11 = CSS.indexOf('/* ---------------- UX adım 11 (E11) · dışa aktarma sonrası ---------------- */');
  assert.ok(i > 0 && i11 > i && CSS.lastIndexOf('/* ----------------') === i11, 'E9 bölümünden sonra yalnız UX adım 11 bölümü');
  const b = CSS.slice(i).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(b.includes('.ed-proje-satir.ed-pl-satir{position:relative;display:grid;'));
  assert.ok(b.includes('.ed-pl-ac::after{content:"";position:absolute;inset:0;'));
  assert.ok(b.includes('.ed-pl-menu-k{position:relative}'));
  assert.ok(b.includes('.ed-pl-kucuk[data-oran="9:16"] .ed-pl-kucuk-i{aspect-ratio:9 / 16}'));
  assert.ok(b.includes('.ed-pl-kucuk[data-oran="16:9"] .ed-pl-kucuk-i{block-size:auto;inline-size:100%;aspect-ratio:16 / 9}'));
  assert.ok(b.includes('.ed-pl-kucuk-img{position:absolute;inset:0;inline-size:100%;block-size:100%;object-fit:cover}'));
  assert.ok(b.includes('.ed-pl-sakla[hidden]{display:none}'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|--(warn|danger|ok|bad|accent)\b|z-index/i.test(b), 'renk / z-index verilmez (kabuk belirteci)');
  assert.ok(b.includes('@media (forced-colors:active)'));
  assert.ok(!/\.ed-pl-oran-seg[^{]*\[aria-checked="true"\]/.test(b), 'seçili oran kit ck-seg görünümünde (O6: amber yok)');
  // inceleme (önemli): kabuk .btn:active translateY Aç'ı ::after'ın kapsayıcısı yapar → örtü büzülür, satıra tıklama Aç'a gitmez.
  // Genişletilmiş hedefte basılı kayma yok; seçici kabuk kuralından (.btn:active:not(:disabled):not([aria-disabled="true"]) 0,4,0) özgül
  assert.ok(b.includes('.ed-pl-ac.btn:active:not(:disabled):not([aria-disabled="true"]){transform:none}'));
  const kabuk = oku('assets/studyo.css');
  assert.ok(kabuk.includes('.btn:active:not(:disabled):not([aria-disabled="true"]){transform:translateY(var(--basili-kay))}'), 'kabuk kuralı aynı (değişirse bu kural gözden geçirilir)');
  // dar ekran: tepe kart yatay (küçük resim ~1/3), arama + sıralama tam genişlik
  const dar = b.slice(b.indexOf('@media (max-width:599.98px){'), b.indexOf('@media (pointer:coarse),(max-width:560px){'));
  assert.ok(dar.includes('.ed-pl-devam{grid-template-columns:minmax(0,1fr) minmax(0,2fr);'));
  assert.ok(dar.includes('.ed-pl-ara{flex-basis:100%;max-inline-size:none}'));
  assert.ok(dar.includes('.ed-pl-sirala{flex:1 1 100%;margin-inline-start:0}'));
});

test('F3 ?v: editor-liste.js f3 (yeni, defer, editor.js\'ten önce), editor.js f41, editor.css f27 — TR + EN tek, başlıklar eş, eski sürüm yok', () => {
  assert.ok(LS_SRC.startsWith('/* editor-liste.js?v=f3 '));
  assert.ok(ED_SRC.startsWith('/* editor.js?v=f42 '));
  assert.ok(CSS.startsWith('/* editor.css?v=f27 '));
  for (const f of ['editor.html', 'en/editor.html']) {
    const h = oku(f);
    for (const v of ['/assets/editor-liste.js?v=f3" defer', '/assets/editor.js?v=f42" defer', '/assets/editor.css?v=f27"']) assert.equal(h.split(v).length - 1, 1, f + ' ' + v);
    assert.ok(h.indexOf('/assets/editor-kayit.js?v=') < h.indexOf('/assets/editor-liste.js?v=f3') && h.indexOf('/assets/editor-liste.js?v=f3') < h.indexOf('/assets/editor.js?v=f42'), f + ' sıra');
    assert.ok(!/\/assets\/editor\.js\?v=f3[0-8]"|\/assets\/editor\.css\?v=f(1\d|2[0-4])"|\/assets\/editor-liste\.js\?v=f[12]"/.test(h), f + ' eski ?v');
  }
});

test('F4 kaynak: CSP dostu (innerHTML/eval/on*/satır içi stil yok), window + module.exports; metin sözlüğü TR/EN eş', () => {
  const k = yorumsuz(LS_SRC);
  assert.doesNotMatch(k, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|\.on[a-z]+\s*=|\.style\b|setInterval/);
  assert.ok(k.includes('kok.smcEditorListe=API;'));
  assert.ok(k.includes("if(typeof module!=='undefined'&&module.exports)module.exports=API;"));
  assert.deepEqual(Object.keys(L.M.tr).sort(), Object.keys(L.M.en).sort());
  assert.match(L.M.tr.sakla, /^Projeler sen silene kadar saklanır\.$/);
});

/* ================= (G) inceleme düzeltmeleri ================= */
test('G1 403 varlik (kütüphaneden silinmiş dosya): yeniden adlandırma pencerede anlaşılır neden + kod; kopyalama neden bildirir', async () => {
  const json = { surum: 1, oran: '9:16', klipler: [{ kaynak: 'varlik:99', bas: 0, bit: 4 }] };
  const r = listeKur({ n: 2, yanit: {
    'GET /app/editor/101': { _s: 200, proje: { id: 101, ad: 'Kış menüsü tanıtımı', json, surum: 2 } },
    'PUT /app/editor/101': { _s: 403, error: 'varlik' }, 'POST /app/editor': { _s: 403, error: 'varlik' } } });
  satirlar(r)[0].querySelector('.ed-pl-m-ad').click();
  r.p.aGir.value = 'Yeni ad'; r.p.aForm.olay('submit');
  await tik(); await tik();
  assert.equal(r.p.aDlg.open, true, 'pencere açık kalır');
  assert.equal(r.p.aUy.textContent, 'Projedeki bir dosya artık kütüphanende yok, bu yüzden ad değişmedi. Projeyi açıp o klibi sil, sonra yeniden dene. Kod: varlik');
  r.p.aDlg.close();
  satirlar(r)[0].querySelector('.ed-pl-m-kopya').click();
  await tik(); await tik();
  assert.ok(r.olay.some((x) => x[0] === 'bildir' && x[1] === 'Projedeki bir dosya artık kütüphanende yok, bu yüzden kopyalanamadı. Projeyi açıp o klibi sil, sonra yeniden dene.' && x[2] === 'hata'));
  assert.equal(r.olay.some((x) => x[0] === 'hataBildir'), false, 'genel hata metni yerine neden');
  assert.equal(r.S.liste.length, 2);
  assert.match(L.M.en.ad_varlik, /no longer in your library/);
});

test('G2 editor.js yeniAc: "Yeni proje" gizliyken (boş liste) odak dönüşü görünür boş durum eylemine, yoksa "Projeler" başlığına; görünürken kendisine', () => {
  const kod = islev(yorumsuz(ED_SRC), 'yeniAc');
  const d = belgeKur();
  const yb = new Dugum('button'); yb.id = 'ed-yeni'; d.body.appendChild(yb);
  const h = new Dugum('h2'); h.id = 'ed-liste-b'; d.body.appendChild(h);
  const tetik = [];
  const ctx = { d, LS: { yeniAc: (t) => tetik.push(t) }, yeniProje() {} };
  vm.runInNewContext(kod, ctx);
  d.activeElement = d.body;
  vm.runInNewContext('yeniAc(b)', Object.assign(ctx, { b: yb }));
  assert.equal(tetik.pop(), yb, 'görünür düğme');
  yb.hidden = true;
  vm.runInNewContext('yeniAc(b)', ctx);
  assert.equal(tetik.pop(), h, '?yeni=1 / palet: odak body, boş durum eylemi yok → başlık');
  const bos = new Dugum('button'); bos.className = 'btn btn-ana ed-dp-bos-eylem'; d.body.appendChild(bos);
  vm.runInNewContext('yeniAc(b)', ctx);
  assert.equal(tetik.pop(), bos, 'boş durumdaki "Yeni proje oluştur"');
  const odakli = new Dugum('button'); d.body.appendChild(odakli); d.activeElement = odakli;
  vm.runInNewContext('yeniAc(b)', ctx);
  assert.equal(tetik.pop(), odakli, 'tıklanan görünür öğe');
});

test('G3 editor.js silme onayından sonra odak listede: aynı sıradaki satırın Aç düğmesi, son satırsa öncekinin, liste boşsa başlık', () => {
  const k = yorumsuz(ED_SRC);
  const kod = ['listeSatirlar', 'satirSira', 'silOdak'].map((x) => islev(k, x)).join('\n');
  const d = belgeKur();
  const h = new Dugum('h2'); h.id = 'ed-liste-b'; d.body.appendChild(h);
  const ul = new Dugum('ul'); ul.className = 'ed-projeler'; d.body.appendChild(ul);
  const satir = (id) => { const li = new Dugum('li'); li.className = 'ed-proje-satir ed-pl-satir'; li.setAttribute('data-id', String(id)); const b = new Dugum('button'); b.className = 'btn ed-pl-ac'; li.appendChild(b); ul.appendChild(li); return li; };
  [1, 2, 3].forEach(satir);
  const ctx = { d };
  vm.runInNewContext(kod, ctx);
  const sx = vm.runInNewContext('satirSira(2)', ctx);
  assert.equal(sx, 1);
  ul.removeChild(ul.children[1]);
  vm.runInNewContext('silOdak(' + sx + ')', ctx);
  assert.equal(d.activeElement.parentNode.getAttribute('data-id'), '3', 'sonraki satır aynı sıraya geldi');
  const son = vm.runInNewContext('satirSira(3)', ctx);
  ul.removeChild(ul.children[1]);
  vm.runInNewContext('silOdak(' + son + ')', ctx);
  assert.equal(d.activeElement.parentNode.getAttribute('data-id'), '1', 'son satır silinince bir önceki');
  ul.removeChild(ul.children[0]);
  vm.runInNewContext('silOdak(0)', ctx);
  assert.equal(d.activeElement, h, 'liste boşaldı: başlık');
  assert.match(k, /var sx=satirSira\(p\.id\);\s*silDlg\.close\(\);S\.liste=S\.liste\.filter\(function\(x\)\{return x\.id!==p\.id\}\);if\(U\.listeCiz\)U\.listeCiz\(\);\s*silOdak\(sx\);/, 'sıra kapanıştan önce okunur, odak yeniden çizimden sonra');
});

test('G4 odak dönüşü yedeği: Esc (cancel) / pencere içi tıklamadan sonra pencere kapandı ve close olayı gelmedi → odak tetiğe; tetik gizliyse boş durum eylemine; odak sayfadaysa dokunulmaz', () => {
  const r = listeKur({ n: 1 });
  const t = new Dugum('button'); r.d.body.appendChild(t);
  r.inst.yeniAc(t, () => {});
  r.p.yDlg.olay('cancel');
  assert.equal(r.p.yDlg.open, true);
  assert.notEqual(r.d.activeElement, t, 'pencere açıkken iş yok');
  r.p.yDlg.close(); r.d.activeElement = r.d.body;
  r.p.yDlg.olay('cancel');
  assert.equal(r.d.activeElement, t, 'Esc: tetiğe döner (close olayı beklenmez)');
  // tetik gizli (boş listede yeniB): boş durumdaki görünür eylem
  t.hidden = true;
  const bos = new Dugum('button'); bos.className = 'btn btn-ana ed-dp-bos-eylem'; r.d.body.appendChild(bos);
  r.inst.yeniAc(t, () => {}); r.p.yDlg.close(); r.d.activeElement = r.d.body;
  r.p.yDlg.olay('click');
  assert.equal(r.d.activeElement, bos);
  // kod odağı zaten sayfada bir yere taşıdıysa dokunulmaz
  const baska = new Dugum('button'); r.d.body.appendChild(baska);
  r.inst.yeniAc(bos, () => {}); r.p.yDlg.close(); r.d.activeElement = baska;
  r.p.yDlg.olay('cancel');
  assert.equal(r.d.activeElement, baska);
  // yeniden adlandır penceresi: ⋯ tetiğine
  const mb = satirlar(r)[0].querySelector('.ed-pl-menu');
  satirlar(r)[0].querySelector('.ed-pl-m-ad').click();
  r.p.aDlg.close(); r.d.activeElement = r.d.body;
  r.p.aDlg.olay('cancel');
  assert.equal(r.d.activeElement, mb);
  assert.doesNotMatch(yorumsuz(LS_SRC), /addEventListener\('close'/, 'yine close olayına bağlı değil');
});
