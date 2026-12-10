/* iyzico ödeme sayfası yapısı: odeme.html (TR) + en/checkout.html (EN), odeme.js ile kimlik/alan uyumu,
   site CSP'si (satır içi betik/stil yok) ve sözleşme bağlantıları. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const KOK = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), 'utf8');
const JS = oku('assets/odeme.js');

const SAYFALAR = {
  'odeme.html': {
    dil: 'tr', para: 'try',
    sozlesme: ['https://socialmediacorner.co/on-bilgilendirme-formu', 'https://socialmediacorner.co/mesafeli-satis-sozlesmesi'],
  },
  'en/checkout.html': {
    dil: 'en', para: 'usd',
    sozlesme: ['https://socialmediacorner.co/en/preliminary-information-form', 'https://socialmediacorner.co/en/distance-sales-agreement'],
  },
};

const idler = [...new Set([...JS.matchAll(/(?:\$|getElementById)\('([a-z0-9-]+)'\)/g)].map((m) => m[1]))];
const say = (s, alt) => s.split(alt).length - 1;

test('odeme.js: hedef API yolu ve kullandığı kimlikler', () => {
  assert.ok(JS.includes("'/odeme/sayfa'"), 'form hedefi /odeme/sayfa');
  assert.ok(idler.includes('f-odeme') && idler.length >= 10, 'kimlik listesi çıkarılamadı');
});

for (const [yol, b] of Object.entries(SAYFALAR)) {
  const h = oku(yol);
  test(`${yol}: odeme.js'in her kimliği tam bir kez`, () => {
    for (const id of idler) assert.equal(say(h, `id="${id}"`), 1, `id="${id}"`);
  });
  test(`${yol}: form alanları (backend faturaOku + odeme.js)`, () => {
    for (const ad of ['para', 'test', 'access_token', 'dil', 'ad', 'soyad', 'tel', 'tckn', 'vkn', 'firma',
      'vergi_dairesi', 'adres', 'sehir', 'ulke', 'onbilgi', 'mesafeli']) {
      assert.ok(h.includes(`name="${ad}"`), `name="${ad}"`);
    }
    for (const d of ['basic', 'pro', 'test']) assert.match(h, new RegExp(`name="plan" value="${d}"`), `plan=${d}`);
    for (const d of ['aylik', 'yillik']) assert.match(h, new RegExp(`name="donem" value="${d}"`), `donem=${d}`);
    assert.match(h, new RegExp(`name="dil" value="${b.dil}"`));
    assert.match(h, new RegExp(`name="para" value="${b.para}"`));
    assert.match(h, /<form[^>]*id="f-odeme"[^>]*method="post"/);
    assert.doesNotMatch(h.match(/<form[^>]*id="f-odeme"[^>]*>/)[0], /action=/, 'action JS ile yazılır (lint dis-kaynak)');
  });
  test(`${yol}: CSP uyumu — satır içi betik/stil/olay yok`, () => {
    assert.doesNotMatch(h, /\sstyle=/);
    assert.doesNotMatch(h, /<style/);
    assert.doesNotMatch(h, /\son[a-z]+=/);
    for (const s of h.match(/<script[^>]*>/g) || []) assert.match(s, /src="\//, s);
  });
  test(`${yol}: kabuk, sürüm, noindex, tek h1, sözleşmeler`, () => {
    assert.ok(h.includes('/assets/odeme.js?v=f1'));
    assert.ok(h.includes('/assets/odeme.css?v=f1'));
    assert.ok(h.includes('giris-kapisi.js'));
    assert.match(h, /data-sayfa="odeme"[^>]*data-korumali|data-korumali[^>]*data-sayfa="odeme"/);
    assert.match(h, /<meta name="robots" content="noindex/);
    assert.equal(say(h, '<h1'), 1);
    for (const u of b.sozlesme) assert.ok(h.includes(`href="${u}"`), u);
  });
}
