// node --test src/smc-radar-on.test.mjs — Faz 13 (şerit B): Rakip Radarı ön yüzü.
// Statik: rakip-radar.js/css kuralları (CSP, hex yok, satır sınırı), yönlendirme listeleri (YOL, R_RE, DONUS_RE),
// yerel temizlik (YEREL_TAM smc-benzer), palet satırları, iki yeni HTML (tek h1, data-sayfa, ?v, diyalog kimlikleri).
// vm: studyo-kabuk.js benzerKonu (≤300, TR/EN önek) ve benzerAl geçerlilik (10 dk, tur eşleşmesi, silme).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const JS = oku('assets/rakip-radar.js');
const CSS = oku('assets/rakip-radar.css');
const HESAP = oku('assets/smc-hesap.js');
const UST = oku('assets/ust-hesap.js');
const KABUK = oku('assets/studyo-kabuk.js');
const PALET = oku('assets/palet-veri.js');
const SAYFA = { tr: oku('rakip-radari.html'), en: oku('en/competitor-radar.html') };

/* `bas` ile başlayan function … { … } gövdesini dengeli süslü parantezle kes (dize içi parantez yok sayılır) */
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const regexAl = (src, ad) => {
  const m = src.match(new RegExp(ad + '=(\\/\\^.*?\\$\\/)[,;]'));
  assert.ok(m, ad + ' bulunamadı');
  return vm.runInNewContext(m[1]);
};

test('rakip-radar.js: satır sınırı, CSP ve diyalogsuz onay yok', () => {
  assert.ok(JS.split('\n').length <= 900, 'rakip-radar.js 900 satırı aşmamalı');
  for (const yasak of ['confirm(', 'alert(', 'prompt(', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function']) {
    assert.ok(!JS.includes(yasak), 'rakip-radar.js içinde yasak: ' + yasak);
  }
  // ağ yalnız smc-hesap istek() üzerinden; dış adresler yalnız bağlantı hedefi (instagram/linkedin) ya da örnek veri (.example)
  for (const yasak of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'new Image', 'importScripts', 'WebSocket', 'EventSource']) {
    assert.ok(!JS.includes(yasak), 'rakip-radar.js doğrudan ağ kullanmamalı: ' + yasak);
  }
  for (const [, host] of JS.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
    assert.ok(/^(www\.)?(instagram|linkedin)\.com$|\.example$/.test(host), 'izinsiz dış alan: ' + host);
  }
  assert.match(JS, /window\.smcRadarBasla\s*=\s*function/);
  assert.match(JS, /sessionStorage\.setItem\('smc-benzer'/);
});

test('rakip-radar.css: ham renk yok, dokunma hedefi ve zorunlu renk kipi var', () => {
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(CSS), 'ham hex olmamalı');
  assert.ok(!/\b(rgb|rgba|hsl|hsla)\(/.test(CSS), 'ham rgb/hsl olmamalı');
  assert.match(CSS, /var\(--dokunma\)/);
  assert.match(CSS, /forced-colors/);
});

test('yönlendirme: smc-hesap YOL/R_RE ve kabuk DONUS_RE radar sayfalarını tanır', () => {
  assert.match(HESAP, /radar:\['\/rakip-radari','\/en\/competitor-radar'\]/);
  assert.match(HESAP, /SAYFA==='rakip-radar'\)\{ekran\('ana'\);if\(typeof window\.smcRadarBasla==='function'\)/);
  const R_RE = regexAl(HESAP, 'R_RE'), DONUS_RE = regexAl(KABUK, 'DONUS_RE');
  for (const re of [R_RE, DONUS_RE]) {
    for (const y of ['/rakip-radari', '/en/competitor-radar', '/chatbot', '/en/chatbot']) assert.ok(re.test(y), re + ' ' + y);
    for (const y of ['/rakip-radari/x', '//evil.example', '/rakip-radari.html?x', '/en/competitor-radarx']) assert.ok(!re.test(y), re + ' ' + y);
  }
});

test('yerel temizlik: smc-benzer iki dosyada da YEREL_TAM içinde', () => {
  for (const [ad, src] of [['smc-hesap.js', HESAP], ['ust-hesap.js', UST]]) {
    const m = src.match(/YEREL_TAM=(\[[^\]]*\])/);
    assert.ok(m, ad + ' YEREL_TAM yok');
    assert.ok(JSON.parse(m[1].replace(/'/g, '"')).includes('smc-benzer'), ad + ' smc-benzer silinmeli');
  }
});

test('palet: TR/EN Rakip Radarı satırları ve eş anlamlılar', () => {
  assert.ok(PALET.includes("['Otomasyon','Rakip Radarı','/rakip-radari']"));
  assert.ok(PALET.includes("['Automate','Competitor Radar','/en/competitor-radar']"));
  assert.match(PALET, /'\/rakip-radari':'[^']*rakip[^']*'/);
  assert.match(PALET, /'\/en\/competitor-radar':'[^']*competitor[^']*'/);
});

for (const dil of ['tr', 'en']) {
  const H = SAYFA[dil], TR = dil === 'tr';
  test(`${TR ? 'rakip-radari.html' : 'en/competitor-radar.html'}: yapı, ?v, CSP, diyaloglar`, () => {
    assert.match(H, new RegExp('<html lang="' + dil + '">'));
    assert.equal((H.match(/<h1\b/g) || []).length, 1, 'tek h1');
    assert.match(H, /<h1 id="h-radar" tabindex="-1">/);
    assert.match(H, /<body class="hs-govde" data-sayfa="rakip-radar" data-korumali>/);
    assert.match(H, /<main class="st-icerik" id="icerik" tabindex="-1" aria-busy="true" aria-labelledby="h-radar">/);
    assert.ok(H.includes('<div id="rr-kok"></div>'));
    assert.ok(H.includes(`<link rel="canonical" href="${TR ? '/rakip-radari' : '/en/competitor-radar'}">`));
    assert.ok(H.includes('<link rel="alternate" hreflang="tr" href="/rakip-radari">'));
    assert.ok(H.includes('<link rel="alternate" hreflang="en" href="/en/competitor-radar">'));
    assert.ok(H.includes('<link rel="alternate" hreflang="x-default" href="/rakip-radari">'));
    assert.ok(H.includes(TR ? '<a href="/en/competitor-radar" hreflang="en" lang="en" data-sabit>' : '<a href="/rakip-radari" hreflang="tr" lang="tr" data-sabit>'));
    // CSP: style= yok, satır içi script yok, yeni dış kaynak yok
    assert.ok(!/\sstyle=/.test(H), 'style= olmamalı');
    for (const s of H.match(/<script\b[^>]*>/g)) assert.match(s, /\ssrc="\//, 'satır içi script olmamalı: ' + s);
    assert.ok(!/<(script|link)\b[^>]*(src|href)="https?:/.test(H), 'dış script/stil olmamalı');
    assert.ok(!/\b(confirm|alert|prompt)\(/.test(H));
    // ?v
    const v = (yol) => { const m = H.match(new RegExp('"' + yol.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '\\?v=([^"]+)"')); return m && m[1] };
    assert.deepEqual({
      'rakip-radar.css': v('/assets/rakip-radar.css'), 'rakip-radar.js': v('/assets/rakip-radar.js'), 'smc-hesap.js': v('/assets/smc-hesap.js'),
      'ust-hesap.js': v('/assets/ust-hesap.js'), 'studyo.css': v('/assets/studyo.css'), 'studyo-hesap.css': v('/assets/studyo-hesap.css'),
      'panel.css': v('/assets/panel.css'), 'panel.js': v('/assets/panel.js'), 'tokens.css': v('/assets/tokens.css'), 'boot.css': v('/assets/boot.css'),
      'theme.js': v('/assets/theme.js'), 'hak-cip.js': v('/assets/hak-cip.js'),
    }, {
      'rakip-radar.css': 'f1', 'rakip-radar.js': 'f1', 'smc-hesap.js': 'f19', 'ust-hesap.js': 'f17', 'studyo.css': 'f17', 'studyo-hesap.css': 'f15',
      'panel.css': 'f17', 'panel.js': 'f17', 'tokens.css': 'f15', 'boot.css': 'f2', 'theme.js': 'f17', 'hak-cip.js': 'f12',
    });
    assert.ok(!/cms\.(css|js)|studyo-blog\.css/.test(H), 'cms/studyo-blog yüklenmemeli');
    assert.ok(H.indexOf('/assets/rakip-radar.js?v=f1" defer') < H.indexOf('/assets/smc-hesap.js?v=f19" defer'), 'rakip-radar.js smc-hesap.js\'ten önce (defer)');
    // menü: Chatbot'tan sonra aktif radar bağlantısı, başka aria-current yok
    const yol = TR ? '/rakip-radari' : '/en/competitor-radar', ad = TR ? 'Rakip Radarı' : 'Competitor Radar';
    const cb = H.indexOf(`href="${TR ? '/chatbot' : '/en/chatbot'}"`), rd = H.indexOf(`<a class="st-link" href="${yol}" aria-current="page" data-ipucu="${ad}" aria-label="${ad}">`);
    assert.ok(cb > 0 && rd > cb, 'radar bağlantısı Chatbot\'tan sonra');
    assert.equal((H.match(/aria-current="page"/g) || []).length, 1);
    // rakip-radar.js'in beklediği kimlikler
    for (const id of ['dlg-rr-firma', 'rr-firma-form', 'rr-firma-b', 'rr-ad', 'rr-site', 'rr-ig', 'rr-li', 'rr-ad-hata', 'rr-site-hata', 'rr-ig-hata', 'rr-li-hata', 'rr-firma-durum',
      'dlg-rr-kayit', 'rr-kayit-form', 'rr-kayit-b', 'rr-k-kanal-ig', 'rr-k-kanal-li', 'rr-k-kanal-ig-hata', 'rr-k-link', 'rr-k-link-hata', 'rr-k-metin', 'rr-k-metin-hata', 'rr-k-sayac', 'rr-k-tarih', 'rr-k-tarih-hata', 'rr-kayit-durum']) {
      assert.equal((H.match(new RegExp('\\sid="' + id + '"', 'g')) || []).length, 1, 'kimlik tek ve var: ' + id);
      assert.ok(id.startsWith('dlg-') || id.endsWith('-hata') || id.endsWith('-durum') || id.endsWith('-sayac') || id.endsWith('-b') || id.endsWith('-form') ? true : H.includes(`for="${id}"`), 'etiket: ' + id);
    }
    assert.equal((H.match(/class="rr-form-hata"/g) || []).length, 2);
    assert.match(H, /id="rr-k-metin"[^>]*maxlength="2000"/);
    assert.equal((H.match(/<form data-sk-noform id="rr-(firma|kayit)-form" class="rr-form" novalidate>/g) || []).length, 2);
    assert.equal((H.match(/<button type="submit" class="btn btn-ana">/g) || []).length, 2);
    assert.equal((H.match(/<button type="button" class="btn btn-cizgi" data-kapat>/g) || []).length, 2);
    for (const metin of TR
      ? ['Rakip Radarı · Social Media Corner', 'Firma adı', 'Site ya da RSS adresi', 'Instagram profili (isteğe bağlı)', 'LinkedIn sayfası (isteğe bağlı)', '<legend>Kanal</legend>', 'Gönderi bağlantısı', 'Gönderi metni', '>Tarih<', '>Kaydet<', '>Vazgeç<']
      : ['Competitor Radar · Social Media Corner', 'Company name', 'Website or RSS address', 'Instagram profile (optional)', 'LinkedIn page (optional)', '<legend>Channel</legend>', 'Post link', 'Post text', '>Date<', '>Save<', '>Cancel<']) {
      assert.ok(H.includes(metin), 'metin: ' + metin);
    }
  });
}

/* ---- vm: studyo-kabuk.js benzer ---- */
const KONU_MAX = 300;
function kabukBaglam(en) {
  const c = { EN: en, KONU_MAX, String, Math, JSON, isFinite, Date };
  vm.createContext(c);
  vm.runInContext([kes(KABUK, 'function benzerTemiz('), kes(KABUK, 'function benzerKonu(')].join('\n'), c);
  return c;
}
const uzunKayit = (tur) => ({ tur, ts: Date.now(), kaynak: { firma: 'Örnek', kanal: 'blog', baslik: 'B'.repeat(220), link: 'https://ornek.com/yazi', metin: 'M '.repeat(1000) } });

test('benzerKonu: ≤300 karakter, TR/EN önek, denetim karakterleri temizlenir', () => {
  for (const en of [false, true]) {
    const c = kabukBaglam(en);
    const on = en ? 'Similar to this but original, not copied, in our brand’s voice. Source: ' : 'Bu içeriğe benzer ama özgün, kopyalamayan, markamızın sesiyle yaz. Kaynak: ';
    const s = c.benzerKonu(uzunKayit('blog'));
    assert.ok(s.length <= KONU_MAX, 'uzunluk ' + s.length);
    assert.ok(s.startsWith(on), 'önek');
    const kisa = c.benzerKonu({ kaynak: { baslik: 'Kısa başlık\u0007', metin: '' } });
    assert.equal(kisa, on + 'Kısa başlık');
    assert.ok(c.benzerKonu({ kaynak: { baslik: 'X', metin: 'gövde' } }).endsWith(' — gövde'));
    // dil parametresi EN bayrağını geçersiz kılar
    assert.ok(c.benzerKonu({ kaynak: { baslik: 'X' } }, en ? 'tr' : 'en').startsWith(en ? 'Bu içeriğe' : 'Similar to'));
    assert.equal(c.benzerKonu(null), on);
  }
});

function alBaglam(kind, depo) {
  const ss = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v) }, removeItem: (k) => { delete depo[k] } };
  const c = { EN: false, KONU_MAX, String, Math, JSON, isFinite, Date, sessionStorage: ss, cfg: { kind }, konu: { value: '' }, konuSay: null,
    aktarildi: false, sayacYaz() {}, benzerNot() { c.not = true }, T: (a) => a, uygulandi: 0 };
  c.cfg.benzerUygula = () => { c.uygulandi++ };
  vm.createContext(c);
  const varSatir = KABUK.match(/^var BENZER_TUR=.*$/m);
  assert.ok(varSatir, 'BENZER_TUR satırı');
  vm.runInContext([varSatir[0], kes(KABUK, 'function oturumDepo('), kes(KABUK, 'function benzerTemiz('), kes(KABUK, 'function benzerKonu('), kes(KABUK, 'function benzerAl(')].join('\n'), c);
  return c;
}

test('benzerAl: 10 dk geçerlilik, tur eşleşmesi, okunup silinme', () => {
  const kayit = (ek) => JSON.stringify({ ...uzunKayit('blog'), ...ek });
  // 11 dk eski → silinir, uygulanmaz
  let depo = { 'smc-benzer': kayit({ ts: Date.now() - 11 * 60e3 }) }, c = alBaglam('blog', depo);
  assert.equal(c.benzerAl(), false); assert.ok(!('smc-benzer' in depo)); assert.equal(c.konu.value, '');
  // ileri tarihli (> 1 dk) → silinir
  depo = { 'smc-benzer': kayit({ ts: Date.now() + 5 * 60e3 }) }; c = alBaglam('blog', depo);
  assert.equal(c.benzerAl(), false); assert.ok(!('smc-benzer' in depo));
  // bozuk JSON / bilinmeyen tur → silinir
  depo = { 'smc-benzer': '{bozuk' }; c = alBaglam('blog', depo);
  assert.equal(c.benzerAl(), false); assert.ok(!('smc-benzer' in depo));
  depo = { 'smc-benzer': kayit({ tur: 'video' }) }; c = alBaglam('blog', depo);
  assert.equal(c.benzerAl(), false); assert.ok(!('smc-benzer' in depo));
  // başka üreticinin türü → dokunulmaz
  depo = { 'smc-benzer': kayit({ tur: 'linkedin' }) }; c = alBaglam('blog', depo);
  assert.equal(c.benzerAl(), false); assert.ok('smc-benzer' in depo); assert.equal(c.konu.value, '');
  // karusel sayfası 'gorsel' türünü alır
  depo = { 'smc-benzer': kayit({ tur: 'gorsel' }) }; c = alBaglam('carousel', depo);
  assert.equal(c.benzerAl(), true); assert.ok(!('smc-benzer' in depo));
  // eşleşen → konu dolar (≤300), kayıt silinir, not + kanca çalışır
  depo = { 'smc-benzer': kayit({}) }; c = alBaglam('blog', depo);
  assert.equal(c.benzerAl(), true);
  assert.ok(!('smc-benzer' in depo));
  assert.ok(c.konu.value.length > 0 && c.konu.value.length <= KONU_MAX);
  assert.ok(c.konu.value.startsWith('Bu içeriğe benzer'));
  assert.equal(c.not, true); assert.equal(c.uygulandi, 1);
  // kayıt yoksa hiçbir şey olmaz
  depo = {}; c = alBaglam('blog', depo);
  assert.equal(c.benzerAl(), false); assert.equal(c.uygulandi, 0);
});
