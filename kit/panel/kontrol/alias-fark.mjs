#!/usr/bin/env node
/**
 * alias-fark.mjs — uygulamanın eski token bloklarını kit alias çözümüyle karşılaştırır (Tur 1 #46, #47).
 *
 *   node kit/panel/kontrol/alias-fark.mjs          # Sales: app/tokens.css (token) + app/app.css (kural) ↔ tokens + marka-sales + alias-sales
 *   node kit/panel/kontrol/alias-fark.mjs --tokens <a.css>[,<b.css>] --kurallar <app.css>[,<x.css>] \
 *        [--marka <marka.css>] [--alias <alias.css>] [--cikti tablo.md]
 *   (eski kullanım: --app <dosya> = aynı dosya hem token hem kural kaynağı)
 *
 * Tur 3 #29: token kaynağı ile kural kaynağı ayrıdır (Panel 12'den beri Sales token'ları app/tokens.css'te, kurallar
 * app/app.css'te). İkisi de virgülle ya da bayrak tekrarıyla çoklu dosya alır. ENTEGRASYON §3 adım 4'ten ÖNCE
 * çalıştırılır (token blokları dururken). Silindiyse eski sürümü git'ten verin:
 *   git show <ref>:sites/salescorner.co/app/tokens.css > /tmp/eski-tokens.css; --tokens /tmp/eski-tokens.css
 *
 * Ne yapar:
 *  1) Token dosyalarının üst düzey token bloklarını okur: seçici parçalarından biri ":root" olan blok (":root",
 *     ":root,.odm") açık; "[data-theme=koyu]" elle koyu; "[data-sistem=koyu]" (isteğe bağlı ":not([data-theme=acik])")
 *     sistem koyu (Sales boot.js); "@media (prefers-color-scheme: dark) …:not([data-theme=acik])" sistem koyu.
 *     Tek blokta hem elle hem sistem seçicisi varsa (Sales: ":root[data-theme=koyu],:root[data-sistem=koyu]:not(…)")
 *     iki koyu haritaya da yazılır. Adım 4 tam bu blokları siler; token dosyasının geri kalanı da (ör. @font-face)
 *     kalan kural sayılmaz (dosya bütünüyle kalkar).
 *  2) Kit tarafını katman sırasıyla çözer: tokens.css → marka → alias (sonraki katman kazanır, CSS Cascade 5 §6.4).
 *  3) Her değişkeni açık ve koyu temada karşılaştırır; tabloyu Markdown olarak yazar.
 *  4) Kapı (çıkış kodu 1):
 *     - işaretsiz fark: çözülmüş değer değişmiş ama alias satırında "FARK" yorumu yok;
 *     - ayrıştırma boş: token dosyalarında 0 açık token ya da 0 koyu ezme (yanlış dosya / tanınmayan seçici; Tur 3 #29);
 *     - eksik alias: değişken yalnız silinecek bloklarda tanımlı, --kurallar dosyalarında var() ile kullanılıyor
 *       ve alias/kit'te tanımı yok → adım 4'ten sonra kökte tanımsız kalır (var() geçersiz → başlangıç değeri).
 *     Ayrıca iki koyu blok (elle / sistem) birbirinden farklıysa uyarır.
 * Karşılaştırma: renkler RGBA'ya, rem px'e (1rem = 16px, tarayıcı varsayılanı), sayılar sadeleştirilir.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bloklar, bildirimler, birlestir, coz, dosyaOku, renk, yorumsuz } from './tokenlar.mjs';

const KIT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEPO = join(KIT, '..', '..');
const arg = (ad, vars) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : vars; };
// Çoklu değer: bayrak tekrarı ve/veya virgül (Tur 3 #29)
const coklu = (ad) => process.argv.flatMap((x, i) => (x === ad && process.argv[i + 1] ? process.argv[i + 1].split(',') : [])).map((x) => x.trim()).filter(Boolean);
const ESKI_APP = arg('--app', null);
const TOKENS = coklu('--tokens').length ? coklu('--tokens') : ESKI_APP ? [ESKI_APP] : [join(DEPO, 'sites/salescorner.co/app/tokens.css')];
const KURALLAR = coklu('--kurallar').length ? coklu('--kurallar') : ESKI_APP ? [ESKI_APP] : [join(DEPO, 'sites/salescorner.co/app/app.css')];
const MARKA = arg('--marka', join(KIT, 'marka/marka-sales.css'));
const ALIAS = arg('--alias', join(KIT, 'alias/alias-sales.css'));
const CIKTI = arg('--cikti', null);

/* ---------- uygulama tarafı ---------- */
const appAcik = {}, appKoyu = {}, appKoyuMedya = {};
const tokenBlok = new Set(); // silinecek bloklar (kalan kural taraması bunları atlar)
const ELLE = /^(:root|html)\[data-theme="?koyu"?\]$/;
const SISTEM = /^(:root|html)\[data-sistem="?koyu"?\](:not\(\[data-theme="?acik"?\]\))*$/;
const MEDYA_KOK = /^(:root|html)(:not\(\[data-theme="?(acik|light)"?\]\))+$/;
const tokenDosyaBloklari = new Map(); // yol → bloklar
for (const yol of TOKENS) {
  const liste = bloklar(dosyaOku(yol));
  tokenDosyaBloklari.set(yol, liste);
  for (const b of liste) {
    const parcalar = b.secici.replace(/\s+/g, '').split(',');
    const medya = b.ust.filter((u) => u.startsWith('@media'));
    const koyuMedya = medya.length === 1 && /prefers-color-scheme:dark/.test(medya[0].replace(/\s+/g, ''));
    const d = bildirimler(b.govde);
    if (b.ust.length === 0 && parcalar.includes(':root')) { Object.assign(appAcik, d); tokenBlok.add(b); }
    else if (b.ust.length === 0 && parcalar.every((p) => ELLE.test(p) || SISTEM.test(p))) {
      if (parcalar.some((p) => ELLE.test(p))) Object.assign(appKoyu, d);
      if (parcalar.some((p) => SISTEM.test(p))) Object.assign(appKoyuMedya, d);
      tokenBlok.add(b);
    } else if (koyuMedya && parcalar.every((p) => MEDYA_KOK.test(p))) { Object.assign(appKoyuMedya, d); tokenBlok.add(b); }
  }
}
// Kural dosyaları ayrı ayrıştırılır; token dosyasıyla aynı dosya verildiyse token blokları atlanır
const appBloklar = [];
for (const yol of KURALLAR) {
  // Aynı dosya hem token hem kural kaynağıysa (eski --app) yalnız silinmeyecek bloklar kalan kuraldır
  if (tokenDosyaBloklari.has(yol)) { appBloklar.push(...tokenDosyaBloklari.get(yol).filter((b) => !tokenBlok.has(b))); continue; }
  appBloklar.push(...bloklar(dosyaOku(yol)));
}
const ozel = (m) => Object.fromEntries(Object.entries(m).filter(([k]) => k.startsWith('--')));
const eskiA = ozel(appAcik);
const eskiK = { ...eskiA, ...ozel(appKoyu) };
const eskiKM = { ...eskiA, ...ozel(appKoyuMedya) };

// kalan kurallar: kullanılan var() adları + kalan bloklarda tanımlanan özel özellikler
const kullanilan = new Map(); // ad → { sayi, yedekli }
const kalanTanim = new Set();
for (const b of appBloklar) {
  for (const m of b.govde.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) {
    const k = kullanilan.get(m[1]) || { sayi: 0, yedekli: true };
    k.sayi++; if (!m[2]) k.yedekli = false;
    kullanilan.set(m[1], k);
  }
  const kokKosulsuz = b.ust.length === 0 && b.secici.replace(/\s+/g, '').split(',').some((p) => p === ':root' || p === 'html');
  if (kokKosulsuz) for (const ad of Object.keys(bildirimler(b.govde))) if (ad.startsWith('--')) kalanTanim.add(ad);
}

/* ---------- kit tarafı ---------- */
const aliasHam = dosyaOku(ALIAS);
const kit = birlestir([dosyaOku(join(KIT, 'tokens.css')), dosyaOku(MARKA), aliasHam]);
// alias'ın tanımladığı adlar (her blok) + FARK işaretli satırlar
const aliasAdlar = new Set();
for (const b of bloklar(aliasHam)) for (const ad of Object.keys(bildirimler(b.govde))) aliasAdlar.add(ad);
const farkli = new Set();
for (const satir of aliasHam.split('\n')) {
  if (!/FARK/.test(satir)) continue;
  for (const m of yorumsuz(satir).matchAll(/(--[\w-]+)\s*:/g)) farkli.add(m[1]);
}

/* ---------- karşılaştırma ---------- */
function normal(v) {
  if (v == null) return v;
  let s = v.trim().toLowerCase().replace(/\s+/g, ' ');
  s = s.replace(/(-?[\d.]+)rem\b/g, (_, n) => `${+n * 16}px`);
  s = s.replace(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/g, (r) => { const k = renk(r); return k ? `rgba(${k.r},${k.g},${k.b},${+k.a.toFixed(3)})` : r; });
  // color-mix(in srgb, <renk> p%, transparent) → aynı renk, alfa × p (CSS Color 5 §2: saydamla karışım alfayı ölçekler)
  s = s.replace(/color-mix\(in srgb,\s*rgba\((\d+),(\d+),(\d+),([\d.]+)\)\s+([\d.]+)%,\s*transparent\)/g,
    (_, r, g, b, a, p) => `rgba(${r},${g},${b},${+((+a * +p) / 100).toFixed(3)})`);
  // tam saydam renkler eşdeğerdir: degradeler önçarpımlı uzayda karışır (CSS Images 3 §3.5.3), ton görünmez
  s = s.replace(/rgba\(\d+,\d+,\d+,0\)|\btransparent\b/g, 'transparent');
  s = s.replace(/(^|[^\w.#-])(-?\d*\.?\d+)(?=[a-z%]*\b)/g, (_, on, n) => on + String(+n));
  return s.replace(/\s*,\s*/g, ',').replace(/\s*\(\s*/g, '(').replace(/\s*\)/g, ')');
}
const goster = (v) => (v == null ? '—' : v.replace(/\s+/g, ' ').replace(/\|/g, '\\|'));

const adlar = [...new Set([...Object.keys(eskiA), ...Object.keys(eskiK)])].sort();
const satirlar = [];
let isaretsiz = 0, eksik = 0, isaretli = 0, ayni = 0;
const eksikler = [], isaretsizler = [], kullanilmayan = [], bayat = [];
for (const ad of adlar) {
  const eA = normal(coz(eskiA, eskiA[ad])), eK = normal(coz(eskiK, eskiK[ad]));
  if (!aliasAdlar.has(ad)) {
    const k = kullanilan.get(ad);
    if (k && !kalanTanim.has(ad)) {
      if (k.yedekli) kullanilmayan.push(`${ad} (yalnız yedekli var() içinde, ${k.sayi} kullanım)`);
      else { eksik++; eksikler.push(`${ad} (${k.sayi} kullanım)`); }
      satirlar.push([ad, coz(eskiA, eskiA[ad]), '—', coz(eskiK, eskiK[ad]), '—', k.yedekli ? 'alias yok (yedekli)' : 'EKSİK ALIAS']);
    } else {
      kullanilmayan.push(`${ad}${kalanTanim.has(ad) ? ' (kalan kurallarda yeniden tanımlı)' : ' (kalan kurallarda kullanılmıyor)'}`);
    }
    continue;
  }
  const yA = normal(coz(kit.acik, kit.acik[ad])), yK = normal(coz(kit.koyu, kit.koyu[ad]));
  const degisti = eA !== yA || eK !== yK;
  let durum;
  if (!degisti) { durum = 'aynı'; ayni++; if (farkli.has(ad)) bayat.push(ad); }
  else if (farkli.has(ad)) { durum = 'FARK (işaretli)'; isaretli++; }
  else { durum = 'İŞARETSİZ FARK'; isaretsiz++; isaretsizler.push(ad); }
  if (degisti) satirlar.push([ad, coz(eskiA, eskiA[ad]), coz(kit.acik, kit.acik[ad]), coz(eskiK, eskiK[ad]), coz(kit.koyu, kit.koyu[ad]), durum]);
}
// iki koyu blok eşit mi
const koyuFark = [...new Set([...Object.keys(eskiK), ...Object.keys(eskiKM)])].filter((ad) => normal(coz(eskiK, eskiK[ad])) !== normal(coz(eskiKM, eskiKM[ad])));

const rel = (p) => relative(DEPO, p) || p;
const out = [];
out.push('# Alias farkı', '');
out.push(`- Token kaynağı: ${TOKENS.map((x) => '`' + rel(x) + '`').join(', ')} (${Object.keys(eskiA).length} açık, ${Object.keys(ozel(appKoyu)).length} elle koyu, ${Object.keys(ozel(appKoyuMedya)).length} sistem koyu ezme)`);
out.push(`- Kural kaynağı: ${KURALLAR.map((x) => '`' + rel(x) + '`').join(', ')} (${appBloklar.length} blok, ${kullanilan.size} farklı var() adı)`);
out.push(`- Kit: \`tokens.css\` → \`${rel(MARKA)}\` → \`${rel(ALIAS)}\``);
out.push(`- Özet: ${ayni} aynı · ${isaretli} işaretli FARK · ${isaretsiz} işaretsiz fark · ${eksik} eksik alias`, '');
out.push('Yalnız değişen ve eksik satırlar listelenir. Değerler çözülmüş hâldir (var() açılmış).', '');
out.push('| Değişken | Açık: eski | Açık: kit | Koyu: eski | Koyu: kit | Durum |', '|---|---|---|---|---|---|');
for (const r of satirlar) out.push(`| \`${r[0]}\` | ${r.slice(1, 5).map(goster).join(' | ')} | ${r[5]} |`);
if (eksikler.length) out.push('', '## Eksik alias (kapı)', '', ...eksikler.map((x) => `- ${x}`));
if (isaretsizler.length) out.push('', '## İşaretsiz fark (kapı)', '', 'alias satırına `/* FARK: … */` yazın ya da değeri eşitleyin:', '', ...isaretsizler.map((x) => `- ${x}`));
if (bayat.length) out.push('', '## Uyarı: gereksiz FARK işareti (değer artık aynı; yorumu kaldırın)', '', ...bayat.map((x) => `- ${x}`));
if (koyuFark.length) out.push('', '## Uyarı: uygulamanın iki koyu bloğu farklı', '', ...koyuFark.map((x) => `- ${x}`));
if (kullanilmayan.length) out.push('', '## Bilgi: alias gerekmeyenler', '', ...kullanilmayan.map((x) => `- ${x}`));
// Tur 3 #29: boş ayrıştırma kapıdır (yanlış dosya ya da tanınmayan seçici "0 kapı hatası" diye geçemez)
const bos = [];
if (!Object.keys(eskiA).length) bos.push('token dosyalarında 0 açık token ayrıştırıldı (yanlış --tokens ya da tanınmayan :root seçicisi)');
if (!Object.keys(ozel(appKoyu)).length && !Object.keys(ozel(appKoyuMedya)).length) bos.push('0 koyu ezme ayrıştırıldı ([data-theme=koyu] / [data-sistem=koyu] / @media koyu bloğu bulunamadı)');
else if (!Object.keys(ozel(appKoyu)).length) bos.push('elle koyu ([data-theme=koyu]) ezmesi 0');
if (bos.length) out.push('', '## Ayrıştırma boş (kapı)', '', ...bos.map((x) => `- ${x}`));
const kapi = isaretsiz + eksik + bos.length;
out.push('', `**Sonuç: ${kapi} kapı hatası**`);
const metin = out.join('\n') + '\n';
if (CIKTI) writeFileSync(CIKTI, metin);
process.stdout.write(metin);
process.exit(kapi ? 1 : 0);
