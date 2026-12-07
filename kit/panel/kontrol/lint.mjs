#!/usr/bin/env node
/*
 * Corner Panel Kiti — lint.mjs (1.3)
 * Kitin kurallarını (CSP, erişilebilirlik, token disiplini) statik olarak denetler. Bağımlılık yok.
 *
 *   node kit/panel/kontrol/lint.mjs                   → kit/panel altını tarar (KIT/kontrol ve KIT/arastirma atlanır, sayısı yazılır)
 *   node kit/panel/kontrol/lint.mjs <klasör|dosya>…    → bir uygulamayı taramak için (ör. sites/x/app)
 *   --json        makine okunur çıktı (bulgular + izinler + atlananlar)
 *   --uygulama    uygulama kipi: kit katman kuralı atlanır; tema yoksa 'tema-yok', Açık/Koyu/Sistem seçicisi
 *                 yoksa 'tema-secici' HATA verir. Renk/z/tipografi kuralları HATA kalır; ayrıca 'ham-deger'
 *                 (font-size, line-height, letter-spacing, padding/margin/gap, border-radius, süre) ve kod içindeki
 *                 izinsiz https:// adresleri ('dis-adres') HATA olur. Dil verilmezse --dil tr varsayılır (10 puan bu kipte ölçülür).
 *   --dil tr      (ya da --dil=tr) HTML'de <html lang="tr…"> zorunlu; başka dil 'dil-uyusmaz' HATA (Tur 2 #9).
 *   --izinli <d>  kod içinde geçebilecek dış alan adları (JSON: {"alanlar": ["api.ornek.com"]}).
 *                 Verilmezse kontrol/izinli-kaynak.json okunur. Yalnız 'dis-adres' kuralını etkiler; §0 'dis-istek'
 *                 (CDN/font yükleme) izin listesiyle açılmaz.
 *   --gecis       geçiş kipi: renk-sabit, z-sabit, tip-sabit UYARIYA düşer. Çıktıya "GEÇİŞ KİPİ" yazılır;
 *                 bu kipteki sonuç 10 puan kanıtı SAYILMAZ (YARGIC §4.3).
 *
 * İzin: aynı satıra "lint-izin: <en az 4 harf gerekçe>" yazılır. §0 kuralları (aşağıda KAPALI) izinle susturulamaz.
 * Her izin özet satırında ve --json çıktısında listelenir; kural başına 2'den fazla izin uyarı üretir.
 * Çıkış kodu: hata varsa 1, yoksa 0.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname, basename, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const BURASI = dirname(fileURLToPath(import.meta.url));
const KIT = resolve(BURASI, '..');
const arg = process.argv.slice(2);
const JSON_CIKTI = arg.includes('--json');
const UYGULAMA = arg.includes('--uygulama');
const GECIS = arg.includes('--gecis');
const dilI = arg.indexOf('--dil');
const izinliI = arg.indexOf('--izinli');
// Uygulama kipinde dil verilmezse Türkçe varsayılır (Tur 3 #5): kit Türkçe arayüz içindir.
const DIL = ((arg.find((a) => a.startsWith('--dil=')) || '').slice(6) || (dilI >= 0 ? arg[dilI + 1] || '' : '') || (UYGULAMA ? 'tr' : '')).toLowerCase();
const hedefler = arg.filter((a, i) => !a.startsWith('--') && !(dilI >= 0 && i === dilI + 1) && !(izinliI >= 0 && i === izinliI + 1));
const kokler = hedefler.length ? hedefler.map((h) => resolve(h)) : [KIT];
const HARIC = new Set(['node_modules', '.git', 'fonts']);
/* İzinli dış alan adları (Tur 3 #10). XML ad alanı URI'leri istek değil, tanımlayıcıdır → her zaman serbest. */
const AD_ALANI = ['www.w3.org'];
const IZINLI_ALAN = (() => {
  const yol = izinliI >= 0 ? resolve(arg[izinliI + 1] || '') : join(BURASI, 'izinli-kaynak.json');
  try { return [...AD_ALANI, ...(JSON.parse(readFileSync(yol, 'utf8')).alanlar || [])]; }
  catch { if (izinliI >= 0) { console.error(`--izinli dosyası okunamadı: ${yol}`); process.exit(2); } return AD_ALANI; }
})();
const alanIzinli = (alan) => IZINLI_ALAN.some((a) => alan === a || alan.endsWith('.' + a));
/* Font/CDN alanları: kodda adı geçmesi bile yasak (§0 dış CDN/font yok; Tur 3 #4). */
const CDN_ALAN = /(?:fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.bunny\.net|use\.fontawesome\.com|kit\.fontawesome\.com|ajax\.googleapis\.com|code\.jquery\.com|stackpath\.bootstrapcdn\.com)/;
// Yalnız kitin kendi Node betikleri ve araştırma klasörü atlanır (mutlak yol). Uygulamadaki "kontrol/" klasörü taranır.
const KIT_MUAF = [join(KIT, 'kontrol'), join(KIT, 'arastirma')];
const muafMi = (yol) => KIT_MUAF.some((m) => yol === m || yol.startsWith(m + sep));

/** §0 kuralları: izin kabul etmez. */
const KAPALI = new Set(['satir-ici-betik', 'satir-ici-olay', 'satir-ici-stil', 'style-etiketi', 'stil-yazimi',
  'dis-kaynak', 'dis-istek', 'yerel-diyalog', 'eval', 'html-enjeksiyon']);
/** Geçiş kipinde uyarıya düşebilen kurallar. */
const GECIS_KURALLARI = new Set(['renk-sabit', 'z-sabit', 'tip-sabit', 'ham-deger']);
/** Koyu blokta en az bu kadar özel özellik yeniden tanımlanmalı (Tur 3 #2). Gerekçe: zemin, yüzey, metin, ikincil metin,
 *  çizgi, vurgu metni, odak ve hata rengi koyu temada değişmezse kontrast.mjs çiftlerinden en az biri koyu zeminde açık
 *  temanın değeriyle kalır; 8'den az tanım "boş/yarım koyu tema" sayılır. */
const KOYU_EN_AZ = 8;

/** @type {{dosya:string, satir:number, kural:string, mesaj:string, duzey:'hata'|'uyari'}[]} */
const bulgular = [];
/** @type {{dosya:string, satir:number, kural:string, gerekce:string}[]} */
const izinler = [];
const atlananlar = [];
const ekle = (dosya, satir, kural, mesaj, duzey = 'hata') => {
  if (GECIS && GECIS_KURALLARI.has(kural)) duzey = 'uyari';
  bulgular.push({ dosya, satir, kural, mesaj, duzey });
};

function dolas(yol, liste = [], acik = false) {
  const st = statSync(yol);
  if (st.isFile()) { liste.push(yol); return liste; }
  for (const ad of readdirSync(yol)) {
    if (HARIC.has(ad) || ad.startsWith('.')) continue;
    const alt = join(yol, ad);
    if (!acik && muafMi(alt)) { atlananlar.push(...dosyaSay(alt)); continue; }
    dolas(alt, liste, false);
  }
  return liste;
}
function dosyaSay(yol) {
  const st = statSync(yol);
  if (st.isFile()) return /\.(html?|css|m?js)$/i.test(yol) ? [yol] : [];
  return readdirSync(yol).filter((a) => !a.startsWith('.') && !HARIC.has(a)).flatMap((a) => dosyaSay(join(yol, a)));
}
const satirNo = (metin, indeks) => metin.slice(0, indeks).split('\n').length;
const satirMetni = (metin, no) => metin.split('\n')[no - 1] || '';

/** Satırda lint-izin var mı? Özgün (yorumları silinmemiş) metinden okunur. */
function izinli(ozgun, no, dosya, kural) {
  const s = satirMetni(ozgun, no);
  const m = s.match(/lint-izin:?\s*(.*)$/);
  if (!m) return false;
  const gerekce = (m[1] || '').replace(/\*\/|-->/g, '').trim();
  if (KAPALI.has(kural)) return false; // mesaja not düşülür (aşağıda)
  if (gerekce.length < 4) { ekle(dosya, no, 'izin-gerekce', 'lint-izin gerekçesiz (en az 4 karakter)'); return true; }
  if (!izinler.some((i) => i.dosya === dosya && i.satir === no && i.kural === kural)) izinler.push({ dosya, satir: no, kural, gerekce });
  return true;
}
/** Deseni temiz metinde arar; izni özgün metinde kontrol eder. */
function tara(temiz, ozgun, re, dosya, kural, mesaj, duzey = 'hata') {
  re.lastIndex = 0;
  let m;
  const goruldu = new Set();
  while ((m = re.exec(temiz))) {
    if (m[0] === '') { re.lastIndex++; continue; }
    const no = satirNo(temiz, m.index);
    if (goruldu.has(no)) continue; // aynı satırda aynı kural bir kez
    goruldu.add(no);
    if (izinli(ozgun, no, dosya, kural)) continue;
    let msj = typeof mesaj === 'function' ? mesaj(m) : mesaj;
    if (KAPALI.has(kural) && /lint-izin/.test(satirMetni(ozgun, no))) msj += ' (bu kurala izin verilmez)';
    ekle(dosya, no, kural, msj, duzey);
  }
}

/* ---------------- HTML ---------------- */
const DIS = String.raw`(?:https?:|wss?:)?\/\/(?!localhost\b|127\.0\.0\.1\b)`;
function htmlDenetle(dosya, metin, ozet) {
  const temiz = metin.replace(/<!--[\s\S]*?-->/g, (y) => y.replace(/[^\n]/g, ' '));
  const T = (re, kural, mesaj, duzey) => tara(temiz, metin, re, dosya, kural, mesaj, duzey);
  if (/<link[^>]+href\s*=\s*["']?[^"'>\s]*tokens\.css/i.test(temiz)) ozet.temaHtml = true;
  if (!/<html[^>]*\slang\s*=\s*["']?[a-z]{2}(-[A-Za-z]{2})?/i.test(temiz) && /<html/i.test(temiz)) ekle(dosya, 1, 'html-lang', '<html lang="…"> eksik (WCAG 3.1.1)');
  if (DIL && /<html/i.test(temiz)) {
    const lm = /<html[^>]*\slang\s*=\s*["']?([A-Za-z-]+)/i.exec(temiz);
    if (lm && !new RegExp('^' + DIL + '(?:-|$)', 'i').test(lm[1])) ekle(dosya, 1, 'dil-uyusmaz', `<html lang="${lm[1]}"> beklenen "${DIL}" değil (--dil ${DIL}; Türkçe arayüzde lang="tr" büyük/küçük harf ve tireleme için şart)`);
  }
  if (/<html/i.test(temiz) && !/<meta[^>]+name\s*=\s*["']?viewport/i.test(temiz)) ekle(dosya, 1, 'viewport', 'viewport meta eksik');
  if (/<meta[^>]+name\s*=\s*["']?viewport[^>]+(user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b)/i.test(temiz)) ekle(dosya, 1, 'zoom-kapali', 'Yakınlaştırma kapatılmış (WCAG 1.4.4)');
  // Tırnaklı ya da tırnaksız öznitelikler.
  T(/<[a-z][\w-]*\b[^>]*?\sstyle\s*=/gi, 'satir-ici-stil', 'Satır içi style= yasak (CSP style-src)');
  T(/<style[\s>]/gi, 'style-etiketi', '<style> etiketi yasak; ayrı CSS dosyası kullanın');
  T(/<script(?![^>]*\ssrc\s*=)[^>]*>(?!\s*<\/script>)/gi, 'satir-ici-betik', 'Satır içi <script> yasak (CSP script-src \'self\')');
  T(/\s(?:href|src|action|formaction)\s*=\s*["']?\s*javascript:/gi, 'satir-ici-betik', 'javascript: adresi yasak (CSP)');
  T(/<[a-z][\w-]*\b[^>]*?\son[a-z]+\s*=/gi, 'satir-ici-olay', 'on*= olay özniteliği yasak (CSP)');
  T(new RegExp(String.raw`\s(?:src|action|poster|data|formaction)\s*=\s*["']?\s*${DIS}`, 'gi'), 'dis-kaynak', 'Dış kaynak (CDN/font) yasak; dosyayı kendi sunucunuzdan verin');
  T(new RegExp(String.raw`\s(?:srcset|imagesrcset)\s*=\s*["'][^"']*${DIS}`, 'gi'), 'dis-kaynak', 'srcset içinde dış adres yasak');
  T(new RegExp(String.raw`<link\b[^>]*\shref\s*=\s*["']?\s*${DIS}`, 'gi'), 'dis-kaynak', '<link href> dış adres yasak (CSS/font/preload kendi sunucunuzdan)');
  T(/<[a-z][^>]*\stitle\s*=\s*["']/gi, 'title-ipucu', 'title= ipucu yerine .ck-ipucu kullanın (dokunmatik/klavyede görünmez)');
  T(/\stabindex\s*=\s*["']?([1-9]\d*)/gi, 'tabindex-pozitif', 'tabindex > 0 odak sırasını bozar (WCAG 2.4.3)');
  T(/<img(?![^>]*\salt\s*=)[^>]*>/gi, 'img-alt', '<img> alt eksik (WCAG 1.1.1)');
  T(/<button(?![^>]*\stype\s*=)[^>]*>/gi, 'button-type', '<button> type eksik (formda istemsiz gönderim)');
  T(/\srole\s*=\s*["']?menu(bar)?\b/gi, 'role-menu', 'Gezinmede role=menu kullanmayın; APG disclosure deseni');
  T(/<a(?=[\s>])(?![^>]*\shref\s*=)[^>]*>/gi, 'a-href', '<a> href olmadan düğme gibi kullanılmış; <button type="button"> kullanın');
  T(/\saria-hidden\s*=\s*["']?true["']?[^>]*\stabindex\s*=\s*["']?0/gi, 'gizli-odak', 'aria-hidden öğe odaklanabilir');
  T(/<input(?![^>]*\stype\s*=\s*["']?(?:hidden|submit|button|checkbox|radio)\b)(?![^>]*\s(?:aria-label|aria-labelledby|id)\s*=)[^>]*>/gi, 'girdi-etiket', '<input> etiketsiz (id+label, aria-label ya da aria-labelledby gerekli)');
  const btnRe = /<button([^>]*)>([\s\S]*?)<\/button>/gi;
  let m;
  while ((m = btnRe.exec(temiz))) {
    const oz = m[1], ic = m[2];
    const gorunur = ic.replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<[^>]+>/g, '').trim();
    if (!gorunur && !/\saria-label(ledby)?\s*=/.test(oz)) {
      const no = satirNo(temiz, m.index);
      if (!izinli(metin, no, dosya, 'ikon-dugme-ad')) ekle(dosya, no, 'ikon-dugme-ad', 'Metinsiz düğmede aria-label eksik (WCAG 4.1.2)');
    }
  }
  const idler = new Map();
  const idRe = /\sid\s*=\s*["']([^"']+)["']/g;
  while ((m = idRe.exec(temiz))) {
    const no = satirNo(temiz, m.index);
    if (idler.has(m[1])) ekle(dosya, no, 'id-tekrar', `id="${m[1]}" tekrar ediyor (ilk: satır ${idler.get(m[1])})`);
    else idler.set(m[1], no);
  }
  const refRe = /\s(aria-labelledby|aria-controls|aria-describedby|for)\s*=\s*["']([^"']+)["']/g;
  while ((m = refRe.exec(temiz))) {
    for (const r of m[2].split(/\s+/)) {
      if (!r || r.endsWith('-hata')) continue;
      if (!idler.has(r)) ekle(dosya, satirNo(temiz, m.index), 'kirik-ref', `${m[1]}="${r}" hedefi yok`);
    }
  }
  const hRe = /<h([1-6])[\s>]/gi;
  let onceki = 0, h1 = 0;
  while ((m = hRe.exec(temiz))) {
    const s = Number(m[1]);
    if (s === 1) h1++;
    if (onceki && s > onceki + 1) ekle(dosya, satirNo(temiz, m.index), 'baslik-sira', `h${onceki} → h${s} seviye atlandı`, 'uyari');
    onceki = s;
  }
  // Statik h1 sayısı; JS ile eklenenler sayfa-denetim'de (çalışma zamanı "h1" ölçümü) sayılır.
  if (/<main[\s>]/i.test(temiz) && h1 > 1) ekle(dosya, 1, 'h1-tek', `Sayfada ${h1} adet h1 var (1 olmalı)`);
  if (/<main[\s>]/i.test(temiz) && h1 === 0) ekle(dosya, 1, 'h1-tek', 'Statik HTML\'de h1 yok; JS ile çiziliyorsa sayfa-denetim h1 ölçümü kanıttır', 'uyari');
  if (/<html/i.test(temiz) && !/<main[\s>]/i.test(temiz)) ekle(dosya, 1, 'main-yok', '<main> yer imi yok', 'uyari');
  // Tema seçici (Tur 3 #2): alt dize değil, tam öznitelik data-ck-tema + içinde acik/koyu/sistem üç seçeneği.
  {
    const secRe = /<([a-z][\w-]*)\b[^>]*\sdata-ck-tema(?=[\s>=/])[^>]*>/gi;
    let s;
    while ((s = secRe.exec(temiz))) {
      const ic = temiz.slice(s.index, s.index + 4000);
      const kapanis = ic.search(new RegExp('</' + s[1] + '>', 'i'));
      const govde = kapanis > 0 ? ic.slice(0, kapanis) : ic;
      const secenek = new Set([...govde.matchAll(/\sdata-deger\s*=\s*["']?(acik|koyu|sistem)\b/gi)].map((x) => x[1].toLowerCase()));
      if (secenek.size === 3) ozet.temaSecici = true;
      else ekle(dosya, satirNo(temiz, s.index), 'tema-secici', `data-ck-tema seçicisinde ${secenek.size}/3 seçenek (acik, koyu, sistem data-deger'leri gerekli)`);
    }
  }
  // HTML öznitelik renkleri (Tur 3 #9): fill/stroke/color/bgcolor/stop-color; currentColor, none, transparent serbest.
  T(/\s(?:fill|stroke|color|bgcolor|stop-color|flood-color|lighting-color)\s*=\s*["']?\s*(?!currentcolor\b|none\b|transparent\b|inherit\b|url\(|var\()(?:#|rgb|hsl|[a-z]{3,})/gi,
    'renk-sabit', 'HTML öznitelikte renk sabiti; currentColor + CSS token kullanın');
  // ASCII'leştirilmiş Türkçe (Tur 3 #5): görünen metin ve okunur öznitelikler.
  {
    const gorunen = temiz.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, (y) => y.replace(/[^\n]/g, ' '))
      .replace(/<[^>]*>/g, (etiket) => {
        const okunur = [...etiket.matchAll(/\s(?:aria-label|placeholder|alt|title|aria-description|value)\s*=\s*(["'])(.*?)\1/gi)].map((x) => x[2]).join(' · ');
        return (okunur + ' '.repeat(etiket.length)).slice(0, etiket.length).replace(/[^\n]/g, (c, i) => (i < okunur.length ? c : ' '));
      });
    trAsciiTara(dosya, metin, gorunen, true);
  }
}

/* ---------------- Türkçe ASCII ---------------- */
/** Doğru yazımı ç/ğ/ı/İ/ö/ş/ü içeren sık arayüz sözcüklerinin ASCII biçimleri (Tur 3 #5). Liste yalnız Türkçede
 *  anlamı olmayan ASCII biçimleri içerir (ör. "Kaydet", "Ayarlar", "Sil" zaten doğru → listede yok). */
const TR_ASCII = ['kayit', 'kayitlar', 'kayitli', 'sifre', 'sifreniz', 'sifremi', 'iptal', 'guncelle', 'guncellendi', 'olustur', 'olusturuldu',
  'basarili', 'basarisiz', 'basariyla', 'iletisim', 'giris', 'cikis', 'degistir', 'degisiklik', 'kullanici', 'kullanicilar', 'odeme', 'ucret',
  'ucretsiz', 'gonder', 'gonderildi', 'goruntule', 'yukle', 'yukleniyor', 'turkce', 'musteri', 'musteriler', 'sirket', 'tesekkurler', 'lutfen',
  'hesabiniz', 'dogrula', 'dogrulama', 'baglanti', 'sonuc', 'sonuclar', 'baslik', 'ozet', 'ozellik', 'ayrintilar', 'islem', 'islemler',
  'secin', 'secim', 'gecersiz', 'bulunamadi', 'yuklenemedi', 'tamamlandi', 'acilis', 'gorusme',
  'satis', 'satislar', 'fiyatlandirma', 'yonetim', 'sozlesme', 'arsiv', 'duzenle', 'cik'];
/* Küçük harfle doğru yazılan, yalnız büyük harfle başlayınca İ gerektirenler: "iptal" doğru, "Iptal" yanlış. */
const TR_YALNIZ_BUYUK = new Set(['iptal']);
const TR_ASCII_RE = new RegExp(String.raw`(?<![\w/._#?=&%:-])(${TR_ASCII.map((w) => w.replace(/ /g, '\s+')).join('|')})(?![\w/._=-])`, 'gi');
/** metin içinde ASCII Türkçe arar. cumleMi=false: yalnız Büyük harfle başlayan biçim (tek sözcüklü dize = anahtar olabilir). */
function trAsciiTara(dosya, ozgun, aranan, cumleMi) {
  TR_ASCII_RE.lastIndex = 0;
  let m;
  const goruldu = new Set();
  while ((m = TR_ASCII_RE.exec(aranan))) {
    if (!cumleMi && !/^[A-Z]/.test(m[1])) continue;
    if (TR_YALNIZ_BUYUK.has(m[1].toLowerCase()) && !/^I/.test(m[1])) continue;
    const no = satirNo(aranan, m.index);
    if (goruldu.has(no)) continue; goruldu.add(no);
    if (izinli(ozgun, no, dosya, 'tr-ascii')) continue;
    ekle(dosya, no, 'tr-ascii', `"${m[1]}" ASCII'leştirilmiş Türkçe; ç ğ ı İ ö ş ü ile yazın (ör. Kayıt, Şifre, İptal)`);
  }
}

/* ---------------- JS ---------------- */
function jsYorumSil(metin) {
  // Dize ve şablon içeriği korunur; yorumlar boşlukla değiştirilir (satır numarası sabit kalır).
  let out = '', i = 0, durum = null;
  while (i < metin.length) {
    const c = metin[i], d = metin[i + 1];
    if (durum === null) {
      if (c === '/' && d === '*') { const j = metin.indexOf('*/', i + 2); const son = j === -1 ? metin.length : j + 2; out += metin.slice(i, son).replace(/[^\n]/g, ' '); i = son; continue; }
      if (c === '/' && d === '/') { const j = metin.indexOf('\n', i); const son = j === -1 ? metin.length : j; out += ' '.repeat(son - i); i = son; continue; }
      if (c === '"' || c === "'" || c === '`') durum = c;
      out += c; i++; continue;
    }
    if (c === '\\') { out += c + (d || ''); i += 2; continue; }
    if (c === durum) durum = null;
    out += c; i++;
  }
  return out;
}
const HATA_ADLARI = ['e', 'er', 'err', 'error', 'hata', 'ex', 'exc', 'sebep', 'reason', 'neden'];
function jsDenetle(dosya, metin, ozet) {
  const temiz = jsYorumSil(metin);
  const T = (re, kural, mesaj, duzey) => tara(temiz, metin, re, dosya, kural, mesaj, duzey);
  // Tema seçici JS ile kurulmuşsa: kullanıcı seçimini ckTema.kaydet ile yazan kod (Tur 3 #2).
  if (/ckTema\s*\.\s*kaydet\s*\(/.test(temiz)) ozet.temaSecici = true;
  // Çalışma anı eklemeleri (Tur 3 #4): <style>/<script> öğesi üretmek, on* özniteliği yazmak.
  T(/createElement(?:NS)?\s*\(\s*(?:[^,()]+,\s*)?['"`]style['"`]/g, 'style-etiketi', "createElement('style') yasak; stil ayrı .css dosyasında, JS yalnız sınıf/data-* değiştirir");
  T(/createElement(?:NS)?\s*\(\s*(?:[^,()]+,\s*)?['"`]script['"`]/g, 'dinamik-betik', "createElement('script') ile betik üretmek CSP script-src 'self' amacını deler; modülü <script src> ya da import() ile yükleyin (yalnız yerel src ise lint-izin + gerekçe)");
  T(/setAttribute(?:NS)?\s*\(\s*(?:[^,()]+,\s*)?['"`]on[a-z]+['"`]/gi, 'satir-ici-olay', "setAttribute('on…') satır içi olay yazar (CSP); addEventListener kullanın");
  T(/\[\s*['"`]on[a-z]+['"`]\s*\]\s*=(?!=)|\.\s*on[a-z]+\s*=\s*['"`]/g, 'satir-ici-olay', 'Dize olay işleyicisi (el.onclick = "…") yasak; addEventListener kullanın');
  // yerel diyalog: doğrudan, nesne üzerinden ve köşeli parantezle.
  T(/\b(?:window|globalThis|self|top|parent|frames)\s*(?:\??\.\s*(?:confirm|alert|prompt)\b|\[\s*['"`](?:confirm|alert|prompt)['"`]\s*\])/g, 'yerel-diyalog', 'confirm/alert/prompt yasak; ck.onayla / ck.toast kullanın');
  T(/(?<![\w.$])(confirm|alert|prompt)\s*\(/g, 'yerel-diyalog', (m) => `${m[1]}() yasak; ck.onayla / ck.toast kullanın`);
  // HTML enjeksiyonu
  T(/\.\s*(?:innerHTML|outerHTML)\s*\+?=(?!=)|\[\s*['"`](?:innerHTML|outerHTML)['"`]\s*\]\s*\+?=(?!=)|insertAdjacentHTML\s*\(|document\s*\.\s*write(?:ln)?\s*\(|\.\s*srcdoc\s*=(?!=)|createContextualFragment\s*\(|setHTMLUnsafe\s*\(|parseHTMLUnsafe\s*\(/g,
    'html-enjeksiyon', 'innerHTML/outerHTML/insertAdjacentHTML/document.write/srcdoc yasak; ck.el + textContent');
  // JS ile stil yazımı (özel özellik --x setProperty serbest).
  T(/setAttribute\s*\(\s*['"`]style['"`]|\.style\s*\.\s*setProperty\s*\(\s*(?!['"`]--)|\.style\s*\.\s*(?!setProperty\b|removeProperty\b|getPropertyValue\b|getPropertyPriority\b|item\b|length\b)[a-zA-Z]+\s*=(?!=)|\.style\s*\[[^\]]+\]\s*=(?!=)|\.style\s*=(?!=)|\.cssText\b|Object\s*\.\s*assign\s*\(\s*[\w$.]+\.style\b|attributeStyleMap\s*\.\s*(?:set|append)\s*\(|\binsertRule\s*\(|adoptedStyleSheets|new\s+CSSStyleSheet\b/g,
    'stil-yazimi', 'JS ile stil yazımı yasak; sınıf / ARIA / data-* değiştirin (yalnız --özel-özellik setProperty serbest)');
  T(/(?<![\w$.])eval\s*\(|new\s+Function\s*\(|(?<![\w$.])Function\s*\(\s*['"`]|set(?:Timeout|Interval)\s*\(\s*['"`]/g, 'eval', 'eval / new Function / metin setTimeout yasak (CSP unsafe-eval)');
  // Dış istekler
  const D = DIS;
  T(new RegExp(String.raw`(?:fetch|import)\s*\(\s*['"\`]${D}|^[ \t]*(?:import|export)\b[^;'"\`]*?\bfrom\s*['"\`]${D}|^[ \t]*import\s*['"\`]${D}|new\s+(?:EventSource|WebSocket|Worker|SharedWorker)\s*\(\s*['"\`]${D}|sendBeacon\s*\(\s*['"\`]${D}|\.open\s*\(\s*['"\`][A-Z]+['"\`]\s*,\s*['"\`]${D}|importScripts\s*\(|\.src\s*=\s*['"\`]${D}|(?<!location\s*)\.href\s*=\s*['"\`]${D}|setAttribute\s*\(\s*['"\`](?:src|href|srcset)['"\`]\s*,\s*['"\`]${D}`, 'gm'),
    'dis-istek', 'Dış adrese doğrudan istek/yükleme; kendi API ucunuzdan ya da sunucunuzdan geçirin');
  // Font/CDN alan adı herhangi bir dizede (Tur 3 #4): değişkene konup sonra yüklenmesi de yakalanır.
  T(new RegExp(String.raw`['"\`][^'"\`\n]*${CDN_ALAN.source}`, 'g'), 'dis-istek', 'Font/CDN alan adı kodda; fontu ve kütüphaneyi kendi sunucunuzdan verin');
  // Türkçe yerel ayar (Tur 2 #9; STANDART §0 "Türkçe"): "i".toUpperCase() → "I" (İ değil), argümansız sort()
  // UTF-16 kod sırası (Ç/Ö/Ş/Ü sona düşer), yerel ayarsız localeCompare/Intl tarayıcı diline bağlı.
  // ASCII tanımlayıcı (dil kodu, depolama anahtarı) için toLowerCase doğrudur → "lint-izin: ASCII …" ile susturulur.
  T(/\.\s*to(?:Upper|Lower)Case\s*\(\s*\)/g, 'tr-locale', 'toUpperCase/toLowerCase Türkçe İ/ı\'yı bozar; ck.tr.buyuk/kucuk ya da toLocaleUpperCase("tr") (ASCII anahtar ise lint-izin)');
  T(/\.\s*toLocale(?:Upper|Lower)Case\s*\(\s*\)/g, 'tr-locale', 'toLocale…Case() yerel ayarsız: tarayıcı diline bağlı; "tr" verin');
  T(/\.\s*sort\s*\(\s*\)/g, 'tr-locale', 'Karşılaştırıcısız sort() kod sırasına dizer (Ç, Ş, Ü sona düşer); ck.tr.karsilastir ya da Intl.Collator("tr")');
  T(/\bnew\s+Intl\s*\.\s*(?:Collator|NumberFormat|DateTimeFormat|RelativeTimeFormat|PluralRules|ListFormat)\s*\(\s*\)|\.\s*toLocale(?:Date|Time)?String\s*\(\s*\)/g, 'tr-locale', 'Yerel ayarsız Intl/toLocaleString: tarayıcı diline göre biçimlenir; ck.tr.sayi/tarih ya da "tr-TR" verin');
  {
    // localeCompare(b) → tek argüman = yerel ayar yok. Parantez dengeli argüman sayımı.
    const lcRe = /\.\s*localeCompare\s*\(/g;
    let lc;
    while ((lc = lcRe.exec(temiz))) {
      let i = lcRe.lastIndex, derin = 0, virgul = 0, tirnak = null;
      for (; i < temiz.length; i++) {
        const c = temiz[i];
        if (tirnak) { if (c === '\\') { i++; continue; } if (c === tirnak) tirnak = null; continue; }
        if (c === '"' || c === "'" || c === '`') { tirnak = c; continue; }
        if (c === '(' || c === '[' || c === '{') derin++;
        else if (c === ')' || c === ']' || c === '}') { if (derin === 0) break; derin--; }
        else if (c === ',' && derin === 0) virgul++;
      }
      if (virgul === 0) {
        const no = satirNo(temiz, lc.index);
        if (!izinli(metin, no, dosya, 'tr-locale')) ekle(dosya, no, 'tr-locale', 'localeCompare(b) yerel ayarsız; localeCompare(b, "tr") ya da ck.tr.karsilastir');
      }
    }
  }
  // Ham sunucu gövdesi (Tur 2 #3): HTTP yanıt gövdesi ya da onun error/detail alanı doğrudan DOM'a/toast'a yazılmaz.
  // Sunucu metni İngilizce, iç ayrıntılı ya da HTML olabilir → kullanıcıya ck.hataMetni(durumKodu) ile genel metin.
  T(/(?:textContent|innerText|\btoast\s*\()[^;\n]*?(?:\.\s*text\s*\(\s*\)|\b(?:govde|gövde|body|yanit|yanıt|response|resp|res)\s*(?:[;)\n]|$|\.\s*(?:error|errors|hata|detail|detay|mesaj|msg)\b)|\b(?:data|json|veri|cevap|sonuc)\s*\??\.\s*(?:error|errors|hata|detail|detay|msg)\b)/gm,
    'ham-govde', 'HTTP yanıt gövdesi (res.text() / data.error / detail) doğrudan gösteriliyor; ck.hataMetni ile genel metin');
  // Ham hata: catch değişkeni ya da bilinen hata adlarının message/stack/String() kullanımı (console satırları hariç).
  const adlar = new Set(HATA_ADLARI);
  let m;
  const catchRe = /catch\s*\(\s*([A-Za-z_$][\w$]*)|\.catch\s*\(\s*\(?\s*([A-Za-z_$][\w$]*)/g;
  while ((m = catchRe.exec(temiz))) adlar.add(m[1] || m[2]);
  const ad = [...adlar].map((a) => a.replace(/\$/g, '\\$')).join('|');
  const hamRe = new RegExp(String.raw`(?<![\w$.])(?:${ad})\s*\??\.\s*(?:message|stack)\b|String\s*\(\s*(?:${ad})\s*\)|\$\{\s*(?:${ad})\s*\}|(?:textContent|innerText|value)\s*=\s*(?:${ad})\s*[;\n]|\.\s*(?:message|stack)\b[^;\n]*(?:textContent|innerText|toast)|(?:textContent|innerText|toast)[^;\n]*\.\s*(?:message|stack)\b`, 'g');
  hamRe.lastIndex = 0;
  const goruldu = new Set();
  while ((m = hamRe.exec(temiz))) {
    const no = satirNo(temiz, m.index);
    if (goruldu.has(no)) continue; goruldu.add(no);
    if (/\bconsole\s*\./.test(satirMetni(temiz, no))) continue;
    if (izinli(metin, no, dosya, 'ham-hata')) continue;
    ekle(dosya, no, 'ham-hata', 'Ham hata metni (message/stack/String(hata)) kullanılıyor; kullanıcıya ck.hataMetni ile genel metin gösterin');
  }
  // Tur 3 #1: kullanıcıya giden çıkışta (toast/ileti/hata/uyari çağrısı, textContent/innerText ataması) hata nesnesinin
  // çıplak ya da + ile birleşik kullanımı ve "Hata: " + x birleştirmesi. ck.hataMetni(...) içi serbesttir.
  const catchAdlari = new Set();
  catchRe.lastIndex = 0;
  while ((m = catchRe.exec(temiz))) catchAdlari.add(m[1] || m[2]);
  const ciplakAd = [...new Set([...catchAdlari, ...HATA_ADLARI.filter((x) => x.length > 2)])].map((a) => a.replace(/\$/g, '\\$')).join('|');
  const ciplakRe = new RegExp(String.raw`(?<![\w$.])(?:${ciplakAd})(?![\w$])(?!\s*(?:\.|\(|:(?!:)|=(?!=)))`);
  const cikisRe = /(?:(?<![\w$])(?:toast|ileti|hata|uyari|bildir|hataGoster|goster)\s*\(|\.\s*(?:textContent|innerText|value)\s*\+?=(?!=))/;
  const birlesikRe = /['"`]\s*(?:hata|error|sorun|başarısız|basarisiz)\b[^'"`\n]*['"`]\s*\+\s*[A-Za-z_$]|`\s*(?:hata|error|sorun)\b[^`\n]*\$\{/i;
  temiz.split('\n').forEach((satir, i) => {
    const no = i + 1;
    if (goruldu.has(no) || !cikisRe.test(satir) || /\bconsole\s*\./.test(satir)) return;
    // Dizeleri ve ck.hataMetni(...) çağrılarını boşalt: 'hata' tür adı ya da hataMetni(e) yanlış eşleşmesin.
    // Yalnız çıkışın kendi bağımsız değişkeni (toast(…) parantez içi / atamanın sağ tarafı) denetlenir; içindeki her işlev
    // çağrısı (ck.hataMetni(e), trErr(e), payErr(e) gibi eşleyiciler) güvenli sayılır, dizeler boşaltılır.
    const sade = satir.replace(/\bcatch\s*\([^)]*\)|\(?\s*[A-Za-z_$][\w$]*\s*\)?\s*=>/g, ' ').replace(/(['"`])(?:\\.|(?!\1)[^\\])*\1/g, "''");
    const cikisGlobal = new RegExp(cikisRe.source, 'g');
    let ciplak = false, c;
    while (!ciplak && (c = cikisGlobal.exec(sade))) {
      let arg = '';
      if (c[0].endsWith('(')) { let d = 1, j = c.index + c[0].length; for (; j < sade.length && d; j++) { if (sade[j] === '(') d++; else if (sade[j] === ')') d--; } arg = sade.slice(c.index + c[0].length, j - 1); }
      else arg = sade.slice(c.index + c[0].length).split(/[;\n]/)[0];
      let once;
      do { once = arg; arg = arg.replace(/[A-Za-z_$][\w$.]*\s*\((?:[^()]|\([^()]*\))*\)/g, 'GUVENLI'); } while (arg !== once);
      ciplak = ciplakRe.test(arg);
    }
    const birlesik = birlesikRe.test(satir.replace(/hataMetni\s*\((?:[^()]|\([^()]*\))*\)/g, 'GUVENLI')) && !/\+\s*GUVENLI/.test(satir.replace(/(?:ck\.)?hataMetni\s*\((?:[^()]|\([^()]*\))*\)/g, 'GUVENLI'));
    if (!ciplak && !birlesik) return;
    if (izinli(metin, no, dosya, 'ham-hata')) return;
    goruldu.add(no);
    ekle(dosya, no, 'ham-hata', ciplak ? 'Hata nesnesi kullanıcıya giden çıkışa doğrudan veriliyor (toast(hata) / textContent = hata); ck.hataMetni(hata) kullanın'
      : '"Hata: " + değer birleştirmesi ham ayrıntı sızdırır; ck.hataMetni(...) ile genel metin gösterin');
  });
  // Kod içindeki her dış adres (Tur 3 #10; fonksiyon sonunda: dis-istek satırları atlanır): izin listesinde değilse kit kipinde uyarı, uygulama kipinde HATA.
  {
    const adresRe = /['"`][^'"`\n]*?\b(?:https?|wss?):\/\/([\w-]+(?:\.[\w-]+)+)/g;
    let a;
    const goruldu = new Set();
    while ((a = adresRe.exec(temiz))) {
      const alan = a[1].toLowerCase();
      if (alanIzinli(alan) || /^(?:localhost|127\.0\.0\.1)$/.test(alan)) continue;
      const no = satirNo(temiz, a.index);
      if (goruldu.has(no) || bulgular.some((b) => b.dosya === dosya && b.satir === no && b.kural === 'dis-istek')) continue;
      goruldu.add(no);
      if (izinli(metin, no, dosya, 'dis-adres')) continue;
      ekle(dosya, no, 'dis-adres', `Kodda dış adres (${alan}); izinli-kaynak.json'a ekleyin ya da kendi API ucunuzdan geçirin`, UYGULAMA ? 'hata' : 'uyari');
    }
  }
  // ASCII'leştirilmiş Türkçe (Tur 3 #5): dize içerikleri. Boşluklu dize = cümle (her biçim), boşluksuz = yalnız Büyük harfli.
  {
    const dizeRe = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g;
    let z;
    const yalniz = temiz.replace(/[^\n]/g, ' ').split('');
    const cumle = yalniz.slice();
    while ((z = dizeRe.exec(temiz))) {
      const bas = z.index + 1, ic = z[2];
      if (/^\s*(?:[\w-]+\s*:|[.#\[][\w-]|\/|https?:)/.test(ic)) continue; // CSS seçici, yol, adres, anahtar:değer
      // Şablon ${…} ifadeleri (değişken adı) ve HTML etiketleri boşaltılır; etiket içinde yalnız görünen öznitelik değerleri
      // (aria-label/placeholder/title/alt) kalır: data-go="giris" gibi anahtarlar metin değildir.
      const bosalt = (t) => t.replace(/[^\n]/g, ' ');
      const ifadesiz = (t) => { // ${…} dengeli parantezle (iç içe nesne/şablon) ya da dize sonuna dek boşaltılır
        let o = '', i = 0;
        while (i < t.length) {
          if (t[i] === '$' && t[i + 1] === '{') { let d = 0, j = i; for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}' && --d === 0) break; } o += bosalt(t.slice(i, j + 1)); i = j + 1; } else o += t[i++];
        }
        return o;
      };
      const gor = ifadesiz(ic).replace(/<[^>]*>/g, (etiket) => {
        let out = bosalt(etiket);
        const atRe = /\b(?:aria-label|aria-description|placeholder|title|alt)\s*=\s*(["'])([^"']*)\1/g;
        let at;
        while ((at = atRe.exec(etiket))) { const b = at.index + at[0].length - 1 - at[2].length; out = out.slice(0, b) + at[2] + out.slice(b + at[2].length); }
        return out;
      });
      // Boşluklu dize yalnız Türkçe harf, noktalama ya da büyük harfle başlayan cümle görünümündeyse "cümle" sayılır;
      // "firma sirket company" gibi küçük harfli anahtar listeleri (eşleme sözlüğü) yalnız Büyük harfli biçimde aranır.
      const cumleGibi = /\s/.test(gor.trim()) && (/[çğıöşüÇĞİÖŞÜ.!?,;:]/.test(gor) || /^\s*[A-ZÇĞİÖŞÜ]/.test(gor) || /</.test(ic));
      const hedef = cumleGibi ? cumle : yalniz;
      for (let k = 0; k < gor.length; k++) hedef[bas + k] = gor[k];
    }
    trAsciiTara(dosya, metin, cumle.join(''), true);
    trAsciiTara(dosya, metin, yalniz.join(''), false);
  }
}

/* ---------------- CSS ---------------- */
const RENK_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color|color-mix)\(/g;
const ADLI_RENKLER = 'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' ');
const ADLI_RE = new RegExp(String.raw`(?<![\w-])(${ADLI_RENKLER.join('|')})(?![\w-])`, 'i');
const ADSIZ_OZELLIK = /^(font-family|font|grid-area|grid-template-areas|grid-row|grid-column|animation-name|animation|content|transition-property|transition|will-change|view-transition-name|container-name|container|counter-reset|counter-increment|counter-set|list-style-type|quotes|anchor-name|position-anchor)$/;
const TOKEN_DOSYASI = (d) => /(?:^|[\\/])tokens\.css$/.test(d) || /(?:^|[\\/])(marka|alias)[\\/]/.test(d) || /(?:^|[\\/])fonts\.css$/.test(d);
function blokGovdesi(metin, secici) {
  const i = metin.indexOf(secici);
  if (i === -1) return null;
  let j = metin.indexOf('{', i), derinlik = 0, k = j;
  for (; k < metin.length; k++) {
    if (metin[k] === '{') derinlik++;
    else if (metin[k] === '}') { derinlik--; if (derinlik === 0) break; }
  }
  return metin.slice(j + 1, k);
}
function tokenHaritasi(govde) {
  const h = new Map();
  if (!govde) return h;
  const re = /(--ck-[a-z0-9-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = re.exec(govde))) h.set(m[1], m[2].trim().replace(/\s+/g, ' '));
  return h;
}
const SERBEST_DEGER = /^(?:var\(|inherit\b|initial\b|unset\b|revert\b|revert-layer\b)/;
function cssDenetle(dosya, metin, ozet) {
  const yorumsuz = metin.replace(/\/\*[\s\S]*?\*\//g, (y) => y.replace(/[^\n]/g, ' '));
  // Dizeler boşaltılır (content:"…", font adları vb. yanlış eşleşmesin), uzunluk korunur.
  const temiz = yorumsuz.replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, (s) => s[0] + ' '.repeat(s.length - 2) + s[0]);
  const T = (re, kural, mesaj, duzey) => tara(temiz, metin, re, dosya, kural, mesaj, duzey);
  // Koyu tema içerikle ölçülür (Tur 3 #2): her koyu blokta (prefers-color-scheme: dark, data-theme/data-sistem koyu|dark)
  // özel özellik tanımı sayılır. Taranan TÜM dosyalardaki en zengin blok KOYU_EN_AZ'dan azsa 'tema-bos' HATA (çalıştırma sonunda);
  // böylece yalnız birkaç tokeni ekleyen ek dosya (alias/marka) yanlış işaretlenmez.
  {
    const bloklar = [];
    const govdeAl = (bas) => { let d = 0, k = bas; for (; k < temiz.length; k++) { if (temiz[k] === '{') d++; else if (temiz[k] === '}') { d--; if (!d) break; } } return temiz.slice(bas + 1, k); };
    for (const x of temiz.matchAll(/@media[^{]*prefers-color-scheme\s*:\s*dark[^{]*\{/g)) bloklar.push({ i: x.index, govde: govdeAl(x.index + x[0].length - 1) });
    // Seçicideki tırnaklı değer ([data-theme="koyu"]) temiz'de boşaltıldığı için seçici yorumsuz metinde aranır (uzunluklar aynı).
    for (const x of yorumsuz.matchAll(/[^{};]*\[\s*data-(?:theme|sistem|ck-tema)\s*=\s*["']?(?:koyu|dark)["']?\s*\][^{};]*\{/g)) bloklar.push({ i: x.index + x[0].match(/^\s*/)[0].length, govde: govdeAl(x.index + x[0].length - 1) });
    if (bloklar.length) {
      const say = bloklar.map((b) => (b.govde.match(/--[\w-]+\s*:/g) || []).length);
      const enCok = Math.max(...say);
      if (enCok > ozet.koyuEnCok) { ozet.koyuEnCok = enCok; ozet.koyuYer = [dosya, satirNo(temiz, bloklar[say.indexOf(enCok)].i)]; }
      if (enCok >= KOYU_EN_AZ) ozet.temaCss = true;
    }
  }
  T(/!important/g, 'important', '!important yasak (katmanlar kullanın); gerekirse lint-izin + gerekçe');
  // Dış adres dize içinde olur → dizeler BOŞALTILMADAN (yalnız yorumsuz) taranır.
  tara(yorumsuz, metin, /@import\s+(?:url\()?\s*['"]?\s*(?:https?:)?\/\//g, dosya, 'dis-kaynak', 'Dış CSS/font @import yasak');
  tara(yorumsuz, metin, /url\(\s*['"]?\s*(?:https?:)?\/\//g, dosya, 'dis-kaynak', 'Dış url() yasak; dosyayı kendi sunucunuzdan verin');
  T(/outline\s*:\s*(?:none|0)\s*;/g, 'odak-yok', 'outline:none — :focus-visible halkası başka yerde verilmiyorsa WCAG 2.4.7 ihlali', 'uyari');
  // z-index: yalnız var(--ck-z-*) ya da anahtar sözcük (Tur 3 #8: calc(9999), max(1, 9999) da sabittir).
  T(/z-index\s*:(?!\s*var\(\s*--ck-z-[\w-]+\s*\)\s*(?:[;}]|$)|\s*(?:auto|inherit|initial|unset|revert|revert-layer)\s*(?:[;}]|$))/gm, 'z-sabit', 'z-index token dışı (sayı, calc/max ya da başka değişken); var(--ck-z-*) kullanın');
  if (!TOKEN_DOSYASI(dosya)) {
    T(RENK_RE, 'renk-sabit', (m) => `Renk sabiti (${m[0]}); --ck-* token kullanın`);
    // data: URI içindeki SVG renkleri (Tur 3 #9): %23hex, fill/stroke adlı renk. Doğru kalıp: mask-image + background-color: var(--ck-…).
    tara(yorumsuz, metin, /url\(\s*["']?data:image\/svg\+xml[^)]*?(?:%23[0-9a-f]{3,8}\b|#[0-9a-f]{3,8}\b|(?:fill|stroke|stop-color)\s*=\s*(?:\\?["']|%22|%27)?(?!none\b|currentcolor\b|transparent\b)(?:rgb|hsl|[a-z]{3,}))/gi,
      dosya, 'renk-sabit', 'data: URI SVG içinde renk sabiti; mask-image + background-color: var(--ck-…) kullanın');
    // Adlandırılmış renkler: yalnız bildirim değerinde (seçicilerde değil). transparent/currentColor ve sistem renkleri serbest.
    const bildirimRe = /(^|[{;\s])([a-z-]+)\s*:\s*([^;{}]+)(?=[;}])/g;
    let m;
    const goruldu = new Set();
    while ((m = bildirimRe.exec(temiz))) {
      const ozellik = m[2], deger = m[3];
      if (ozellik.startsWith('--') || ADSIZ_OZELLIK.test(ozellik)) continue;
      const r = deger.match(ADLI_RE);
      if (!r) continue;
      const no = satirNo(temiz, m.index + m[0].indexOf(deger));
      if (goruldu.has(no)) continue; goruldu.add(no);
      if (izinli(metin, no, dosya, 'renk-sabit')) continue;
      ekle(dosya, no, 'renk-sabit', `Adlandırılmış renk (${r[1]}); --ck-* token kullanın`);
    }
    // Tipografi: ağırlık ve aile token dışı olamaz.
    const tipRe = /(^|[{;\s])(font-weight|font-family|font)\s*:\s*([^;{}]+)(?=[;}])/g;
    while ((m = tipRe.exec(temiz))) {
      const deger = m[3].trim();
      const gercek = yorumsuz.slice(m.index + m[0].indexOf(m[3]), m.index + m[0].indexOf(m[3]) + m[3].length).trim();
      if (SERBEST_DEGER.test(deger)) continue;
      if (m[2] === 'font' && /^var\(/.test(deger)) continue;
      if (m[2] === 'font' && !/\d/.test(deger) && /^(?:inherit|initial|unset|revert)/.test(deger)) continue;
      // font: kısaltmasında hem ağırlık hem aile var() ile verilmişse serbest.
      if (m[2] === 'font' && /^var\(--ck-fw-[\w-]+\)/.test(deger) && /var\(--ck-font[\w-]*\)\s*$/.test(deger)) continue;
      const no = satirNo(temiz, m.index + m[0].indexOf(m[2]));
      if (izinli(metin, no, dosya, 'tip-sabit')) continue;
      ekle(dosya, no, 'tip-sabit', `${m[2]}: ${gercek.slice(0, 40)} — --ck-fw-* / --ck-font* token kullanın`);
    }
    // Ham ölçü/süre (Tur 3 #7): yalnız uygulama kipinde. Serbest: 0, %, var(), calc() içinde yalnız var/0/%/oran, anahtar sözcükler.
    if (UYGULAMA) {
      const olcuRe = /(^|[{;\s])(font-size|line-height|letter-spacing|padding(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|gap|row-gap|column-gap|border(?:-[a-z]+)*-radius|transition(?:-duration|-delay)?|animation(?:-duration|-delay)?)\s*:\s*([^;{}]+)(?=[;}])/g;
      const goruldu = new Set();
      while ((m = olcuRe.exec(temiz))) {
        // var(...) (iç içe dahil) ve cubic-bezier/steps argümanları çıkarılır; kalan sayılar ham sayılır.
        let d = m[3];
        for (let n = 0; n < 4; n++) d = d.replace(/var\([^()]*(?:\([^()]*\))*[^()]*\)/g, ' ');
        d = d.replace(/(?:cubic-bezier|steps|linear)\([^()]*\)/g, ' ');
        const ham = d.match(/(?<![\w.#-])-?(?:\d*\.\d+|\d+)(?:px|rem|em|ch|ex|vh|vw|vmin|vmax|pt|ms|s|lh|rlh|cap|ic)?(?![\w%.])/g);
        // ±1px serbest: ince çizgi (hairline) cihaz birimidir, ölçek adımı değil (görünmez metin kalıbı margin:-1px, 1px ızgara boşluğu).
        const sorunlu = (ham || []).filter((x) => !/^-?0(?:\.0+)?[a-z]*$/.test(x) && !/^-?1px$/.test(x) && !(m[2] === 'line-height' && x === '1'));
        if (!sorunlu.length) continue;
        const no = satirNo(temiz, m.index + m[0].indexOf(m[2]));
        if (goruldu.has(no)) continue; goruldu.add(no);
        if (izinli(metin, no, dosya, 'ham-deger')) continue;
        ekle(dosya, no, 'ham-deger', `${m[2]}: ${m[3].trim().slice(0, 40)} — ham değer (${sorunlu.slice(0, 3).join(', ')}); --ck-s*/--ck-fs-*/--ck-lh-*/--ck-r*/--ck-t-* token kullanın`);
      }
    }
    // İçe dönük ya da sıfır/negatif offset'li odak halkası dolgulu öğede yasak (halka dolguyla birleşir).
    const kuralRe = /([^{}]+)\{([^{}]*)\}/g;
    while ((m = kuralRe.exec(temiz))) {
      const sec = m[1], govde = m[2];
      if (!/:focus/.test(sec) || !/(--birincil|--tehlike|ck-btn--|ck-toast|ck-rozet--marka)/.test(sec)) continue;
      if (/box-shadow\s*:[^;]*\binset\b/.test(govde) || /outline-offset\s*:\s*(?:-|0(?:px)?\s*[;}]|0(?:px)?$)/.test(govde)) {
        const no = satirNo(temiz, m.index + m[0].indexOf('{'));
        if (izinli(metin, no, dosya, 'ic-halka')) continue;
        ekle(dosya, no, 'ic-halka', 'Dolgulu öğede içe dönük/0 offset odak halkası yasak (halka dolguyla birleşir; offset 2px kullanın)');
      }
    }
  }
  if (/:root\s*\{/.test(temiz) && /data-theme="koyu"/.test(temiz)) {
    const elle = tokenHaritasi(blokGovdesi(temiz, 'html[data-theme="koyu"]'));
    const medyaI = temiz.indexOf('prefers-color-scheme: dark');
    const sistem = medyaI === -1 ? new Map() : tokenHaritasi(blokGovdesi(temiz.slice(medyaI), 'html:not('));
    const kokH = tokenHaritasi(blokGovdesi(temiz, ':root'));
    if (!sistem.size) ekle(dosya, 1, 'tema-sistem', 'prefers-color-scheme: dark bloğu bulunamadı (Sistem teması)');
    for (const [k, v] of elle) {
      if (sistem.has(k) && sistem.get(k) !== v) ekle(dosya, 1, 'tema-esit', `${k}: elle koyu "${v}" ≠ sistem koyu "${sistem.get(k)}"`);
      if (!sistem.has(k) && sistem.size) ekle(dosya, 1, 'tema-esit', `${k} sistem koyu bloğunda yok`);
    }
    for (const k of sistem.keys()) if (!elle.has(k)) ekle(dosya, 1, 'tema-esit', `${k} elle koyu bloğunda yok`);
    if (kokH.has('--ck-bg') && elle.has('--ck-bg') && kokH.get('--ck-bg') === elle.get('--ck-bg')) ekle(dosya, 1, 'tema-esit', '--ck-bg açık ve koyu temada aynı');
    if (/(?:^|[\\/])marka[\\/]/.test(dosya)) {
      for (const k of kokH.keys()) {
        if (/^--ck-(font|r|s\d|fs|lh|fw|tr|t-|ease|z-|h-|side|rail|bar|row|icerik|hit|focus-w|focus-off)/.test(k)) continue;
        if (!elle.has(k)) ekle(dosya, 1, 'marka-koyu', `${k} :root'ta var, koyu blokta yok`);
      }
    }
  }
  if (!UYGULAMA && /(bilesenler|tokens)\.css$/.test(dosya) && !/@layer\s+[a-z]/.test(temiz)) ekle(dosya, 1, 'katman', '@layer bildirimi yok');
}

/* ---------------- Çalıştır ---------------- */
const dosyalar = kokler.flatMap((k) => dolas(k, [], hedefler.length > 0 && muafMi(k)));
const ozet = { temaCss: false, temaHtml: false, temaSecici: false, koyuEnCok: -1, koyuYer: null };
let sayac = 0;
for (const d of dosyalar) {
  const uz = extname(d).toLowerCase();
  if (!['.html', '.htm', '.css', '.js', '.mjs'].includes(uz)) continue;
  const metin = readFileSync(d, 'utf8');
  const rel = relative(process.cwd(), d) || basename(d);
  sayac++;
  if (uz === '.html' || uz === '.htm') htmlDenetle(rel, metin, ozet);
  else if (uz === '.css') cssDenetle(rel, metin, ozet);
  else jsDenetle(rel, metin, ozet);
}
if (ozet.koyuEnCok >= 0 && ozet.koyuEnCok < KOYU_EN_AZ) ekle(ozet.koyuYer[0], ozet.koyuYer[1], 'tema-bos', `En zengin koyu tema bloğunda ${ozet.koyuEnCok} özel özellik tanımı var (en az ${KOYU_EN_AZ}: zemin, yüzey, metin, ikincil metin, çizgi, vurgu, odak, hata)`);
if (UYGULAMA) {
  if (!ozet.temaCss && !ozet.temaHtml) ekle('(uygulama)', 0, 'tema-yok', 'Koyu tema yok: taranan CSS\'te prefers-color-scheme: dark / data-theme koyu bloğu yok ve HTML kit tokens.css bağlamıyor (§0 tema eksik)');
  if (!ozet.temaSecici) ekle('(uygulama)', 0, 'tema-secici', 'Açık/Koyu/Sistem seçicisi bulunamadı: HTML\'de data-ck-tema + acik/koyu/sistem data-deger\'li üç seçenek ya da JS\'te ckTema.kaydet(…) çağrısı yok (§0 tema)');
}
// İzin üst sınırı: kural başına en çok 2 (YARGIC §4.3).
const izinSay = izinler.reduce((h, i) => (h[i.kural] = (h[i.kural] || 0) + 1, h), {});
for (const [k, n] of Object.entries(izinSay)) if (n > 2) ekle('(özet)', 0, 'izin-cok', `${k} kuralında ${n} izin var (10 puan için kural başına ≤ 2)`, 'uyari');

const hatalar = bulgular.filter((b) => b.duzey === 'hata');
const uyarilar = bulgular.filter((b) => b.duzey === 'uyari');
const kip = GECIS ? 'gecis' : UYGULAMA ? 'uygulama' : 'kit';
if (JSON_CIKTI) {
  process.stdout.write(JSON.stringify({ kip, gecis: GECIS, dosya: sayac, atlandi: atlananlar.length, hata: hatalar.length, uyari: uyarilar.length, izin: izinler.length, bulgular, izinler, atlananlar: atlananlar.map((a) => relative(process.cwd(), a)) }, null, 2) + '\n');
} else {
  if (GECIS) console.log('GEÇİŞ KİPİ — renk/z/tipografi uyarıya düşürüldü; bu sonuç 10 puan kanıtı sayılmaz.\n');
  for (const b of bulgular) console.log(`${b.duzey === 'hata' ? 'HATA ' : 'uyarı'} ${b.dosya}:${b.satir}  [${b.kural}] ${b.mesaj}`);
  for (const i of izinler) console.log(`izin  ${i.dosya}:${i.satir}  [${i.kural}] ${i.gerekce}`);
  console.log(`\nlint (${kip}): ${sayac} dosya, ${atlananlar.length} atlandı, ${hatalar.length} hata, ${uyarilar.length} uyarı, ${izinler.length} izin`);
}
process.exit(hatalar.length ? 1 : 0);
