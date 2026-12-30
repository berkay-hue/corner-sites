// SMC AI Video AX4 (23.12, YOL av2ux "AX4 [A] Üretim beklemesi I"; ortak dil O4):
//   A 4.1: değersiz <progress> AV başlangıç formunda yok (kit 1.3.1'de :indeterminate yok; kit dosyası değişmez).
//   A 4.2: ADIMLAR + 6 sn setInterval kalktı; yerine Viral Pro deseninde aşama listesi (ol + aria-current="step" + dolu/boş nokta, 4 aşama,
//          aynı metinler) aivideo-asama.js'te (SmcAvAsama). Ekran okuyucu yalnız başta (kilit satırının metni) ve sonda duyurur;
//          20 sn sonra "Genelde 30–60 sn sürer; sayfadan ayrılma."; yaratıcı yol (OZ.kodlar) aynı listeyi kullanır.
//   A 4.4: kilit metni "Video hazırlanıyor. Değiştirmek istersen Vazgeç’e bas." ("sonraki videoya uygulanır" iddiası yok).
//   A 3.1: kilitli seçili çipte opacity:.7 yok; kilitli metin --ink2.
// aivideo.js f67, aivideo.css f47, aivideo-asama.js f1 (yeni).
// İnceleme (f68/f48/f2): süre notu yaratıcı yolda yok (basla uzun:false); yaratıcıda Vazgeç gizlenirken odak oradaysa kilit
//   satırına (kredi bilgisi okunur, odak gövdeye düşmez); etkin nokta nabzı en düşük .5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', _yazi: '', attrs: {}, hidden: false, parentNode: null }); }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
}
const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), SRC = oku('assets/aivideo-asama.js');
const AS = req(KOK + 'assets/aivideo-asama.js');

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    if (c === '/' && src[j + 1] === '*') { const e = src.indexOf('*/', j + 2); j = e < 0 ? src.length : e + 1; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const B = kes(JS, 'function baslangic(');

/* sahte saat: setTimeout zinciri elle ilerler; aynı anda en çok bir bekleyen zamanlayıcı */
function ortam(EN = false) {
  const z = { t: 1000, l: [], kur: 0, en: 0 };
  const w = {
    setTimeout: (f, ms) => { z.kur++; const id = z.kur; z.l.push({ id, f, at: z.t + ms }); z.en = Math.max(z.en, z.l.length); return id; },
    clearTimeout: (id) => { z.l = z.l.filter((x) => x.id !== id); },
  };
  const now = Date.now; Date.now = () => z.t;
  const ilerle = (ms) => { const son = z.t + ms; for (;;) { z.l.sort((a, b) => a.at - b.at); const x = z.l[0]; if (!x || x.at > son) break; z.l.shift(); z.t = x.at; x.f(); } z.t = son; };
  const a = AS.kur({ d: { createElement: (ad) => new Dugum(ad) }, w, EN });
  const ol = a.kok.children[0], li = ol.children;
  const durum = () => li.map((x) => x.getAttribute('data-durum'));
  const not = () => a.kok.children.filter((x) => x.className.includes('av-asama-not'));
  return { a, ol, li, z, ilerle, durum, not, geri: () => { Date.now = now; } };
}

test('A 4.2 bileşen: ol + aria-label, 4 aşama aynı metinlerle; etkin aşamada aria-current="step" ve "…", bitenlerde yalnız ekran okuyucuya "(tamamlandı)"', () => {
  const o = ortam();
  try {
    assert.equal(o.a.kok.hidden, true, 'başta gizli');
    assert.equal(o.ol.tagName, 'OL'); assert.equal(o.ol.getAttribute('aria-label'), 'Hazırlık aşamaları');
    assert.deepEqual(AS.ASAMA.map((x) => x[0]), ['Konu inceleniyor', 'Sahneler kuruluyor', 'Zamanlama ayarlanıyor', 'Kalite kontrolü yapılıyor'], 'eski ADIMLAR metinleri (… etkin aşamada eklenir)');
    assert.deepEqual(AS.ASAMA.map((x) => x[1]), ['Reading your topic', 'Building the scenes', 'Setting the timing', 'Running quality checks']);
    o.a.basla({ ust: 3 });
    assert.equal(o.a.kok.hidden, false);
    assert.deepEqual(o.durum(), ['etkin', 'bekliyor', 'bekliyor', 'bekliyor']);
    assert.equal(o.li[0].getAttribute('aria-current'), 'step'); assert.equal(o.li[1].getAttribute('aria-current'), null);
    assert.equal(o.li[0].children[0].textContent, 'Konu inceleniyor…'); assert.equal(o.li[1].children[0].textContent, 'Sahneler kuruluyor');
    o.ilerle(10000);
    assert.deepEqual(o.durum(), ['bitti', 'etkin', 'bekliyor', 'bekliyor']);
    assert.equal(o.li[0].children[1].className, 'ck-gizli'); assert.equal(o.li[0].children[1].textContent, ' (tamamlandı)');
    assert.equal(o.li[0].getAttribute('aria-current'), null); assert.equal(o.li[1].getAttribute('aria-current'), 'step');
    assert.equal(o.li[0].children[0].textContent, 'Konu inceleniyor', 'biten aşamada … yok');
    o.ilerle(30000);
    assert.deepEqual(o.durum(), ['bitti', 'bitti', 'bitti', 'etkin']);
    o.ilerle(120000);
    assert.deepEqual(o.durum(), ['bitti', 'bitti', 'bitti', 'etkin'], 'son aşamada durur (sahte bitiş yok)');
    assert.equal(o.z.l.length, 0, 'son eşikten sonra zamanlayıcı kalmaz');
    assert.ok(o.z.en <= 1, 'aynı anda tek zamanlayıcı');
    o.a.bitir();
    assert.equal(o.a.kok.hidden, true); assert.deepEqual(o.durum(), ['bekliyor', 'bekliyor', 'bekliyor', 'bekliyor']);
    assert.ok(o.li.every((x) => x.getAttribute('aria-current') === null && x.children[1].textContent === ''));
  } finally { o.geri(); }
});

test('A 4.2 bileşen: 20 sn sonra tek satır süre notu; canlı bölge yok (duyuru aivideo.js\'te başta ve sonda); EN metinler', () => {
  const o = ortam();
  try {
    o.a.basla({ ust: 3 });
    const [msj, uz] = o.not();
    assert.equal(uz.hidden, true); assert.equal(msj.hidden, true);
    o.ilerle(19999); assert.equal(uz.hidden, true, '20 sn dolmadan görünmez');
    o.ilerle(1); assert.equal(uz.hidden, false); assert.equal(uz.textContent, 'Genelde 30–60 sn sürer; sayfadan ayrılma.');
    const tum = [o.a.kok, ...o.a.kok.hepsi(() => true)];
    assert.ok(tum.every((x) => !x.hasAttribute('aria-live') && !x.hasAttribute('role')), 'bileşende canlı bölge yok');
    o.a.bitir(); assert.equal(uz.hidden, true);
    o.a.basla({ ust: 3 }); assert.equal(uz.hidden, true, 'yeni iş süre notunu sıfırlar'); assert.deepEqual(o.durum(), ['etkin', 'bekliyor', 'bekliyor', 'bekliyor']);
  } finally { o.geri(); }
  const e = ortam(true);
  try {
    e.a.basla({ ust: 3 }); e.ilerle(21000);
    assert.equal(e.ol.getAttribute('aria-label'), 'Preparation steps');
    assert.equal(e.li[1].children[0].textContent, 'Building the scenes…'); assert.equal(e.li[0].children[1].textContent, ' (done)');
    assert.equal(e.not()[1].textContent, 'This usually takes 30–60 s; please stay on this page.');
  } finally { e.geri(); }
});

test('A 4.2 yaratıcı yol: plan isteğinde ilk aşamada kalır; plan gelince Sahneler aşaması + özel sahne sayacı listenin altında; geri gitmez', () => {
  const o = ortam();
  try {
    o.a.basla({ ust: 0 });
    o.ilerle(60000);
    assert.deepEqual(o.durum(), ['etkin', 'bekliyor', 'bekliyor', 'bekliyor'], 'plan isteği sürerken tahmini ilerleme yok');
    assert.equal(o.not()[1].hidden, false, 'ust:0 tek başına süre notunu kapatmaz');
    o.a.ilerle(1, 1); o.a.mesaj('Özel sahneler çiziliyor: 2/5 hazır');
    assert.deepEqual(o.durum(), ['bitti', 'etkin', 'bekliyor', 'bekliyor']);
    assert.equal(o.not()[0].hidden, false); assert.equal(o.not()[0].textContent, 'Özel sahneler çiziliyor: 2/5 hazır');
    o.ilerle(60000); assert.deepEqual(o.durum(), ['bitti', 'etkin', 'bekliyor', 'bekliyor'], 'kod kuyruğu sürerken aşama atlamaz');
    o.a.ilerle(0); assert.deepEqual(o.durum(), ['bitti', 'etkin', 'bekliyor', 'bekliyor'], 'geri gitmez');
    o.a.mesaj(''); assert.equal(o.not()[0].hidden, true);
  } finally { o.geri(); }
});

test('İnceleme: basla({uzun:false}) süre notunu hiç göstermez (yaratıcı yol dakikalar sürer); zamanlayıcı yalnız aşama eşiğine kurulur', () => {
  const o = ortam();
  try {
    o.a.basla({ ust: 0, uzun: false });
    assert.equal(o.z.l.length, 0, 'ust:0 + uzun:false: bekleyen zamanlayıcı yok');
    o.ilerle(120000); assert.equal(o.not()[1].hidden, true, '2 dk sonra da süre notu yok');
    o.a.ilerle(1, 1); o.ilerle(60000); assert.equal(o.not()[1].hidden, true, 'Sahneler aşamasında da yok');
    o.a.bitir(); o.a.basla({ ust: 3 }); o.ilerle(20000); assert.equal(o.not()[1].hidden, false, 'sonraki standart işte not yine görünür');
  } finally { o.geri(); }
});

test('A 4.1 + A 4.2 aivideo.js: ADIMLAR, 6 sn setInterval ve değersiz <progress> yok; liste düğme sırasının altında; tek başlangıç duyurusu, aşamalar duyurulmaz', () => {
  assert.ok(!JS.includes('ADIMLAR'), 'ADIMLAR kalktı');
  assert.ok(!B.includes("el('progress'"), 'başlangıç formunda <progress> yok');
  assert.ok(!/setInterval\([^)]*\},6000\)/.test(B), '6 sn zamanlayıcı yok');
  assert.ok(B.includes("var il=w.SmcAvAsama?w.SmcAvAsama.kur({d:d,w:w,EN:EN}):null;"));
  assert.ok(B.indexOf('f.appendChild(sira);') < B.indexOf('if(il)f.appendChild(il.kok);f.appendChild(adim);'), 'liste düğmenin altında (AX5 yapışkan satıra taşır)');
  assert.ok(B.includes('mesgulYap(gonder);if(il)il.basla({ust:yar?0:3,uzun:!yar});duyur(KB.u);'), 'başlangıçta tek duyuru: kilit satırının metni; yaratıcıda süre notu yok');
  assert.ok(kes(B, 'function bitir(){').includes('clearInterval(adimSaat);if(il)il.bitir();adim.hidden=true;'), 'bitir listeyi kapatır (başarı, hata, Vazgeç, bfcache)');
  assert.ok(B.includes('var iO=d.activeElement===iptal;iptal.hidden=true;kb.textContent=KB.k;if(iO){kb.tabIndex=-1;try{kb.focus()}catch(_){}}if(il)il.ilerle(1,1);'), 'yaratıcı: plan gelince Sahneler aşaması; Vazgeç gizlenirken odak kilit satırına (kredi bilgisi okunur)');
  assert.ok(B.includes('OZ.kodlar(r.film,y,pid,function(m){if(il)il.mesaj(m)})'), 'özel sahne sayacı duyurulmaz, listenin altında');
  const sub = kes(B, "f.addEventListener('submit',function(e){");
  const duy = sub.match(/duyur\([^;]*?\)/g) || [];
  /* duyur(planNot): üretim başlamadan pasif gerekçe (iş yok); üretimde yalnız başlangıç (KB.u) ve sonuç; hata/Vazgeç yolu yaz() ile tek duyuru */
  assert.equal(duy.length, 3, 'submit yolunda yalnız başlangıç ve sonuç duyurusu');
  assert.equal(duy[0], 'duyur(planNot)'); assert.equal(duy[1], 'duyur(KB.u)'); assert.ok(duy[2].startsWith("duyur(T('Video oluşturuldu: '"), duy[2]);
  assert.ok(B.includes("istek(govde,95000)"), '95 sn zaman aşımı değişmedi');
  assert.ok(B.includes('var kb=el(\'p\',\'ipucu av-kilit-bilgi\');') && !/kb\.setAttribute\('(role|aria-live)'/.test(B), 'kilit satırı canlı bölge değil (aynı metin iki kez okunmaz)');
});

test('A 4.4 kilit metni: "Video hazırlanıyor. Değiştirmek istersen Vazgeç’e bas." (TR ’), EN karşılığı; geliştirme ve yaratıcı metinleri aynı', () => {
  assert.ok(JS.includes("u:T('Video hazırlanıyor. Değiştirmek istersen Vazgeç’e bas.','Your video is being prepared. To change something, press Cancel.')"));
  assert.ok(!/sonraki videoya|apply to the next video/.test(JS));
  assert.ok(JS.includes("g:T('Form, sonuç hazır olunca yeniden açılır.'"));
  assert.ok(JS.includes("k:T('Sahneler hazırlanıyor; kredi harcandı"));
});

test('A 3.1 CSS: kilitli seçili çip soluklaşmaz (opacity:.7 yok), kilitli metin --ink2; AX4 bölümü dosya sonunda, hareket azaltma + forced-colors, ham renk yok', () => {
  assert.ok(!CSS.includes(':disabled:checked+label{opacity'), 'seçili + kilitli çipte opaklık yok');
  assert.ok(CSS.includes('form[data-av-kilit] .av-secici input:disabled+label{color:var(--ink2);cursor:not-allowed}'));
  const i = CSS.indexOf('/* ---------- AX4 (YOL O4'), j = CSS.indexOf('/* ---------- AX6 (YOL av2ux', i + 10);
  assert.ok(i > 0 && CSS.indexOf('/* ----------', i + 10) === j && j > i, 'AX4 bölümü dosya sonunda; ardından yalnız AX6 bölümü');
  const blok = CSS.slice(i, j);
  assert.ok(blok.includes('.av-asama[data-durum="etkin"]::before{border-color:var(--ink);animation:av-asama-nabiz var(--ck-dongu-parilti) ease-in-out infinite}'));
  assert.ok(blok.includes('@keyframes av-asama-nabiz{50%{opacity:.5}}'), 'nabız en düşük .5 (çerçeve ≥3:1)');
  assert.ok(blok.includes('@media (prefers-reduced-motion:reduce){.av-asama[data-durum="etkin"]::before{animation:none}}'));
  assert.ok(blok.includes('.av-asama[data-durum="bitti"]::before{border-color:var(--ink2);background:var(--ink2)}'));
  assert.ok(blok.includes('@media (forced-colors:active){.av-asama[data-durum="bitti"]::before{background:CanvasText}.av-asama[data-durum="etkin"]::before{border-color:Highlight}form[data-av-kilit] .av-secici .cip input:disabled:checked+label,form[data-av-kilit] .av-secici .cip input:disabled:checked+label small{color:HighlightText}}'), 'forced-colors: kilitli seçili çip Highlight üstünde HighlightText (ölçüm 1,67 → ≥4,5)');
  assert.ok(blok.includes('.av-asama-kap[hidden],.av-asama-not[hidden]{display:none}'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|z-index|!important|progress/i.test(blok.replace(/\/\*[\s\S]*?\*\//g, '')), 'ham renk / z-index / !important / çubuk kuralı yok');
});

test('?v: aivideo-asama.js f2 ayar-sekme ile aivideo.js f68 arasında, aivideo.css f48; eski ?v yok (TR + EN); satır bütçesi', () => {
  for (const f of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(f);
    assert.ok(H.includes('<script src="/assets/aivideo-ayar-sekme.js?v=f2" defer></script>\n<script src="/assets/aivideo-asama.js?v=f4" defer></script>\n<script src="/assets/aivideo-paylas.js?v=f2" defer></script>\n<script src="/assets/aivideo.js?v=f100" defer></script>'), f);
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f73">'), f);
    assert.equal((H.match(/aivideo-asama\.js/g) || []).length, 1, f);
    for (const e of ['aivideo.js?v=f66"', 'aivideo.css?v=f46"', 'aivideo.js?v=f67"', 'aivideo.css?v=f47"', 'aivideo-asama.js?v=f1"']) assert.ok(!H.includes(e), f + ' ' + e);
  }
  assert.match(SRC, /^\/\* aivideo-asama\.js\?v=f4 /);
  assert.ok(!/innerHTML|insertAdjacentHTML|style=|\.style\./.test(SRC), 'HTML dizesi / satır içi stil yok');
  assert.ok(JS.split('\n').length <= 843 + 1, 'aivideo.js net satır artmadı (AX2 sonrası 843)');
  assert.ok(SRC.split('\n').length <= 60, 'aivideo-asama.js küçük');
});
