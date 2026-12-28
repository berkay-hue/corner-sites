// SMC AI Video puan turu 2 (22.12): #971 ölçümünden kalan bulgular.
// - (f) INP: taslak "Aç" düğmesi önce "Açılıyor…" boyar (aria-busy), ağır düzenleyici kurulumu rAF + setTimeout ile bir
//   sonraki boyamadan sonra başlar; ikinci tık yok sayılır. Son taslaklar listesi kilit (mesgul) korumasını korur.
// - (k) Boş taslak listesinde tek eylem: Geri düğmesi birincil "Video oluştur" olur (aynı yer: brife döner).
// - (h) /ai-video'da Editör ve Kütüphane menü bağlantıları kota yanıtını beklemeden görünür başlar; kurallar hak-cip.js'te aynen.
// - (j) Dokunmatik: kutucuk satırı ≥44 px, kutu 24 px; "Bağlı hesaplar" bağlantısı 44 px yükseklikte; 390 px çubuk metni kesilmez.
// - (l) AI Video + Viral Pro girdileri her genişlikte 16 px.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const JS = oku('assets/aivideo.js');
const CSS = oku('assets/aivideo.css');
const HAK = oku('assets/hak-cip.js');

function fonk(ad) {
  const i = JS.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad);
  let d = 0;
  for (let j = JS.indexOf('{', i); j < JS.length; j++) {
    if (JS[j] === '{') d++;
    else if (JS[j] === '}' && --d === 0) return JS.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + ad);
}

test('(f) acBoya: önce boyar, düzenleyiciyi bir sonraki boyamadan sonra kurar, çift tık yok', () => {
  const kod = fonk('acBoya');
  const acilan = [], rafK = [], zamanK = [];
  const dugmeY = (ad) => ({ at: { 'aria-label': 'Aç: ' + ad }, textContent: 'Aç', getAttribute(k) { return this.at[k] ?? null; }, setAttribute(k, v) { this.at[k] = String(v); }, removeAttribute(k) { delete this.at[k]; } });
  const b = dugmeY('A'), b2 = dugmeY('B'), duyulan = [];
  let atar = false;
  const ctx = { w: { requestAnimationFrame: (f) => rafK.push(f) }, setTimeout: (f) => zamanK.push(f), T: (tr) => tr, duyur: (m) => duyulan.push(m),
    acTaslak: (t, s, sonra) => { if (atar) throw new Error('x'); acilan.push(t.id); sonra(); } };
  vm.runInNewContext('var acilan=0;' + kod + ';this.acBoya=acBoya', ctx);
  const t1 = { id: 1, film: { baslik: 'A' } }, t2 = { id: 2, film: { baslik: 'B' } };
  ctx.acBoya(b, t1);
  assert.equal(b.textContent, 'Açılıyor…');
  assert.equal(b.at['aria-busy'], 'true');
  assert.equal(b.at['aria-label'], 'Açılıyor: A', 'ekran okuyucu da "Açılıyor" duyar');
  assert.equal(acilan.length, 0, 'tık anında düzenleyici kurulmaz');
  ctx.acBoya(b, t1);
  ctx.acBoya(b2, t2);
  assert.equal(rafK.length, 1, 'ikinci tık ve aynı karede başka Aç yok sayılır (tek bekçi)');
  assert.equal(b2.textContent, 'Aç');
  rafK[0]();
  assert.equal(acilan.length, 0, 'rAF içinde de kurulmaz (boyama önce)');
  zamanK[0]();
  assert.deepEqual(acilan, [1]);
  assert.equal(b.textContent, 'Aç', 'bitince düğme eski hâline döner');
  assert.equal(b.at['aria-busy'], undefined);
  assert.equal(b.at['aria-label'], 'Aç: A');
  // hata: düğme geri yüklenir, duyurulur, bekçi bırakılır
  atar = true; ctx.acBoya(b2, t2); rafK[1](); zamanK[1]();
  assert.equal(b2.textContent, 'Aç'); assert.equal(b2.at['aria-busy'], undefined); assert.equal(duyulan.length, 1);
  // ertelenen anda kilit (mesgul) varsa açılmaz, düğme geri yüklenir
  atar = false; let kilit = false; ctx.acBoya(b2, t2, () => kilit); kilit = true; rafK[2](); zamanK[2]();
  assert.deepEqual(acilan, [1]); assert.equal(b2.textContent, 'Aç');
  ctx.acBoya(b2, t2); rafK[3](); zamanK[3]();
  assert.deepEqual(acilan, [1, 2], 'bekçi her yolda bırakılır');
});

test('(f) acTaslak logo yolunda sözünü döndürür (eşzamansız hata acBoya\'ya ulaşır)', () => {
  assert.ok(fonk('acTaslak').includes('if(t.logo)return logoDogrula(t.logo).then(go,function(){go(null)});go(null)}'));
});

test('(f) üç "Aç" yolu acBoya kullanır; son taslaklar kilit korumasını korur', () => {
  /* UX bölüm 7: satır SmcAvTaslakListe.satir'dan; Aç olayı aivideo.js'te acBoya'ya bağlanır (kaydedilmemiş + kayıtlı) */
  assert.equal((JS.match(/,ac=r\.ac(?:,sil=r\.sil)?;ac\.addEventListener\('click',function\(\)\{acBoya\(ac,t\)\}\)/g) || []).length, 2);
  assert.ok(JS.includes("b=dugme(t.film.baslik,'btn-cizgi btn-kucuk',function(){if(!mesgul)acBoya(b,t,function(){return mesgul})})"));
  assert.doesNotMatch(JS.replace(fonk('acBoya'), ''), /function\(\)\{acTaslak\(t\)\}/, 'tıkta doğrudan eşzamanlı açılış kalmadı');
});

test('(k) boş proje listesinde tek birincil eylem (UX bölüm 7: ck-durum "Yeni video başlat"); AX16 (A 11.4): alttaki Geri yerine kartın üstünde "‹ Yeni video"', () => {
  const t = fonk('taslaklar');
  assert.ok(t.includes("gy=TL.geriGit(function(){baslangic(geri)});") && t.includes('a.appendChild(gy);a.appendChild(s);'), '‹ Yeni video kartın üstünde, aynı yere (brif korunur) döner');
  assert.ok(!t.includes("T('Geri','Back')") && !t.includes('gdG') && !t.includes('sira.appendChild'), 'alttaki Geri satırı kalktı');
  assert.ok(t.includes("if(!(l.length||bk.length))TL.bos(bos,function(){baslangic(geri)});"), 'boş durum eylemi ‹ Yeni video ile aynı yere döner');
  assert.ok(t.includes('function(i){if(i===1)bl.yukle(false)}'));
  assert.ok(!t.includes("T('Video oluştur','Create video')"), 'yanlış adlı düğme kalktı');
});

test('(h) /ai-video: Editör + Kütüphane görünür başlar; hak-cip kuralları değişmedi', () => {
  for (const [p, ed, ku] of [['ai-video.html', '/editor', '/kutuphane'], ['en/ai-video.html', '/en/editor', '/en/library']]) {
    const H = oku(p);
    assert.ok(H.includes(`<a class="st-link" href="${ed}" data-editor `), p + ' editör');
    assert.ok(H.includes(`<a class="st-link" href="${ku}" data-kutuphane `), p + ' kütüphane');
    assert.ok(H.includes('data-viralpro hidden'), p + ': Viral Pro şeridi gizli başlar (bayrak kapalı, ürün kararı)');
  }
  assert.ok(HAK.includes("a.hidden=!acik&&!kilit&&a.getAttribute('aria-current')!=='page';proRozet(a,!acik&&!!kilit)"));
  assert.equal((HAK.match(/a\.hidden=!acik&&!kilit&&a\.getAttribute\('aria-current'\)!=='page'/g) || []).length, 2);
});

test('(j)(l) CSS: dokunma alanları, dar çubuk, 16 px girdiler', () => {
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /@media \(pointer:coarse\)\{\s*#aivideo-kok \.onay\{grid-template-columns:var\(--s6\) minmax\(0,1fr\);align-items:center;min-height:var\(--dokunma\)\}\s*#aivideo-kok \.onay input\{width:var\(--s6\);height:var\(--s6\);margin:0\}\s*\.av-bag\{position:relative\}\s*\.av-bag::after\{content:"";position:absolute;inset-inline:0;top:50%;height:var\(--dokunma\);transform:translateY\(-50%\)\}\s*\}/);
  assert.doesNotMatch(css, /\.av-bag\{display:inline-flex/, 'inceleme: paragraf satırı şişmez');
  assert.match(css, /@media \(max-width:640px\)\{[^}]*\}\s*\.av-cubuk \.av-cubuk-durum\{flex:1 1 100%\}\s*\.av-cubuk \.av-cubuk-durum:empty\{flex:0 0 0\}/, 'inceleme: boş durum satır tutmaz, canlı bölge kalır');
  assert.ok(css.includes('#icerik :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="hidden"]),select,textarea){font-size:var(--fs-16)}'));
  assert.doesNotMatch(css, /text-overflow:ellipsis;white-space:nowrap;overflow-wrap:normal/);
});

test('(inceleme) plan isteği hatasında odak hata notuna (422 dahil; geçersiz çıktı yoluyla aynı)', () => {
  assert.ok(JS.includes("}catch(_){bitir();hakTaze();yaz('not not-hata',hataYazi({kod:'invalid_output'}));not.focus()}},function(r){"));
  assert.ok(JS.includes("yaz('not not-hata',vir&&VRM.hata(r,EN)||hataYazi(r),r,tkP);notOdak(r,gonder)"), 'UX adım 1 inceleme: odak kutuya, Vazgeç sonrası Oluştur\'a (notOdak)');
  assert.ok(JS.includes("var not=el('div','not');not.id=uid('dn');not.hidden=true;not.tabIndex=-1;"));
});
