// Stok foto/video araması: her sahne kendi İngilizce q'suyla aranır, konu yalnız sahne/st.q yoksa yedek.
// "satış kapatma" taslağına ayakkabı/bitki gelmesi (konu tek Türkçe aramayla tüm sahnelere dağılıyordu) geri gelmesin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const KURGU = oku('assets/studyo-kurgu.js');
const KABUK = oku('assets/studyo-kabuk.js');
const PROMPT = readFileSync(new URL('./gen-prompt.js', import.meta.url), 'utf8');

function fonk(ad) {
  const i = KURGU.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad);
  let d = 0, j = KURGU.indexOf('{', i);
  for (; j < KURGU.length; j++) { if (KURGU[j] === '{') d++; else if (KURGU[j] === '}' && --d === 0) break; }
  return KURGU.slice(i, j + 1);
}
function kur(st, EN = false) {
  const c = { st, EN, aramaMetni: (s) => String(s || '').trim() };
  vm.createContext(c);
  vm.runInContext(fonk('konuSorgu') + '\n' + fonk('stokSorgular'), c);
  return c;
}

test('stokSorgular: sahne q\'ları İngilizce aranır, Türkçe konu araya girmez', () => {
  const c = kur({ konu: 'satış kapatma', q: 'sales team meeting in office', sahneler: [
    { q: 'salesperson shaking hands with client' }, { q: 'woman signing contract at desk' },
    { q: 'Salesperson Shaking Hands With Client' }, { q: '' }, { q: 'x', elle: true },
  ] });
  const r = JSON.parse(JSON.stringify(c.stokSorgular({})));
  assert.deepEqual(r.hep.map((x) => [x.q, x.lg]), [
    ['salesperson shaking hands with client', 'en'], ['woman signing contract at desk', 'en'],
    ['sales team meeting in office', 'en'],
  ]);
  assert.deepEqual(r.yed, ['sales team meeting in office']);
  assert.ok(!r.hep.some((x) => /satış/.test(x.q)));
});

test('stokSorgular: q yoksa konu arayüz diliyle yedek; deneme (tek) yalnız ilk sahne; en çok 6', () => {
  let r = JSON.parse(JSON.stringify(kur({ konu: 'satış kapatma', sahneler: [{ q: '' }] }).stokSorgular({})));
  assert.deepEqual(r.hep.map((x) => [x.q, x.lg]), [['satış kapatma', 'tr']]);
  r = kur({ konu: 'closing sales', sahneler: [] }, true).stokSorgular({});
  assert.equal(r.hep[0].lg, 'en');
  const sah = Array.from({ length: 9 }, (_, i) => ({ q: 'office scene ' + i }));
  r = kur({ q: 'sales team', sahneler: sah }).stokSorgular({ tek: true });
  assert.deepEqual([...r.hep.map((x) => x.q)], ['office scene 0', 'sales team']);
  r = kur({ q: 'sales team', sahneler: sah }).stokSorgular({});
  assert.equal(r.hep.length, 6);
  assert.equal(r.hep[5].q, 'sales team');
});

test('otoAra stokSorgular + sahne dili ile arar; karusel q\'su da korunur', () => {
  assert.equal(KURGU.includes('vidSorgular'), false);
  assert.match(fonk('otoAra'), /stokSorgular\(o\)/);
  assert.match(fonk('otoAra'), /lang:x\.lg/);
  assert.doesNotMatch(KURGU, /VID&&s\.q|q:VID\?/);
  assert.match(fonk('fotoAday'), /s\.q/);
  assert.match(KABUK, /ayar\.lang==='en'\|\|ayar\.lang==='tr'\?ayar\.lang:dilAl\(\)/);
});

test('video promptu: belirsiz kelime yalnız kalmaz, konu dünyasında kalır', () => {
  assert.ok(PROMPT.includes('salesperson shaking hands with client'));
  assert.ok(!PROMPT.includes('plant sprouting'));
});
