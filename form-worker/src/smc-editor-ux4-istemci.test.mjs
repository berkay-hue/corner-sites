// node --test src/smc-editor-ux4-istemci.test.mjs — Editör UX adım 4.
// A) E3-ek: çıktı boyutu her oran × kalitede ÇİFT sayı (editor-cizelge.js oranBoyut, tek yer). 9:16 480p eskiden 480×853 çıkıyordu;
//    H.264 (4:2:0) tek sayı boyutu reddettiği için dışa aktarma yavaş MediaRecorder yoluna düşüyordu. 853,33 → 854 (en yakın çift sayı).
//    E2'nin 1080 → 720 zinciri, E3'ün boyut tahmini ve ön denetimdeki "Çıktı w×h" satırı bozulmaz. Ağ yok.
// B) E4 (I29, O11) AI paneli: (1) araç satırındaki "AI ile kurgula" yalnız AI bölümünü açar, pencerenin tek açılış yeri bölümdeki
//    "Yeni kurgu oluştur"; (2) AI sonucunda farkBul (LCS) değişen klip/metin dizinleri → çizelge/Metin kartında 8 sn tek vurgu
//    (hareket azaltılmışsa animasyonsuz), sayılı özet + tamam iletisi TEK duyuru; (3) kilit anlamı tek satır, kredi satırı Düzelt'in
//    hemen üstünde (bakiye aynı satırda), kilitsiz 0 iken kısa açıklama + "Tümünün kilidini aç" bağlantısı hemen altında; Düzelt
//    etkin kalır (E8 A3, AP:466). AI isteği / kredi mantığı değişmez; gerçek istek yok (sahte istek, sahte DOM, vm).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { butce, blok } from './test-sure.mjs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const req = createRequire(import.meta.url);
const A = '../../sites/app.socialmediacorner.co/';
const C = req(A + 'assets/editor-cizelge.js');
const D = req(A + 'assets/editor-disa.js');
const P = req(A + 'assets/editor-disa-pencere.js');
const K = req(A + 'assets/video-kodla.js');
const AI = req(A + 'assets/editor-ai.js');
const Sg = req(A + 'assets/editor-sinyal.js');
const PANEL = req(A + 'assets/editor-ai-panel.js');
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');

const ORAN = { '9:16': 9 / 16, '4:5': 4 / 5, '1:1': 1, '16:9': 16 / 9 };
const KALITE = [1080, 720, 480];
const vk = (id, bas, bit, sure) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit, sure });

/* ---------- A) çift sayı çıktı boyutu ---------- */
test('E3-ek oranBoyut: her oran × kalite (ve önizleme 540) çift sayı, kısa kenar = kalite, en-boy sapması < %0,2', () => {
  for (const [oran, r] of Object.entries(ORAN)) {
    for (const k of KALITE.concat([540])) {
      const o = C.oranBoyut(oran, k);
      assert.equal(o.w % 2, 0, `${oran} ${k}p genişlik çift (${o.w})`);
      assert.equal(o.h % 2, 0, `${oran} ${k}p yükseklik çift (${o.h})`);
      assert.equal(Math.min(o.w, o.h), k, `${oran} ${k}p kısa kenar kalite`);
      const sapma = Math.abs(o.w / o.h - r) / r;
      assert.ok(sapma < 0.002, `${oran} ${k}p en-boy sapması ${(sapma * 100).toFixed(3)}%`);
    }
  }
});

test('E3-ek oranBoyut: 480p 9:16 → 480×854, 16:9 → 854×480 (852 değil: en yakın çift sayı); 1080p ve 720p değişmedi', () => {
  assert.deepEqual(C.oranBoyut('9:16', 480), { w: 480, h: 854 });
  assert.deepEqual(C.oranBoyut('16:9', 480), { w: 854, h: 480 });
  assert.ok(Math.abs(854 - 480 * 16 / 9) < Math.abs(852 - 480 * 16 / 9), '854 gerçek değere (853,33) 852\'den yakın');
  assert.deepEqual(C.oranBoyut('4:5', 480), { w: 480, h: 600 });
  assert.deepEqual(C.oranBoyut('1:1', 480), { w: 480, h: 480 });
  // E1a/E1r beklentileri aynen
  assert.deepEqual(C.oranBoyut('9:16'), { w: 1080, h: 1920 });
  assert.deepEqual(C.oranBoyut('4:5'), { w: 1080, h: 1350 });
  assert.deepEqual(C.oranBoyut('16:9', 720), { w: 1280, h: 720 });
  assert.deepEqual(C.oranBoyut('4:5', 720), { w: 720, h: 900 });
  assert.deepEqual(C.oranBoyut('9:16', 720), { w: 720, h: 1280 });
  // önizleme tuvali (ONIZ_KISA 540): 4:5'te 675 yerine 676
  assert.deepEqual(C.oranBoyut('4:5', 540), { w: 540, h: 676 });
  // tek sayı kısa kenar da çifte yuvarlanır (bozuk giriş: varsayılan 1080)
  assert.deepEqual(C.oranBoyut('1:1', 541), { w: 542, h: 542 });
  assert.deepEqual(C.oranBoyut('x', 0), { w: 1080, h: 1920 });
});

/* tarayıcıdaki H.264 kodlayıcı gibi: tek sayı boyutu reddeder; isteğe bağlı kısa kenar tavanı (E2 zinciri) */
function env({ en = 1080, mr = false } = {}) {
  const istenen = [];
  return {
    istenen,
    VideoEncoder: { isConfigSupported: async (c) => { istenen.push([c.width, c.height]); return { supported: c.width % 2 === 0 && c.height % 2 === 0 && Math.min(c.width, c.height) <= en && c.codec === K.AVC[0] }; } },
    AudioEncoder: { isConfigSupported: async () => ({ supported: true }) },
    MediaRecorder: mr ? { isTypeSupported: (t) => t.startsWith('video/webm') } : undefined, canvasAkis: mr,
  };
}

test('E3-ek yolBul: 480p her oranda WebCodecs (H.264) yolunda kalır, MediaRecorder\'a düşmez; kodlayıcıya giden boyut çift', async () => {
  for (const oran of Object.keys(ORAN)) {
    const e = env({ mr: true });
    const r = await D.yolBul(e, K, { oran, kisa: 480, ses: true }, C);
    assert.equal(r.yol, 'webcodecs', oran + ' 480p yolu');
    assert.deepEqual(r.olcu, C.oranBoyut(oran, 480));
    assert.ok(!r.uyarilar.includes('gercek_zaman') && !r.uyarilar.includes('webm'), oran + ' yavaş yol uyarısı yok');
    assert.ok(e.istenen.every(([w, h]) => w % 2 === 0 && h % 2 === 0), oran + ' kodlayıcıya tek sayı boyut sorulmadı');
  }
});

test('E3-ek: E2 zinciri — 1080 kodlanamazsa 720\'ye düşer (çift boyut, kalite_720); 720 ve 480 doğrudan seçilir', async () => {
  const r = await D.yolBul(env({ en: 720 }), K, { oran: '9:16', kisa: 1080, ses: true }, C);
  assert.deepEqual([r.yol, r.olcu, r.uyarilar], ['webcodecs', { w: 720, h: 1280 }, ['kalite_720']]);
  const r7 = await D.yolBul(env({ en: 720 }), K, { oran: '16:9', kisa: 720, ses: true }, C);
  assert.deepEqual([r7.yol, r7.olcu, r7.uyarilar], ['webcodecs', { w: 1280, h: 720 }, []]);
  const r4 = await D.yolBul(env({ en: 720 }), K, { oran: '9:16', kisa: 480, ses: true }, C);
  assert.deepEqual([r4.yol, r4.olcu, r4.uyarilar], ['webcodecs', { w: 480, h: 854 }, []]);
  // pencerenin alt kalite zinciri aynı: 1080 → 720 → 480 → yok
  assert.equal(P.dusukKalite('1080', 'kodlama'), '720');
  assert.equal(P.dusukKalite('720', 'kodlama'), '480');
  assert.equal(P.dusukKalite('480', 'kodlama'), '');
});

test('E3-ek: ön denetim "Çıktı w×h" satırı çift boyutu yazar; sinirDenetle 480p\'yi geçirir; E3 boyut tahmini kaliteden bağımsız kalır', () => {
  const js = { surum: 1, oran: '9:16', klipler: [vk(1, 0, 4, 6), vk(2, 0, 3, 5)] };
  assert.equal(D.sinirDenetle(js, C, 480, { aralik: true }), null);
  const tr = P.onDenetim(js, C, D, 480, 'tr'), en = P.onDenetim(js, C, D, 480, 'en');
  assert.equal(tr.engel, false);
  assert.ok(tr.satirlar.at(-1).metin.includes('480×854'), tr.satirlar.at(-1).metin);
  assert.ok(en.satirlar.at(-1).metin.includes('480×854'), en.satirlar.at(-1).metin);
  assert.ok(P.onDenetim({ ...js, oran: '16:9' }, C, D, 480, 'tr').satirlar.at(-1).metin.includes('854×480'));
  assert.ok(P.onDenetim(js, C, D, 1080, 'tr').satirlar.at(-1).metin.includes('1080×1920'));
  assert.equal(P.boyutTahmin(7, true, K), Math.round((K.bitHizi(7) + K.SES_BIT) * 7 / 8));
});

test('E3-ek ?v: editor-cizelge.js f7 başlıkta (yayın öncesi yenileme), TR + EN sayfada; eski f5/f6 yok', () => {
  assert.ok(oku('assets/editor-cizelge.js').startsWith('/* editor-cizelge.js?v=f7'));
  for (const s of [oku('editor.html'), oku('en/editor.html')]) {
    assert.ok(s.includes('/assets/editor-cizelge.js?v=f7"'));
    assert.ok(!/editor-cizelge\.js\?v=f[56]"/.test(s));
  }
});

/* ================= B) E4 AI paneli ================= */
const AP = oku('assets/editor-ai-panel.js');
const APC = oku('assets/editor-ai-panel.css');
const ED = oku('assets/editor.js');
const ECSS = oku('assets/editor.css');
const yorumsuz = (x) => x.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*$/gm, '');
function islev(src, ad) {
  const i = src.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad + ' bulunamadı');
  let j = src.indexOf('{', i), n = 0;
  for (; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}' && --n === 0) return src.slice(i, j + 1); }
  throw new Error(ad + ' kapanmadı');
}
const bekle = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };
const kopya = (v) => JSON.parse(JSON.stringify(v));

/* sahte DOM (smc-editor-ai-panel.test.mjs kalıbı) */
class El {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ''; this._t = ''; this.hidden = false; this.parentNode = null; this.id = ''; this._l = {}; this._v = undefined; this.disabled = false; this.checked = false; this.maxLength = -1; this.open = false; this._doc = doc; }
  get ownerDocument() { return this._doc; }
  get value() { if (this._v !== undefined) return this._v; if (this.tagName === 'SELECT') { const op = this.children.find((c) => c.tagName === 'OPTION'); return op ? (op.getAttribute('value') ?? op.textContent) : ''; } return this.attrs.value ?? ''; }
  set value(v) { this._v = String(v); }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children = []; }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === (this._doc && this._doc.body); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }
  removeEventListener() {}
  dispatchEvent(e) { (this._l[e.type] || []).slice().forEach((f) => f.call(this, e)); return true; }
  click() { if (this.disabled) return; this.dispatchEvent({ type: 'click', stopPropagation() {} }); }
  focus() { if (this._doc && !this.disabled) this._doc.activeElement = this; }
  showModal() { this.open = true; }
  close() { this.open = false; }
  tum(sinif) { const o = []; const gez = (n) => n.children.forEach((c) => { if (c.className && c.className.split(/\s+/).includes(sinif)) o.push(c); gez(c); }); gez(this); return o; }
  tumNitelik(k) { const o = []; const gez = (n) => n.children.forEach((c) => { if (c.getAttribute && c.getAttribute(k) !== null) o.push(c); gez(c); }); gez(this); return o; }
}
function belge() {
  const d = { _l: {} };
  d.createElement = (t) => new El(t, d);
  d.createElementNS = (ns, t) => new El(t, d);
  d.createTextNode = (x) => { const e = new El('#text', d); e._t = String(x); return e; };
  d.body = new El('body', d); d.activeElement = d.body;
  d.addEventListener = (t, f) => { (d._l[t] = d._l[t] || []).push(f); };
  d.removeEventListener = () => {};
  return d;
}
const PROJE_KUL = () => ({ id: 7, surum: 3, json: { surum: 1, oran: '9:16', klipler: [
  { kaynak: 'varlik:1', tur: 'gorsel', bas: 0, bit: 3 }, { kaynak: 'varlik:2', tur: 'gorsel', bas: 0, bit: 2 }],
  metinler: [{ metin: 'Merhaba', konum: 'alt', bas: 0, sure: 1 }] } });
const PROJE_AI = () => ({ id: 7, surum: 4, json: { surum: 1, oran: '9:16', klipler: [
  { kaynak: 'varlik:1', tur: 'gorsel', bas: 0, bit: 3, ai: { id: 'k1' } }, { kaynak: 'varlik:2', tur: 'gorsel', bas: 0, bit: 2, ai: { id: 'k2' } }],
  metinler: [{ metin: 'Merhaba', konum: 'alt', bas: 0, sure: 1, ai: { id: 'm1' } }] } });
// kurgu: v2 öne (değişti), v1 aynı kesim (değişmedi), yeni metin (eklendi); eski kullanıcı metni korunur
const KURGU = () => ({ ok: true, kurgu: { klipler: [{ kaynak: 'varlik:2', araliklar: [[0, 1.5]] }, { kaynak: 'varlik:1', araliklar: [[0, 3]] }],
  metinler: [{ t_bas: 1, t_bit: 2, metin: 'Yeni ürün' }] }, kredi: { dusen: 10, bakiye: 70 }, _s: 200 });
function kur({ dil = 'tr', proje, istek, duyur, sekmeAc, sonucGoster, metinGoster } = {}) {
  const d = belge(), kap = new El('div', d); d.body.appendChild(kap);
  const st = { proje: proje || PROJE_KUL(), yazilan: [], istekler: [], duyurlar: [], sekme: 0, sonuc: [] };
  const o = { dil, ai: AI, sinyal: Sg,
    istek: (y, m, g, sec) => { st.istekler.push({ y, m, g: g === undefined ? undefined : kopya(g), sec }); return istek ? istek(y, m, g, sec) : Promise.resolve({ error: 'not_found', _s: 404 }); },
    projeAl: () => st.proje,
    projeYaz: (yeni, s2) => { st.yazilan.push({ yeni: kopya(yeni), neden: s2 && s2.neden }); st.proje = Object.assign({}, st.proje, { json: yeni }); },
    kayitliSurumAl: () => 3,
    klipBilgileri: () => st.proje.json.klipler.map((k) => ({ kaynak: k.kaynak, tur: k.tur })),
    yenile: () => Promise.resolve(null), krediYenile: () => {} };
  if (duyur !== false) o.duyur = (m) => st.duyurlar.push(m);
  if (sekmeAc !== false) o.sekmeAc = sekmeAc || (() => { st.sekme++; return true; });
  o.sonucGoster = (k, f) => { st.sonuc.push([k, f]); if (sonucGoster) sonucGoster(k, f); };
  if (metinGoster) o.metinGoster = metinGoster;
  const p = PANEL.kur(kap, o);
  return { d, kap, p, st, q: (c) => kap.tum(c)[0] };
}

/* ---------- B1) tek giriş ---------- */
test('E4 tek giriş: araç satırındaki "AI ile kurgula" pencere açmaz, AI bölümünü açar ve odağı bölümdeki kurgu düğmesine taşır', () => {
  const a = kur();
  const git = a.q('eap-ai-git'), kurgula = a.q('eap-kurgula'), dlg = a.q('eap-dlg');
  assert.equal(git.textContent, 'AI ile kurgula');
  assert.equal(git.hidden, false);
  assert.equal(git.getAttribute('aria-haspopup'), null, 'pencere açmayan düğme dialog bildirmez');
  assert.ok(a.q('eap-arac').children.includes(git), 'araç satırında (editör önizleme üstüne taşır)');
  git.click();
  assert.equal(a.st.sekme, 1, 'AI bölümü açıldı');
  assert.equal(dlg.open, false, 'pencere açılmadı');
  assert.equal(a.d.activeElement, kurgula, 'odak bölümdeki kurgu düğmesinde');
  // pencerenin TEK açılış yeri: aria-haspopup=dialog taşıyan tek düğme, AI ile kurgula bölümünde
  const acan = a.kap.tumNitelik('aria-haspopup');
  assert.deepEqual(acan, [kurgula]);
  assert.ok(a.q('eap-kurgu').children.includes(kurgula));
  assert.equal(kurgula.textContent, 'Yeni kurgu oluştur');
  kurgula.click(); assert.equal(dlg.open, true);
  dlg.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {} });
  assert.equal(dlg.open, false); assert.equal(a.d.activeElement, kurgula, 'Esc odağı kurgu düğmesine döndürür');
  // kurgu hatası (pencere kapalıyken) bölümün içinde, kurgu düğmesinin altında
  const kh = a.q('eap-kurgu-hata');
  assert.equal(kh.parentNode, a.q('eap-kurgu'));
  assert.ok(a.q('eap-kurgu').children.indexOf(kh) > a.q('eap-kurgu').children.indexOf(kurgula));
  // EN
  const e = kur({ dil: 'en' });
  assert.equal(e.q('eap-ai-git').textContent, 'Edit with AI');
  assert.equal(e.q('eap-kurgula').textContent, 'Create a new edit');
  assert.ok(e.q('eap-kurgu').textContent.includes('Locked items stay where they are.'));
});

test('E4 tek giriş: bölüm yeri verilmezse (sekmeAc yok) kısayol gizli; iş sürerken kurgu düğmesi kapalıysa odak bölüm başlığına', async () => {
  const a = kur({ sekmeAc: false });
  assert.equal(a.q('eap-ai-git').hidden, true);
  let coz; const b = kur({ proje: PROJE_AI(), istek: () => new Promise((r) => { coz = r; }) });
  b.q('eap-revize-not').value = 'Kısalt'; b.q('eap-duzelt').click(); await bekle();
  assert.equal(b.q('eap-kurgula').disabled, true);
  b.q('eap-ai-git').click();
  assert.equal(b.d.activeElement, b.q('eap-kurgu').children[0], 'başlık (tabindex=-1)');
  assert.equal(b.q('eap-kurgu').children[0].getAttribute('tabindex'), '-1');
  coz({ error: 'genel', _s: 500 }); await bekle();
});

test('E4 tek giriş (editor.js): sekmeAc AI sekmesini açar ama seçimi hatırlamaz (inceleme); kurgu hatası önizleme üstüne taşınmaz', () => {
  const ak = yorumsuz(islev(ED, 'aiKur'));
  assert.ok(ak.includes("sekmeAc:function(){if(!ED8)return false;ed8Sec('ai',false,false);return true}"));
  assert.ok(!ak.includes("ed8Sec('ai',false,true)"), 'kısayol kalıcı sekme tercihi yazmaz');
  const k8 = yorumsuz(islev(ED, 'ed8Kur'));
  assert.ok(k8.includes("['.eap-arac','.eap-durum','dialog']") && !k8.includes('eap-kurgu-hata'));
  assert.ok(!yorumsuz(AP).includes("kurgulaB=dugme('btn btn-cizgi btn-kucuk eap-kurgula',T('kurgula')"), 'eski pencere açan araç düğmesi yok');
});

/* ---------- B2) değişiklik özeti + vurgu ---------- */
test('E4 farkBul: LCS — başa ekleme yalnız yeniyi, taşıma yalnız taşınanı, kesim değişimi o klibi sayar; AI kimliği/kilit sayılmaz; çıkan sayısı', async () => {
  const v = (id, bas, bit, ek) => Object.assign({ kaynak: 'varlik:' + id, tur: 'video', bas, bit }, ek || {});
  const m = (t, bas, ek) => Object.assign({ metin: t, konum: 'alt', bas, sure: 1 }, ek || {});
  const es = { klipler: [v(1, 0, 4), v(2, 1, 5), v(3, 0, 3)], metinler: [m('A', 0)] };
  assert.deepEqual(PANEL.farkBul(es, { klipler: [v(9, 0, 2), v(1, 0, 4), v(2, 1, 5), v(3, 0, 3)], metinler: [m('A', 0)] }), { klip: [0], metin: [], klipCikan: 0, metinCikan: 0 });
  assert.deepEqual(PANEL.farkBul(es, { klipler: [v(2, 1, 5), v(1, 0, 4), v(3, 0, 3)], metinler: [m('A', 0)] }).klip.length, 1, 'taşıma: yalnız bir klip');
  assert.deepEqual(PANEL.farkBul(es, { klipler: [v(1, 0, 2.5), v(2, 1, 5), v(3, 0, 3)], metinler: [m('A', 0)] }).klip, [0]);
  // kurgu yeni AI kimliği verir, kilit bayrağı değişir: aynı kesim değişmedi sayılır
  const ai = { klipler: es.klipler.map((k, i) => Object.assign({}, k, { ai: { id: 'k' + i, kilit: i === 1 } })), metinler: [m('A', 0, { ai: { id: 'm9' } })] };
  assert.deepEqual(PANEL.farkBul(es, ai), { klip: [], metin: [], klipCikan: 0, metinCikan: 0 });
  // geçiş türü değişimi klibi değiştirir
  assert.deepEqual(PANEL.farkBul(ai, { klipler: [ai.klipler[0], v(2, 1, 5, { ai: { id: 'k1', gecis: { id: 'g', tur: 'soluk' } } }), ai.klipler[2]], metinler: ai.metinler }).klip, [1]);
  // metin değişimi + ekleme; çıkan klip
  const f = PANEL.farkBul(es, { klipler: [v(1, 0, 4), v(3, 0, 3)], metinler: [m('A!', 0), m('B', 2)] });
  assert.deepEqual(f, { klip: [], metin: [0, 1], klipCikan: 1, metinCikan: 0 });
  // bozuk girdi
  assert.deepEqual(PANEL.farkBul(null, undefined), { klip: [], metin: [], klipCikan: 0, metinCikan: 0 });
  // 200 × 200 sınırında hızlı
  const uzun = Array.from({ length: 200 }, (_, i) => v(i + 1, 0, 1));
  // ana iş parçacığı CPU saati; bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  let fu;
  const { ms } = await butce(async () => ({ ms: await blok(() => { fu = PANEL.farkBul({ klipler: uzun }, { klipler: uzun.slice().reverse() }); }) }), { turlar: 1, kosul: s => s.ms < 500 });
  assert.equal(fu.klip.length, 199); assert.ok(ms < 500, `farkBul 200 × 200: ${ms.toFixed(1)} ms`);
});

test('E4 farkMetin: sayılı özet TR/EN (tekil/çoğul), çıkan, değişiklik yok', () => {
  const f = (k, mt, kc = 0, mc = 0) => ({ klip: Array(k).fill(0), metin: Array(mt).fill(0), klipCikan: kc, metinCikan: mc });
  assert.equal(PANEL.farkMetin(f(3, 2), 'tr'), '3 klip ve 2 metin değişti.');
  assert.equal(PANEL.farkMetin(f(3, 2), 'en'), '3 clips and 2 text items changed.');
  assert.equal(PANEL.farkMetin(f(1, 0), 'tr'), '1 klip değişti.');
  assert.equal(PANEL.farkMetin(f(1, 1), 'en'), '1 clip and 1 text item changed.');
  assert.equal(PANEL.farkMetin(f(0, 1, 2), 'tr'), '1 metin değişti. 2 klip çıkarıldı.');
  assert.equal(PANEL.farkMetin(f(0, 0, 0, 1), 'en'), '1 text item removed.');
  assert.equal(PANEL.farkMetin(f(0, 0), 'tr'), 'Klip ve metinlerde değişiklik yok.');
  assert.equal(PANEL.farkMetin(f(0, 0), 'en'), 'No clips or text items changed.');
  assert.deepEqual(Object.keys(PANEL.M.tr).sort(), Object.keys(PANEL.M.en).sort());
});

test('E4 sonuç: sonucGoster(kip, fark) değişen dizinleri alır; özet sonuç alanında görünür; tamam + özet TEK duyuru; durum satırı kısa', async () => {
  const a = kur({ istek: () => Promise.resolve(KURGU()) });
  a.p.ac(); a.q('eap-baslat').click(); await bekle(6);
  assert.equal(a.st.yazilan.length, 1);
  assert.equal(a.st.sonuc.length, 1);
  const [kip, fark] = a.st.sonuc[0];
  assert.equal(kip, 'kurgu');
  assert.deepEqual(fark.klip, [0], 'öne alınan v2 (yeni kesim) değişti; v1 aynı kesimle yerinde');
  assert.deepEqual(fark.metin, [1], 'kullanıcı metni korundu, yeni AI metni eklendi');
  const oz = '1 klip ve 1 metin değişti.';
  assert.equal(a.q('eap-ozet').textContent, oz);
  assert.equal(a.q('eap-ozet').hidden, false);
  assert.equal(a.q('eap-ozet').getAttribute('role'), null, 'özet ayrı canlı bölge değil');
  assert.equal(a.q('eap-sonuc').children[0], a.q('eap-ozet-k'), 'sonuç alanının ilk satırı');
  assert.equal(a.q('eap-ozet').parentNode, a.q('eap-ozet-k'));
  const sonuc = a.st.duyurlar.filter((m) => m.includes(oz));
  assert.deepEqual(sonuc, [PANEL.metin('tr', 'kurgu_tamam') + ' ' + oz], 'tek duyuru');
  assert.equal(a.st.duyurlar.filter((m) => m.startsWith(PANEL.metin('tr', 'kurgu_tamam'))).length, 1);
  assert.equal(a.q('eap-durum').textContent, PANEL.metin('tr', 'kurgu_tamam'));
  // duyur verilmezse: durum satırı role=status ve özeti de taşır (yine tek canlı bölge)
  const b = kur({ duyur: false, istek: () => Promise.resolve(KURGU()) });
  b.p.ac(); b.q('eap-baslat').click(); await bekle(6);
  assert.equal(b.q('eap-durum').getAttribute('role'), 'status');
  assert.equal(b.q('eap-durum').textContent, PANEL.metin('tr', 'kurgu_tamam') + ' ' + oz);
  assert.equal(b.kap.tumNitelik('role').filter((x) => x.getAttribute('role') === 'status' && x.textContent.includes(oz)).length, 1);
  // AI isteği ve kredi mantığı aynı: tek POST, kip kurgu
  assert.equal(a.st.istekler.length, 1); assert.equal(a.st.istekler[0].g.kip, 'kurgu');
});

/* editor.js vurgu işlevleri: gerçek gövde vm'de, sahte liste + sahte zamanlayıcı */
function vurguVm() {
  const sinif = () => { const s = new Set(); return { add: (...a) => a.forEach((x) => s.add(x)), remove: (...a) => a.forEach((x) => s.delete(x)), contains: (x) => s.has(x), s }; };
  const li = () => ({ tagName: 'LI', classList: sinif() });
  const c = { U: { ol: { children: [li(), li(), li(), { tagName: 'DIV', classList: sinif() }] }, metinUl: { children: [li(), li()] } },
    zam: [], Array };
  c.setTimeout = (f, ms) => { c.zam.push({ f, ms }); return c.zam.length; };
  c.clearTimeout = (id) => { if (c.zam[id - 1]) c.zam[id - 1].iptal = true; };
  c.ED8 = null; c.secilen = []; c.ed8Sec = (ad, odak, kalici) => c.secilen.push([ad, odak, kalici]);
  const kod = ED.match(/var AIV=\{[^;]*;/)[0] + ['aiVurguKur', 'aiMetinGoster', 'aiVurguOgeler', 'aiVurguUygula', 'aiVurguSondur', 'aiVurguBitir'].map((n) => islev(ED, n)).join('\n') +
    ';this.kur=aiVurguKur;this.metinGoster=aiMetinGoster;this.uygula=aiVurguUygula;this.sondur=aiVurguSondur;this.bitir=aiVurguBitir;this.AIV=AIV;this.SN=AIV_SN;';
  vm.runInNewContext(kod, c);
  c.sinif = (l, i) => [...l[i].classList.s].sort().join(' ');
  return c;
}
test('E4 vurgu (editor.js, vm): değişen klip ve metin bir kez 8 sn çerçevelenir; yeniden çizimde nabız tekrarlanmaz; süre bitince ya da yeni değişiklikte kalkar', () => {
  const c = vurguVm(), K = c.U.ol.children, Mt = c.U.metinUl.children;
  assert.equal(c.SN, 8000);
  c.kur({ klip: [0, 2], metin: [1] });
  assert.equal(c.sinif(K, 0), 'ed-ai-degisti ed-ai-degisti--ilk');
  assert.equal(c.sinif(K, 1), '');
  assert.equal(c.sinif(K, 2), 'ed-ai-degisti ed-ai-degisti--ilk');
  assert.equal(c.sinif(Mt, 1), 'ed-ai-degisti ed-ai-degisti--ilk');
  assert.equal(c.sinif(K, 3), '', 'liste öğesi olmayan çocuk sayılmaz');
  assert.equal(c.zam.length, 1); assert.equal(c.zam[0].ms, 8000);
  // Metin bölümü yeniden kuruldu (yeni li): çerçeve yeniden konur, nabız konmaz
  c.U.metinUl.children[1] = { tagName: 'LI', classList: { s: new Set(), add(...a) { a.forEach((x) => this.s.add(x)); }, remove(...a) { a.forEach((x) => this.s.delete(x)); } } };
  c.uygula();
  assert.equal(c.sinif(Mt, 1), 'ed-ai-degisti');
  // süre doldu
  c.zam[0].f();
  for (const l of [K, Mt]) for (let i = 0; i < l.length; i++) assert.equal(c.sinif(l, i), '');
  c.uygula(); assert.equal(c.sinif(K, 0), '', 'süre bitince yeniden çizim vurgu koymaz');
  // boş fark: vurgu ve zamanlayıcı yok
  c.kur({ klip: [], metin: [] }); assert.equal(c.zam.length, 1);
  // yeni AI sonucu öncekini iptal eder
  c.kur({ klip: [1], metin: [] }); c.kur({ klip: [2], metin: [] });
  assert.equal(c.zam[1].iptal, true); assert.equal(c.sinif(K, 1), ''); assert.equal(c.sinif(K, 2), 'ed-ai-degisti ed-ai-degisti--ilk');
  c.bitir(); assert.equal(c.sinif(K, 2), '');
});

test('E4 vurgu bağlantısı (editor.js): AI sonucu sekme + vurgu; elle değişiklik, geri al / yinele / kilit ve proje kapanışı vurguyu kaldırır; çizimler yeniden uygular', () => {
  assert.ok(yorumsuz(islev(ED, 'aiKur')).includes("sonucGoster:function(kip,fark){ed8Sec('ai',false,false);aiVurguKur(fark)}"));
  assert.ok(yorumsuz(islev(ED, 'degisti')).includes('if(!aiYaziyor)aiVurguBitir();'));
  const ay = yorumsuz(islev(ED, 'aiYaz'));
  assert.ok(ay.includes("if(neden==='ai_kurgu'||neden==='ai_revize')yeni=e2Koru(eski,yeni);") && ay.includes("else if(neden!=='elle')aiVurguBitir();"));
  assert.ok(yorumsuz(islev(ED, 'oynaticiKapat')).startsWith('function oynaticiKapat(){if(KY){KY.yokEt();KY=null}ed8Kapat();aiVurguBitir();'));
  const cc = yorumsuz(islev(ED, 'cizelgeCiz'));
  assert.equal(cc.split('aiVurguUygula();').length - 1, 2, 'iz ve yedek liste dalında');
  assert.ok(yorumsuz(islev(ED, 'metinlerCiz')).trimEnd().endsWith('aiVurguUygula();\n    }'));
});

test('E4 vurgu CSS: ::after içte 2 px nötr --ink çerçeve (vurgu rengi yok), ilk çizimde tek nabız, hareket azaltılmışsa animasyonsuz, forced-colors Highlight', () => {
  const b = ECSS.slice(ECSS.indexOf('/* ---------------- UX adım 4 (E4) ---------------- */'));
  assert.ok(b.length > 50, 'bölüm başlığıyla dosya sonunda');
  assert.match(b, /\.ed-ai-degisti::after\{content:"";position:absolute;inset:0;border:2px solid var\(--ink\);border-radius:inherit;outline:2px solid var\(--surface\);outline-offset:-4px;color:var\(--ink\);pointer-events:none\}/, 'çift halka: dışta --ink, içte --surface (inceleme, WCAG 1.4.11)');
  assert.match(b, /\.ed-ai-degisti--ilk::after\{animation:ed-ai-nabiz var\(--sure-1600\) var\(--egri\)\}/);
  assert.ok(!/infinite|iteration-count/.test(b), 'tek sefer');
  assert.match(b, /@media \(prefers-reduced-motion:reduce\)\{\s*\.ed-ai-degisti--ilk::after\{animation:none\}/);
  assert.match(b, /@media \(forced-colors:active\)\{\s*\.ed-ai-degisti::after\{border-color:Highlight;outline-color:Canvas\}/);
  assert.ok(!/--accent|--warn|--danger|--ok\b/.test(b), 'vurgu ve durum renkleri kullanılmaz');
  assert.match(b, /\.ed-klip\.ed-ai-degisti,\.ed-metin-oge\.ed-ai-degisti\{position:relative\}/);
  assert.ok(!/\.iz-blok\.ed-ai-degisti\{[^}]*position/.test(b), 'iz bloğunun mutlak konumu ezilmez');
});

/* ---------- B3) kilit anlamı, kredi satırı, hepsi kilitli ---------- */
test('E4 düzelt bölümü sırası: kilit anlamı → öğe sayısı → kredi satırı (Düzelt\'in hemen üstü) → Düzelt → kilitli açıklama + bağlantı (hemen altı) → hata', () => {
  const a = kur();
  const rk = a.q('eap-revize').children, ad = (x) => x.className.split(' ').find((c) => c.startsWith('eap-')) || x.className;
  const i = (c) => rk.findIndex((x) => x.className.split(/\s+/).includes(c));
  assert.ok(i('eap-kilit-anlam') < i('eap-kilitsiz'));
  assert.equal(i('eap-kredi') + 1, i('eap-sira'), 'kredi satırı düğmenin hemen üstünde: ' + rk.map(ad).join(','));
  assert.equal(i('eap-kilitsiz') + 1, i('eap-kredi'));
  assert.equal(i('eap-sira') + 1, i('eap-kilit-alt'), 'açıklama + bağlantı düğmenin hemen altında');
  assert.equal(i('eap-kilit-alt') + 1, rk.findIndex((x) => x.className === 'eap-hata'));
  const sira = rk[i('eap-sira')];
  assert.ok(sira.children.includes(a.q('eap-duzelt')) && !sira.children.includes(a.q('eap-tumunu-ac')), 'bağlantı düğme satırında değil');
  // kilit anlamı: ikon + tek cümle
  const ka = a.q('eap-kilit-anlam');
  assert.equal(ka.children[0].tagName, 'SVG'); assert.equal(ka.children[0].getAttribute('aria-hidden'), 'true');
  assert.equal(ka.textContent, PANEL.metin('tr', 'kilit_anlam'));
  for (const dl of ['tr', 'en']) assert.ok(PANEL.metin(dl, 'kilit_anlam').length <= 64 && !PANEL.metin(dl, 'kilit_anlam').includes('. '), dl + ': tek kısa cümle (panel genişliğinde tek satır)');
  assert.ok(kur({ dil: 'en' }).q('eap-kilit-anlam').textContent.startsWith('AI never changes locked items;'));
  // kredi satırı yuvası (editör bakiyeyi aynı satıra ekler)
  assert.ok(a.q('eap-kredi-yuva'));
  assert.equal(a.q('eap-kredi-yuva').textContent, 'Bu işlem 5 kredi kullanır.');
});

test('E4 hepsi kilitli (AP:466): kısa açıklama + "Tümünün kilidini aç" bağlantısı görünür; Düzelt etkin; basınca istek/kredi yok, tam açıklama duyurulur; kilitsizde gizli', async () => {
  const a = kur();
  const alt = a.q('eap-kilit-alt'), ac = a.q('eap-tumunu-ac'), dz = a.q('eap-duzelt');
  assert.equal(alt.hidden, false); assert.equal(ac.hidden, false);
  assert.equal(a.q('eap-hepsi-kilitli').textContent, 'Tüm öğeler kilitli; AI şu an hiçbir şeyi değiştiremez.');
  assert.ok(!a.q('eap-hepsi-kilitli').textContent.includes('Kredi harcanmadı'), 'henüz basılmadan "kredi harcanmadı" yazılmaz');
  assert.ok(ac.className.includes('btn-metin') && !ac.className.includes('btn-ana'), 'bağlantı görünümlü ikincil');
  assert.equal(dz.disabled, false, 'E8 A3: Düzelt etkin kalır');
  assert.equal(dz.getAttribute('aria-describedby').split(' ').includes(a.q('eap-hepsi-kilitli').id), true);
  dz.click(); await bekle();
  assert.equal(a.st.istekler.length, 0);
  assert.equal(a.d.activeElement, ac);
  assert.equal(a.st.duyurlar.at(-1), PANEL.metin('tr', 'hepsi_kilitli'));
  assert.ok(PANEL.metin('tr', 'hepsi_kilitli').includes('Kredi harcanmadı'));
  ac.click();
  assert.equal(a.q('eap-kilit-alt').hidden, true, 'kilitler açılınca gizlenir');
  const b = kur({ proje: PROJE_AI() });
  assert.equal(b.q('eap-kilit-alt').hidden, true);
  const bos = kur({ proje: { id: 7, surum: 1, json: { surum: 1, oran: '9:16', klipler: [], metinler: [] } } });
  assert.equal(bos.q('eap-kilit-alt').hidden, true, 'boş projede kilit açıklaması yok');
  assert.equal(kur({ dil: 'en' }).q('eap-hepsi-kilitli').textContent, 'Every item is locked, so AI cannot change anything yet.');
});

test('E4 kredi satırı (editor.js + CSS): bakiye Düzelt üstündeki yuvaya span olarak eklenir; CSS bölümü dosya sonunda, yalnız belirteç, vurgu rengi yok', () => {
  const pg = yorumsuz(islev(ED, 'projeGoster'));
  assert.ok(pg.includes("var kYuva=aiK.querySelector('.eap-kredi-yuva');"));
  assert.ok(pg.includes("aiKrediEl=el(kYuva?'span':'p',kYuva?'ed-ai-kredi':'ince eap-kredi ed-ai-kredi')"));
  assert.ok(pg.includes('(kYuva||aiK).appendChild(aiKrediEl)'));
  const b = APC.slice(APC.indexOf('/* ---------------- UX adım 4 (E4) ---------------- */'));
  assert.ok(b.length > 50);
  assert.match(b, /\.ed8-panel \.eap-kurgu\{[^}]*border-block-end:1px solid var\(--line\)/);
  for (const k of ['.eap-kurgu{', '.eap-kilit-anlam{', '.eap-kredi-yuva{', '.eap-kilit-alt{', '.eap-kilit-alt .eap-tumunu-ac{', '.eap-ozet{']) assert.ok(b.includes(k), k);
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|--accent|--warn|--danger/.test(b), 'yalnız nötr belirteç');
  assert.match(b, /\.eap-kilit-alt \.eap-tumunu-ac\{[^}]*text-decoration:underline/);
  assert.ok(!/style=|\.style\.|innerHTML/.test(yorumsuz(AP)), 'satır içi stil / HTML dizesi yok');
});

/* ---------- inceleme düzeltmeleri ---------- */
test('İnceleme 1: özet vurgu gibi kalkar — geri al, yinele, elle değişiklik (guncelle), kilit rozeti, sıfırla; eski sayı ekranda kalmaz', async () => {
  const sonuc = async () => { const a = kur({ istek: () => Promise.resolve(KURGU()) }); a.p.ac(); a.q('eap-baslat').click(); await bekle(6); assert.equal(a.q('eap-ozet-k').hidden, false); return a; };
  let a = await sonuc();
  assert.equal(a.p.geriAl(), true);
  assert.equal(a.q('eap-ozet-k').hidden, true, 'geri al'); assert.equal(a.q('eap-ozet').textContent, '');
  assert.equal(a.p.yinele(), true); assert.equal(a.q('eap-ozet-k').hidden, true, 'yinele özeti geri getirmez');
  a = await sonuc(); a.p.guncelle(); assert.equal(a.q('eap-ozet-k').hidden, true, 'elle değişiklik');
  a = await sonuc(); a.p.sifirla(); assert.equal(a.q('eap-ozet-k').hidden, true, 'proje yeniden yüklendi');
  a = await sonuc();
  const r = a.p.rozet(a.st.proje.json.klipler[0], 'klip', 0); r.click();
  assert.equal(a.q('eap-ozet-k').hidden, true, 'kilit rozeti');
  // geri bildirim alanı özetle birlikte kalkmaz (sonuç başına tek geri bildirim aynen)
  assert.equal(a.q('eap-gb').hidden, false);
  for (const ad of ['geriAl', 'yinele', 'kilitDegis', 'tumunuAc', 'guncelle']) assert.ok(yorumsuz(islev(AP, ad)).includes('ozetKaldir()'), ad);
});

test('İnceleme 2: metin değiştiyse özetin yanında "Değişen metinleri göster" (o.metinGoster); metin yoksa / bağlanmadıysa gizli; tekil/çoğul TR+EN', async () => {
  let cagri = 0;
  const a = kur({ istek: () => Promise.resolve(KURGU()), metinGoster: () => { cagri++; return true; } });
  a.p.ac(); a.q('eap-baslat').click(); await bekle(6);
  const g = a.q('eap-ozet-git');
  assert.equal(g.hidden, false); assert.equal(g.textContent, 'Değişen metni göster', '1 metin: tekil');
  assert.ok(g.className.includes('btn-metin') && !g.className.includes('btn-ana'), 'bağlantı görünümlü ikincil, amber değil');
  assert.equal(g.getAttribute('aria-haspopup'), null);
  g.click(); assert.equal(cagri, 1);
  a.p.geriAl(); assert.equal(g.hidden, true, 'özetle birlikte kalkar');
  const b = kur({ istek: () => Promise.resolve(KURGU()) });
  b.p.ac(); b.q('eap-baslat').click(); await bekle(6);
  assert.equal(b.q('eap-ozet-git').hidden, true, 'metinGoster yoksa gizli');
  const yalnizKlip = () => ({ ok: true, kurgu: { klipler: [{ kaynak: 'varlik:2', araliklar: [[0, 1.5]] }, { kaynak: 'varlik:1', araliklar: [[0, 3]] }], metinler: [] }, kredi: { dusen: 10, bakiye: 70 }, _s: 200 });
  const c = kur({ istek: () => Promise.resolve(yalnizKlip()), metinGoster: () => true });
  c.p.ac(); c.q('eap-baslat').click(); await bekle(6);
  assert.deepEqual(c.st.sonuc[0][1].metin, [], 'kullanıcı metni korundu, AI metin eklemedi');
  assert.equal(c.q('eap-ozet-k').hidden, false); assert.equal(c.q('eap-ozet-git').hidden, true, 'metin değişmediyse gizli');
  assert.equal(PANEL.metin('tr', 'oz_git'), 'Değişen metinleri göster');
  assert.equal(PANEL.metin('en', 'oz_git'), 'Show the changed text');
  assert.equal(PANEL.metin('en', 'oz_git_1'), 'Show the changed text');
});

test('İnceleme 2 (editor.js, vm): metinGoster Metin bölümünü hatırlamadan açar, metin vurgusunu 8 sn yeniden başlatır (nabızlı), odağı ilk değişen metne taşır; proje değişince yok', () => {
  const c = vurguVm(), Mt = c.U.metinUl.children, K = c.U.ol.children;
  let odak = null;
  Mt[1].querySelector = (q) => (q === '.ed-metin-alan .kutu' ? { focus() { odak = 'metin-1'; } } : null);
  assert.equal(c.metinGoster(), false, 'AI sonucu yokken bir şey yapmaz');
  c.kur({ klip: [0], metin: [1] });
  c.zam[0].f(); assert.equal(c.sinif(Mt, 1), '', 'süre doldu');
  c.ED8 = {};
  assert.equal(c.metinGoster(), true);
  assert.deepEqual(c.secilen.at(-1), ['metin', false, false], 'Metin bölümü açılır, tercih yazılmaz');
  assert.equal(c.sinif(Mt, 1), 'ed-ai-degisti ed-ai-degisti--ilk', 'metin vurgusu baştan, nabızlı');
  assert.equal(c.sinif(K, 0), '', 'süresi dolmuş klip vurgusu geri gelmez');
  assert.equal(c.zam.at(-1).ms, 8000); assert.equal(odak, 'metin-1');
  // klip vurgusu sürerken: korunur
  c.kur({ klip: [2], metin: [0] }); c.metinGoster();
  assert.equal(c.sinif(K, 2), 'ed-ai-degisti ed-ai-degisti--ilk'); assert.equal(c.sinif(Mt, 0), 'ed-ai-degisti ed-ai-degisti--ilk');
  // proje değişti (aiVurguBitir): dizinler silinir
  c.bitir(); assert.equal(c.metinGoster(), false);
  const ak = yorumsuz(islev(ED, 'aiKur'));
  assert.ok(ak.includes('metinGoster:aiMetinGoster'));
  // inceleme 8: art arda AI sonucunda nabız baştan başlar (sınıf kalkıp aynı karede gelmez: düzen okuması araya girer)
  const vk2 = yorumsuz(islev(ED, 'aiVurguKur'));
  assert.ok(vk2.indexOf('aiVurguBitir();') < vk2.indexOf('if(U.ol)void U.ol.offsetWidth;') && vk2.indexOf('if(U.ol)void U.ol.offsetWidth;') < vk2.indexOf('aiVurguUygula();'));
  assert.ok(vk2.includes('AIV.z=setTimeout(aiVurguSondur,AIV_SN);'), 'süre dolunca dizinler kalır');
});

test('İnceleme 4: pencere kapalıyken gelen kurgu hatası önce AI bölümünü açar, sonra yazılır (gizli sekmede role=alert okunmaz)', () => {
  // f10 inceleme: sunucu hatası ve uygulanamayan yanıt aynı hataGoster yolundan (durum satırı temizlenir, kapalı pencerede bölüm açılır)
  const b = yorumsuz(islev(AP, 'bitir')), hg = yorumsuz(islev(AP, 'hataGoster'));
  assert.ok(hg.includes("if(kip==='kurgu'&&!s.dlgAcik){if(typeof o.sekmeAc==='function')o.sekmeAc();yaz(kurguHataP,m)}"));
  assert.ok(hg.includes("yaz(durumP,'');") && hg.includes('var m=A.hataMetin(h,dil,kip);'));
  assert.equal(b.split('hataGoster(kip,').length - 1, 2, 'iki hata yolu da hataGoster');
});

test('İnceleme 6–7: EN kurgu açıklaması tek anlamlı; Tümünün kilidini aç ayrıca açıklanmaz; Düzelt açıklaması hepsi kilitliyken yalnız kilitli cümlesi', () => {
  assert.equal(PANEL.metin('en', 'kurgula_aciklama'), 'AI builds a new edit from the clips you added. Locked items stay where they are.');
  const a = kur(), on = a.q('eap-hepsi-kilitli').id.replace(/rev-kilitli$/, '');
  assert.equal(a.q('eap-tumunu-ac').getAttribute('aria-describedby'), null, 'cümle hemen önünde, iki kez okunmaz');
  assert.equal(a.q('eap-duzelt').getAttribute('aria-describedby'), on + 'rev-kilitli', '"öğe: 0" tekrar okunmaz');
  const b = kur({ proje: PROJE_AI() }), onB = b.q('eap-hepsi-kilitli').id.replace(/rev-kilitli$/, '');
  assert.equal(b.q('eap-duzelt').getAttribute('aria-describedby'), onB + 'rev-say');
  b.p.rozet(b.st.proje.json.klipler[0], 'klip', 0).click(); b.p.rozet(b.st.proje.json.klipler[1], 'klip', 1).click(); b.p.rozet(b.st.proje.json.metinler[0], 'metin', 0).click();
  assert.equal(b.q('eap-duzelt').getAttribute('aria-describedby'), onB + 'rev-kilitli', 'hepsi kilitlenince güncellenir');
});

test('İnceleme 2 CSS: özet kutusu + bağlantı ai-panel.css sonunda, yalnız nötr belirteç', () => {
  const b = APC.slice(APC.indexOf('/* ---------------- UX adım 4 (E4) ---------------- */'));
  assert.match(b, /\.eap-ozet-k\{display:flex;flex-wrap:wrap;[^}]*\}/);
  assert.match(b, /\.eap-ozet-k \.eap-ozet-git\{[^}]*color:var\(--ink\);text-decoration:underline\}/);
  assert.ok(!/--accent|--warn|--danger/.test(b));
});

test('E4 ?v: editor-ai-panel.js f8 / .css f5, editor.js f29, editor.css f17 — başlıklar, TR + EN sayfada tek, eski sürüm yok', () => {
  assert.ok(AP.startsWith('/* editor-ai-panel.js?v=f10 '));
  assert.ok(APC.startsWith('/* editor-ai-panel.css?v=f5 '));
  assert.ok(ED.startsWith('/* editor.js?v=f44 '));
  assert.ok(ECSS.startsWith('/* editor.css?v=f27 '));
  for (const s of [oku('editor.html'), oku('en/editor.html')]) {
    for (const v of ['/assets/editor-ai-panel.js?v=f10"', '/assets/editor-ai-panel.css?v=f5"', '/assets/editor.js?v=f44"', '/assets/editor.css?v=f27"']) assert.equal(s.split(v).length - 1, 1, v);
    assert.ok(!/editor-ai-panel\.js\?v=f[67]"|editor-ai-panel\.css\?v=f[34]"|\/editor\.js\?v=f2[5678]"|\/editor\.css\?v=f1[56]"/.test(s));
  }
});
