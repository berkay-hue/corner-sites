// 25.12 Otomatik blog obux1 — kırık görünümler, yalnız CSS (obux YOL §obux1).
// G4.1 satır başlığı/rozet sol hizası · G6.1 kilit h3 boşluğu · G3.3 tek sütun kilitli site kartı · G1.3 platform rozeti girintisiz ·
// G9.3 forced-colors çerçeve · G3.4 Kaldır tehlike rengi + küçük düğme ≥ 32 px · G9.2 meta 13 px --ck-mute · G4.4 neden satırı hata metni ·
// G2.5 "Nereden bulurum?" çizgisiz. Kabuk dosyaları (studyo.css, studyo-hesap.css) ve cms.js değişmez; geçersiz kılmalar .bo-sayfa altında.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const kokU = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kokU), 'utf8');
const SB = oku('assets/studyo-blog.css');
const CC = oku('assets/cms.css');
const ST = oku('assets/studyo.css');
const SHC = oku('assets/studyo-hesap.css');

const kacis = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* seçicinin (tam eşleşme) gövdesi; kural yoksa null */
function govde(src, secici) {
  const m = src.match(new RegExp('(?:^|[}\\n])\\s*' + kacis(secici) + '\\{([^}]*)\\}'));
  return m ? m[1] : null;
}
/* @media (forced-colors:active){…} blokları */
function forcedBloklar(src) {
  const out = []; let i = 0; const bas = '@media (forced-colors:active){';
  while ((i = src.indexOf(bas, i)) >= 0) {
    let d = 0, j = i + bas.length - 1;
    for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
    out.push(src.slice(i, j + 1)); i = j + 1;
  }
  return out;
}
/* (min-width:1100px) bloğu (obux6: liste satırı 769 px'te üç sütuna geçti, 1100 bloğu kalktı; yoksa boş) */
function genisBlok(src) {
  const i = src.indexOf('@media (min-width:1100px){'); if (i < 0) return '';
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}

test('G4.1 (obux6 O8 ile): yazı satırı .rw-b (başlık + meta, sütun yönlü) solda, rozet sağ uçta; eski .cms-yazi-bas başlık satırı yok', () => {
  assert.match(ST, /\n\.rw-b\{display:flex;flex-direction:column;/, 'kabuk .rw-b sütun yönlü kalır');
  assert.doesNotMatch(CC + SB, /\.cms-yazi-bas/, 'başlık + rozet satırı (cms-yazi-bas) kalktı');
  assert.equal(govde(SB, '.bo-sayfa .cms-yazi>.rw-b'), 'grid-column:1/-1;grid-row:1;gap:var(--s0)');
  assert.match(govde(SB, '.bo-sayfa .cms-yazi>.rozet'), /^grid-column:1;grid-row:2;justify-self:start;/);
});

test('G6.1: kilit kutusunun h3\'ü üstte boşluksuz (bölüm başlığı margin\'i kilit içinde ezilir)', () => {
  assert.match(govde(SB, '.bo-sayfa .cms-h3'), /margin:var\(--s6b\) 0 var\(--s2\)/, 'bölüm başlığı boşluğu korunur');
  /* obux10: kilit kit ck-kilit-kart (başlık ck-durum__baslik, .cms-h3 değil); bölüm başlığı boşluğu kilide hiç uygulanmaz */
  assert.doesNotMatch(SB, /cms-plan-kilit/);
  assert.ok(oku('assets/cms.js').includes("el('h2','ck-durum__baslik',L('Otomatik blog Pro ve Enterprise planlarda'"));
});

test('G3.3 (obux5 A4.5 ile): site kartı her durumda tek sütun; sağdaki yayın tercihi sütunu ve .onay-k kuralları kalktı', () => {
  const b = genisBlok(SB);
  assert.doesNotMatch(SB, /\.cms-site[^{]*onay-k/, 'kartta yayın tercihi kutusu yok, kuralı da yok');
  assert.doesNotMatch(b, /\.bo-sayfa \.cms-site[^{]*\{grid-template-columns/, 'geniş ekranda iki sütun yok');
  assert.match(SB, /\.bo-sayfa \.cms-site\{display:grid;grid-template-columns:minmax\(0,1fr\);/);
  // son paragraf ve eylem satırının hemen önündeki paragraf (obux5 inceleme #6: günlük sınır ipucu sonda olsa da) eylem çizgisine yapışmaz
  assert.equal(govde(SB, '.bo-sayfa .cms-site>p:last-of-type,.bo-sayfa .cms-site>p:has(+.eylemler)'), 'padding-bottom:var(--s3b)');
});

test('G1.3: platform kartında rozet adın altında, girintisiz (ızgara başlık, rozet margin 0)', () => {
  assert.equal(govde(CC, '.cms-pl-bas'), 'display:grid;justify-items:start;gap:var(--s1)');
  assert.equal(govde(CC, '.cms-pl-bas>.rozet'), 'margin:0');
  assert.equal(govde(CC, '.cms-site>.bag-bas>.rozet'), 'margin-inline-start:var(--s2)', 'site kartı başlığındaki rozet aralığı korunur');
  // cms.css yalnız blog-otomatik sayfalarında yüklenir: düzeltme temel kuralda, studyo-blog.css'te aynı kuralın kopyası yok
  assert.doesNotMatch(SB, /\.cms-pl-bas[^{]*\{/, 'studyo-blog.css\'te cms-pl-bas kopyası yok');
  assert.doesNotMatch(SB + CC, /\.cms-pl-bas\{display:flex/, 'eski flex/space-between başlık kalmadı');
});

test('G9.3: forced-colors\'ta not/başarı kutusu ve tüm rozet tonları gerçek kenarla çizilir (studyo-hesap.css değişmez)', () => {
  assert.match(SHC, /\n\.bildirim\{[^}]*border:0;[^}]*box-shadow:inset 3px 0 0 var\(--accent-isaret\)\}/, 'kabuk .bildirim kuralı aynen');
  const fc = forcedBloklar(SB).join('\n');
  assert.match(fc, /\.bo-sayfa \.bildirim,\.bo-sayfa \.rozet\{border:1px solid CanvasText\}/);
  const fcDisi = forcedBloklar(SB).reduce((t, bl) => t.replace(bl, ''), SB);
  assert.doesNotMatch(fcDisi, /\.bo-sayfa \.rozet\{border/, 'kenar yalnız forced-colors bloğunda (normal temada kutu boyu değişmez)');
});

test('G3.4: "Kaldır" tehlike renginde (obux5: Diğer menüsünde kit tehlike öğesi), kart küçük düğmeleri masaüstünde ≥ 32 px (kabuk .btn-kucuk değişmez)', () => {
  assert.match(ST, /\n\.btn\.btn-metin\{[^}]*color:var\(--ink2\)/, 'kabuk metin düğmesi aynen');
  assert.match(ST, /\n\.btn-kucuk,\.btn-ust\{min-height:var\(--kontrol-k\);/, 'kabuk küçük düğme aynen');
  // tehlike rengi kitten (.ck-acilir__oge--tehlike); sayfa düzeyinde ayrı renk kuralı gerekmez
  assert.match(oku('assets/cms.js'), /menu\.push\(\{x:L\('Kaldır','Remove'\),eylem:'kaldir',tehlike:true,/);
  assert.doesNotMatch(SB, /\.btn\.cms-kaldir/, 'eski satır içi Kaldır düğmesi kuralı kalmadı');
  // max(): ince işaretçide 32 px (--ck-h-sm), dokunmatikte/dar ekranda --kontrol-k 44 px korunur; .btn.btn-metin.btn-kucuk (0,3,0) de yenilir
  assert.equal(govde(SB, '.bo-sayfa .btn.btn-kucuk'), 'min-height:max(var(--ck-h-sm),var(--kontrol-k))');
});

test('G9.2: meta/açıklama 13 px --ck-mute; 12 px yalnız rozet, platform çipi ve özet etiketinde', () => {
  for (const s of ['.bo-sayfa .cms .ince', '.bo-sayfa .cms-site>p.ince']) {
    assert.equal(govde(SB, s), 'font-size:var(--ck-fs-13);line-height:var(--ck-lh-13);color:var(--ck-mute)', s);
  }
  assert.match(govde(SB, '.bo-sayfa .cms-yazi .rw-b>p'), /^margin:0;max-inline-size:var\(--olcu\);font-size:var\(--ck-fs-13\);line-height:var\(--ck-lh-13\);color:var\(--ck-mute\);/);
  assert.match(govde(SB, '.bo-sayfa .cms-site .cms-pl-et'), /font:var\(--t-12-o\)/, 'platform çipi 12 px kalır');
  assert.doesNotMatch(SB, /\.ince\{font-size:var\(--ck-fs-12\)/, '12 px meta kalmadı');
  assert.doesNotMatch(SB, /\.cms-yazi>p\{font-size:var\(--ck-fs-12\)/);
});

test('G4.4: yazı satırındaki neden satırı hata metni gibi: 13 px, normal ağırlık, tehlike rengi', () => {
  assert.equal(govde(SB, '.bo-sayfa .cms-yazi .rw-b>p.alan-hata'), 'font-weight:var(--ck-fw-normal);color:var(--danger)');
  assert.ok(SB.indexOf('.bo-sayfa .cms-yazi .rw-b>p.alan-hata{') > SB.indexOf('.bo-sayfa .cms-yazi .rw-b>p{'), 'genel satır meta kuralından sonra');
});

test('G2.5: "Nereden bulurum?" açılırı girdiye bağlı — üst çizgi ve dolgu yok, özet masaüstünde 32 px', () => {
  assert.match(SHC, /\n\.acilir\{padding-top:var\(--s2\);border-top:1px solid var\(--line\)\}/, 'kabuk .acilir aynen');
  assert.equal(govde(SB, '.bo-sayfa .cms .acilir'), 'padding-top:0;border-top:0');
  assert.equal(govde(SB, '.bo-sayfa .cms .acilir summary'), 'min-height:var(--kontrol)');
});

test('kapsam: obux1 kuralları .bo-sayfa altında (blog.html\'in .bl-sayfa kuralları etkilenmez); !important yok', () => {
  const kurallar = SB.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('@') && l.includes('{'));
  const ilgili = kurallar.filter((l) => /cms-kaldir|\.btn\.btn-kucuk|alan-hata|\.acilir|cms-plan-kilit|onay-k|cms-yazi-bas|\.ince\{|\.rozet\{|cms-diger|cms-durum-k|cms-yayin|cms-dolu/.test(l.split('{')[0]));
  assert.ok(ilgili.length >= 12, 'obux1 kuralları bulundu: ' + ilgili.length);
  for (const l of ilgili) for (const x of l.split('{')[0].split(/,(?![^(]*\))/)) assert.ok(x.trim().startsWith('.bo-sayfa '), l);
  assert.doesNotMatch(SB + CC, /!important/);
});
