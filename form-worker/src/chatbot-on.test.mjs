// Chatbot ön uç denetimi (sözleşme §10.2, §11): yalnız dosya okur, ağ/DOM yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const yol = (p) => new URL('../../sites/app.socialmediacorner.co/' + p, import.meta.url);
const oku = (p) => readFileSync(yol(p), 'utf8');
const YASAK = [/innerHTML/, /outerHTML/, /insertAdjacentHTML/, /\beval\s*\(/, /new\s+Function/, /document\.write/];

// 15 KB → 17 KB (0034 Gelen kutusu): ekip yanıtı yoklaması (/yeni, 5→30 sn seyrelme), 'Ekip' balonu ve sakin devir notu eklendi.
// 17 KB → 19 KB ("Ekiple görüş"): lead_mod 'ekip' formu (e-posta zorunlu, ad + mesaj isteğe bağlı, tanıtım satırı), Vazgeç + Escape, tr/en metinleri.
// 19 KB → 22 KB (kapatma onayı + önce e-posta): X'te widget içi "Kayıtlı kalsın / Sohbeti sil / Sohbete dön" sayfası, silme dönemi koruması, ekip formu ekip:true + bekleyen form kalıcılığı, tr/en metinleri.
// 22 KB → 24 KB (iki dilli gömme): data-bot-tr/en, html lang izleme + canlı geçiş, başlıkta TR/EN düğmesi.
// 24 KB → 26 KB (puanlama adımı): X onay sayfasında "Sohbet nasıldı?" + 1–5 yıldız (/puan, aria-pressed), st.puan kalıcılığı, tr/en metinleri.
test('w/sohbet.js ham boyutu 26624 baytı geçmez', () => {
  assert.ok(statSync(yol('w/sohbet.js')).size <= 26624);
});

for (const p of ['w/sohbet.js', 'assets/chatbot.js', 'assets/chatbot-paket.js']) {
  test(p + ' yasak DOM/kod API’si içermez (yorumlar dahil)', () => {
    const s = oku(p);
    for (const r of YASAK) assert.ok(!r.test(s), p + ' içinde ' + r);
  });
}

test('w/sohbet.js: shadow DOM, korumalı localStorage, sözleşme uçları', () => {
  const s = oku('w/sohbet.js');
  assert.match(s, /attachShadow/);
  assert.match(s, /localStorage/);
  assert.match(s, /try\{/);
  assert.match(s, /'smc-sohbet:'\+key/);
  assert.match(s, /\^wk_\[A-Za-z0-9_-\]\{24\}\$/);
  for (const u of ["'/config'", "'/mesaj'", "'/lead'", "'/yeni'"]) assert.ok(s.includes(u), u);
  assert.match(s, /text\/plain;charset=UTF-8/);
  assert.match(s, /credentials='omit'/);
  assert.match(s, /noopener noreferrer/);
  // localStorage her erişimi try içinde
  for (const m of s.matchAll(/localStorage\.(getItem|setItem)/g)) {
    const once = s.slice(Math.max(0, m.index - 60), m.index);
    assert.match(once, /try\{/, 'try dışında localStorage');
  }
});

test('assets/chatbot.js: localStorage yalnız try içinde, satır içi stil yok', () => {
  const s = oku('assets/chatbot.js');
  assert.ok(!/\.style\.(?!setProperty)[a-zA-Z]+\s*=/.test(s), 'el.style.x = kullanılmış');
  assert.ok(!/setAttribute\(\s*['"]style['"]/.test(s));
  assert.match(s, /smcBotBasla/);
  for (const m of s.matchAll(/localStorage\.(getItem|setItem|removeItem)/g)) {
    const once = s.slice(Math.max(0, m.index - 40), m.index);
    assert.match(once, /try\{/, 'try dışında localStorage');
  }
});

for (const [p, dil, es] of [['chatbot.html', 'tr', '/en/chatbot'], ['en/chatbot.html', 'en', '/chatbot']]) {
  test(p + ' sayfa iskeleti', () => {
    const s = oku(p);
    assert.match(s, new RegExp('<html[^>]*lang="' + dil + '"'));
    assert.match(s, /data-sayfa="chatbot"/);
    assert.match(s, /\/assets\/chatbot\.js\?v=(?:cb|f)\d+[a-z]?"/);
    assert.match(s, /\/assets\/chatbot\.css\?v=(?:cb1|f\d+[a-z]?)/);
    assert.match(s, /hreflang="tr" href="(?:https:\/\/app\.socialmediacorner\.co)?\/chatbot"/);
    assert.match(s, /hreflang="en" href="(?:https:\/\/app\.socialmediacorner\.co)?\/en\/chatbot"/);
    assert.ok(s.includes('href="' + es + '"'), 'dil değiştirici');
    assert.ok(!/\sstyle=/.test(s), 'satır içi style=');
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(s), 'satır içi script');
    for (const r of YASAK) assert.ok(!r.test(s), p + ' içinde ' + r);
  });
}

test('assets/chatbot.css dosyası var ve iki ayrı kaydırma sütunu kurmaz', () => {
  const s = oku('assets/chatbot.css');
  assert.ok(s.length > 0);
  assert.match(s, /\.cb-test-yan/);
  assert.match(s, /position:\s*sticky/);
});

test('w/sohbet.js: iki dilli gömme — data-bot-tr/en, html lang izleme, başlıkta dil düğmesi', () => {
  const s = oku('w/sohbet.js');
  assert.match(s, /data-bot-tr/);
  assert.match(s, /data-bot-en/);
  assert.match(s, /new MutationObserver\(/);
  assert.match(s, /attributeFilter:\['lang'\]/);
  assert.match(s, /class:'dl'/);
});

test('w/sohbet.js: puanlama adımı — /puan, 5 yıldız grubu, aria-pressed, st.puan sıfırlama, tr/en metinleri', () => {
  const s = oku('w/sohbet.js');
  assert.ok(s.includes("'/puan'"), '/puan ucu');
  assert.match(s, /role:'group'/);
  assert.match(s, /'aria-pressed'/);
  assert.match(s, /for\(let i=1;i<6;i\+\+\)/, '5 yıldız');
  // yalnız sunucuda konuşma varken X sayfasında çizilir
  assert.match(s, /st\.oturum&&puanCiz\(\)/);
  // st.puan okunur (1..5) ve her sıfırlamada (sil, dil geçişi) 0'a döner; yeni oturumda da sıfırlanır
  assert.match(s, /\[1,2,3,4,5\]\.includes\(v\.puan\)/);
  const sifir = s.match(/Object\.assign\(st,\{[^}]*\}\)/g) || [];
  assert.equal(sifir.length, 2);
  for (const o of sifir) assert.match(o, /puan:0/, o);
  assert.match(s, /st\.son=st\.puan=0/);
  // bekleyen istek sayfaya bağlı (bk; yeniden açılan sayfa / öteki dil kilitlenmez); silme/dil geçişinden sonra bu sohbete yazmaz,
  // dil geçişinde eski anahtarın kaydına yazar; yalnız son isteğin yanıtı (pm) canlı sayfayı (pg) boyar
  assert.match(s, /const puanCiz=\(\)=>\{let bk=0;/);
  assert.match(s, /tik=async p=>\{if\(bk\|\|p==st\.puan\)return;bk=1;const n=ns,q=\+\+pm,o=st\.oturum,lk=LSK;/);
  assert.match(s, /'\/puan',\{oturum:o,puan:p\}\);bk=0;\s*if\(n!=ns\)\{if\(j\.ok&&lk!=LSK\)/);
  assert.match(s, /if\(q!=pm\)return;const g=pg;/);
  assert.match(s, /pg=\{b:boya,nt,e\}/);
  // 404 = konuşma sunucuda yok → oturum düşer (/lead gibi), puan bloğu kalkar; 429 → hız notu; diğerleri bağlantı notu
  assert.match(s, /j\._s==404\)\{st\.oturum=null;st\.puan=0;kaydet\(\);/);
  assert.match(s, /j\._s==429\?t\.hiz:t\.ag/);
  for (const k of ['pS', 'pT', 'pY']) {
    const n = s.match(new RegExp('[{,]' + k + ":'", 'g')) || [];
    assert.equal(n.length, 2, k + ' tr + en');
  }
  assert.ok(s.includes("pS:'Sohbet nasıldı?'") && s.includes("pS:'How was this chat?'"));
  assert.ok(s.includes("pY:'5 üzerinden {n}'") && s.includes("pY:'{n} out of 5'"));
  assert.ok(s.includes("pT:'Teşekkürler!'") && s.includes("pT:'Thanks!'"));
});
