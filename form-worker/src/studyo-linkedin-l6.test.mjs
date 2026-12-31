// 23.12 LinkedIn gönderisi L6 — Otomatik paylaşım sonrası: geri al, özet, hata sözleşmesi (liux YOL §1 L6).
// C4-1: kanalIs başarıda {ok:true, jid}; kit toast'u "Yayına alındı, 2 dakika içinde paylaşılır." + Geri al → mevcut POST /publish/jobs/:id/cancel
// (doğru jid ile bir kez); kart özete geçer, aynı taslakta paylaş düğmesinin yerini "Kuyrukta gör" alır (li2ux2), taslak değişince sıfırlanır; iş
// yayınlanmaya başladıysa (409 state) cancel hatası toast'ta açıkça söylenir. C4-2: tek hata yeri ck-uyari--hata + ck-durum__kod + tek eylem
// (yol kodunda yolBag, yeniden denenebilirde Tekrar dene, iş kuyrukta kaldıysa kuyruk), tek S.durum; alan-hata role=alert yalnız alan
// doğrulamasında; çıktı kutusu canlı bölge değil. C8-3: 25 MB üstü video/PDF önceden söylenir, birincil etkin, yalnız metin gider.
// C8-2: PDF biçiminde belge başlığı salt okunur. Değişmeyen: publish.js, GECIKME, aç→gönder→onayla sırası, duplicate koruması, hata metinleri.
// İnceleme turu: özet sekme dönüşünde geri gelir (ikinci Yayınla yok), toast iş saatinde kapanır, her yayının kendi toast'u, özet pasif nedeni,
// kısa iptal hata metinleri, tek kuyruk bağlantı adı, iş açıldıktan sonraki beklenmedik red "Tekrar dene" ile yeni iş açmaz.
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
const PUB = readFileSync(new URL('./publish.js', import.meta.url), 'utf8');
const KURAL_CSS = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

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
const METIN = 'Geçen çeyrek 9 müşteri kaybettik.\nİkinci satır.';

/* o: {en, liste, yanit(yol, yontem) → [durum, gövde] | 'RED' (ağ hatası) | null (varsayılan), ek, ekGetir, toastYok} */
function kur(o = {}) {
  const durum = [], istek = [], govdeler = [], toast = [], zamanlar = [];
  const belge = { activeElement: null };
  const yap = (t) => new N(t, belge);
  const body = yap('body'), kap = yap('div'), cn = yap('p'); cn.id = 'cubuk-not'; kap.appendChild(cn); body.appendChild(kap);
  const meta = yap('meta'); meta.setAttribute('content', 'https://api.ornek.test');
  Object.assign(belge, {
    body, createElement: yap, createElementNS: (ns, t) => yap(t), createTextNode: (t) => { const x = yap('#text'); x._t = String(t); return x; },
    querySelector: (s) => (s === 'meta[name="api-base"]' ? meta : null),
    getElementById: (id) => [body, ...body.tum()].find((x) => x.id === id) || null,
    execCommand: () => true, addEventListener() {}
  });
  let ek = o.ek || null, nesil = 1, sira = 0, metin = METIN;
  const k = {
    var: () => true, metin: () => metin, sira: () => sira, taslakId: () => 9101, nesil: () => nesil,
    ek: () => ek, foto: () => null, farkli: () => false,
    ekDosya: () => Promise.resolve(null), indir: () => {},
    ekGetir: o.ekGetir || (() => Promise.resolve({ dosya: { size: 1000 } })),
    karuselPdf: () => Promise.resolve({ size: 1000 }), jpeg: (b) => Promise.resolve(b)
  };
  const S = { liKopru: k, T: (a, b) => (o.en ? b : a), dil: () => (o.en ? 'en' : 'tr'), oturumJeton: () => 'tok',
    el: (t, c, ic) => { const e = yap(t); if (c) e.className = c; if (ic != null) e.textContent = ic; return e; },
    durum: (m) => durum.push(m), kopyala: (t, ok) => ok(), toast: (m) => toast.push({ metin: m, kabuk: true }) };
  const win = { Studyo: S, open: () => null };
  if (o.ckHata) win.ckHata = { metin: (d, t) => t + ' (Kod: ' + d + ')', metinKod: (d, t) => t + ' (Kod: ' + d + ')' };
  if (!o.toastYok) win.ck = { baslat() {}, toast: (x) => { const api = { kapandi: false, kapat() { api.kapandi = true; } }; toast.push(Object.assign(x, { api })); return api; } };
  const loc = { pathname: '/', href: '' };
  const fetch = (u, opt) => {
    const yol = String(u).replace('https://api.ornek.test', ''), y = (opt && opt.method) || 'GET';
    istek.push(y + ' ' + yol);
    if (y !== 'GET' && opt.headers['Content-Type'] === 'application/json') govdeler.push([yol, JSON.parse(opt.body)]);
    const ozel = y === 'GET' ? null : o.yanit && o.yanit(yol, y);
    if (ozel === 'RED') return Promise.reject(new TypeError('Failed to fetch'));
    if (ozel === 'GOVDE_RED') return Promise.resolve({ status: 200, ok: true, text: () => Promise.reject(new TypeError('network error')) });
    const [st, g] = y === 'GET' ? [200, o.liste || LISTE_ACIK]
      : ozel || [200, yol === '/publish/jobs' ? { ok: true, job: { id: 77 } } : yol === '/publish/media' ? { ok: true, url: 'https://m.ornek.test/a' } : { ok: true }];
    return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) });
  };
  const c = { window: win, document: belge, location: loc, fetch, clearTimeout: () => {}, setTimeout: (f, ms) => (ms >= 5000 ? (zamanlar.push([f, ms]), 0) : f()), crypto: { getRandomValues: (a) => a }, btoa: (s) => Buffer.from(s, 'binary').toString('base64'), console, Date, Intl };
  vm.createContext(c);
  vm.runInContext(YY, c);
  const kart = belge.getElementById('li-yayin');
  const id = (x) => kart.tum().find((y) => y.id === x);
  const seg = kart.querySelector('div.li-yy-seg');
  return { kart, k, durum, istek, govdeler, toast, belge, id, loc, zamanlar,
    oto() { seg.tetik('click', { target: id('li-yy-k-oto') }); },
    hizli() { seg.tetik('click', { target: id('li-yy-k-hizli') }); },
    sec(x) { const r = id(x); for (const y of kart.tum()) if (y.tagName === 'INPUT' && y.name === r.name) y.checked = false; r.checked = true; r.tetik('change'); },
    metinYap(m) { metin = m; k.yenile(); }, siraYap(n) { sira = n; k.yenile(); }, nesilArttir() { nesil++; k.yenile(); }, ekKoy(e) { ek = e; k.yenile(); },
    say: (s) => istek.filter((x) => x === s).length };
}
const bekle = () => new Promise((r) => setImmediate(r));
const bekleN = async (n = 8) => { for (let i = 0; i < n; i++) await bekle(); };
const gb = (t) => t.kart.querySelector('button.li-yy-gonder');
// li2ux2: özet varken paylaş düğmesinin yerini alan birincil
const kg = (t) => t.kart.querySelector('a.li-yy-kuyrukta');
const cik = (t) => t.kart.querySelector('div.li-yy-cikti');
// ykux6: planlı zaman İstanbul saatiyle ve "(İstanbul)" ekiyle (cihaz saat diliminden bağımsız)
const tarihYaz = (ms, en) => new Date(ms).toLocaleString(en ? 'en-GB' : 'tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' }) + (en ? ' (Istanbul)' : ' (İstanbul)');
const runAt = (t) => Date.parse(t.govdeler.find(([y]) => y === '/publish/jobs')[1].run_at);
async function yayinla(t) { t.oto(); gb(t).click(); await bekleN(); }

/* ---------------- C4-1: başarı → toast + Geri al + özet ---------------- */
test('C4-1: kanalIs başarıda {ok:true, jid}; aç → gönder → onayla sırası ve GECIKME aynen', () => {
  const g = govde(YY, 'function kanalIs(');
  assert.match(g, /return \{ok:true,jid:jid\};/);
  assert.ok(!/return \{ok:true\};/.test(g));
  const a = g.indexOf("isAc(govde)"), b = g.indexOf("'/submit'"), c2 = g.indexOf("'/approve'");
  assert.ok(a >= 0 && a < b && b < c2, 'iş açma → submit → approve');
  assert.match(YY, /GECIKME=2\*60000,/);
  assert.match(govde(YY, 'function otoPaylas('), /var ms=Date\.now\(\)\+GECIKME,planli=zPlan\.checked;/);
});

test('C4-1: başarıda tek duyuru toast — "Yayına alındı, 2 dakika içinde paylaşılır." + Geri al (odak birincile döner); S.durum sonucu tekrarlamaz', async () => {
  for (const en of [false, true]) {
    const t = kur({ en });
    await bekleN();
    await yayinla(t);
    assert.deepEqual(t.istek.filter((x) => x.startsWith('POST')), ['POST /publish/jobs', 'POST /publish/jobs/77/submit', 'POST /publish/jobs/77/approve']);
    assert.equal(t.toast.length, 1);
    const x = t.toast[0];
    assert.equal(x.metin, en ? 'Queued. It will be posted within 2 minutes.' : 'Yayına alındı, 2 dakika içinde paylaşılır.');
    assert.equal(x.eylem, en ? 'Undo' : 'Geri al');
    assert.equal(x.tur, 'basari');
    assert.equal(x.odakGeri, kg(t), 'li2ux2: görünen birincil (paylaş düğmesi gizli)');
    assert.equal(typeof x.eylemFn, 'function');
    // S.durum yalnız başlangıçtaki arka plan aşaması; sonuç toast'ta
    assert.deepEqual(t.durum, [en ? 'Adding the LinkedIn post to the queue…' : 'LinkedIn gönderisi kuyruğa ekleniyor…']);
  }
});

test('C4-1: kart "Yayına alındı · 2 dakika içinde paylaşılır" özetine geçer (li2ux2 CK-3); seçimler gizli; paylaş gizli + aria-disabled, birincil "Kuyrukta gör"; ikinci basış iş açmaz', async () => {
  for (const en of [false, true]) {
    const t = kur({ en });
    await bekleN();
    await yayinla(t);
    const ms = runAt(t), oz = cik(t).querySelector('div.li-yy-ozet');
    assert.ok(oz && oz.classList.contains('ck-uyari') && oz.classList.contains('ck-uyari--ok'), 'özet kit başarı kutusu');
    assert.equal(oz.getAttribute('role'), null, 'özet canlı bölge değil (toast duyurur)');
    assert.equal(oz.querySelector('p.ck-uyari__baslik').textContent, en ? 'Queued · it will be posted within 2 minutes' : 'Yayına alındı · 2 dakika içinde paylaşılır');
    assert.ok(ms > Date.now());
    assert.equal(oz.querySelector('a.li-yy-bag'), null, 'kutuda ikinci kuyruk bağlantısı yok');
    const a = kg(t);
    assert.equal(a.hidden, false); assert.equal(gb(t).hidden, true);
    assert.equal(a.querySelector('span').textContent, en ? 'See in the queue' : 'Kuyrukta gör');
    assert.equal(a.href, en ? '/en/publish-queue' : '/yayin-kuyrugu');
    assert.ok(t.kart.classList.contains('li-yy--ozet'));
    assert.equal(gb(t).getAttribute('aria-disabled'), 'true');
    // inceleme #6: yeniden yayınlama kuralı görünür; birincil başlığı aria-describedby ile okur
    const ne = oz.querySelector('p.li-yy-ozet-neden');
    assert.equal(ne.textContent, en ? 'The same text isn’t posted twice; edit the text to publish it again.' : 'Aynı metin iki kez yayınlanmaz; metni değiştirirsen yeniden yayınlayabilirsin.');
    assert.equal(a.getAttribute('aria-describedby'), oz.querySelector('p.li-yy-ozet-h').id);
    assert.equal(gb(t).getAttribute('aria-busy'), null);
    // odak gizlenen segmentteydi (Otomatik seçildi): kaybolmaz, birincile geçer
    assert.equal(t.belge.activeElement, a);
    // ikinci basış: istek yok (sunucu duplicate korumasına kalmaz)
    gb(t).click(); await bekleN();
    assert.equal(t.say('POST /publish/jobs'), 1);
    assert.equal(t.toast.length, 1);
  }
});

test('C4-1: planlı paylaşımda toast ve özet seçilen saati söyler', async () => {
  const t = kur();
  await bekleN();
  t.oto(); t.sec('li-yy-z-plan');
  gb(t).click(); await bekleN();
  const ms = runAt(t);
  assert.ok(ms > Date.now() + 50 * 60000, 'varsayılan 1 saat sonrası');
  assert.equal(t.toast[0].metin, 'Planlandı: ' + tarihYaz(ms) + '.');
  assert.equal(t.toast[0].eylem, 'Geri al');
  assert.equal(cik(t).querySelector('p.ck-uyari__baslik').textContent, 'Planlandı · ' + tarihYaz(ms));
});

test('C4-1: Geri al → POST /publish/jobs/:id/cancel doğru jid ile bir kez; özet kalkar, birincil açılır, "Geri alındı" toast\'u', async () => {
  for (const en of [false, true]) {
    const t = kur({ en });
    await bekleN();
    await yayinla(t);
    const f = t.toast[0].eylemFn;
    f(); f(); // art arda iki basış tek istek
    await bekleN();
    assert.equal(t.say('POST /publish/jobs/77/cancel'), 1);
    assert.equal(t.istek.filter((x) => /\/cancel$/.test(x)).length, 1);
    assert.equal(cik(t).children.length, 0, 'özet kalktı');
    assert.ok(!t.kart.classList.contains('li-yy--ozet'));
    assert.equal(gb(t).getAttribute('aria-disabled'), null);
    assert.equal(gb(t).getAttribute('aria-describedby'), null);
    assert.equal(t.toast.length, 2);
    assert.equal(t.toast[1].metin, en ? 'Undone; the post won’t be published.' : 'Geri alındı; gönderi paylaşılmayacak.');
    assert.equal(t.toast[1].tur, 'basari');
    assert.equal(t.toast[1].eylem, undefined);
    // yeniden yayınlanabilir
    gb(t).click(); await bekleN();
    assert.equal(t.say('POST /publish/jobs'), 2);
  }
});

test('C4-1: iş yayınlanmaya başladıysa (409 state) cancel hatası toast\'ta açıkça — kuyruğa yol; özet kalır', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, yanit: (yol) => (/\/cancel$/.test(yol) ? [409, { ok: false, error: 'state' }] : null) });
    await bekleN();
    await yayinla(t);
    t.toast[0].eylemFn(); await bekleN();
    const x = t.toast[1];
    assert.equal(x.tur, 'hata');
    assert.equal(x.metin, en ? 'Couldn’t undo: the post is no longer scheduled.' : 'Geri alınamadı: gönderi artık planlı değil.');
    // kit toast'unda eylem metnin yanında: kısa ad (390'da metin sütunu ezilmez)
    assert.equal(x.eylem, en ? 'See in the queue' : 'Kuyrukta gör');
    x.eylemFn();
    assert.equal(t.loc.href, en ? '/en/publish-queue' : '/yayin-kuyrugu');
    assert.ok(cik(t).querySelector('div.li-yy-ozet'), 'iş duruyor: özet kalır');
    assert.equal(gb(t).getAttribute('aria-disabled'), 'true');
  }
  // geçici hata (500): Tekrar dene aynı jid ile yeniden ister
  let n = 0;
  const t = kur({ yanit: (yol) => (/\/cancel$/.test(yol) && n++ === 0 ? [500, { ok: false, error: 'server' }] : null) });
  await bekleN();
  await yayinla(t);
  t.toast[0].eylemFn(); await bekleN();
  assert.equal(t.toast[1].tur, 'hata');
  assert.equal(t.toast[1].metin, 'Geri alınamadı: bir sorun oldu.', 'inceleme #3: kısa, kodsuz');
  assert.equal(t.toast[1].eylem, 'Yeniden dene');
  t.toast[1].eylemFn(); await bekleN();
  assert.equal(t.say('POST /publish/jobs/77/cancel'), 2);
  assert.equal(t.toast[2].metin, 'Geri alındı; gönderi paylaşılmayacak.');
  // ağ hatası: kısa metin + Tekrar dene
  const t2 = kur({ en: true, yanit: (yol) => (/\/cancel$/.test(yol) ? 'RED' : null) });
  await bekleN();
  await yayinla(t2);
  t2.toast[0].eylemFn(); await bekleN();
  assert.equal(t2.toast[1].metin, 'Couldn’t undo: no connection.');
  assert.equal(t2.toast[1].eylem, 'Try again');
});

test('C4-1: başka taslağa geçince özet kalkar (metin, sekme, nesil); açık Geri al eski işi geri alır', async () => {
  for (const degis of ['metin', 'sira', 'nesil']) {
    const t = kur();
    await bekleN();
    await yayinla(t);
    assert.equal(gb(t).getAttribute('aria-disabled'), 'true');
    if (degis === 'metin') t.metinYap(METIN + ' Ek cümle.');
    else if (degis === 'sira') t.siraYap(1);
    else t.nesilArttir();
    assert.equal(cik(t).children.length, 0, degis + ': özet kalktı');
    assert.ok(!t.kart.classList.contains('li-yy--ozet'));
    assert.equal(gb(t).getAttribute('aria-disabled'), null, degis + ': birincil etkin');
    assert.equal(t.toast[0].api.kapandi, false, 'toast açık kalır');
    t.toast[0].eylemFn(); await bekleN();
    assert.equal(t.say('POST /publish/jobs/77/cancel'), 1);
  }
  // aynı metne geri dönmek eski özeti geri getirmez (sıfırlandı)
  const t = kur();
  await bekleN();
  await yayinla(t);
  t.metinYap('x'); t.metinYap(METIN);
  assert.equal(cik(t).children.length, 0);
  assert.equal(gb(t).getAttribute('aria-disabled'), null);
});

test('C4-1 (inceleme #1): sekme değişip aynı taslağa dönünce özet geri gelir; ikinci Yayınla iş açmaz; her sekmenin kendi kaydı', async () => {
  for (const en of [false, true]) {
    let n = 0; // her iş kendi kimliği: 77, 78
    const t = kur({ en, yanit: (yol) => (yol === '/publish/jobs' ? [200, { ok: true, job: { id: 77 + n++ } }] : null) });
    await bekleN();
    await yayinla(t);
    const bas = cik(t).querySelector('p.ck-uyari__baslik').textContent;
    t.siraYap(1);
    assert.equal(cik(t).children.length, 0);
    assert.equal(gb(t).getAttribute('aria-disabled'), null, 'öteki sekme yayınlanabilir');
    t.siraYap(0);
    const oz = cik(t).querySelector('div.li-yy-ozet');
    assert.ok(oz, 'özet geri geldi');
    assert.equal(oz.querySelector('p.ck-uyari__baslik').textContent, bas);
    assert.ok(t.kart.classList.contains('li-yy--ozet'));
    assert.equal(gb(t).getAttribute('aria-disabled'), 'true');
    gb(t).click(); await bekleN();
    assert.equal(t.say('POST /publish/jobs'), 1, 'ikinci Yayınla aynı taslakta iş açmaz');
    // sekme 1 de yayınlanınca iki kayıt; 0'a dönünce yine özet
    t.siraYap(1); gb(t).click(); await bekleN();
    assert.equal(t.say('POST /publish/jobs'), 2);
    t.siraYap(0);
    assert.ok(cik(t).querySelector('div.li-yy-ozet'));
    t.siraYap(1);
    assert.ok(cik(t).querySelector('div.li-yy-ozet'));
    // Geri al yalnız kendi sekmesinin kaydını siler
    t.toast[0].eylemFn(); await bekleN();
    assert.equal(t.say('POST /publish/jobs/77/cancel'), 1);
    assert.ok(cik(t).querySelector('div.li-yy-ozet'), 'sekme 1 özeti duruyor');
    t.siraYap(0);
    assert.equal(cik(t).children.length, 0, 'sekme 0 geri alındı');
    assert.equal(gb(t).getAttribute('aria-disabled'), null);
  }
});

test('C4-1: her yayının kendi Geri al toast\'u (inceleme #5: yeni yayın öncekini kapatmaz); kit yoksa kabuk toast\'u (Geri al\'sız)', async () => {
  const t = kur();
  await bekleN();
  await yayinla(t);
  t.siraYap(1);
  gb(t).click(); await bekleN();
  assert.equal(t.toast.length, 2);
  assert.equal(t.toast[0].api.kapandi, false, 'ilk gönderinin Geri al\'ı açık kalır');
  assert.equal(t.toast[1].api.kapandi, false);
  assert.ok(!/yT\.kapat|\.kapat\(\);?\s*var x=toastAc/.test(YY));
  const t2 = kur({ toastYok: true });
  await bekleN();
  await yayinla(t2);
  assert.deepEqual(t2.toast, [{ metin: 'Yayına alındı, 2 dakika içinde paylaşılır.', kabuk: true }]);
  assert.ok(cik(t2).querySelector('div.li-yy-ozet'));
});

test('C4-1 (inceleme #2): Geri al toast\'u iş saati gelince kapanır (Hemen ≈ 2 dk, Planla seçilen saat); özet kalır', async () => {
  const t = kur();
  await bekleN();
  await yayinla(t);
  const ms = runAt(t), z = t.zamanlar.filter(([, n]) => n > 60000 && n <= 2 * 60000 + 100).filter(([f]) => /kapat/.test(String(f)));
  assert.equal(z.length, 1, 'tek kapanış zamanlayıcısı');
  assert.ok(Math.abs(Date.now() + z[0][1] - ms) < 2000, 'iş saatinde');
  assert.equal(t.toast[0].api.kapandi, false);
  z[0][0]();
  assert.equal(t.toast[0].api.kapandi, true);
  assert.ok(cik(t).querySelector('div.li-yy-ozet'), 'özet ve kuyruk bağlantısı kalır');
  const t2 = kur();
  await bekleN();
  t2.oto(); t2.sec('li-yy-z-plan'); gb(t2).click(); await bekleN();
  const ms2 = runAt(t2), z2 = t2.zamanlar.filter(([, n]) => n > 30 * 60000).filter(([f]) => /kapat/.test(String(f)));
  assert.equal(z2.length, 1);
  assert.ok(Math.abs(Date.now() + z2[0][1] - ms2) < 2000);
  // setTimeout taşmasın: ~24,8 günden uzak planda zamanlayıcı kurulmaz (toast elle kapanır)
  assert.match(govde(YY, 'function yayinToast('), /kalan<ZAMAN_MAX/);
  assert.match(YY, /ZAMAN_MAX=2147483647/);
});

test('C4-1: medya yüklemesi kapalıysa (503) özet uyarı tonunda, yalnız metin notu toast ve özette', async () => {
  const t = kur({ ek: { id: 'ek-v', tur: 'video', ad: 'a.mp4', mime: 'video/mp4', boyut: 1000 }, yanit: (yol) => (yol === '/publish/media' ? [503, { ok: false, error: 'not_ready' }] : null) });
  await bekleN();
  await yayinla(t);
  const oz = cik(t).querySelector('div.li-yy-ozet');
  assert.ok(oz.classList.contains('ck-uyari--uyari'));
  assert.equal(oz.querySelector('p.ck-uyari__metin').textContent, 'Medya yükleme şu an kapalı; gönderi yalnız metinle eklendi.');
  assert.equal(t.toast[0].metin, 'Yayına alındı, 2 dakika içinde paylaşılır. Medya yükleme şu an kapalı; gönderi yalnız metinle eklendi.');
});

/* ---------------- C4-2: hata sözleşmesi ---------------- */
const DALLAR = [
  // [ad, yanit, beklenen kod satırı, metin, eylem [etiket, tür]]
  ['ac (not_connected)', (yol) => (yol === '/publish/jobs' ? [409, { ok: false, error: 'not_connected' }] : null), 'Kod: not_connected',
    'Bağlı LinkedIn hesabı yok. Önce hesabını bağla.', ['Hesap bağla', 'A']],
  ['ac (ağ)', (yol) => (yol === '/publish/jobs' ? 'RED' : null), 'Kod: network',
    'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.', ['Yeniden dene', 'BUTTON']],
  ['gonder (500)', (yol) => (/\/submit$/.test(yol) ? [500, { ok: false, error: 'server' }] : null), 'Kod: server · 500',
    null, ['Kuyrukta gör', 'A']],
  ['onay (ağ)', (yol) => (/\/approve$/.test(yol) ? 'RED' : null), 'Kod: network',
    'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene. Onay bekliyor olarak kuyrukta kaldı.', ['Kuyrukta gör', 'A']],
  // inceleme #9: iş açıldıktan sonra yanıt gövdesi okunamazsa da aşama doğru: "Tekrar dene" yerine kuyruk (yeni iş açılmaz)
  ['onay (gövde okunamadı)', (yol) => (/\/approve$/.test(yol) ? 'GOVDE_RED' : null), 'Kod: network',
    'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene. Onay bekliyor olarak kuyrukta kaldı.', ['Kuyrukta gör', 'A']],
  ['medya (rate)', (yol) => (yol === '/publish/media' ? [429, { ok: false, error: 'rate' }] : null), 'Kod: rate',
    'Bugünkü medya yükleme sınırına ulaştın. Yarın yeniden dene ya da “Kendin paylaş”ı seç.', null],
  ['ac (duplicate)', (yol) => (yol === '/publish/jobs' ? [409, { ok: false, error: 'duplicate' }] : null), 'Kod: duplicate',
    'Bu metin bu hesapta zaten planlı ya da yayınlanmış.', ['Kuyrukta gör', 'A']]
];
test('C4-2: dört aşamanın hatası (aç/gönder/onay/medya) tek yerde — ck-uyari--hata + ck-durum__kod + en çok bir eylem; tek S.durum; odak yerinde (hesap bağlı değilse yeni birincilde)', async () => {
  for (const [ad, yanit, kod, metin, eylem] of DALLAR) {
    const t = kur({ yanit, ek: /medya/.test(ad) ? { id: 'ek-v', tur: 'video', ad: 'a.mp4', mime: 'video/mp4', boyut: 1000 } : null });
    await bekleN();
    t.oto(); gb(t).focus(); gb(t).click(); await bekleN();
    const c2 = cik(t), hk = c2.querySelector('div.li-yy-hk');
    assert.ok(hk, ad);
    assert.equal(c2.children.length, 1, ad + ': tek kutu');
    assert.deepEqual(hk.className.split(' '), ['ck-uyari', 'ck-uyari--hata', 'li-yy-hk'], ad);
    assert.equal(hk.getAttribute('role'), null, ad + ': kutu rol taşımaz');
    assert.equal(c2.getAttribute('role'), null); assert.equal(c2.getAttribute('aria-live'), null);
    assert.equal(hk.querySelector('p.ck-durum__kod').textContent, kod, ad);
    const m = hk.querySelector('p.ck-uyari__metin').textContent;
    if (metin) assert.equal(m, metin, ad);
    else assert.ok(m.endsWith(' Taslak kuyrukta kaldı.'), ad + ': ' + m);
    const ey = hk.querySelectorAll('div.ck-uyari__eylem');
    if (!eylem) assert.equal(ey.length, 0, ad + ': eylemsiz (sınır kodu)');
    else {
      assert.equal(ey.length, 1, ad);
      const e = ey[0].children;
      assert.equal(e.length, 1, ad + ': tek eylem');
      assert.equal(e[0].textContent, eylem[0], ad);
      assert.equal(e[0].tagName, eylem[1], ad);
    }
    // tek duyuru: başlangıç aşaması + sonuç metni bir kez; alan-hata boş; odak taşınmaz
    const son = t.durum.filter((x) => !/…$/.test(x));
    assert.deepEqual(son, [m], ad);
    assert.equal(t.kart.querySelector('p.li-yy-hata').hidden, true, ad);
    // li2ux2: hesap bağlı değilken (dalga1a: gönderi zaten kuyruktayken de) odak yeni birincile geçer; assert.ok: düğüm ağacı fark çıktısına dökülmesin
    assert.ok(t.belge.activeElement === (eylem && (eylem[0] === 'Hesap bağla' || kod === 'Kod: duplicate') ? hk.querySelector('a.li-yy-bir') : gb(t)), ad);
    assert.equal(gb(t).getAttribute('aria-disabled'), null, ad + ': birincil yeniden etkin');
    assert.equal(t.toast.length, 0, ad + ': hata toast\'a gitmez');
  }
});

test('C4-2: kod tek yerde — kabuk ckHata metne "(Kod: 500)" eklese de hata kutusunda metin yalın, kod ck-durum__kod satırında', async () => {
  const t = kur({ ckHata: true, yanit: (yol) => (/\/submit$/.test(yol) ? [500, { ok: false, error: 'server' }] : null) });
  await bekleN();
  await yayinla(t);
  const hk = cik(t).querySelector('div.li-yy-hk');
  assert.equal(hk.querySelector('p.ck-uyari__metin').textContent, 'Bir sorun oldu. Biraz sonra yeniden dene. Taslak kuyrukta kaldı.');
  assert.equal(hk.querySelector('p.ck-durum__kod').textContent, 'Kod: server · 500');
  assert.ok(!/\(Kod:/.test(hk.textContent));
  assert.deepEqual(t.durum.filter((x) => !/…$/.test(x)), ['Bir sorun oldu. Biraz sonra yeniden dene. Taslak kuyrukta kaldı.']);
  // bilinen kodda HTTP durumu eklenmez; 503 not_ready yeniden denenmez (eylemsiz)
  const t2 = kur({ ckHata: true, yanit: (yol) => (yol === '/publish/jobs' ? [503, { ok: false, error: 'not_ready' }] : null) });
  await bekleN();
  await yayinla(t2);
  const h2 = cik(t2).querySelector('div.li-yy-hk');
  assert.equal(h2.querySelector('p.ck-durum__kod').textContent, 'Kod: not_ready');
  assert.equal(h2.querySelectorAll('div.ck-uyari__eylem').length, 0);
  // geri al hatasında (toast) kısa metin, kod metne eklenmez (inceleme #3: 320'de toast 8 satıra çıkıyordu)
  const t3 = kur({ ckHata: true, yanit: (yol) => (/\/cancel$/.test(yol) ? [500, { ok: false, error: 'server' }] : null) });
  await bekleN();
  await yayinla(t3);
  t3.toast[0].eylemFn(); await bekleN();
  assert.equal(t3.toast[1].metin, 'Geri alınamadı: bir sorun oldu.');
  // tanınan ama yeniden denenmeyen kod (not_found): mevcut metin yalın, eylem kuyruk
  const t4 = kur({ ckHata: true, yanit: (yol) => (/\/cancel$/.test(yol) ? [404, { ok: false, error: 'not_found' }] : null) });
  await bekleN();
  await yayinla(t4);
  t4.toast[0].eylemFn(); await bekleN();
  assert.equal(t4.toast[1].metin, 'Geri alınamadı. Bu gönderi bulunamadı. Silinmiş ya da başka bir hesaba ait olabilir.');
  assert.equal(t4.toast[1].eylem, 'Kuyrukta gör');
});

test('C4-2: "Yeniden dene" iş açmayı yeniden dener (odak birincile geçer); kullanıcı yolu değiştirince hata kalkar', async () => {
  let n = 0;
  const t = kur({ yanit: (yol) => (yol === '/publish/jobs' && n++ === 0 ? 'RED' : null) });
  await bekleN();
  t.oto(); gb(t).click(); await bekleN();
  const b = cik(t).querySelector('button.li-yy-tekrar');
  assert.deepEqual(b.className.split(' '), ['btn', 'btn-cizgi', 'btn-kucuk', 'li-yy-tekrar'], 'SMC btn-* ikincil; amber değil');
  b.focus(); b.click(); await bekleN();
  assert.equal(t.say('POST /publish/jobs'), 2);
  assert.equal(t.belge.activeElement, kg(t));
  assert.ok(cik(t).querySelector('div.li-yy-ozet'), 'ikinci denemede başarı');
  // yol değişince eski hata gider
  let m = 0;
  const t2 = kur({ yanit: (yol) => (yol === '/publish/jobs' && m++ === 0 ? [409, { ok: false, error: 'not_connected' }] : null) });
  await bekleN();
  t2.oto(); gb(t2).click(); await bekleN();
  assert.ok(cik(t2).querySelector('div.li-yy-hk'));
  t2.hizli();
  assert.equal(cik(t2).children.length, 0);
});

test('C4-2: alan-hata (role=alert) yalnız alan doğrulamasında; sonuç kutusu canlı bölge değil, odak almaz; S.durum(cikti...) yok', async () => {
  const t = kur();
  await bekleN();
  t.oto(); t.sec('li-yy-z-plan');
  t.id('li-yy-tarih').value = '2000-01-01T10:00';
  gb(t).click(); await bekleN();
  const h = t.kart.querySelector('p.li-yy-hata');
  assert.equal(h.hidden, false);
  assert.equal(h.getAttribute('role'), 'alert');
  assert.equal(cik(t).children.length, 0, 'alan hatası sonuç kutusuna yazılmaz');
  assert.equal(t.istek.filter((x) => x.startsWith('POST')).length, 0);
  // hataYaz yalnız alan doğrulaması (boş, uzun, tarih) ve temizleme için
  const cagri = YY.match(/hataYaz\(hataMetni\('[a-z_]+'\)/g);
  assert.deepEqual([...new Set(cagri)].sort(), ["hataYaz(hataMetni('body')", "hataYaz(hataMetni('too_long')"]);
  assert.deepEqual([...new Set(YY.match(/hataYaz\(tarihMetni\([^;}]*/g))].sort(), ["hataYaz(tarihMetni(neden),ti,true)", "hataYaz(tarihMetni(tarihNeden()),null,true)"].sort(), 'li2ux4: tarih hatası kendi nedeniyle');
  assert.ok(!/S\.durum\(cikti\.textContent\)/.test(YY));
  assert.ok(!/cikti\.focus\(/.test(YY));
  assert.ok(!/cikti\.setAttribute\('role'/.test(YY) && !/cikti\.setAttribute\('aria-live'/.test(YY));
  assert.ok(!/ciktiYaz\(/.test(YY), 'eski düz metin çıktısı yok');
  assert.ok(!/not-hata|not-ok|not-uyari/.test(YY));
});

test('C4-2: sonuç kutusu eylem satırının hemen üstünde; mevcut hata metinleri aynen', () => {
  const a = YY.indexOf('kart.appendChild(hata);'), b = YY.indexOf('kart.appendChild(cikti);'), c2 = YY.indexOf('kart.appendChild(uzP);'), d = YY.indexOf('kart.appendChild(ey);');
  assert.ok(a < b && b < c2 && c2 < d);
  for (const s of ["not_connected:T('Bağlı LinkedIn hesabı yok. Önce hesabını bağla.'", "duplicate:T('Bu metin bu hesapta zaten planlı ya da yayınlanmış.'",
    "state:T('Bu gönderinin durumu bu arada değişti. Güncel hâlini görmek için yenile.'", "network:T('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.'",
    "plan_required:T('Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.'", "size:T('Medya dosyası 25 MB sınırını aşıyor."]) assert.ok(YY.includes(s), s);
});

/* ---------------- C8-3: 25 MB ön uyarı ---------------- */
test('C8-3: 25 MB üstü video/PDF otomatikte önceden söylenir; birincil etkin; yayında medya yüklenmez, yalnız metin gider', async () => {
  const MB = 1048576;
  const vaka = [
    [{ id: 'ek-v', tur: 'video', ad: 'lansman.mp4', mime: 'video/mp4', boyut: 31 * MB }, 'Video 25 MB’tan büyük; otomatik paylaşımda yalnız metin gider. Kendin paylaşırsan video iner.',
      'The video is larger than 25 MB; auto-post sends the text only. If you post yourself, the video downloads.'],
    [{ id: 'ek-b', tur: 'belge', ad: 'rapor.pdf', mime: 'application/pdf', boyut: 26 * MB, sayfa: 40 }, 'PDF 25 MB’tan büyük; otomatik paylaşımda yalnız metin gider. Kendin paylaşırsan PDF iner.',
      'The PDF is larger than 25 MB; auto-post sends the text only. If you post yourself, the PDF downloads.']
  ];
  for (const [ek, tr, enM] of vaka) {
    for (const en of [false, true]) {
      const t = kur({ en, ek });
      await bekleN();
      t.oto();
      const med = t.kart.querySelector('p.li-yy-medya').textContent;
      assert.equal(med, (en ? 'Posted automatically on your connected LinkedIn account. ' : 'Bağlı LinkedIn hesabında kendiliğinden yayınlanır. ') + (en ? enM : tr));
      assert.equal(gb(t).getAttribute('aria-disabled'), null, 'birincil etkin');
      assert.equal(t.kart.querySelector('p.li-yy-belge').hidden, true, 'gitmeyen belgenin başlığı gösterilmez');
      gb(t).click(); await bekleN();
      assert.equal(t.say('POST /publish/media'), 0, 'yükleme denenmez');
      const g = t.govdeler.find(([y]) => y === '/publish/jobs')[1];
      assert.equal(g.media_url, undefined); assert.equal(g.platform_opts, undefined);
      assert.ok(cik(t).querySelector('div.li-yy-ozet'));
      // kendin paylaşta dosya iner (hızlı cümlesi değişmez)
      t.siraYap(1); t.hizli();
      assert.ok(t.kart.querySelector('p.li-yy-medya').textContent.endsWith(ek.tur === 'video' ? (en ? ' The attached video downloads.' : ' Ekli video iner.') : (en ? ' The attached PDF document downloads.' : ' Ekli PDF belgesi iner.')));
    }
  }
  // sınırda (tam 25 MB) ve karusel (PDF boyutu dönüşümden sonra belli) ön uyarı yok
  for (const ek of [{ id: 'ek-v', tur: 'video', ad: 'a.mp4', mime: 'video/mp4', boyut: 25 * MB }, { id: 'ek-k', tur: 'karusel', ad: 'k', mime: 'image/png', sayfa: 5, boyut: 90 * MB }]) {
    const t = kur({ ek });
    await bekleN();
    t.oto();
    assert.ok(!/25 MB/.test(t.kart.textContent), ek.tur);
  }
  assert.match(govde(YY, 'function medyaDurum('), /if\(\(e\.tur==='video'\|\|e\.tur==='belge'\)&&Number\(e\.boyut\)>MEDYA_MAX\)return \{f:null,neden:'buyuk',e:e\};/);
  assert.match(YY, /MEDYA_MAX=25\*1048576,/);
  // gönderim sırasındaki 'size' dalı korunur (karusel PDF'i)
  assert.match(govde(YY, 'function yukle('), /if\(b\.size>MEDYA_MAX\)return Promise\.reject\(\{kod:'size'\}\);/);
});

/* ---------------- C8-2: belge başlığı ---------------- */
test('C8-2: PDF biçiminde belge başlığı salt okunur (metnin ilk satırı); metin değişince güncellenir; çoklu görselde ve kendin paylaşta yok', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, ek: { id: 'ek-b', tur: 'belge', ad: 'ceyrek-raporu.pdf', mime: 'application/pdf', boyut: 1000, sayfa: 3 } });
    await bekleN();
    const bb = t.kart.querySelector('p.li-yy-belge');
    assert.equal(bb.hidden, true, 'kendin paylaşta yok');
    t.oto();
    assert.equal(bb.hidden, false);
    assert.equal(bb.tagName, 'P', 'salt okunur satır (girdi değil)');
    assert.equal(bb.textContent, (en ? 'Document title (first line of the text): ' : 'Belge başlığı (metnin ilk satırı): ') + 'Geçen çeyrek 9 müşteri kaybettik.');
    assert.equal(bb.querySelector('span.li-yy-belge-ad').textContent, 'Geçen çeyrek 9 müşteri kaybettik.');
    // yeri: medya satırının hemen altı
    const kids = t.kart.children;
    assert.equal(kids.indexOf(bb), kids.indexOf(t.kart.querySelector('p.li-yy-medya')) + 1);
    t.metinYap('  <Yeni>   başlık  \nikinci');
    assert.equal(bb.querySelector('span.li-yy-belge-ad').textContent, 'Yeni başlık', 'belgeBaslik türetimi (< > atılır, boşluk sadeleşir)');
    t.hizli();
    assert.equal(bb.hidden, true);
  }
  // karusel: biçim seçimi görünürken seçimin içinde; Çoklu görselde gizli
  const t = kur({ ek: { id: 'ek-k', tur: 'karusel', ad: 'k', mime: 'image/png', sayfa: 5, boyut: 1000 } });
  await bekleN();
  t.oto();
  const bb = t.kart.querySelector('p.li-yy-belge'), bf = t.kart.querySelector('fieldset.li-yy-bicim');
  assert.equal(bf.hidden, false);
  assert.equal(bb.parentNode, bf);
  assert.equal(bb.hidden, false);
  t.sec('li-yy-b-coklu');
  assert.equal(bb.hidden, true);
  t.sec('li-yy-b-pdf');
  assert.equal(bb.hidden, false);
  // yükleme kapalıyken (yalnız metin) başlık yok
  const t3 = kur({ liste: { ...LISTE_ACIK, media_upload: false }, ek: { id: 'ek-b', tur: 'belge', ad: 'a.pdf', mime: 'application/pdf', boyut: 1000 } });
  await bekleN();
  t3.oto();
  assert.equal(t3.kart.querySelector('p.li-yy-belge').hidden, true);
  // gönderilen başlık gösterilenle aynı türetim
  assert.match(govde(YY, 'function belgeYaz('), /belgeBaslik\(k\.metin\(\),e\)/);
  assert.match(govde(YY, 'function medyaHazirla('), /var bas=belgeBaslik\(metin,e\)/);
  assert.ok(!YY.includes('Belge başlığı metnin ilk satırıdır.'), 'cümle tekrarı kalktı (başlık ayrı satırda)');
});

/* ---------------- CSS, değişmeyen, ?v ---------------- */
test('CSS: özette seçimler gizli; sonuç kutusu kit ck-uyari; belge başlığı değeri --ink kalın; amber yok', () => {
  const l6 = CSS.slice(CSS.indexOf('L6 · Otomatik paylaşım sonrası'), CSS.indexOf('/* ================= tas3 · Sahne önde'));
  const k = l6.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(k, /\.li-yayin\.li-yy--ozet :is\(\.li-yy-yol,\.li-yy-medya,\.li-yy-kilit,\.li-yy-zaman,\.li-yy-bicim,\.li-yy-belge,\.li-yy-hata,\.li-yy-uzun\)\{display:none\}/);
  assert.match(k, /\.li-yayin \.li-yy-belge-ad\{color:var\(--ink\);font-weight:var\(--w-600\)\}/);
  assert.ok(!/accent|brand|opacity|!important/.test(k));
  assert.match(KURAL_CSS, /\.li-yayin \.li-yy-cikti:empty\{display:none\}/);
  assert.ok(!/\.li-yy-cikti:focus/.test(KURAL_CSS), 'çıktı kutusu odak almaz');
});

test('Değişmeyen: publish.js cancel ucu ve sahiplik; duplicate koruması; istemcide satır içi stil / HTML dizesi yok', () => {
  assert.match(PUB, /else if \(act === "cancel"\) \{/);
  assert.match(PUB, /const job = await own\(c, id\);/);
  assert.match(YY, /api\('POST','\/publish\/jobs\/'\+jid\+'\/cancel',\{\}\)/);
  const kod = YY.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|style=/.test(kod));
});

test('L6 ?v: studyo-linkedin.css f64, -yayin.js f30 (TR + EN tek sürüm, eski sürüm yok)', () => {
  for (const [ad, s] of [['TR', TR], ['EN', EN]]) {
    for (const [d, v] of [['studyo-linkedin.css', 'f70'], ['studyo-linkedin-yayin.js', 'f36']]) {
      const hepsi = s.match(new RegExp(d.replace(/[.-]/g, '\\$&') + '\\?v=[a-z0-9]+', 'g')) || [];
      assert.deepEqual(hepsi, [d + '?v=' + v], ad + ' ' + d);
    }
  }
});

/* ---------------- ykux6 (B4 a): tek zaman kaynağı — saat dilimi matrisi ---------------- */
const TZ_MATRIS = ['Europe/Istanbul', 'UTC', 'America/New_York', 'Asia/Shanghai'];
async function tzIle(tz, f) { const e = process.env.TZ; process.env.TZ = tz; try { return await f(); } finally { if (e === undefined) delete process.env.TZ; else process.env.TZ = e; } }
/* 3 gün sonrasının İstanbul tarihi (YYYY-MM-DD), saat dilimi bağımsız */
const istGun = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
/* cihaz − İstanbul (dakika); İstanbul bölgesinde 0 */
const farkDk = (tz, ms) => (tz === 'Europe/Istanbul' ? 0 : -new Date(ms).getTimezoneOffset() - 180);
const farkTr = (dk) => (dk ? 'Senin saatin ' + Math.abs(dk) / 60 + ' saat ' + (dk > 0 ? 'ileride.' : 'geride.') : '');

test('ykux6: 4 bölgede aynı gün/saat → aynı run_at (+03:00), aynı düğme, toast ve özet; ipucu İstanbul saati; fark satırı yalnız İstanbul dışında', async () => {
  const v = istGun(Date.now() + 3 * 864e5) + 'T12:00', runAt = v + ':00+03:00', ms = Date.parse(runAt);
  const gorulen = [];
  for (const tz of TZ_MATRIS) await tzIle(tz, async () => {
    const t = kur(); await bekleN();
    t.oto(); t.sec('li-yy-z-plan');
    const ti = t.id('li-yy-tarih'), fk = t.id('li-yy-tarih-fark');
    assert.equal(t.id('li-yy-tarih-ip').textContent, 'İstanbul saati (GMT+3). En erken 5 dakika sonrası, en geç 180 gün içinde.', tz);
    // min/max/varsayılan değer İstanbul duvar saati: +03:00 ile okununca şimdi + 5 dk / + 1 sa
    const ist = (x) => Date.parse(x + ':00+03:00') - Date.now();
    assert.ok(ist(ti.min) > 3 * 60000 && ist(ti.min) <= 5 * 60000, tz + ' min ' + ti.min);
    assert.ok(ist(ti.value) > 58 * 60000 && ist(ti.value) <= 60 * 60000, tz + ' varsayılan ' + ti.value);
    ti.value = v; ti.tetik('input');
    const dk = farkDk(tz, ms);
    assert.equal(fk.hidden, !dk, tz); assert.equal(fk.textContent, farkTr(dk), tz);
    assert.equal(ti.getAttribute('aria-describedby'), dk ? 'li-yy-tarih-ip li-yy-tarih-fark' : 'li-yy-tarih-ip', tz);
    const dugme = gb(t).textContent;
    gb(t).click(); await bekleN();
    const g = t.govdeler.find(([y]) => y === '/publish/jobs')[1];
    assert.equal(g.run_at, runAt, tz + ': POST gövdesi kuyruktaki gibi +03:00');
    assert.deepEqual(t.govdeler.find(([y]) => /\/approve$/.test(y))[1], { run_at: runAt }, tz + ': onay gövdesi de +03:00');
    gorulen.push([dugme, t.toast[0].metin, cik(t).querySelector('p.ck-uyari__baslik').textContent]);
  });
  for (const x of gorulen) assert.deepEqual(x, gorulen[0], 'her bölgede aynı metin');
  assert.match(gorulen[0][0], /12:00’de yayınla$/);
  assert.equal(gorulen[0][1], 'Planlandı: ' + tarihYaz(ms) + '.');
  assert.ok(gorulen[0][1].endsWith(' 12:00 (İstanbul).'), gorulen[0][1]);
  assert.equal(gorulen[0][2], 'Planlandı · ' + tarihYaz(ms));
});

test('ykux6: EN fark satırı ve ipucu (kuyruktaki ykux5 cümlesi); Hemen yolunda run_at da +03:00', async () => {
  await tzIle('Asia/Shanghai', async () => {
    const t = kur({ en: true }); await bekleN();
    t.oto(); t.sec('li-yy-z-plan');
    assert.equal(t.id('li-yy-tarih-ip').textContent, 'Istanbul time (GMT+3). At least 5 minutes from now, at most 180 days ahead.');
    assert.equal(t.id('li-yy-tarih-fark').textContent, 'Your clock is 5 hours ahead.');
    assert.equal(t.id('li-yy-tarih-fark').hidden, false);
  });
  await tzIle('America/New_York', async () => {
    const t = kur(); await bekleN();
    const once = Date.now(); await yayinla(t);
    const r = t.govdeler.find(([y]) => y === '/publish/jobs')[1].run_at;
    assert.match(r, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+03:00$/, r);
    assert.ok(Date.parse(r) >= once + 2 * 60000 - 1000 && Date.parse(r) <= Date.now() + 2 * 60000, 'Hemen: 2 dk sonrası (aynı an)');
  });
});

/* ---------------- hata4: onay, açılan işin görülen sürümüyle gider ---------------- */
const JOB = (ek = {}) => ({ id: 77, state: 'taslak', ozet: 'o1', run_at: '2027-01-02T09:00:00.000Z', ...ek });
const isYanit = (job, onay) => (yol) => (yol === '/publish/jobs' ? [200, { ok: true, job }] : /\/approve$/.test(yol) ? onay : null);
const onayGovde = (t) => t.govdeler.filter(([y]) => /\/approve$/.test(y)).map(([, g]) => g);

test('hata4: onay isteği işin özetini ve saatini gorulen ile gönderir; eski sunucuda (ozet yok) alan gitmez', async () => {
  const t = kur({ yanit: isYanit(JOB(), null) });
  await bekleN(); await yayinla(t);
  assert.deepEqual(onayGovde(t).map((g) => g.gorulen), [{ ozet: 'o1', run_at: '2027-01-02T09:00:00.000Z' }]);
  assert.equal(onayGovde(t)[0].run_at, t.govdeler.find(([y]) => y === '/publish/jobs')[1].run_at, 'seçilen saat aynen gider');
  const s = kur({ yanit: isYanit(JOB({ run_at: null }), null) });
  await bekleN(); await yayinla(s);
  assert.deepEqual(onayGovde(s)[0].gorulen, { ozet: 'o1', run_at: null });
  const e = kur();
  await bekleN(); await yayinla(e);
  assert.deepEqual(Object.keys(onayGovde(e)[0]), ['run_at']);
});

test('hata4: 409 changed → sessizce yeniden onaylanmaz; kart ne olduğunu söyler, kuyruğa yol verir, Yeniden dene yok', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, yanit: isYanit(JOB(), [409, { ok: false, error: 'changed', job: JOB({ ozet: 'o2' }) }]) });
    await bekleN(); t.oto(); gb(t).focus(); gb(t).click(); await bekleN();
    assert.equal(onayGovde(t).length, 1);
    assert.equal(t.belge.activeElement, cik(t).querySelector('a.li-yy-bag'), 'odak kuyruk bağlantısında: ikinci Enter aynı gönderiyi yeniden açmaz');
    assert.equal(t.toast.length, 0, 'başarı toast\'u yok');
    const m = cik(t).querySelector('p.ck-uyari__metin').textContent;
    assert.equal(m, en ? 'This post was changed on another screen, so it wasn’t approved. Check the current version in the queue.' : 'Bu gönderi başka bir ekranda değişti, o yüzden onaylanmadı. Güncel hâline kuyrukta bak.');
    assert.equal(cik(t).querySelector('button.li-yy-tekrar'), null);
    assert.equal(cik(t).querySelector('a.li-yy-bag').href, en ? '/en/publish-queue' : '/yayin-kuyrugu');
  }
});

/* ---------------- li2ux2: eylemden sonra doğru birincil ---------------- */
const lr = (t) => t.kart.querySelector('a.li-yy-yeniden');
// kartta görünen (kendisi ve ataları gizli olmayan) birincil adayları, DOM sırasıyla
const adaylar = (t) => t.kart.tum().filter((x) => x.getAttribute('data-birincil') !== null && x.getAttribute('data-birincil') !== undefined && !x.hidden && x.getAttribute('aria-disabled') !== 'true');
async function saatte(ms, f) { const g = Date.now; Date.now = () => ms; try { return await f(); } finally { Date.now = g; } }

test('li2ux2 CK-1: özet varken tek aday "Kuyrukta gör"; metin değişince yine paylaş düğmesi; gizlenen birincildeki odak görünene geçer', async () => {
  const t = kur();
  await bekleN();
  assert.deepEqual(adaylar(t), [gb(t)]);
  await yayinla(t);
  assert.deepEqual(adaylar(t), [kg(t)]);
  assert.equal(gb(t).hidden, true); assert.equal(lr(t).hidden, true);
  kg(t).focus();
  t.metinYap(METIN + ' Yeni cümle.');
  assert.deepEqual(adaylar(t), [gb(t)]);
  assert.equal(kg(t).hidden, true);
  assert.equal(t.belge.activeElement, gb(t));
  assert.equal(t.toast[0].odakGeri, gb(t), 'açık toast kapanınca odak o an görünen birincile');
});

test('li2ux2 CK-3: özet Hemen / Planla türünü söyler; sekmeye dönünce aynı tür; türü olmayan kayıt nötr', async () => {
  for (const en of [false, true]) {
    const t = kur({ en });
    await bekleN(); await yayinla(t);
    const hemen = en ? 'Queued · it will be posted within 2 minutes' : 'Yayına alındı · 2 dakika içinde paylaşılır';
    const bas = () => cik(t).querySelector('p.li-yy-ozet-h').textContent;
    assert.equal(bas(), hemen);
    t.siraYap(1); assert.equal(cik(t).children.length, 0); assert.deepEqual(adaylar(t), [gb(t)]);
    t.siraYap(0); assert.equal(bas(), hemen, 'yeniden çizimde tür korunur'); assert.deepEqual(adaylar(t), [kg(t)]);
    const p = kur({ en });
    await bekleN(); p.oto(); p.sec('li-yy-z-plan'); gb(p).click(); await bekleN();
    p.siraYap(1); p.siraYap(0);
    assert.equal(cik(p).querySelector('p.li-yy-ozet-h').textContent, (en ? 'Scheduled · ' : 'Planlandı · ') + tarihYaz(runAt(p), en));
    const c = { T: (tr, e) => (en ? e : tr), istYaz: () => 'SAAT', Date };
    const b = vm.runInNewContext(govde(YY, 'function ozetBaslik(') + ';ozetBaslik', c);
    assert.equal(b({ ms: Date.now() + 9e5 }), (en ? 'Added to the queue · ' : 'Kuyruğa eklendi · ') + 'SAAT');
  }
});

test('li2ux2 Y-2: planlanan saat geçince özet sonucu kuyruğa yollar (zamanlayıcıyla ve sekmeye dönünce); kutu başarı tonunda değil', async () => {
  for (const en of [false, true]) {
    const t = kur({ en });
    await bekleN(); t.oto(); t.sec('li-yy-z-plan'); gb(t).click(); await bekleN();
    const gecti = en ? 'The publish time has passed; see the result in the queue' : 'Yayın saati geçti, sonucu kuyrukta gör';
    const ms = runAt(t), z = t.zamanlar.filter(([f, n]) => n > 30 * 60000 && !/kapat/.test(String(f)));
    assert.ok(z.length >= 1, 'özet için zamanlayıcı');
    await saatte(ms + 1000, () => { z[z.length - 1][0](); });
    const oz = cik(t).querySelector('div.li-yy-ozet');
    assert.equal(oz.querySelector('p.li-yy-ozet-h').textContent, gecti);
    assert.ok(!/ck-uyari--/.test(oz.className), 'sonucu bilmeden yeşil kutu yok');
    assert.equal(cik(t).querySelectorAll('div.li-yy-ozet').length, 1);
    assert.deepEqual(adaylar(t), [kg(t)]);
    const s = kur({ en });
    await bekleN(); await yayinla(s);
    await saatte(runAt(s) + 1000, () => { s.siraYap(1); s.siraYap(0); });
    assert.equal(cik(s).querySelector('p.li-yy-ozet-h').textContent, gecti);
  }
});

test('li2ux2 CK-5: hızlı paylaş sonrası adım kutusu birincilin üstünde; birincil "LinkedIn’i yeniden aç"; metin ya da yol değişince paylaş düğmesi döner', async () => {
  for (const en of [false, true]) {
    const t = kur({ en });
    await bekleN(); t.hizli(); gb(t).focus(); gb(t).click(); await bekleN();
    const hz = t.kart.querySelector('div.li-yy-hizli'), ey = t.kart.querySelector('div.li-yy-eylem');
    assert.equal(hz.hidden, false);
    assert.ok(t.kart.children.indexOf(hz) >= 0 && t.kart.children.indexOf(hz) < t.kart.children.indexOf(ey), 'adımlar düğmeden önce');
    assert.deepEqual(adaylar(t), [lr(t)]);
    assert.equal(lr(t).querySelector('span').textContent, en ? 'Open LinkedIn again' : 'LinkedIn’i yeniden aç');
    assert.equal(lr(t).rel, 'noopener'); assert.equal(lr(t).target, '_blank');
    assert.equal(t.belge.activeElement, lr(t), 'odak gizlenen düğmede kalmaz');
    t.k.yenile(); assert.deepEqual(adaylar(t), [lr(t)], 'aynı metinle yenilemede kalır');
    t.metinYap(METIN + ' Ek.');
    assert.equal(hz.hidden, true); assert.deepEqual(adaylar(t), [gb(t)]);
    gb(t).click(); await bekleN(); assert.deepEqual(adaylar(t), [lr(t)]);
    t.oto(); assert.equal(hz.hidden, true); assert.deepEqual(adaylar(t), [gb(t)]);
  }
});

test('li2ux2 CK-6: pencerenin açıldığını kesin söyleyen cümle yok; noopener duruyor', () => {
  assert.ok(!/yeni sekmede açıldı|opened in a new tab/.test(YY));
  assert.match(YY, /window\.open\(PAYLAS,'_blank','noopener'\)/);
  assert.match(YY, /Sekme gelmediyse “LinkedIn’i yeniden aç”a bas\./);
  assert.match(YY, /If the tab didn’t appear, press “Open LinkedIn again”\./);
});

test('li2ux2 CK-18: hesap bağlı değilken "Hesap bağla" DOM\'da ilk birincil aday; başka hatada bağlantı amber değil', async () => {
  for (const kod of ['not_connected', 'not_found', 'reconnect_required']) {
    const t = kur({ yanit: (yol) => (yol === '/publish/jobs' ? [409, { ok: false, error: kod }] : null) });
    await bekleN(); t.oto(); gb(t).focus(); gb(t).click(); await bekleN();
    const a = adaylar(t)[0];
    assert.ok(t.belge.activeElement === a, kod + ': odak yeni birincilde; ikinci Enter isteği yinelemez');
    assert.equal(a.tagName, 'A', kod); assert.equal(a.className, 'btn btn-ana li-yy-bir');
    assert.match(a.textContent, /^Hesap bağla|^Hesabı yeniden bağla|bağla/i);
    t.hizli(); assert.deepEqual(adaylar(t), [gb(t)], 'yol değişince hata ve birincili kalkar');
  }
  const d = kur({ yanit: (yol) => (yol === '/publish/jobs' ? [409, { ok: false, error: 'duplicate' }] : null) });
  await bekleN(); d.oto(); gb(d).focus(); gb(d).click(); await bekleN();
  // dalga1a: aynı metin zaten kuyruktaysa sıradaki iş kuyruktur (ayrıntı studyo-dalga1a.test.mjs)
  assert.ok(d.belge.activeElement === adaylar(d)[0] && adaylar(d)[0].className.includes('li-yy-kuyruga'), 'duplicate: odak kuyruk bağlantısında');
  const o = kur({ yanit: (yol) => (/\/submit$/.test(yol) ? [500, { ok: false, error: 'server' }] : null) });
  await bekleN(); o.oto(); gb(o).focus(); gb(o).click(); await bekleN();
  assert.ok(o.belge.activeElement === gb(o), 'öteki hatada odak yerinde');
  assert.deepEqual(adaylar(o), [gb(o)]);
  assert.ok(cik(o).querySelector('a.li-yy-bag'));
});

/* ---------------- li2ux4: planla ve gönderim dürüst ---------------- */
const GUN = 864e5;
const tarihGir = (t, ms, olay = 'input') => { const ti = t.id('li-yy-tarih'); ti.value = istGun(ms) + 'T12:00'; ti.tetik(olay); return ti; };
const planAc = async (o) => { const t = kur(o); await bekleN(); t.oto(); t.sec('li-yy-z-plan'); return t; };
const post = (t) => t.istek.filter((x) => /^POST/.test(x)).length;

test('li2ux4 CK-13 + CK-12: tarih düzelince hata, aria-invalid ve hata bağı tek olayda kalkar (input ya da change)', async () => {
  for (const olay of ['input', 'change']) {
    const t = await planAc();
    const ti = tarihGir(t, Date.now() - 3 * GUN), h = t.id('li-yy-hata');
    gb(t).click(); await bekleN();
    assert.equal(post(t), 0); assert.equal(h.hidden, false);
    assert.equal(ti.getAttribute('aria-invalid'), 'true');
    assert.ok(ti.getAttribute('aria-describedby').split(' ').includes('li-yy-hata'));
    tarihGir(t, Date.now() + 3 * GUN, olay);
    assert.equal(h.hidden, true, olay); assert.equal(h.textContent, '');
    assert.equal(ti.getAttribute('aria-invalid'), null);
    assert.ok(!ti.getAttribute('aria-describedby').split(' ').includes('li-yy-hata'));
  }
});

const VIDEO = { id: 'ek-v', tur: 'video', ad: 'a.mp4', mime: 'video/mp4', boyut: 1000 };
const etiket = (t) => gb(t).querySelector('span').textContent;
const tipMetni = (t) => t.id('li-yy-tarih-ip').textContent;
const maxGun = (t) => (Date.parse(t.id('li-yy-tarih').max + ':00+03:00') - Date.now()) / GUN;

test('li2ux4 Y-1: medya varken sınır 6 gün; aşan tarih istemcide yakalanır, istek gitmez; medyasızda 180 gün aynen', async () => {
  for (const en of [false, true]) {
    const t = await planAc({ en, ek: VIDEO });
    assert.ok(maxGun(t) > 5.99 && maxGun(t) < 6.01, String(maxGun(t)));
    assert.equal(tipMetni(t), en ? 'Istanbul time (GMT+3). At least 5 minutes from now, at most 6 days ahead because the post has media.' : 'İstanbul saati (GMT+3). En erken 5 dakika sonrası; medya ekli olduğu için en geç 6 gün içinde.');
    tarihGir(t, Date.now() + 20 * GUN);
    assert.equal(etiket(t), en ? 'Schedule' : 'Planla');
    gb(t).click(); await bekleN();
    assert.equal(post(t), 0, 'istek yok');
    assert.equal(t.id('li-yy-hata').textContent, en ? 'A post with media can be scheduled at most 6 days ahead. Pick a closer day.' : 'Medyalı gönderi en fazla 6 gün sonrasına planlanabilir. Daha yakın bir gün seç.');
    assert.equal(t.belge.activeElement, t.id('li-yy-tarih'));
    tarihGir(t, Date.now() + 4 * GUN);
    gb(t).click(); await bekleN();
    assert.equal(t.say('POST /publish/jobs'), 1, 'sınır içinde gider');
    const m = await planAc({ en });
    assert.ok(maxGun(m) > 179.9 && maxGun(m) < 180.1);
    assert.ok(tipMetni(m).includes(en ? 'at most 180 days ahead.' : 'en geç 180 gün içinde.'));
    tarihGir(m, Date.now() + 20 * GUN);
    gb(m).click(); await bekleN();
    assert.equal(m.say('POST /publish/jobs'), 1);
  }
});

test('li2ux4 Y-1: istemci sınırı sunucununkiyle aynı (publish-media.js MEDIA_PLAN_DAYS)', async () => {
  const { MEDIA_PLAN_DAYS } = await import('./publish-media.js');
  assert.match(YY, new RegExp('var medyaGun=' + MEDIA_PLAN_DAYS + ';'));
});

test('li2ux4 Y-1: tarih seçildikten sonra medya eklenirse neden hemen görünür; medya kalkınca hata da kalkar', async () => {
  const t = await planAc(); const h = t.id('li-yy-hata');
  tarihGir(t, Date.now() + 20 * GUN);
  assert.equal(h.hidden, true);
  t.ekKoy(VIDEO);
  assert.equal(h.hidden, false); assert.match(h.textContent, /en fazla 6 gün/);
  assert.equal(etiket(t), 'Planla');
  t.ekKoy(null);
  assert.equal(h.hidden, true); assert.equal(t.id('li-yy-tarih').getAttribute('aria-invalid'), null);
});

test('li2ux4 Y-1: sunucu max_days dönerse alan altı hata, ipucu ve seçici aynı sayıyı söyler (TR + EN, tekil)', async () => {
  for (const en of [false, true]) for (const n of [4, 1]) {
    const t = await planAc({ en, ek: VIDEO, yanit: (yol) => (/approve$/.test(yol) ? [400, { ok: false, error: 'run_at', max_days: n }] : null) });
    tarihGir(t, Date.now() + 5 * GUN);
    gb(t).click(); await bekleN();
    const k = t.id('li-yy-hata').textContent;
    const gun = en ? n + (n === 1 ? ' day ' : ' days ') : n + ' gün ';
    assert.ok(k.includes((en ? 'at most ' : 'en fazla ') + gun), k);
    assert.ok(!/180/.test(k), k);
    assert.ok(tipMetni(t).includes((en ? 'at most ' : 'en geç ') + gun), tipMetni(t));
    assert.ok(Math.abs(maxGun(t) - n) < 0.01);
    // aynı tarih ikinci kez denenmez
    const once = post(t);
    gb(t).click(); await bekleN();
    assert.equal(post(t), once);
  }
});

test('li2ux4 Y-1 inceleme: max_days reddinde "daha yakın gün" yalnız tarih alanında; kutu işin nerede kaldığını söyler; tarih düzelince bayat cümle kalmaz', async () => {
  for (const en of [false, true]) {
    const t = await planAc({ en, ek: VIDEO, yanit: (yol) => (/approve$/.test(yol) ? [400, { ok: false, error: 'run_at', max_days: 4 }] : null) });
    tarihGir(t, Date.now() + 5 * GUN);
    gb(t).focus(); gb(t).click(); await bekleN();
    const h = t.id('li-yy-hata'), ti = t.id('li-yy-tarih'), bayat = en ? /closer day/ : /Daha yakın/;
    const kal = en ? 'The post stayed in the queue awaiting approval.' : 'Gönderi onay bekliyor olarak kuyrukta kaldı.';
    assert.equal(h.hidden, false); assert.match(h.textContent, bayat);
    assert.equal(ti.getAttribute('aria-invalid'), 'true');
    assert.equal(cik(t).querySelector('.ck-uyari__metin').textContent, kal);
    assert.ok(cik(t).querySelector('a.li-yy-bag'));
    assert.equal(t.durum[t.durum.length - 1], kal);
    assert.equal(t.belge.activeElement, ti, 'odak düzeltilecek alanda');
    tarihGir(t, Date.now() + 3 * GUN);
    assert.equal(h.hidden, true); assert.doesNotMatch(cik(t).textContent, bayat);
    assert.equal(cik(t).querySelector('.ck-uyari__metin').textContent, kal, 'iş hâlâ kuyrukta');
  }
});

test('li2ux4 inceleme: tarih kutuda reddedildiyse (istemci saati farklı) tarih değişince neden kalkar', async () => {
  for (const [yol, kal] of [[/approve$/, 'Gönderi onay bekliyor olarak kuyrukta kaldı.'], [/jobs$/, null]]) {
    const t = await planAc({ ek: VIDEO, yanit: (y, m) => (m === 'POST' && yol.test(y) ? [400, { ok: false, error: 'run_at' }] : null) });
    tarihGir(t, Date.now() + 3 * GUN);
    gb(t).click(); await bekleN();
    assert.ok(cik(t).querySelector('.ck-uyari--hata'));
    tarihGir(t, Date.now() + 2 * GUN);
    const p = cik(t).querySelector('.ck-uyari__metin');
    assert.equal(p ? p.textContent : null, kal);
  }
});

test('li2ux4 CK-17 inceleme: gönderim sürerken başka taslağa geçildiyse hata o taslağın kartına yazılmaz; toast gönderiyi adıyla söyler', async () => {
  for (const en of [false, true]) {
    // iş açılmadan red: yeniden deneme yok (ekrandaki taslak başka), kuyruk yolu da yok
    const t = kur({ en, yanit: (yol, m) => (m === 'POST' && yol === '/publish/jobs' ? [500, { ok: false, error: 'server' }] : null) }); await bekleN(); t.oto();
    gb(t).click(); t.siraYap(1); await bekleN();
    assert.equal(cik(t).textContent, ''); assert.equal(t.id('li-yy-hata').hidden, true);
    assert.equal(t.toast.length, 1);
    assert.equal(t.toast[0].tur, 'hata'); assert.equal(t.toast[0].eylem, undefined);
    assert.ok(t.toast[0].metin.startsWith(en ? 'The other draft couldn’t be posted. ' : 'Öteki taslak paylaşılamadı. '), t.toast[0].metin);
    assert.equal(gb(t).getAttribute('aria-busy'), null);
    // sekmenin adı varsa toast onu söyler
    const ad = kur({ en, yanit: (yol, m) => (m === 'POST' && yol === '/publish/jobs' ? [500, { ok: false, error: 'server' }] : null) }); await bekleN(); ad.oto();
    const asil = ad.belge.getElementById; ad.belge.getElementById = (i) => (i === 'sekme-0' ? { firstChild: { nodeType: 3, nodeValue: 'Liste' } } : asil.call(ad.belge, i));
    gb(ad).click(); ad.siraYap(1); await bekleN();
    assert.ok(ad.toast[0].metin.startsWith(en ? 'The “Liste” draft couldn’t be posted. ' : '“Liste” taslağı paylaşılamadı. '), ad.toast[0].metin);
    // iş açıldıktan sonra red: kuyruğa yol
    const u = kur({ en, yanit: (yol) => (/approve$/.test(yol) ? [500, { ok: false, error: 'server' }] : null) }); await bekleN(); u.oto();
    gb(u).click(); u.nesilArttir(); await bekleN();
    assert.equal(cik(u).textContent, ''); assert.equal(u.toast[0].eylem, en ? 'See in the queue' : 'Kuyrukta gör');
    u.toast[0].eylemFn(); assert.match(u.loc.href, /kuyrug|queue/);
    // aynı taslakta yalnız ek değiştiyse hata kartta kalır
    const v = kur({ en, yanit: (yol, m) => (m === 'POST' && yol === '/publish/jobs' ? [500, { ok: false, error: 'server' }] : null) }); await bekleN(); v.oto();
    gb(v).click(); v.ekKoy(VIDEO); await bekleN();
    assert.ok(cik(v).querySelector('.ck-uyari--hata')); assert.equal(v.toast.length, 0);
  }
});

test('li2ux4 CK-15: boş, geçmiş, çok yakın ve çok ileri ayrı neden söyler', async () => {
  const BEK = { tr: ['Gün ve saati seç.', 'Bu saat geçti. İleri bir saat seç.', 'Bu saat çok yakın. En az 5 dakika sonrasını seç.', 'En fazla 180 gün sonrası seçilebilir. Daha yakın bir gün seç.'],
    en: ['Pick a day and time.', 'This time has passed. Pick a later time.', 'This time is too soon. Pick a time at least 5 minutes from now.', 'You can pick at most 180 days ahead. Pick a closer day.'] };
  await saatte(Date.parse('2026-12-01T12:00:00+03:00'), async () => {
    for (const en of [false, true]) {
      const t = await planAc({ en }), ti = t.id('li-yy-tarih');
      const m = [];
      for (const v of ['', '2026-12-01T11:00', '2026-12-01T12:02', '2027-08-01T12:00']) {
        ti.value = v; ti.tetik('input');
        assert.equal(etiket(t), en ? 'Schedule' : 'Planla', 'CK-14: ' + v);
        gb(t).click(); await bekleN(); m.push(t.id('li-yy-hata').textContent);
      }
      assert.deepEqual(m, BEK[en ? 'en' : 'tr']); assert.equal(post(t), 0);
      ti.value = '2027-01-05T10:00'; ti.tetik('input');
      assert.equal(etiket(t), en ? 'Publish on 5 Jan 2027 at 10:00' : '5 Oca 2027 10:00’da yayınla', 'CK-14: yıl farklıysa yazılır');
    }
  });
});

test('li2ux4 CK-16: gönderirken düğmenin adı durur, aşama yanında yazar; ikinci tık ikinci istek açmaz; bitince aşama kalkar', async () => {
  for (const en of [false, true]) {
    const t = kur({ en, ek: VIDEO }); await bekleN(); t.oto();
    const ad = etiket(t), a = t.id('li-yy-asama');
    assert.equal(a.hidden, true);
    gb(t).click();
    assert.equal(gb(t).getAttribute('aria-busy'), 'true');
    assert.equal(etiket(t), ad); assert.equal(gb(t).getAttribute('aria-label'), null);
    assert.equal(a.hidden, false); assert.equal(a.textContent, en ? 'Uploading the media…' : 'Medya yükleniyor…');
    assert.equal(a.getAttribute('role'), null, 'S.durum duyurur; ikinci canlı bölge yok');
    t.siraYap(1); assert.equal(etiket(t), ad, 'taslak sekmesi değişse de');
    t.siraYap(0);
    gb(t).click(); gb(t).click(); await bekleN(20);
    assert.equal(t.say('POST /publish/jobs'), 1);
    assert.equal(a.hidden, true); assert.equal(gb(t).getAttribute('aria-busy'), null);
    assert.deepEqual(t.durum, en ? ['Uploading the media…', 'Adding the LinkedIn post to the queue…'] : ['Medya yükleniyor…', 'LinkedIn gönderisi kuyruğa ekleniyor…']);
  }
});

test('li2ux4 CK-17: gönderim sürerken yol, zaman ve tarih kilitli; bitince (hatada da) açılır', async () => {
  const t = await planAc({ yanit: (yol) => (yol === '/publish/jobs' ? [503, { ok: false, error: 'not_ready' }] : null) });
  const alan = ['li-yy-z-hemen', 'li-yy-z-plan', 'li-yy-tarih'].map(t.id), yol = ['li-yy-k-hizli', 'li-yy-k-oto'].map(t.id);
  const ad = etiket(t);
  t.id('li-yy-tarih').focus();
  gb(t).click();
  assert.deepEqual(alan.map((x) => !!x.disabled), [true, true, true]);
  assert.deepEqual(yol.map((x) => x.getAttribute('aria-disabled')), ['true', 'true']);
  assert.equal(t.belge.activeElement, gb(t), 'odak kilitlenen alanda kalmaz');
  t.hizli();
  assert.equal(t.id('li-yy-k-oto').getAttribute('aria-checked'), 'true', 'yol değişmez'); assert.equal(etiket(t), ad);
  await bekleN();
  assert.deepEqual(alan.map((x) => !!x.disabled), [false, false, false]);
  assert.ok(yol.every((x) => x.getAttribute('aria-disabled') !== 'true'));
  t.hizli(); assert.equal(t.id('li-yy-k-hizli').getAttribute('aria-checked'), 'true');
});

test('li2ux4 CK-16/17 CSS: süren düğme sönük kuralının dışında; simge yalnız hareket serbestken döner; aşama satırı', () => {
  const C = readFileSync(new URL('../../sites/app.socialmediacorner.co/assets/studyo-linkedin.css', import.meta.url), 'utf8');
  const n = C.match(/\.btn\.li-yy-gonder:is\(:disabled,\[aria-disabled="true"\]\)[^{]*\{/g);
  assert.equal(n.length, 2, 'açık/koyu + forced-colors');
  for (const x of n) assert.ok(x.includes(':not([aria-busy="true"])'), x);
  assert.match(C, /@media \(prefers-reduced-motion:no-preference\)\{\.li-yayin \.btn\.li-yy-gonder\[aria-busy="true"\] \.ikon\{animation:st-don var\(--sure-1000\) linear infinite\}\}/);
  assert.match(C, /\.li-yayin \.li-yy-asama\{flex:1 1 10em;min-width:0;margin:0;align-self:center;color:var\(--ink2\)\}/);
  assert.match(C, /@media \(max-width:768px\)\{\.li-yayin \.li-yy-asama\{flex:0 0 100%;order:1\}\}/);
  // seçili bölüm soluklaşmaz: forced-colors'ta Highlight üstünde GrayText okunmuyordu
  assert.ok(C.includes('.li-yy-sec:not([aria-checked="true"]){color:var(--ink2);cursor:progress}'));
  assert.ok(C.includes('.li-yayin input.st-girdi:disabled{background:var(--sunken)'));
  // inceleme: seçili bölüm sönük kuralını (aria-disabled) yener; kapalı tarih alanı forced-colors'ta GrayText
  assert.ok(C.includes('.li-yayin:has(.li-yy-gonder[aria-busy="true"]) .li-yy-seg>[role="radio"][aria-checked="true"]:is([aria-disabled="true"],:hover){color:var(--ink);cursor:progress}'));
  assert.ok(C.includes('.li-yayin input.st-girdi:disabled{color:GrayText;border-color:GrayText}'));
  assert.ok(C.includes('.li-yy-seg>[role="radio"][aria-disabled="true"]:not([aria-checked="true"]) span:not(.ck-rozet),.li-yayin .cip input:disabled:not(:checked)+label{color:GrayText'));
});
