// node --test src/studyo-tas9.test.mjs — tas9 LinkedIn: dosya bölme, masaüstünde yerinden oynamayan kart, yatay telefon sonucu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const oku = (p) => readFileSync(new URL('../../sites/app.socialmediacorner.co/' + p, import.meta.url), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), TEL = oku('assets/studyo-linkedin-telefon.js');
const HTML = { tr: oku('index.html'), en: oku('en/index.html') };

test('tas9 bölme: telefon düzeni kendi dosyasında, kabuktan sonra ve studyo-linkedin.js\'ten hemen önce, ertelenmiş yüklenir', () => {
  for (const [dil, h] of Object.entries(HTML)) {
    const s = [...h.matchAll(/<script src="\/assets\/([\w-]+\.js)\?v=(\w+)" defer><\/script>/g)].map((m) => m[1]);
    const i = s.indexOf('studyo-linkedin-telefon.js');
    assert.ok(i > s.indexOf('studyo-kabuk.js') && s[i + 1] === 'studyo-linkedin.js', dil);
    assert.equal(h.split('/assets/studyo-linkedin-telefon.js?v=f1"').length - 1, 1, dil);
  }
  assert.ok(!/function (?:telKur|tasi)\(/.test(LI), 'eski yerinde kopyası yok');
  assert.ok(LI.split('\n').length <= 2000 && TEL.split('\n').length <= 2000);
  assert.ok(!/fetch\(|XMLHttpRequest|localStorage|innerHTML/.test(TEL), 'yalnız yer değiştirir');
});

test('tas9 bölme: dosya yüklenince tek ad sunar; parçalar yoksa sessizce vazgeçer; gelmezse sayfa onsuz kurulur', () => {
  const w = {}; vm.runInNewContext(TEL, { window: w, document: {} });
  assert.deepEqual(Object.keys(w), ['smcLiTelefon']);
  assert.equal(w.smcLiTelefon({}, {}, () => {}, { $: () => null }), null);
  assert.ok(LI.includes('tel=window.smcLiTelefon?window.smcLiTelefon(sat,gm,sonucAc,{$:$,$$:$$,el:el,T:T,simge:simge}):null;'));
  assert.ok(LI.includes('if(tel)tel(s,a,w);'));
});
