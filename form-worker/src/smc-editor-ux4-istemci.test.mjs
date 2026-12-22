// node --test src/smc-editor-ux4-istemci.test.mjs — Editör UX adım 4.
// A) E3-ek: çıktı boyutu her oran × kalitede ÇİFT sayı (editor-cizelge.js oranBoyut, tek yer). 9:16 480p eskiden 480×853 çıkıyordu;
//    H.264 (4:2:0) tek sayı boyutu reddettiği için dışa aktarma yavaş MediaRecorder yoluna düşüyordu. 853,33 → 854 (en yakın çift sayı).
//    E2'nin 1080 → 720 zinciri, E3'ün boyut tahmini ve ön denetimdeki "Çıktı w×h" satırı bozulmaz. Ağ yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const A = '../../sites/app.socialmediacorner.co/';
const C = req(A + 'assets/editor-cizelge.js');
const D = req(A + 'assets/editor-disa.js');
const P = req(A + 'assets/editor-disa-pencere.js');
const K = req(A + 'assets/video-kodla.js');
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');

const ORAN = { '9:16': 9 / 16, '4:5': 4 / 5, '1:1': 1, '16:9': 16 / 9 };
const KALITE = [1080, 720, 480];
const vk = (id, bas, bit, sure) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit, sure });

/* ---------- A) çift sayı çıktı boyutu ---------- */
test('E3-ek oranBoyut: her oran × kalite (ve önizleme 540) çift sayı, kısa kenar = kalite, en-boy sapması < %0,2', () => {
  for (const [oran, r] of Object.entries(ORAN)) {
    for (const k of KALITE.concat([540])) {
      const o = C.oranBoyut(oran, k);
      assert.equal(o.w % 2, 0, `${oran} ${k}p genişlik çift (${o.w})`);
      assert.equal(o.h % 2, 0, `${oran} ${k}p yükseklik çift (${o.h})`);
      assert.equal(Math.min(o.w, o.h), k, `${oran} ${k}p kısa kenar kalite`);
      const sapma = Math.abs(o.w / o.h - r) / r;
      assert.ok(sapma < 0.002, `${oran} ${k}p en-boy sapması ${(sapma * 100).toFixed(3)}%`);
    }
  }
});

test('E3-ek oranBoyut: 480p 9:16 → 480×854, 16:9 → 854×480 (852 değil: en yakın çift sayı); 1080p ve 720p değişmedi', () => {
  assert.deepEqual(C.oranBoyut('9:16', 480), { w: 480, h: 854 });
  assert.deepEqual(C.oranBoyut('16:9', 480), { w: 854, h: 480 });
  assert.ok(Math.abs(854 - 480 * 16 / 9) < Math.abs(852 - 480 * 16 / 9), '854 gerçek değere (853,33) 852\'den yakın');
  assert.deepEqual(C.oranBoyut('4:5', 480), { w: 480, h: 600 });
  assert.deepEqual(C.oranBoyut('1:1', 480), { w: 480, h: 480 });
  // E1a/E1r beklentileri aynen
  assert.deepEqual(C.oranBoyut('9:16'), { w: 1080, h: 1920 });
  assert.deepEqual(C.oranBoyut('4:5'), { w: 1080, h: 1350 });
  assert.deepEqual(C.oranBoyut('16:9', 720), { w: 1280, h: 720 });
  assert.deepEqual(C.oranBoyut('4:5', 720), { w: 720, h: 900 });
  assert.deepEqual(C.oranBoyut('9:16', 720), { w: 720, h: 1280 });
  // önizleme tuvali (ONIZ_KISA 540): 4:5'te 675 yerine 676
  assert.deepEqual(C.oranBoyut('4:5', 540), { w: 540, h: 676 });
  // tek sayı kısa kenar da çifte yuvarlanır (bozuk giriş: varsayılan 1080)
  assert.deepEqual(C.oranBoyut('1:1', 541), { w: 542, h: 542 });
  assert.deepEqual(C.oranBoyut('x', 0), { w: 1080, h: 1920 });
});

/* tarayıcıdaki H.264 kodlayıcı gibi: tek sayı boyutu reddeder; isteğe bağlı kısa kenar tavanı (E2 zinciri) */
function env({ en = 1080, mr = false } = {}) {
  const istenen = [];
  return {
    istenen,
    VideoEncoder: { isConfigSupported: async (c) => { istenen.push([c.width, c.height]); return { supported: c.width % 2 === 0 && c.height % 2 === 0 && Math.min(c.width, c.height) <= en && c.codec === K.AVC[0] }; } },
    AudioEncoder: { isConfigSupported: async () => ({ supported: true }) },
    MediaRecorder: mr ? { isTypeSupported: (t) => t.startsWith('video/webm') } : undefined, canvasAkis: mr,
  };
}

test('E3-ek yolBul: 480p her oranda WebCodecs (H.264) yolunda kalır, MediaRecorder\'a düşmez; kodlayıcıya giden boyut çift', async () => {
  for (const oran of Object.keys(ORAN)) {
    const e = env({ mr: true });
    const r = await D.yolBul(e, K, { oran, kisa: 480, ses: true }, C);
    assert.equal(r.yol, 'webcodecs', oran + ' 480p yolu');
    assert.deepEqual(r.olcu, C.oranBoyut(oran, 480));
    assert.ok(!r.uyarilar.includes('gercek_zaman') && !r.uyarilar.includes('webm'), oran + ' yavaş yol uyarısı yok');
    assert.ok(e.istenen.every(([w, h]) => w % 2 === 0 && h % 2 === 0), oran + ' kodlayıcıya tek sayı boyut sorulmadı');
  }
});

test('E3-ek: E2 zinciri — 1080 kodlanamazsa 720\'ye düşer (çift boyut, kalite_720); 720 ve 480 doğrudan seçilir', async () => {
  const r = await D.yolBul(env({ en: 720 }), K, { oran: '9:16', kisa: 1080, ses: true }, C);
  assert.deepEqual([r.yol, r.olcu, r.uyarilar], ['webcodecs', { w: 720, h: 1280 }, ['kalite_720']]);
  const r7 = await D.yolBul(env({ en: 720 }), K, { oran: '16:9', kisa: 720, ses: true }, C);
  assert.deepEqual([r7.yol, r7.olcu, r7.uyarilar], ['webcodecs', { w: 1280, h: 720 }, []]);
  const r4 = await D.yolBul(env({ en: 720 }), K, { oran: '9:16', kisa: 480, ses: true }, C);
  assert.deepEqual([r4.yol, r4.olcu, r4.uyarilar], ['webcodecs', { w: 480, h: 854 }, []]);
  // pencerenin alt kalite zinciri aynı: 1080 → 720 → 480 → yok
  assert.equal(P.dusukKalite('1080', 'kodlama'), '720');
  assert.equal(P.dusukKalite('720', 'kodlama'), '480');
  assert.equal(P.dusukKalite('480', 'kodlama'), '');
});

test('E3-ek: ön denetim "Çıktı w×h" satırı çift boyutu yazar; sinirDenetle 480p\'yi geçirir; E3 boyut tahmini kaliteden bağımsız kalır', () => {
  const js = { surum: 1, oran: '9:16', klipler: [vk(1, 0, 4, 6), vk(2, 0, 3, 5)] };
  assert.equal(D.sinirDenetle(js, C, 480, { aralik: true }), null);
  const tr = P.onDenetim(js, C, D, 480, 'tr'), en = P.onDenetim(js, C, D, 480, 'en');
  assert.equal(tr.engel, false);
  assert.ok(tr.satirlar.at(-1).metin.includes('480×854'), tr.satirlar.at(-1).metin);
  assert.ok(en.satirlar.at(-1).metin.includes('480×854'), en.satirlar.at(-1).metin);
  assert.ok(P.onDenetim({ ...js, oran: '16:9' }, C, D, 480, 'tr').satirlar.at(-1).metin.includes('854×480'));
  assert.ok(P.onDenetim(js, C, D, 1080, 'tr').satirlar.at(-1).metin.includes('1080×1920'));
  assert.equal(P.boyutTahmin(7, true, K), Math.round((K.bitHizi(7) + K.SES_BIT) * 7 / 8));
});

test('E3-ek ?v: editor-cizelge.js f6 başlıkta, TR + EN sayfada; eski f5 yok', () => {
  assert.ok(oku('assets/editor-cizelge.js').startsWith('/* editor-cizelge.js?v=f6'));
  for (const s of [oku('editor.html'), oku('en/editor.html')]) {
    assert.ok(s.includes('/assets/editor-cizelge.js?v=f6"'));
    assert.ok(!s.includes('editor-cizelge.js?v=f5'));
  }
});
