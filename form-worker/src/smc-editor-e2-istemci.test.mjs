// E2 (istemci): Editörde ses düzeyi, arka plan müziği, seslendirme, altyazı, geçiş, logo (assets/editor-ses.js).
// - Miks saf işlevleri: klip düzeyi/sessiz, müzik düzeyi + giriş/çıkış söndürme, seslendirme altında alçaltma (ducking), limitleyici.
// - Altyazı: sözcük zamanlama + aivideo-altyazi gruplama (≤3 kelime) ve süre sınırı (film sonunu aşmaz).
// - Geçiş: zaman eşleme (klip sınırında kararma, toplam süre değişmez), ses zarfı.
// - Logo konumu dört köşe; kayıt round-trip yeni üst düzey alanlarla (editor-cizelge dogrula bozulmaz).
// - TTS: sahte fetch ile hak yok (demo/plan), servis hatası, oturum yok, onay gerekmeden istek yok — TR/EN. /gen/tts GERÇEKTEN çağrılmaz.
// - AI Video modülleri (aivideo-ses/seslendir/altyazi) bu işte değişmez; editor-cizelge.js değişmez.
// Sunucu kodu değişmez: projeDogrula bilinmeyen üst düzey/klip alanlarını korur; logo varlik:N sahiplik denetimine girer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const yol = (p) => fileURLToPath(new URL(p, kok));
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const ES = req(yol('assets/editor-ses.js'));
const C = req(yol('assets/editor-cizelge.js'));
const S = req(yol('assets/aivideo-ses.js'));
const V = req(yol('assets/aivideo-seslendir.js'));
const A = req(yol('assets/aivideo-altyazi.js'));
const SRC = oku('assets/editor-ses.js');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

const klip = (sure, ek) => Object.assign({ kaynak: 'varlik:1', bas: 0, bit: sure }, ek || {});
const proje = (ek) => Object.assign({ surum: 1, oran: '9:16', klipler: [klip(10), klip(10), klip(10)] }, ek || {});
const tepe = (k, a, b) => { let m = 0; for (let i = a; i < b; i++) m = Math.max(m, Math.abs(k[i])); return m; };
const rms = (k, a, b) => { let t = 0; for (let i = a; i < b; i++) t += k[i] * k[i]; return Math.sqrt(t / Math.max(1, b - a)); };
const sabit = (n, v) => new Float32Array(n).fill(v);
/* sahte AudioBuffer: sinüs (seslendirme yerine) */
function sahteBuffer(sn, sr, gen) {
  const n = Math.round(sn * sr), d = new Float32Array(n);
  for (let i = 0; i < n; i++) d[i] = (gen || 0.3) * Math.sin(2 * Math.PI * 220 * i / sr);
  return { sampleRate: sr, numberOfChannels: 1, length: n, duration: n / sr, getChannelData: () => d };
}

test('E2 klip ses: düzey 0..2, sessiz → 0, varsayılan alanı siler', () => {
  assert.equal(ES.klipKazanc(klip(3)), 1);
  assert.equal(ES.klipKazanc(klip(3, { ses: { duzey: 0.4 } })), 0.4);
  assert.equal(ES.klipKazanc(klip(3, { ses: { duzey: 9 } })), 2);
  assert.equal(ES.klipKazanc(klip(3, { ses: { duzey: 1.5, sessiz: true } })), 0);
  const k = klip(3);
  const y = ES.klipSesKur(k, { duzey: 0.333, sessiz: false });
  assert.deepEqual(y.ses, { duzey: 0.33 });
  assert.equal(k.ses, undefined, 'giriş klibi değişmez');
  assert.deepEqual(ES.klipSesKur(y, { duzey: 1, sessiz: true }).ses, { sessiz: true });
  assert.equal('ses' in ES.klipSesKur(y, { duzey: 1, sessiz: false }), false, 'varsayılan → alan yok');
  assert.equal(ES.gecisKur(k, 'soluk').gecis, 'soluk');
  assert.equal('gecis' in ES.gecisKur(ES.gecisKur(k, 'soluk'), 'kes'), false);
});

test('E2 geçiş: zaman eşleme klip sınırında, toplam süre değişmez, ses zarfı', () => {
  const kl = [klip(4), klip(6, { gecis: 'soluk' }), klip(0.3, { gecis: 'soluk' }), klip(5)];
  const toplam0 = C.toplamSure(kl.map((k) => ({ kaynak: k.kaynak, bas: k.bas, bit: k.bit })));
  assert.equal(C.toplamSure(kl), toplam0, 'geçiş süreyi değiştirmez');
  const p = ES.gecisNoktalari(kl, C);
  assert.equal(p.length, 2);
  assert.deepEqual(p[0], { t: 4, h: 0.25 });
  assert.equal(p[1].t, 10);
  assert.ok(Math.abs(p[1].h - 0.15) < 1e-9, 'kısa klipte yarı genişlik klibin yarısı');
  assert.equal(ES.gecisAlfa(kl, 4, C), 1);
  assert.ok(Math.abs(ES.gecisAlfa(kl, 4.125, C) - 0.5) < 1e-9);
  assert.equal(ES.gecisAlfa(kl, 3.7, C), 0);
  assert.equal(ES.gecisAlfa(kl, 2, C), 0);
  assert.equal(ES.gecisNoktalari([klip(3, { gecis: 'soluk' })], C).length, 0, 'ilk klipte geçiş yok');
  const sr = 1000, z = ES.gecisZarf(kl, Math.round(C.toplamSure(kl) * sr), sr, C);
  assert.equal(z[4000], 0);
  assert.equal(z[2000], 1);
  assert.ok(Math.abs(z[4125] - 0.5) < 0.01);
  assert.equal(ES.gecisZarf([klip(3), klip(3)], 6000, sr, C), null);
});

test('E2 miks: müzik düzeyi + söndürme + limitleyici; klip sesi geçişte söner', () => {
  const sr = 8000, js = proje({ klipler: [klip(2), klip(2, { gecis: 'soluk' })], muzik: { parca: 'lofi', duzey: 0.5, giris: 0.5, cikis: 0.5 } });
  const n = 4 * sr, K = [sabit(n, 0), sabit(n, 0)], M = [sabit(n, 0.8), sabit(n, 0.8)];
  const r = ES.miksUygula(K, js, { muzik: M, sr, C });
  assert.equal(r.seslendirme, null);
  assert.ok(Math.abs(K[0][2 * sr] - 0.4) < 1e-4, 'ortada müzik × düzey');
  assert.ok(Math.abs(K[0][0]) < 1e-6, 'giriş söndürme 0dan başlar');
  assert.ok(Math.abs(K[1][n - 1]) < 1e-4, 'çıkış söndürme 0da biter');
  assert.ok(K[0][Math.round(0.25 * sr)] < 0.4 && K[0][Math.round(0.25 * sr)] > 0, 'giriş rampası');
  // klip sesi + geçiş zarfı; sınırda sessiz
  const K2 = [sabit(n, 0.5), sabit(n, 0.5)];
  ES.miksUygula(K2, proje({ klipler: js.klipler }), { sr, C });
  assert.ok(Math.abs(K2[0][2 * sr]) < 1e-6, 'geçiş sınırında klip sesi 0');
  assert.ok(Math.abs(K2[0][sr] - 0.5) < 1e-4, 'geçiş dışında klip sesi aynı');
  // limitleyici: −1 dBFS üstü yok
  const K3 = [sabit(n, 0.9), sabit(n, 0.9)];
  ES.miksUygula(K3, proje({ klipler: [klip(4)], muzik: { parca: 'lofi', duzey: 1, giris: 0, cikis: 0 } }), { muzik: [sabit(n, 0.9)], sr, C });
  assert.ok(tepe(K3[0], 0, n) <= ES.TAVAN + 1e-6, 'tepe ≤ −1 dBFS');
  // muzik alanı yoksa müzik eklenmez
  const K4 = [sabit(n, 0), sabit(n, 0)];
  ES.miksUygula(K4, proje({ klipler: [klip(4)] }), { muzik: M, sr, C });
  assert.equal(tepe(K4[0], 0, n), 0);
});

test('E2 miks: seslendirme hazırsa müzik altında alçalır (ducking), metin değişince kullanılmaz', () => {
  const sr = 8000, n = 6 * sr;
  const js = proje({ klipler: [klip(6)], muzik: { parca: 'kurumsal', duzey: 1, giris: 0, cikis: 0 }, seslendirme: { metin: 'Merhaba dünya.', ses: 'tr-TR-Kadin' } });
  const hazir = { seslendirme: { anahtar: ES.sesAnahtar(js.seslendirme), buffer: sahteBuffer(2, sr), kelimeler: null, metin: 'Merhaba dünya.' } };
  assert.ok(ES.seslendirmeHazir(js, hazir));
  assert.equal(ES.sesVarMi(js, hazir), true);
  const K = [sabit(n, 0), sabit(n, 0)], Mz = [sabit(n, 0.2), sabit(n, 0.2)];
  const r = ES.miksUygula(K, js, { muzik: Mz, hazir, sr, C });
  assert.ok(Array.isArray(r.seslendirme) && r.seslendirme.length === 1);
  assert.equal(r.seslendirme[0].bas, 0);
  assert.ok(Math.abs(r.seslendirme[0].bit - 2) < 0.01, 'seslendirme 0..2 sn');
  // 2,5 sn sonrası yalnız müzik (alçaltma kalkmış): 0,2; seslendirme altında müzik −10 dB (≈0,063)
  assert.ok(Math.abs(K[0][4 * sr] - 0.2) < 0.01, 'konuşma yokken müzik tam');
  const yalniz = [sabit(n, 0), sabit(n, 0)];
  ES.miksUygula(yalniz, Object.assign({}, js, { muzik: undefined }), { hazir, sr, C });
  const fark = new Float32Array(sr);
  for (let i = 0; i < sr; i++) fark[i] = K[0][Math.round(0.5 * sr) + i] - yalniz[0][Math.round(0.5 * sr) + i];
  const muzikAlti = rms(fark, 0, sr);
  assert.ok(muzikAlti > 0.05 && muzikAlti < 0.08, 'müzik konuşma altında ≈ −10 dB: ' + muzikAlti);
  // seslendirme hedefi −16 dB civarı
  const sr0 = rms(yalniz[0], Math.round(0.2 * sr), Math.round(1.8 * sr));
  assert.ok(sr0 > 0.1 && sr0 < 0.22, 'seslendirme −16 dB civarı: ' + sr0);
  // metin değişti → hazır ses eski sayılır
  const js2 = Object.assign({}, js, { seslendirme: { metin: 'Başka metin.', ses: 'tr-TR-Kadin' } });
  assert.equal(ES.seslendirmeHazir(js2, hazir), null);
  assert.equal(ES.miksUygula([sabit(n, 0)], js2, { hazir, sr, C }).seslendirme, null);
});

test('E2 müzik sentezi: mevcut parça listesi, istenen uzunluk, ağ yok', async () => {
  const js = proje({ klipler: [klip(3)], muzik: { parca: 'minimal' } });
  const sr = 8000, M = await ES.muzikUret(js, { sr, sure: 3, dilimli: false });
  assert.equal(M.length, 2);
  assert.equal(M[0].length, 3 * sr);
  assert.ok(tepe(M[0], 0, M[0].length) > 0.01, 'sessiz değil');
  assert.equal(await ES.muzikUret(proje({ muzik: { parca: 'yok-boyle' } }), { sr, sure: 3 }), null);
  assert.equal(await ES.muzikUret(proje(), { sr, sure: 3 }), null);
  for (const p of S.PARCALAR) assert.equal(ES.e2Dogrula(proje({ muzik: { parca: p.id } })), null, p.id);
});

test('E2 altyazı: sözcük zamanlama, ≤3 kelimelik gruplar, süre sınırı', () => {
  const z = ES.sozcukZamanla('Bir iki üç. Dört beş', 10, 2);
  assert.equal(z.length, 5);
  assert.equal(z[0].b, 2);
  assert.equal(z[4].s, 12, 'son kelime tam sürede biter');
  for (let i = 1; i < z.length; i++) assert.ok(z[i].b >= z[i - 1].b && z[i].s >= z[i].b);
  assert.ok(z[2].s - z[2].b > z[1].s - z[1].b, 'cümle sonu pay alır');
  assert.deepEqual(ES.sozcukZamanla('   ', 5), []);
  assert.deepEqual(ES.sozcukZamanla('a b', 0), []);

  const js = proje({ klipler: [klip(4), klip(4)], altyazi: { acik: true, kip: 'elle', metin: 'Bugün yeni ürünümüzü tanıtıyoruz. Hemen dene ve fark yarat bugün!' } });
  const cz = ES.altyaziCizelge(js, null, C);
  assert.ok(cz && cz.gruplar.length >= 4);
  for (const g of cz.gruplar) {
    assert.ok(g.k.length <= 3, 'grup ≤3 kelime');
    assert.ok(g.s <= 8 + 1e-9 && g.b >= 0, 'süre sınırı içinde');
  }
  for (const [b, s] of cz.araliklar) assert.ok(b >= 0 && s <= 8 + 1e-9);
  assert.equal(ES.altyaziCizelge(Object.assign({}, js, { altyazi: { acik: false, kip: 'elle', metin: 'x' } }), null, C), null);

  // 'oto': hazır seslendirmenin kelime zamanları kullanılır; film sonunu aşan kelimeler kırpılır
  const js2 = proje({ klipler: [klip(3)], seslendirme: { metin: 'bir iki üç dört', ses: 'tr-TR-Kadin' }, altyazi: { acik: true, kip: 'oto' } });
  const kel = [{ k: 'bir', b: 0, s: 0.5 }, { k: 'iki', b: 0.6, s: 1 }, { k: 'üç', b: 1.1, s: 2.9 }, { k: 'dört', b: 3.9, s: 4.4 }];
  // ses 4,5 sn / film 3 sn → en çok ×1,15 hızlanır (seslendirmeYerlestir ile aynı hizUyar); 3,9/1,15 ≈ 3,39 > 3 → 'dört' film dışında
  const hz = { seslendirme: { anahtar: ES.sesAnahtar(js2.seslendirme), buffer: { duration: 4.5 }, kelimeler: kel } };
  const cz2 = ES.altyaziCizelge(js2, hz, C);
  const hepsi = cz2.gruplar.flatMap((g) => g.k.map((x) => x.k));
  assert.deepEqual(hepsi, ['bir', 'iki', 'üç'], 'film sonundan sonraki kelime yok');
  for (const g of cz2.gruplar) assert.ok(g.s <= 3 + 1e-9);
  // hazır ses yoksa seslendirme metni filme orantılı yayılır
  const cz3 = ES.altyaziCizelge(js2, null, C);
  assert.deepEqual(cz3.gruplar.flatMap((g) => g.k.map((x) => x.k)), ['bir', 'iki', 'üç', 'dört']);
});

test('E2 logo: dört köşe, kısa kenar oranı ve kenar payı', () => {
  const w = 1080, h = 1920, p = Math.round(1080 * 0.04);
  const su = ES.logoKonum(w, h, 400, 200, 'sol-ust'), sa = ES.logoKonum(w, h, 400, 200, 'sag-ust');
  const la = ES.logoKonum(w, h, 400, 200, 'sol-alt'), ra = ES.logoKonum(w, h, 400, 200, 'sag-alt');
  assert.deepEqual([su.x, su.y], [p, p]);
  assert.deepEqual([sa.x + sa.w, sa.y], [w - p, p]);
  assert.deepEqual([la.x, la.y + la.h], [p, h - p]);
  assert.deepEqual([ra.x + ra.w, ra.y + ra.h], [w - p, h - p]);
  assert.ok(su.w <= 1080 * 0.18 + 1 && su.h <= 1080 * 0.12 + 1);
  assert.ok(Math.abs(su.w / su.h - 2) < 0.02, 'en-boy oranı korunur');
  const kare = ES.logoKonum(1080, 1080, 100, 100, 'sag-alt');
  assert.equal(kare.w, Math.round(1080 * 0.12));
});

test('E2 doğrulama + kayıt round-trip yeni alanlarla', () => {
  const js = proje({
    metinler: [],
    muzik: { parca: 'akustik', duzey: 0.4, giris: 1, cikis: 2 },
    seslendirme: { metin: 'Merhaba', ses: 'en-US-Kadin' },
    altyazi: { acik: true, kip: 'oto' },
    logo: { kaynak: 'varlik:42', konum: 'sol-alt', opaklik: 0.8 },
    klipler: [klip(3, { ses: { duzey: 1.5 } }), klip(3, { gecis: 'soluk', ses: { sessiz: true } })],
  });
  assert.equal(ES.e2Dogrula(js), null);
  const geri = JSON.parse(C.serilestir(js));
  assert.equal(C.dogrula(geri), null, 'editor-cizelge dogrula yeni alanlarla geçer');
  assert.deepEqual(geri.muzik, js.muzik);
  assert.deepEqual(geri.seslendirme, js.seslendirme);
  assert.deepEqual(geri.altyazi, js.altyazi);
  assert.deepEqual(geri.logo, js.logo);
  assert.deepEqual(geri.klipler[0].ses, { duzey: 1.5 });
  assert.equal(geri.klipler[1].gecis, 'soluk');
  assert.equal(ES.e2Dogrula(geri), null);
  const bozuk = (yama) => ES.e2Dogrula(Object.assign({}, js, yama));
  assert.deepEqual(bozuk({ muzik: { parca: 'yok' } }), { alan: 'muzik' });
  assert.deepEqual(bozuk({ muzik: { parca: 'lofi', duzey: 2 } }), { alan: 'muzik' });
  assert.deepEqual(bozuk({ seslendirme: { metin: 'x'.repeat(1501) } }), { alan: 'seslendirme' });
  assert.deepEqual(bozuk({ seslendirme: { metin: 'x', ses: 'kötü ses' } }), { alan: 'seslendirme' });
  assert.deepEqual(bozuk({ altyazi: { acik: 'evet', kip: 'oto' } }), { alan: 'altyazi' });
  assert.deepEqual(bozuk({ altyazi: { acik: true, kip: 'baska' } }), { alan: 'altyazi' });
  assert.deepEqual(bozuk({ logo: { kaynak: 'https://x/y.png', konum: 'sag-ust' } }), { alan: 'logo' });
  assert.deepEqual(bozuk({ logo: { kaynak: 'varlik:1', konum: 'orta' } }), { alan: 'logo' });
  assert.deepEqual(bozuk({ logo: { kaynak: 'varlik:1', konum: 'sag-ust', opaklik: 0 } }), { alan: 'logo' });
  assert.deepEqual(bozuk({ klipler: [klip(3, { ses: { duzey: 3 } })] }), { alan: 'klip_ses', i: 0 });
  assert.deepEqual(bozuk({ klipler: [klip(3), klip(3, { gecis: 'kaydir' })] }), { alan: 'gecis', i: 1 });
  // metin alanı tam 'varlik:N' olamaz (sunucu her dizgeyi varlık başvurusu sayıp sahiplik denetler → kayıt 400/403)
  assert.deepEqual(bozuk({ seslendirme: { metin: 'varlik:5' } }), { alan: 'seslendirme' });
  assert.deepEqual(bozuk({ seslendirme: { metin: ' varlik:7 ' } }), { alan: 'seslendirme' });
  assert.deepEqual(bozuk({ altyazi: { acik: true, kip: 'elle', metin: 'varlik:3' } }), { alan: 'altyazi' });
  assert.equal(bozuk({ seslendirme: { metin: 'varlik:5 bugün yayında' } }), null, 'cümle içinde geçebilir');
  assert.equal(bozuk({ altyazi: { acik: true, kip: 'elle', metin: 'Yeni varlik:3 sürümü' } }), null);
  assert.equal(ES.e2Dogrula(proje()), null, 'E2 alanı olmayan eski proje geçerli');
});

/* ---- TTS: sahte fetch (gerçek /gen/tts çağrılmaz) ---- */
function sahteYanit(durum, govde) {
  return { ok: durum < 400, status: durum, headers: { get: (k) => (k === 'content-type' ? 'application/json' : null) }, json: async () => govde };
}
function sahteFetch(yanitlar) {
  const cagri = [];
  const f = async (url, init) => { cagri.push({ url, govde: JSON.parse(init.body), auth: init.headers.authorization }); return yanitlar.shift(); };
  f.cagri = cagri;
  return f;
}
const JETON = 'a'.repeat(43);
const ttsJs = { klipler: [klip(5)], seslendirme: { metin: 'Merhaba dünya', ses: 'tr-TR-Kadin' } };

test('E2 TTS: onay yokken istek atılmaz (hak harcanmaz)', async () => {
  const f = sahteFetch([]);
  await assert.rejects(ES.ttsAl({ json: ttsJs, durum: ES.projeDurum(901), dil: 'tr', onayli: false, api: 'https://api.test', jeton: JETON, fetch: f }),
    (e) => e.kod === 'hak_onay_gerek');
  assert.equal(f.cagri.length, 0);
  await assert.rejects(ES.ttsAl({ json: { klipler: [], seslendirme: { metin: '  ' } }, durum: ES.projeDurum(902), dil: 'en', onayli: true, fetch: f }),
    (e) => e.kod === 'metin_bos' && e.metin === ES.M.en.metin_bos);
  assert.equal(f.cagri.length, 0);
});

for (const dil of ['tr', 'en']) {
  const en = dil === 'en';
  test('E2 TTS hata metinleri (' + dil + '): yetersiz hak, plan, servis hatası, oturum', async () => {
    const dene = async (yanit, durumNo, jeton) => {
      const f = sahteFetch([yanit]);
      let hata = null;
      try { await ES.ttsAl({ json: ttsJs, durum: ES.projeDurum(durumNo), dil, onayli: true, api: 'https://api.test', jeton, fetch: f, coz: async () => sahteBuffer(1, 8000) }); }
      catch (e) { hata = e; }
      return { hata, f };
    };
    let r = await dene(sahteYanit(402, { error: 'ses_hak_yok', plan: 'demo' }), 910, JETON);
    assert.equal(r.hata.kod, 'ses_hak_yok');
    assert.equal(r.hata.plan, 'demo');
    assert.equal(r.hata.metin, en ? 'Voiceover comes with Basic and Pro.' : 'Seslendirme Basic ve Pro planlarda.');
    assert.equal(r.f.cagri.length, 1);
    assert.equal(r.f.cagri[0].url, 'https://api.test/gen/tts');
    assert.equal(r.f.cagri[0].govde.yeni, true, 'onaylı ilk istek yeni oturum açar');
    assert.equal(r.f.cagri[0].govde.zaman, true, 'kelime zamanları istenir');
    assert.equal(r.f.cagri[0].govde.ses, 'tr-TR-Kadin');
    assert.equal(r.f.cagri[0].auth, 'Bearer ' + JETON);
    r = await dene(sahteYanit(402, { error: 'ses_hak_yok', plan: 'basic', kalan: 0 }), 911, JETON);
    assert.equal(r.hata.metin, en ? 'You’ve used this month’s voiceover credits.' : 'Bu ayın seslendirme hakların bitti.');
    r = await dene(sahteYanit(502, { error: 'tts_hata' }), 912, JETON);
    assert.equal(r.hata.kod, 'tts_hata');
    assert.equal(r.hata.metin, en ? 'Couldn’t get the audio; try again.' : 'Ses alınamadı, yeniden dene.');
    r = await dene(null, 913, '');
    assert.equal(r.hata.kod, 'oturum');
    assert.equal(r.hata.metin, en ? 'Sign in to use voiceover.' : 'Seslendirme için giriş yap.');
    assert.equal(r.f.cagri.length, 0, 'jeton yoksa istek yok');
  });
}

test('E2 TTS başarı: ses + kelime zamanları + rid oturumu, ikinci istek hak harcamaz', async () => {
  const rid = 'abcdefgh1234.' + 'Z'.repeat(22);
  const kelime = Buffer.from(JSON.stringify({ v: 1, k: [['Merhaba', 0, 400], ['dünya', 450, 900]] })).toString('base64');
  const basliklar = { 'content-type': 'audio/mpeg', 'x-ses-rid': rid, 'x-ses-kalan': '4', 'x-ses-kelime': kelime };
  const ok = () => ({ ok: true, status: 200, headers: { get: (k) => basliklar[k] || null }, arrayBuffer: async () => new ArrayBuffer(16) });
  const f = sahteFetch([ok(), ok()]);
  const durum = ES.projeDurum(920), buf = sahteBuffer(1, 8000);
  const r = await ES.ttsAl({ json: ttsJs, durum, dil: 'tr', onayli: true, api: 'https://api.test', jeton: JETON, fetch: f, coz: async () => buf });
  assert.equal(r.buffer, buf);
  assert.equal(r.kalan, 4);
  assert.equal(r.anahtar, ES.sesAnahtar(ttsJs.seslendirme));
  assert.deepEqual(r.kelimeler.map((k) => k.k), ['Merhaba', 'dünya']);
  assert.equal(durum.rid, rid);
  // aynı proje, rid geçerli → onaysız ikinci istek rid ile (yeni:true değil)
  const js2 = { klipler: [klip(5)], seslendirme: { metin: 'Merhaba yeniden', ses: 'tr-TR-Kadin' } };
  await ES.ttsAl({ json: js2, durum, dil: 'tr', onayli: false, api: 'https://api.test', jeton: JETON, fetch: f, coz: async () => buf });
  assert.equal(f.cagri.length, 2);
  assert.equal(f.cagri[1].govde.rid, rid);
  assert.equal(f.cagri[1].govde.yeni, undefined);
  // altyazı 'oto' bu kelimeleri kullanır
  const hz = { seslendirme: r };
  const cz = ES.altyaziCizelge(Object.assign({ altyazi: { acik: true, kip: 'oto' } }, ttsJs), hz, C);
  assert.deepEqual(cz.gruplar.flatMap((g) => g.k.map((x) => x.k)), ['Merhaba', 'dünya']);
});

test('E2 sözlük: TR/EN aynı anahtar ve yer tutucular; EN Türkçe harf içermez', () => {
  const tr = Object.keys(ES.M.tr).sort((a, b) => a.localeCompare(b, 'en')), en = Object.keys(ES.M.en).sort((a, b) => a.localeCompare(b, 'en'));
  assert.deepEqual(tr, en);
  const yt = (s) => (s.match(/\{[a-z]+\}/g) || []).sort((a, b) => a.localeCompare(b, 'en'));
  for (const k of tr) {
    assert.deepEqual(yt(ES.M.tr[k]), yt(ES.M.en[k]), k);
    assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(ES.M.en[k]), 'EN ' + k);
  }
  assert.equal(ES.metin('en', 'gecersiz', { alan: 'logo' }), 'One of the sound and look settings is invalid (logo).');
});

test('E2 kaynak: ağ yalnız mevcut /gen/tts (yeni uç yok), CSP güvenli', () => {
  assert.match(SRC, /^\/\* editor-ses\.js\?v=f13 /);
  assert.ok(!/innerHTML|eval\(|new Function|\.style\.cssText|setAttribute\('style'/.test(SRC));
  assert.ok(!/\bfetch\(/.test(SRC), 'doğrudan fetch yok (aivideo-seslendir.calistir kullanılır)');
  assert.ok(!/\/gen\/(?!tts)|\/api\//.test(SRC), 'yeni uç yok');
});

test('E2 sayfalar: AI Video ses modülleri editor-ses.js ve editor.js öncesinde, tek kez', () => {
  for (const [dil, H] of Object.entries(SAYFA)) {
    const sira = ['aivideo-ses.js?v=f5', 'aivideo-seslendir.js?v=f7', 'aivideo-altyazi.js?v=f1', 'editor-ses.js?v=f13', 'editor.js?v=f48'];
    let onceki = -1;
    for (const s of sira) {
      const i = H.indexOf('/assets/' + s + '"');
      assert.ok(i > onceki, dil + ' ' + s);
      onceki = i;
      assert.equal(H.split('/assets/' + s.split('?')[0]).length - 1, 1, dil + ' tek ' + s);
    }
    assert.match(H, /<script src="\/assets\/editor-ses\.js\?v=f13" defer><\/script>/);
  }
});

test('E2 AI Video modülleri ve editor-cizelge değişmedi', () => {
  const ag = fileURLToPath(new URL('../..', import.meta.url));
  const dosyalar = ['aivideo-ses.js', 'aivideo-seslendir.js', 'aivideo-altyazi.js', 'varlik-kit.js', 'editor-cizelge.js']
    .map((d) => 'sites/app.socialmediacorner.co/assets/' + d);
  let taban = null;
  // Taban yalnız E5 dalı HEAD'in atasıysa (yığılı geliştirme) kullanılır; squash merge sonrası
  // (main'de) eski yerel dal ata değildir ve aradaki E1b değişikliklerini yanlışlıkla fark sayardı.
  try {
    execFileSync('git', ['-C', ag, 'merge-base', '--is-ancestor', 'smc-editor-e5-istemci', 'HEAD'], { stdio: 'ignore' });
    taban = execFileSync('git', ['-C', ag, 'merge-base', 'HEAD', 'smc-editor-e5-istemci'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (_) { taban = null; }
  if (!taban) {
    try { taban = execFileSync('git', ['-C', ag, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
    catch (_) { return; } // git yoksa (paket) atla
  }
  /* dalga1d: "Tekrar dene" → "Yeniden dene" sözü ve ?v/sürüm notu bu dosyalarda da değişti; yalnız bu fark hoş görülür (commit'ten sonra fark zaten boş) */
  const yalin = (s) => s.replace(/^\/\* (\S+?\.js)\?v=\w+/, '/* $1').replace(/^ {3}f\d+ \(dalga1d\):.*\n/m, '').replace(/'(varlik|varlik-kit)\.js','f\d+'/g, "'$1.js'").replace(/([Tt])ekrar (dene)/g, (_, t, d) => (t === 'T' ? 'Y' : 'y') + 'eniden ' + d);
  const fark = execFileSync('git', ['-C', ag, 'diff', '--name-only', taban, '--', ...dosyalar], { encoding: 'utf8' }).trim().split('\n').filter(Boolean)
    .filter((p) => yalin(execFileSync('git', ['-C', ag, 'show', taban + ':' + p], { encoding: 'utf8' })) !== yalin(readFileSync(ag + '/' + p, 'utf8'))).join(' ');
  assert.equal(fark, '', 'değişmemeli: ' + fark);
  // API yüzeyi editörün dayandığı işlevleri hâlâ sunar
  for (const ad of ['parcaGecerli', 'sentezHam', 'sentezHamDilimli', 'seslendirmeYerlestir', 'soldur', 'limitle']) assert.equal(typeof S[ad], 'function', ad);
  for (const ad of ['calistir', 'hataMetni', 'sesFiltre', 'fnv32']) assert.equal(typeof V[ad], 'function', ad);
  for (const ad of ['cizelge', 'ciz']) assert.equal(typeof A[ad], 'function', ad);
});

/* ---- İnceleme düzeltmeleri: miks yalnız gerektiğinde, logo eksik uyarısı, önizleme sesi video saatine bağlı, iOS muted ---- */
test('E2 miksGerek: E2 ayarı yoksa dışa aktarma miks/limitleyici çalıştırmaz (E1b ham klip sesi)', () => {
  assert.equal(ES.miksGerek(proje(), null, C), false, 'ayarsız proje');
  assert.equal(ES.miksGerek(proje({ klipler: [klip(3, { ses: { duzey: 0.5 } }), klip(3, { ses: { sessiz: true } })] }), null, C), false, '≤%100 düzey kazançla uygulanır, limitleyici gerekmez');
  assert.equal(ES.miksGerek(proje({ muzik: { parca: 'minimal' } }), null, C), true, 'müzik');
  assert.equal(ES.miksGerek(proje({ klipler: [klip(3), klip(3, { gecis: 'soluk' })] }), null, C), true, 'kararma');
  assert.equal(ES.miksGerek(proje({ klipler: [klip(3, { ses: { duzey: 1.5 } })] }), null, C), true, '%100 üstü');
  const js = proje({ klipler: [klip(3)], seslendirme: { metin: 'Merhaba', ses: 'tr-TR-Kadin' } });
  assert.equal(ES.miksGerek(js, null, C), false, 'seslendirme hazır değil');
  assert.equal(ES.miksGerek(js, { seslendirme: { anahtar: ES.sesAnahtar(js.seslendirme), buffer: sahteBuffer(1, 8000), kelimeler: [] } }, C), true, 'seslendirme hazır');
  const DISA = oku('assets/editor-disa.js');
  assert.match(DISA, /const e2Miks = !!\(E2 && \(typeof E2\.mod\.miksGerek !== 'function' \|\| E2\.mod\.miksGerek\(json, E2\.hazir, C\)\)\);/);
  assert.match(DISA, /if \(e2Miks && \(ses \|\| e2Ses\)\) \{/);
  assert.ok(!/if \(E2 && \(ses \|\| e2Ses\)\)/.test(DISA), 'eski koşul kalmadı');
});

test('E2 logo eksik: yüklenmeyen logo dışa aktarmada uyarılır (sessizce logosuz çıkmaz); hata logoyu bırakır', () => {
  const js = proje({ logo: { kaynak: 'varlik:4', konum: 'sag-ust' } });
  assert.equal(ES.logoEksik(proje(), null), false, 'logo yok');
  assert.equal(ES.logoEksik(js, null), true);
  assert.equal(ES.logoEksik(js, { logo: null }), true);
  assert.equal(ES.logoEksik(js, { logo: { kaynak: 'varlik:9', img: { naturalWidth: 64 } } }), true, 'başka logo');
  assert.equal(ES.logoEksik(js, { logo: { kaynak: 'varlik:4', img: { naturalWidth: 0 } } }), true, 'bozuk görüntü');
  assert.equal(ES.logoEksik(js, { logo: { kaynak: 'varlik:4', img: { naturalWidth: 64 } } }), false);
  const DISA = oku('assets/editor-disa.js');
  assert.match(DISA, /logo_eksik: ?'Logo yüklenmedi; video logosuz dışa aktarılacak\./);
  assert.match(DISA, /logo_eksik: ?'The logo is not loaded; the video will be exported without it\./);
  assert.match(DISA, /E2\.mod\.logoEksik\(json, E2\.hazir\)\) uyari\('logo_eksik'\)/);
  // görüntü/URL hatası: eski isteğin hatası yok sayılır, güncel olanda logo bırakılır (objectURL serbest, hz.logo boş)
  const h = SRC.match(/logoBirak\(\);bildir\(T\('logo_hata'\),'hata'\)/g) || [];
  assert.equal(h.length, 2, 'img error + URL reddi');
  assert.equal((SRC.match(/if\(yokEdildi\|\|logoId!==id\)return;logoBirak\(\)/g) || []).length, 2);
});

test('E2 bellek + gereksiz sıfırlama: HAZIR yalnız son projeyi tutar; guncelle miks anahtarı değişmedikçe sesi atmaz', () => {
  assert.match(SRC, /function hazirKoy\(pid,v\)\{[^}]*HAZIR\.clear\(\)/);
  assert.match(SRC, /hazirKoy\(o\.projeId\);/);
  assert.match(SRC, /hz\.seslendirme=r;hazirKoy\(o\.projeId,r\)/);
  assert.ok(!/HAZIR\.set\(String\(o\.projeId/.test(SRC), 'doğrudan HAZIR.set yok');
  assert.match(SRC, /function guncelle\(ek,kalsin\)\{var a0=miksAnahtar\(js\(\)\);o\.kur\(ek\);if\(miksAnahtar\(js\(\)\)!==a0\)sesSifirla\(\);o\.degisti\(kalsin\)\}/);
});

/* sahte WebAudio bağlamı (aivideo-ses.baglam globalThis.AudioContext kullanır); /gen/tts çağrılmaz */
class SahteBaglam {
  constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; this.basla = []; }
  resume() { return Promise.resolve(); }
  createBuffer(k, n) { const ch = Array.from({ length: k }, () => new Float32Array(n)); return { getChannelData: (i) => ch[i] }; }
  createBufferSource() { const b = this; return { connect() {}, disconnect() {}, start(_, o) { b.basla.push(o); }, stop() {} }; }
  createGain() { return { gain: { value: 1, setTargetAtTime() {} }, connect() {}, disconnect() {} }; }
}
const bekleKosul = async (f, ms = 4000) => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > ms) throw new Error('zaman aşımı'); await new Promise((r) => setTimeout(r, 5)); } };

test('E2 önizleme sesi (kur): WebAudio video saatinden >80 ms saparsa t\'den yeniden başlar; askıda/yakın/erken dokunmaz', async () => {
  const once = globalThis.AudioContext;
  globalThis.AudioContext = SahteBaglam;
  try {
    const js = proje({ klipler: [klip(3)], muzik: { parca: 'minimal' } });
    const o = ES.kur({ belge: {}, dil: 'tr', projeId: 77, al: () => js, kur() {}, degisti() {}, C });
    const e = o.ek();
    assert.equal(typeof e.sesHizala, 'function');
    assert.equal(e.sesHizala(1), false, 'ses çalmıyorsa hizalama yok');
    const bg = S.baglam();
    bg.basla.length = 0; bg.currentTime = 10; bg.state = 'running';
    e.sesOynat(0); e.sesOynat(0); // art arda: aynı anahtar, tek sentez, tek kaynak
    await bekleKosul(() => bg.basla.length >= 1);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(bg.basla.length, 1, 'son sesOynat kazanır, tek başlatma');
    bg.currentTime = 10.3;
    assert.equal(e.sesHizala(5), false, 'son başlatmadan 0,5 sn geçmeden dokunmaz');
    bg.currentTime = 11;
    assert.equal(e.sesHizala(1 + ES.KAYMA_SN / 2), false, 'kayma ≤80 ms');
    bg.state = 'suspended';
    assert.equal(e.sesHizala(2), false, 'bağlam askıda');
    bg.state = 'running';
    assert.equal(e.sesHizala(1.4), true, 'video takıldı/ileri: 400 ms kayma');
    await bekleKosul(() => bg.basla.length >= 2);
    assert.ok(Math.abs(bg.basla[1] - 1.4) < 1e-9, 'video konumundan başlar: ' + bg.basla[1]);
    bg.currentTime = 11.2;
    assert.equal(e.sesHizala(1.6), false, 'yeniden başlatma hemen tekrar etmez');
    o.yokEt();
  } finally {
    if (once === undefined) delete globalThis.AudioContext; else globalThis.AudioContext = once;
  }
});

/* editor-oynat (vm): iOS muted + bekleme/sürme + hizalama çağrıları */
const OYN_SRC = oku('assets/editor-oynat.js');
const VK = (id, bas = 0, bit = 3) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit });
function oynatVm({ playSonuc } = {}) {
  const videolar = [];
  let kimlik = 0;
  const sahteEl = (tag) => {
    const e = { tag, attr: {}, dinle: {}, src: '', _t: 0, seeking: false, paused: true, muted: false, volume: 1, error: null,
      videoWidth: 640, videoHeight: 360, cagri: new Map(),
      get currentTime() { return this._t; }, set currentTime(v) { this._t = v; this.seeking = true; },
      setAttribute(k, v) { this.attr[k] = v; }, removeAttribute(k) { delete this.attr[k]; if (k === 'src') this.src = ''; },
      addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, removeEventListener() {},
      load() { this._t = 0; this.seeking = false; }, pause() { this.paused = true; },
      play() { const s = playSonuc ? playSonuc(this) : null; if (s) return Promise.reject(s); this.paused = false; return Promise.resolve(); },
      requestVideoFrameCallback(f) { const id = ++kimlik; this.cagri.set(id, f); return id; },
      cancelVideoFrameCallback(id) { this.cagri.delete(id); } };
    if (tag === 'video') videolar.push(e);
    return e;
  };
  const belge = { createElement: sahteEl };
  const tuval = { width: 0, height: 0, getContext: () => ({ clearRect() {}, drawImage() {} }) };
  const win = { document: belge, performance: { now: () => 0 }, requestAnimationFrame: () => 1, cancelAnimationFrame() {} };
  vm.runInNewContext(OYN_SRC, { window: win, Promise, Map, Math, Date, setTimeout, clearTimeout });
  const P = win.smcEditorOynat.olustur({ belge, C, tuval, url: (k) => 'https://x/' + k, olay() {}, birak() {} });
  const ates = (v, t) => { for (const f of v.dinle[t] || []) f({}); };
  const kare = (v, mediaTime) => { const fs = [...v.cagri.values()]; v.cagri.clear(); for (const f of fs) f(0, { mediaTime }); };
  const vid = (k) => videolar.find((v) => v.src === 'https://x/varlik:' + k);
  return { P, ates, kare, vid };
}
const bekleMikro = () => new Promise((r) => setImmediate(r));
function sahteEk(kazanc) {
  const kayit = [];
  return { kayit, kazanc: () => kazanc.g, alfa: () => 0,
    sesOynat: (t) => kayit.push(['oynat', t]), sesDur: (t) => kayit.push(['dur', t]), sesHizala: (t) => kayit.push(['hizala', t]) };
}
async function hazirlaEk(r, L, k, ek) {
  r.P.yukle(L, '9:16', 'kapla', [], ek);
  await bekleMikro();
  const v = r.vid(k);
  assert.ok(v, 'video yuvası');
  r.ates(v, 'loadeddata'); v.seeking = false;
  return v;
}

test('E2 oynatıcı (vm): sessiz / %0 düzey muted ile uygulanır (iOS volume salt okunur); otomatik oynatma reddi sessizi korunur', async () => {
  const g = { g: 0 };
  const r = oynatVm();
  const v = await hazirlaEk(r, [VK(1, 0, 8)], 1, sahteEk(g));
  r.P.oynat();
  assert.equal(v.muted, true, 'sessiz klip → muted');
  g.g = 0.6; r.kare(v, 1);
  assert.equal(v.muted, false, 'düzey açılınca muted kalkar');
  assert.ok(Math.abs(v.volume - 0.6) < 0.01);
  g.g = 1.8; r.kare(v, 1.2);
  assert.equal(v.volume, 1, 'önizleme %100\'e kırpar');
  r.P.durdur();

  let ilk = true;
  const r2 = oynatVm({ playSonuc: () => { if (ilk) { ilk = false; const e = new Error('x'); e.name = 'NotAllowedError'; return e; } return null; } });
  const g2 = { g: 1 };
  const v2 = await hazirlaEk(r2, [VK(2, 0, 8)], 2, sahteEk(g2));
  r2.P.oynat();
  await bekleMikro(); await bekleMikro();
  assert.equal(v2.muted, true, 'otomatik oynatma reddi → sessiz');
  r2.kare(v2, 1);
  assert.equal(v2.muted, true, 'düzey 1 olsa da sesAyar reddi geri açmaz');
  r2.P.durdur(); r2.P.oynat();
  assert.equal(v2.muted, false, 'Oynat (kullanıcı jesti) sessizi kaldırır');
});

test('E2 oynatıcı (vm): video beklerken önizleme sesi durur, sürünce D.t\'den başlar; karede hizalama istenir', async () => {
  const g = { g: 1 }, ek = sahteEk(g);
  const r = oynatVm();
  const v = await hazirlaEk(r, [VK(3, 0, 8)], 3, ek);
  r.P.oynat();
  assert.deepEqual(ek.kayit.at(-1), ['oynat', 0]);
  r.kare(v, 1.5);
  assert.deepEqual(ek.kayit.at(-1), ['hizala', 1.5], 'her karede video saatiyle hizala');
  ek.kayit.length = 0;
  r.ates(v, 'waiting');
  assert.deepEqual(ek.kayit, [['dur', 1.5]], 'tampon bekleme → ses durur');
  r.ates(v, 'waiting');
  assert.equal(ek.kayit.length, 1, 'ikinci waiting tekrar durdurmaz');
  r.kare(v, 1.5);
  assert.ok(!ek.kayit.some((x) => x[0] === 'hizala'), 'beklerken hizalama yok');
  r.ates(v, 'playing');
  assert.deepEqual(ek.kayit.at(-1), ['oynat', 1.5], 'sürünce video konumundan');
  ek.kayit.length = 0;
  r.ates(v, 'playing');
  assert.equal(ek.kayit.length, 0, 'bekleme yokken playing sesi yeniden başlatmaz');
  r.P.durdur();
  ek.kayit.length = 0;
  r.ates(v, 'waiting'); r.ates(v, 'playing');
  assert.equal(ek.kayit.length, 0, 'durmuşken olaylar yok sayılır');
});
