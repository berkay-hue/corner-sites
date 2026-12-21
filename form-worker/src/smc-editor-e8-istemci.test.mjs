// E8 (istemci): Editör düzeni — AI ile düzelt anlaşılırlığı (E8-A, smc-editor-ai-panel.test.mjs) + düzen (E8-B, bu dosya):
// ≥1100 px iki sütun (solda önizleme + çizelge, sağda yapışkan denetçi sekmeleri Klip · Metin · Ses · Altyazı · Logo · AI),
// dar ekranda aynı bölümler açılır-kapanır; tek satır üst çubuk; ses/altyazı/müzik grupları (editor-ses.js data-ed8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const yol = (p) => fileURLToPath(new URL(p, kok));
const oku = (p) => readFileSync(yol(p), 'utf8');
const req = createRequire(import.meta.url);
const E = req(yol('assets/editor.js'));
const ED = oku('assets/editor.js');
const SES = oku('assets/editor-ses.js');
const CSS6 = oku('assets/editor-e6.css');
const CSS = oku('assets/editor.css');
const kodYalin = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const islev = (src, ad) => {
  const b = src.indexOf('function ' + ad + '(');
  assert.ok(b >= 0, 'işlev yok: ' + ad);
  let i = src.indexOf('{', b), n = 0;
  for (; i < src.length; i++) { if (src[i] === '{') n++; else if (src[i] === '}' && --n === 0) break; }
  return src.slice(b, i + 1);
};
const depo = (ilk) => {
  const m = new Map(ilk == null ? [] : [['smc-ed8-sekme', ilk]]);
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test('E8 sekme belleği: yalnız bilinen sekmeler okunur/yazılır; depo yoksa ya da hata verirse sessiz', () => {
  assert.deepEqual([...E.ED8_SEKMELER], ['klip', 'metin', 'ses', 'altyazi', 'logo', 'ai']);
  for (const s of E.ED8_SEKMELER) assert.equal(E.sekmeOku({ localStorage: depo(s) }), s);
  assert.equal(E.sekmeOku({ localStorage: depo('bozuk') }), '');
  assert.equal(E.sekmeOku({ localStorage: depo(null) }), '');
  assert.equal(E.sekmeOku({}), '');
  assert.equal(E.sekmeOku(null), '');
  assert.equal(E.sekmeOku({ get localStorage() { throw new Error('engelli'); } }), '');
  const d = depo(null);
  E.sekmeYaz({ localStorage: d }, 'altyazi');
  assert.equal(d.m.get('smc-ed8-sekme'), 'altyazi');
  E.sekmeYaz({ localStorage: d }, '<script>');
  assert.equal(d.m.get('smc-ed8-sekme'), 'altyazi', 'bilinmeyen değer yazılmaz');
  assert.doesNotThrow(() => E.sekmeYaz({ localStorage: { setItem() { throw new Error('kota'); } } }, 'ai'));
  assert.doesNotThrow(() => E.sekmeYaz({ get localStorage() { throw new Error('engelli'); } }, 'ai'));
});

test('E8 sözlük: sekme adları TR ve EN', () => {
  for (const k of ['ed8_denetci', 'ed8_klip', 'ed8_metin', 'ed8_ses', 'ed8_altyazi', 'ed8_logo', 'ed8_ai']) {
    assert.ok(typeof E.M.tr[k] === 'string' && E.M.tr[k], 'tr ' + k);
    assert.ok(typeof E.M.en[k] === 'string' && E.M.en[k], 'en ' + k);
  }
  assert.equal(E.M.en.ed8_altyazi, 'Captions');
});

test('E8 sekmeler: APG tablist (role, aria-controls, aria-selected, roving tabindex, ok/Home/End), seçim hatırlanır', () => {
  const kur = kodYalin(islev(ED, 'ed8Kur'));
  assert.ok(kur.includes("role:'tablist'") && kur.includes("'aria-label':T('ed8_denetci')"), 'tablist + ad');
  assert.ok(kur.includes("role:'tab','aria-controls':pi"), 'sekme → panel bağı');
  assert.ok(kur.includes("'aria-expanded':'false','aria-controls':pi"), 'dar ekran bölüm düğmesi aria-expanded + aria-controls');
  for (const k of ["'ArrowRight'", "'ArrowLeft'", "'Home'", "'End'"]) assert.ok(kur.includes(k), 'tuş ' + k);
  assert.ok(kur.includes('e.preventDefault();ed8Sec(s.ad[j],true,true)'), 'oklar odağı taşır ve seçimi hatırlar');
  assert.ok(kur.includes("t.addEventListener('click',function(){ed8Sec(ad,false,true)})"), 'tık seçer + hatırlar');
  assert.ok(kur.includes('var kayitli=sekmeOku(kok);if(kayitli&&s.p[kayitli])s.sec=kayitli;'), 'açılışta kayıtlı sekme');
  assert.ok(ED.includes("ED8_GENIS='(min-width: 1100px)'"), 'kırılım 1100 px');
  const gos = kodYalin(islev(ED, 'ed8Goster'));
  assert.ok(gos.includes("t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1"), 'roving tabindex');
  assert.ok(gos.includes("pn.setAttribute('role','tabpanel');pn.setAttribute('aria-labelledby',t.id)"), 'geniş: tabpanel');
  assert.ok(gos.includes("pn.setAttribute('role','region');pn.setAttribute('aria-labelledby',a.id)"), 'dar: bölge');
  assert.ok(gos.includes('s.liste.hidden=!s.genis') && gos.includes('a.hidden=s.genis'), 'geniş: sekmeler; dar: açılır bölümler');
  // seçili klip bağlama göre Klip sekmesini açar ama tercihi ezmez
  assert.ok(kodYalin(islev(ED, 'secKur')).includes("ed8Sec('klip',false,false)"));
  // projeden çıkışta dinleyici kalkar, dışa aktar düğmesi sayfa başına döner
  assert.ok(kodYalin(islev(ED, 'oynaticiKapat')).startsWith('function oynaticiKapat(){ed8Kapat();'));
  const lg = kodYalin(islev(ED, 'listeGoster'));
  assert.ok(lg.includes('if(disaB&&disaYuva&&disaB.parentNode!==disaYuva)disaYuva.appendChild(disaB)'), 'dışa aktar düğmesi geri döner');
  assert.ok(lg.includes("kolEl.classList.remove('ed8-acik')"));
  const kap = kodYalin(islev(ED, 'ed8Kapat'));
  assert.ok(kap.includes("removeEventListener('change',s.dinle)") && kap.includes('removeListener(s.dinle)'), 'matchMedia dinleyicisi kalkar');
});

test('E8 düzen yalnız taşır: id değişmez, düğümler yeniden yaratılmaz, AI penceresi gizli sekmede kalmaz', () => {
  const kur = kodYalin(islev(ED, 'ed8Kur'));
  assert.ok(kur.includes("['.eap-arac','.eap-durum','.eap-kurgu-hata','dialog']"), 'AI araç satırı + pencere önizleme üstüne');
  assert.ok(kur.includes('sol.appendChild(o.duzen);sol.appendChild(o.cb)'), 'solda önizleme + çizelge');
  assert.ok(kur.includes("bolumler=[['klip',o.sk],['metin',o.mk]]") && kur.includes("bolumler.push(['ai',o.aiK])"));
  assert.ok(kur.includes('o.kayitK.insertBefore(U.kayitDurum,o.kaydetB)') && kur.includes('o.kayitK.appendChild(disaB)'), 'tek satır üst çubuk');
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|cloneNode|\.id=/.test(kur), 'yalnız appendChild/insertBefore');
  // e2Yenile E8'de bölümleri yerinde yeniler
  assert.ok(kodYalin(islev(ED, 'e2Yenile')).includes('var y8=e2Kur(p);if(y8)ed8Dagit(y8,t);return;'));
  // ed8Kur başarısızsa eski düzen
  assert.ok(ED.includes('if(!ed8Kur(bol,{duzen:duzen,cb:cb,sk:sk,mk:mk,aiK:AI?aiK:null,e2El:e2El,kayitK:kayitK,kaydetB:kaydetB}))if(e2El)bol.appendChild(e2El);'));
});

test('E8 editor-ses: dört grup data-ed8; müzik seçimi + düzey ve ses + Seslendir aynı satır; altyazı kaynağı radio grubu', () => {
  for (const ad of ['muzik', 'ses', 'altyazi', 'logo']) assert.ok(SES.includes("setAttribute('data-ed8','" + ad + "')"), ad);
  assert.match(SES, /^\/\* editor-ses\.js\?v=f2 /);
  assert.ok(SES.includes("mSat=el('div','ed-e2-sira')") && SES.includes('mSat.appendChild(dA)'), 'müzik seçimi + düzey');
  assert.ok(SES.includes("var sSat=el('div','ed-e2-sira')") && SES.includes('sSat.appendChild(sat)'), 'ses + Seslendir');
  assert.ok(SES.includes("{id:'ed-e2-kip',role:'radiogroup','aria-labelledby':'ed-e2-kip-b','aria-describedby':'ed-e2-kip-i'}"), 'radiogroup');
  assert.ok(SES.includes("kG.addEventListener('ck-secim'"), 'kit segment olayı');
  assert.ok(SES.includes("aMk.hidden=kip!=='elle'"), 'metin alanı yalnız Elle yaz');
  for (const y of ['innerHTML', 'eval(', 'new Function', '.style.cssText', "setAttribute('style'", 'fetch(']) assert.ok(!kodYalin(SES).includes(y), 'yasak ' + y);
});

test('E8 CSS: editor.css değişmez; iki sütun, yapışkan denetçi, 320 px seçim, 3 satır metin, azaltılmış hareket, zorunlu renkler', () => {
  assert.ok(CSS.startsWith('/* editor.css?v=f5'), 'editor.css aynı');
  assert.ok(!/ed8-/.test(CSS));
  assert.ok(CSS6.startsWith('/* editor-e6.css?v=f3'));
  assert.ok(CSS6.includes('.ed8-alan.ed8-genis{grid-template-columns:minmax(0,1fr) minmax(22rem,26rem)}'));
  assert.ok(CSS6.includes('.ed8-genis .ed8-denetci{position:sticky;top:calc(var(--st-ust) + var(--s2))'));
  assert.ok(CSS6.includes('.ed8-alan select,.ed8-alan .ed-e2-sec{max-inline-size:320px}'));
  assert.ok(CSS6.includes('.ed8-alan textarea{min-block-size:calc(3lh + var(--s2));field-sizing:content'));
  const rm = CSS6.slice(CSS6.lastIndexOf('@media (prefers-reduced-motion:reduce)'));
  assert.ok(rm.includes('.ed8-ok{transition:none}'));
  const fc = CSS6.slice(CSS6.lastIndexOf('@media (forced-colors:active)'));
  assert.ok(fc.includes('.ed8-sekme[aria-selected="true"]') && fc.includes('.ed8-akordeon[aria-expanded="true"]'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(/i.test(CSS6.slice(CSS6.indexOf('/* ---- E8 düzen'))), 'yalnız token');
});

test('E8 HTML: JS yüklenmezse sayfa başı ve MP4 düğmesi yerinde (düzen JS ile kurulur); TR/EN aynı', () => {
  for (const p of ['editor.html', 'en/editor.html']) {
    const H = oku(p);
    assert.match(H, /<div class="ed-bas-eylem">\s*<button[^>]*id="ed-disa"/, p);
    assert.ok(!/ed8-|role="tablist"/.test(H), p + ': düzen HTML’de değil');
    assert.ok(H.includes('/assets/editor-ses.js?v=f2" defer') && H.includes('/assets/editor.js?v=f12" defer') && H.includes('/assets/editor-e6.css?v=f3"'), p);
  }
});
