#!/usr/bin/env node
/*
 * Corner Panel Kiti — sayfa-denetim.mjs
 * Başsız (headless) Chrome ile bir sayfayı gerçek tarayıcıda denetler. Bağımlılık yok: Node ≥ 22'nin yerleşik
 * WebSocket'i ile Chrome DevTools Protocol (CDP) konuşur. Tek tarayıcı, tek sekme; her koşuda aynı sekme yeniden kullanılır.
 *
 * Kullanım:
 *   node kit/panel/kontrol/sayfa-denetim.mjs --chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
 *        [--sayfa kit/panel/ornek/index.html | --sayfa http://localhost:8080/app/] \
 *        [--genislik 320,390,860,1280,1920] [--tema acik,koyu] [--cikti <klasör>] [--ekran] [--hareket] [--kati] [--profil <klasör>]
 *        [--kok <klasör>] [--csp "<ilke>"|yok] [--performans [--tekrar 5] [--etkilesim menu=<seçici> …]]
 *        [--ag-kes] [--sahte-yanit 422,500] [--ad-tablosu] [--tema-testi-yok]
 *        [--uygulama] [--metin-araligi] [--yakinlastirma [200]] [--hazir <seçici> [--hazir-ms 10000]] [--tema-sayfa <url>]
 *   Yerel dosya yerleşik statik sunucuyla (127.0.0.1, rastgele port) ve kitin CSP başlığıyla açılır; file:// fontları
 *   CORS ile engellediği için ölçüm gerçek yüklemeyle yapılır. 8790 gibi başka bir sunucuya dokunulmaz.
 *   CHROME=/yol/chrome node … da olur.
 *   Varsayılan genişlikler STANDART.md §1.10 ile tek kaynaktır: 320, 390, 860, 1280, 1920 (Tur 1 #6).
 *   --kati : kaba işaretçide (< 600 px + pointer: coarse) 44 px altı hedef HATA olur (YARGIC 10 şartı; Tur 1 #7).
 *
 * Denetimler (eşikler STANDART.md ile aynı):
 *   tasma     : belge yatay taşması, görünür alan dışına taşan öğe, ebeveyninden/kutusundan taşan metin (WCAG 1.4.10; #8)
 *   odak      : Tab ile tüm odaklanabilir öğeler gezilir; halka ≥ 2 px ve halka/zemin ≥ 3:1 (WCAG 2.4.7 / 2.4.13 / 1.4.11; #5);
 *               kit sayfasında halka rengi = --ck-focus, kalınlık = --ck-focus-w, ofset ∈ {--ck-focus-off, 0, −w} (#16);
 *               odaklanan öğe yapışkan başlık/alt menü altında kalmamalı (WCAG 2.4.11)
 *   hedef     : etkileşimli hedefler ≥ 24×24 px (WCAG 2.5.8; satır içi bağlantı istisna). Kaba işaretçide < 44 px uyarı (--kati: hata).
 *               WCAG 2.5.8 boşluk istisnası (24 px daire çakışmaması) ÖLÇÜLMEZ: 24 px altı her hedef hatadır (daha katı).
 *   satir     : aynı esnek satırdaki denetimler (düğme, girdi, seçim, segment) aynı boyda: fark ≤ 1 px (#9)
 *   klavye    : aria-expanded / data-ck-modal-ac tetikleyicileri Enter ile açılır, Esc ile kapanır, odak tetikleyiciye döner;
 *               diyalog/çekmece açıkken 20 Tab odağı içeride tutar; çekmece scrim tıklamasıyla kapanır (#9)
 *   grup      : role=tablist / radiogroup: tek gezici tabindex=0, ArrowRight odağı ve seçimi taşır (APG; #9)
 *   kontrast  : çizilen her metin düğümü, alfa bileştirilmiş zeminine karşı 4.5:1 (büyük metin 3:1; WCAG 1.4.3; #10)
 *   tipografi : görünür metinde boy ∈ --ck-fs-* kümesi, aile ∈ {Inter, ui-monospace}, ağırlık ∈ {400,500,600}; 700 hiçbir
 *               yerde yok (Tur 3 #26: Inter Tight kaldırıldı; STANDART #7; #18)
 *   h1        : çalışma zamanında görünür h1 sayısı = 1 (#15)
 *   izgara    : ≥ 860 px'te .ck-izgara son satırında yarıdan az dolduran tek kart yok (STANDART #2; #17)
 *   sure      : geçiş/animasyon süreleri ⊆ --ck-t-1..4 (sonsuz dönen göstergeler hariç; #9). --hareket verilmezse
 *               ilk genişlikte ayrı bir no-preference koşusu yapılır.
 *   tema      : aynı genişlikte açık ve koyu body zemini farklı olmalı (§0 tema eksik; #11)
 *   konsol    : konsol hatası, yakalanmamış istisna, yüklenemeyen kaynak
 *   cls       : Cumulative Layout Shift (web.dev: iyi ≤ 0,1; kit hedefi < 0,02)
 *   kabuk     : (Tur 2 #10) .ck-ust = 48 px; .ck-ust__marka sağ kenarı = .ck-yan sağ kenarı (± 1 px, geniş ve daraltılmış
 *               menüde; marka genişliği yan − s8 çünkü .ck-ust sol dolgusu s8, bu yüzden GENİŞLİK değil SAĞ KENAR
 *               karşılaştırılır). ≥ 860 px: [data-ck-birincil] ve ilk tablo satırı ilk ekranda; < 10 görünür satır uyarı
 *               (--kati: hata). < 600 px: [data-ck-birincil] gizlenmişse HATA (YARGIC engelleyici #11).
 *   hiyerarşi : ≥ 32 px (fs-32) en çok 1 öğe (ana KPI; Tur 2 #8)
 *   ff        : body ve .ck-kpi__deger hesaplanan font-feature-settings = --ck-ff (Tur 2 #27)
 *   sayı      : sayısal hücre/KPI'da font-variant-numeric tabular-nums; ISO tarih (2026-12-06) ve "1234.5" gibi ham
 *               biçim görünür metinde HATA; okuma metni satırı ≤ 80ch (Tur 2 #2)
 *   td        : dokunmatikte tablo satırı ≥ 44 px (uyarı, --kati: hata; Tur 2 #6)
 *   platform  : ğıİş içeren ilk 12 öğe hangi yüzle ÇİZİLDİ (CSS.getPlatformFontsForNode); beklenen aile dışı yüz HATA (#3)
 *   tema 3 adım: (varsayılan; --tema-testi-yok kapatır; Tur 2 #11) 1280 px, işletim sistemi açık: [data-ck-tema] Koyu →
 *               sayfa koyu; yenile → İLK KAREDE (<body> doğduğu an, rAF yedek; addScriptToEvaluateOnNewDocument) data-theme=koyu; Sistem →
 *               işletim sistemi koyu/açık izlenir. Koyu: body parlaklığı < 0,2, açık > 0,5.
 *   --ag-kes  : (Tur 2 #3) ağ kapalıyken etkileşim listesi; görünür metinde TypeError / Failed to fetch / NetworkError /
 *               stack / "at f (" HATA. İstek yoksa uyarı (yol sınanmadı).
 *   --sahte-yanit: (Tur 2 #3) her XHR/fetch Fetch.fulfillRequest ile verilen kod + gövdede KIRMIZI-GOVDE-123; işaret DOM'da
 *               görünürse HATA (sunucu gövdesi ham basılıyor). Yakalanan istek yoksa uyarı.
 *   --ad-tablosu: (Tur 2 #10; YARGIC K6 konsol betiğinin yerine) her .ck-yan bağlantısı (.ck-ust__marka logosu hariç) için menü etiketi = h1 = kırıntı
 *               son öğesi = document.title başı (tr-TR küçük harf). Gezinme olmazsa uyarı.
 *   --uygulama: (Tur 3 #3) [data-ck-birincil] hiç yoksa HER genişlikte HATA ("E1 ölçülemedi"); --kati da aynı.
 *   --hazir <seçici>: (1.3) her yüklemeden sonra (koşu, hazırlık, yenileme, yakınlaştırma, performans) seçici görünür
 *               olana dek beklenir (--hazir-ms, varsayılan 10000). Önyükleme ekranı (splash) gösteren uygulamada ölçüm
 *               uygulama çizilmeden yapılmasın diye. Süre dolarsa sayfa geneli HATA (ölçüm uygulamayı görmedi).
 *   #/ adresler: (1.3) Page.navigate aynı belge içi gezinme döndürürse (loaderId yok: yalnız # değişti) sayfa yenilenir;
 *               --sayfa 'http://…/app/#/rota' ile karma (hash) yönlendirmeli uygulama da denetlenir.
 *   --tema-sayfa <url>: (1.3) tema üç adım bu adreste yapılır (tema seçici ayrı bir rotadaysa, ör. …#/hesap).
 *               Seçici hiç görünmezse uyarı; tıklanacak seçenek yoksa HATA (önceden TypeError ile çöküyordu).
 *   birincil sayısı: (Tur 3 #6) görünür alanda (ilk ekran, kapalı diyalog hariç) .ck-btn--birincil > 1 = HATA, her genişlikte.
 *   dar ekran : (Tur 3 #13) ≤ 560 px (bilesenler.css kırılımı): display:table olan görünür table HATA (data-ck-tablo-izin
 *               uyarı); alt çubuk (sabit, ekran altında, ≥ %90 geniş, ≥ 2 hedef) öğesi < 56 px HATA (--ck-alt-bar, Material
 *               bottom navigation 56 dp); alt çubuğa uyan kuralda safe-area-inset-bottom yoksa HATA; açılan dialog genişliği
 *               ≠ görünüm genişliği (± 1 px) HATA.
 *   geri bildirim: (Tur 3 #15; --sahte-yanit ile) XHR/fetch 2 sn bekletilip 503 döner; istek doğuran etkileşimde 100 ms içinde
 *               görünür durum değişikliği (aria-busy / disabled / class / metin / canlı bölge) yoksa HATA (RAIL, web.dev/articles/rail).
 *   --metin-araligi: (Tur 3 #14) WCAG 1.4.12 biçimi (satır 1,5; harf .12em; sözcük .16em; paragraf 2em) her genişlikte
 *               enjekte edilir; belge taşması, metin taşması, kırpılan metin (overflow hidden/clip, ellipsis) 0 olmalı.
 *   --yakinlastirma [200]: (Tur 3 #14) 1280×800 pencere %200 = 640×400 CSS px, deviceScaleFactor 2; taşma 0 ve
 *               [data-ck-birincil] görünür (WCAG 1.4.4 / 1.4.10).
 *   CSP       : (Tur 3 #4; her koşuda) yerleşik sunucuda başlık sunucudan; http(s) hedefte belge yanıtına Fetch ile
 *               Content-Security-Policy EKLENİR. securitypolicyviolation olayı = HATA. file:// ya da --csp yok →
 *               "CSP sınanmadı" uyarısı (YARGIC: §0 CSP kanıtı eksik).
 *   ELLE (betik ölçmez): WCAG 2.5.8 boşluk istisnası, ekran okuyucu metni, ana görevin yalnız klavyeyle baştan sona
 *               yapılması (YARGIC engelleyici #12; klavye denetimi yalnız aç/kapat ve gezici grubu ölçer), boş/yükleniyor
 *               durumlarının içeriği, metin tonu. Bunlar YARGIC.md inceleme sorularıyla elle puanlanır.
 *   performans: (--performans; Tur 1 #13) STANDART #15 ve #14 laboratuvar protokolü. 390 px, açık tema, dokunmatik,
 *               önbellek kapalı; Lighthouse "Slow 4G" DevTools (uygulanan) değerleri: HTTP RTT 562,5 ms, indirme
 *               1474,56 kbps, yükleme 675 kbps, CPU 4× (https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md).
 *               Sabit etkileşim listesi: menü aç (aria-expanded=false) → Esc ile kapat → sekme değiştir (role=tab) →
 *               filtre/seçim (checkbox, switch, aria-pressed, radio) → form gönder (gezinme engellenir, uygulamanın
 *               submit işleyicisi çalışır). Bulunamayan adım "yok" yazılır. LCP = largest-contentful-paint gözcüsünün
 *               ilk girdiden önceki son girdisi (https://web.dev/articles/lcp); INP = etkileşim başına en uzun
 *               Event Timing süresinin en büyüğü (< 50 etkileşimde INP = en kötü; https://web.dev/articles/inp).
 *               Hedef seçimi sırası: --etkilesim tur=<seçici> (tur ∈ menu|sekme|filtre|form) → [data-ck-perf="tur"] →
 *               ilk eşleşme (uyarı). [data-ck-tema], #marka-sec, [data-ck-perf-disla] hiçbir zaman hedef olmaz; raporda
 *               adım | öğe | kaynak tablosu yazılır (Tur 2 #4).
 *               INP kuralı (Tur 2 #5, STANDART/YARGIC ile aynı cümle): koşu başına en kötü etkileşimin 5 koşu medyanı
 *               ≤ 100 ms ve hiçbir koşuda > 200 ms yok. LCP medyanı > 2000 ms HATA; etkileşim sırasında
 *               > 50 ms uzun görev uyarı. Ayrı bir kısıtsız koşuda aynı etkileşimlerle kapsam (Profiler precise coverage
 *               + CSS rule usage) ölçülür: JS kullanılmayan bayt > %10 uyarı, CSS yalnız bilgi (öteki tema/genişlik/durum
 *               kuralları senaryoda eşleşmez, ölü kod sayılamaz; @font-face gibi stil kuralı olmayan bloklar da
 *               kullanılmayan görünür). Sekme öne alınır (gizli sekmede LCP yazılmaz); yerleşik sunucu metni gzip ile
 *               sunar (yayın ortamı gibi). Sıkıştırmasız bir sunucuda (--sayfa http://…) LCP kötümser çıkar.
 * Çıkış kodu: hata varsa 1.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, extname, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BURASI = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const al = (ad, vars) => { const i = argv.indexOf(`--${ad}`); return i === -1 ? vars : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };

const CHROME = al('chrome', process.env.CHROME);
if (!CHROME || CHROME === true || !existsSync(CHROME)) {
  console.error('Chrome yolu gerekli: --chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" (ya da CHROME=…)');
  process.exit(2);
}
const sayfaArg = al('sayfa', join(BURASI, '..', 'ornek', 'index.html'));
// Yerel dosya verilirse yerleşik bir statik sunucu (127.0.0.1, rastgele port) açılır: file:// altında
// Chrome fontları CORS ile engeller (origin 'null') ve CSP başlığı sınanamaz. Sunucu her yanıta kitin
// CSP'sini başlık olarak ekler; satır içi betik/stil ya da dış kaynak konsola "Refused to …" düşer ve
// konsol denetimi HATA sayar (kit kısıtı: script-src 'self', satır içi style yok, CDN yok).
// --kok <klasör>: sunulacak kök (varsayılan: sayfa kit/panel altındaysa kit/panel, değilse sayfanın klasörü)
// --csp <ilke|yok>: başlığı değiştir ya da kapat. Açıkça file://… verilirse sunucu açılmaz.
const CSP_VARSAYILAN = "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const CSP_ARG = al('csp', CSP_VARSAYILAN);
const CSP = CSP_ARG === 'yok' || CSP_ARG === true ? '' : CSP_ARG;
const TURLER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
let sunucu = null;
let URL_;
if (/^(https?|file):/.test(sayfaArg)) URL_ = sayfaArg;
else {
  const dosya = resolve(sayfaArg);
  const kitKok = resolve(BURASI, '..');
  const KOK = resolve(al('kok', dosya.startsWith(kitKok + sep) ? kitKok : dirname(dosya)));
  if (!dosya.startsWith(KOK + sep)) { console.error(`Sayfa --kok altında değil: ${dosya}`); process.exit(2); }
  sunucu = createServer((iste, yanit) => {
    let tam;
    try { tam = resolve(KOK, '.' + decodeURIComponent(new URL(iste.url, 'http://yerel').pathname)); } catch { yanit.writeHead(400).end(); return; }
    if (tam !== KOK && !tam.startsWith(KOK + sep)) { yanit.writeHead(403).end(); return; }
    if (existsSync(tam) && statSync(tam).isDirectory()) tam = join(tam, 'index.html');
    if (!existsSync(tam)) { yanit.writeHead(404).end(); return; }
    // metin türleri gzip ile (yayın ortamı — Cloudflare Pages — metni sıkıştırarak sunar; --performans aktarım
    // süresini gerçekçi ölçer). woff2/görseller zaten sıkıştırılmış, olduğu gibi gider.
    const tur = TURLER[extname(tam)] || 'application/octet-stream';
    let govde = readFileSync(tam);
    const sikistir = /^(text\/|application\/(json|manifest)|image\/svg)/.test(tur) && /\bgzip\b/.test(iste.headers['accept-encoding'] || '');
    if (sikistir) govde = gzipSync(govde, { level: 9 });
    yanit.writeHead(200, { 'Content-Type': tur, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', Vary: 'Accept-Encoding', ...(sikistir ? { 'Content-Encoding': 'gzip' } : {}), ...(CSP ? { 'Content-Security-Policy': CSP } : {}) });
    yanit.end(govde);
  });
  await new Promise((ok) => sunucu.listen(0, '127.0.0.1', ok));
  URL_ = `http://127.0.0.1:${sunucu.address().port}/` + relative(KOK, dosya).split(sep).map(encodeURIComponent).join('/');
}
const SAYFA_ADI = sunucu ? relative(process.cwd(), resolve(sayfaArg)) : URL_.replace(/^file:\/\/.*\/kit\/panel\//, 'kit/panel/');
const GENISLIKLER = String(al('genislik', '320,390,860,1280,1920')).split(',').map(Number).filter(Boolean);
const TEMALAR = String(al('tema', 'acik,koyu')).split(',');
const CIKTI = al('cikti', null);
const EKRAN = Boolean(al('ekran', false));
const HAREKET = Boolean(al('hareket', false)); // verilmezse prefers-reduced-motion: reduce (belirlenimci ölçüm)
const KATI = Boolean(al('kati', false));
const PERF = Boolean(al('performans', false));
const PERF_TEKRAR = Math.max(1, Number(al('tekrar', 5)) || 5);
// Tur 2 #4: --etkilesim tur=<seçici> (birden çok kez verilebilir; tur ∈ menu|sekme|filtre|form). Öncelik:
// --etkilesim > [data-ck-perf="tur"] > ilk eşleşme (ilk eşleşme UYARI yazar: ölçülen öğe sayfanın asıl işi olmayabilir)
const ETK_OZEL = {};
argv.forEach((a, i) => {
  if (a !== '--etkilesim' || !argv[i + 1]) return;
  const m = argv[i + 1].match(/^(menu|sekme|filtre|form)=(.+)$/);
  if (!m) { console.error(`--etkilesim biçimi: tur=<seçici> (tur: menu|sekme|filtre|form): ${argv[i + 1]}`); process.exit(2); }
  ETK_OZEL[m[1]] = m[2];
});
// Tur 2 #3 / #11 / #10 isteğe bağlı koşular
const AG_KES = Boolean(al('ag-kes', false));
const SAHTE = al('sahte-yanit', null);
const SAHTE_KODLAR = SAHTE && SAHTE !== true ? String(SAHTE).split(',').map(Number).filter((n) => n >= 400 && n < 600) : SAHTE ? [422, 500] : [];
const AD_TABLOSU = Boolean(al('ad-tablosu', false));
const TEMA_TEST = !al('tema-testi-yok', false);
// Tur 3 #3: --uygulama (gerçek ürün sayfası) ya da --kati altında [data-ck-birincil] işareti yoksa E1 ölçülemedi = HATA
const UYGULAMA = Boolean(al('uygulama', false));
// 1.3: --hazir (uygulama çizildi işareti), --hazir-ms, --tema-sayfa (tema seçicinin bulunduğu adres)
const HAZIR = (() => { const v = al('hazir', null); return v && v !== true ? String(v) : null; })();
const HAZIR_MS = Math.max(500, Number(al('hazir-ms', 10000)) || 10000);
const TEMA_SAYFA = (() => { const v = al('tema-sayfa', null); return v && v !== true ? String(v) : null; })();
// Tur 3 #14: --metin-araligi (WCAG 1.4.12 biçimi enjekte edilir, kırpılan metin eşiği 0) ve --yakinlastirma 200
// (WCAG 1.4.4 / 1.4.10: 1280 px pencerede %200 = 640 CSS px genişlik, deviceScaleFactor 2)
const METIN_ARALIGI = Boolean(al('metin-araligi', false));
const YAKIN_ARG = al('yakinlastirma', null);
const YAKINLASTIRMA = YAKIN_ARG ? (YAKIN_ARG === true ? 200 : Math.max(100, Number(YAKIN_ARG) || 200)) : 0;
// Tur 3 #15: --sahte-yanit ile 2 sn gecikmeli değişke; tıklamadan sonra 100 ms içinde hedefte durum değişikliği
// (aria-busy / disabled / sınıf / metin) aranır (Doherty eşiği değil, RAIL "yanıt 100 ms": https://web.dev/articles/rail)
const GERIBILDIRIM_MS = 100;
const ISARET = 'KIRMIZI-GOVDE-123';
// Lighthouse throttling.md "DevTools throttling": 562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up, CPU 4×
const PERF_AG = { offline: false, latency: 562.5, downloadThroughput: (1474.56 * 1000) / 8, uploadThroughput: (675 * 1000) / 8 };
const PERF_CPU = 4;
const PERF_LCP_MS = 2000; // STANDART #15 laboratuvar eşiği (alan p75 ≤ 2.5 s, web.dev LCP)
const PERF_INP_MS = 100;  // STANDART #15 laboratuvar eşiği (alan p75 ≤ 200 ms, web.dev INP)
const PERF_INP_TEK_MS = 200; // Tur 2 #5: hiçbir koşuda en kötü etkileşim > 200 ms olmamalı
// Tipografi kümesi tokens.css'ten okunur (tek kaynak): --ck-fs-N: X rem
const TOKENS = readFileSync(join(BURASI, '..', 'tokens.css'), 'utf8');
const FS_REM = [...TOKENS.matchAll(/--ck-fs-\d+:\s*([\d.]+)rem/g)].map((m) => Number(m[1]));
const kendiProfil = !al('profil', null);
const PROFIL = kendiProfil ? mkdtempSync(join(tmpdir(), 'ck-denetim-')) : resolve(al('profil'));
const YUKSEKLIK = (g) => (g <= 360 ? 640 : g < 600 ? 844 : 800);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- Chrome + CDP ---------------- */
// --profil ile verilen klasörde önceki koşudan kalan DevToolsActivePort ölü bir porta götürür ("CDP bağlantısı
// kurulamadı"). Başlatmadan önceki zaman damgası saklanır; yalnız ondan yeni dosya kabul edilir.
const PORT_DOSYA = join(PROFIL, 'DevToolsActivePort');
const ESKI_PORT_MS = existsSync(PORT_DOSYA) ? statSync(PORT_DOSYA).mtimeMs : -1;
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${PROFIL}`,
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking',
  '--disable-sync', '--metrics-recording-only', '--mute-audio', '--hide-scrollbars', 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
chrome.stderr.on('data', () => {});

async function portBekle() {
  const dosya = PORT_DOSYA;
  for (let i = 0; i < 150; i++) {
    if (existsSync(dosya) && statSync(dosya).mtimeMs > ESKI_PORT_MS) {
      const [port, yol] = readFileSync(dosya, 'utf8').trim().split('\n');
      if (port && yol) return `ws://127.0.0.1:${port}${yol}`;
    }
    await bekle(100);
  }
  throw new Error('Chrome DevTools portu 15 sn içinde açılmadı');
}

let ws, sira = 0;
const bekleyen = new Map();
const dinleyici = new Set();
function cdp(method, params = {}, sessionId) {
  const id = ++sira;
  ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  return new Promise((ok, red) => bekleyen.set(id, { ok, red, method }));
}
function olayBekle(ad, ms = 15000) {
  return new Promise((ok, red) => {
    const z = setTimeout(() => { dinleyici.delete(f); red(new Error(`${ad} ${ms} ms içinde gelmedi`)); }, ms);
    const f = (m) => { if (m.method === ad) { clearTimeout(z); dinleyici.delete(f); ok(m.params); } };
    dinleyici.add(f);
  });
}

/* ---------------- Sayfada çalışan ölçüm işlevleri (Runtime.evaluate ile) ---------------- */
// Not: Bu işlevler sayfa bağlamında çalışır; Node değişkenlerine erişmez.
const SAYFA_YARDIMCI = String.raw`
(() => {
  const tanim = (el) => {
    if (!el || el === document.body) return 'body';
    const ad = el.tagName.toLowerCase();
    const id = el.id ? '#' + el.id : '';
    const sinif = el.classList && el.classList.length ? '.' + Array.from(el.classList).slice(0, 2).join('.') : '';
    const etiket = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32);
    return ad + id + sinif + (etiket ? ' "' + etiket + '"' : '');
  };
  const gorunur = (el) => {
    if (!el.checkVisibility || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 && r.height < 2) return false; // sr-only / görsel gizli
    if (el.closest('[inert]')) return false;
    return true;
  };
  const kaydirmaKabi = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return p;
    }
    return null;
  };
  /* --- renk: her CSS renk biçimi (rgb, color(srgb…), oklch…) 1×1 tuvalde sRGB'ye çevrilir --- */
  const tuval = document.createElement('canvas'); tuval.width = tuval.height = 1;
  const cx = tuval.getContext('2d', { willReadFrequently: true });
  const renkOnbellek = new Map();
  const renk = (c) => {
    if (!c || c === 'transparent') return [0, 0, 0, 0];
    if (renkOnbellek.has(c)) return renkOnbellek.get(c);
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    const a = d[3] / 255;
    const sonuc = a ? [d[0], d[1], d[2], a] : [0, 0, 0, 0];
    renkOnbellek.set(c, sonuc);
    return sonuc;
  };
  const ust = (f, z) => { const a = f[3]; return [f[0] * a + z[0] * (1 - a), f[1] * a + z[1] * (1 - a), f[2] * a + z[2] * (1 - a), 1]; };
  const lum = (c) => { const k = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  const oran = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const tuvalRengi = () => {
    const cs = getComputedStyle(document.documentElement).colorScheme || 'normal';
    const koyu = /dark/.test(cs) && (!/light/.test(cs) || matchMedia('(prefers-color-scheme: dark)').matches);
    return koyu ? [18, 18, 18, 1] : [255, 255, 255, 1];
  };
  // Öğenin arkasındaki zemin: ata zincirindeki background-color katmanları kökten öğeye bileştirilir.
  // Zincirde background-image (degrade/görsel) varsa sonuç "bilinmiyor" (null) döner: ölçülemeyen yer uydurulmaz.
  const zemin = (el) => {
    const katman = [];
    for (let p = el; p && p.nodeType === 1; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;
      const c = renk(s.backgroundColor);
      if (c[3]) katman.push(c);
      if (c[3] === 1) break;
    }
    let z = tuvalRengi();
    for (let i = katman.length - 1; i >= 0; i--) z = ust(katman[i], z);
    return z;
  };
  const opaklik = (el) => { let o = 1; for (let p = el; p && p.nodeType === 1; p = p.parentElement) o *= parseFloat(getComputedStyle(p).opacity); return o; };
  const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  // Görünür metin taşıyan öğeler (doğrudan boş olmayan metin düğümü olan). svg, gizli diyalog, sr-only hariç.
  const metinOgeleri = () => {
    const set = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement;
      if (!el || set.has(el) || el.closest('svg, script, style, template, noscript, dialog:not([open]), [hidden]')) continue;
      if (!gorunur(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      set.add(el);
    }
    return Array.from(set);
  };

  window.__ck = {
    tanim,
    // #10 çizilen metin kontrastı (WCAG 1.4.3): 4.5:1, büyük metin (≥ 24 px ya da ≥ 18.66 px + ≥ 700) 3:1.
    // Devre dışı denetimler (1.4.3 istisnası) atlanır; ata opaklığı ön plan alfasına çarpılır.
    metinKontrast() {
      const ihlal = []; let sayi = 0, bilinmeyen = 0, enDusuk = 99;
      for (const el of metinOgeleri()) {
        if (el.closest(':disabled, [aria-disabled="true"], [inert]')) continue;
        const s = getComputedStyle(el);
        const z = zemin(el);
        if (!z) { bilinmeyen++; continue; }
        const f = renk(s.color).slice();
        f[3] *= opaklik(el);
        if (!f[3]) continue;
        sayi++;
        const boy = parseFloat(s.fontSize), agir = parseInt(s.fontWeight, 10) || 400;
        const buyuk = boy >= 24 || (boy >= 18.66 && agir >= 700);
        const esik = buyuk ? 3 : 4.5;
        const o = oran(ust(f, z), z);
        enDusuk = Math.min(enDusuk, o);
        if (o < esik - 0.005) ihlal.push({ oge: tanim(el), oran: Math.round(o * 100) / 100, esik, renk: hex(ust(f, z)), zemin: hex(z) });
      }
      return { sayi, bilinmeyen, enDusuk: sayi ? Math.round(enDusuk * 100) / 100 : null, ihlal: ihlal.slice(0, 20), ihlalToplam: ihlal.length };
    },
    // #18 tipografi: boy ∈ fs kümesi (px, 0.5 yuvarlama), ilk aile ∈ kit aileleri, ağırlık kuralı.
    tipografi(fsRem) {
      const kume = new Set(fsRem.map((r) => Math.round(r * remPx() * 2) / 2));
      const aileler = new Set(['inter', 'ui-monospace']); // Tur 3 #26: Inter Tight kaldırıldı
      const boyIhlal = [], aileIhlal = [], agirIhlal = [];
      for (const el of metinOgeleri()) {
        const s = getComputedStyle(el);
        const boy = Math.round(parseFloat(s.fontSize) * 2) / 2;
        if (!kume.has(boy)) boyIhlal.push({ oge: tanim(el), deger: boy + 'px' });
        const aile = s.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();
        if (!aileler.has(aile)) aileIhlal.push({ oge: tanim(el), deger: aile });
        const w = parseInt(s.fontWeight, 10) || 400;
        const izinli = w === 400 || w === 500 || w === 600;
        if (!izinli) agirIhlal.push({ oge: tanim(el), deger: w + ' ' + aile });
      }
      const kes = (a) => ({ ornek: a.slice(0, 8), toplam: a.length });
      return { kume: Array.from(kume).sort((a, b) => a - b), boy: kes(boyIhlal), aile: kes(aileIhlal), agirlik: kes(agirIhlal) };
    },
    // #15 çalışma zamanında görünür h1 sayısı
    h1: () => Array.from(document.querySelectorAll('h1')).filter((h) => gorunur(h)).map((h) => tanim(h)),
    // #8 metin kendi kutusundan / blok ebeveyninden taşıyor mu
    metinTasma() {
      const liste = [];
      for (const el of metinOgeleri()) {
        const s = getComputedStyle(el);
        if (s.display === 'inline') {
          let b = el.parentElement;
          while (b && b !== document.body && /^(inline|contents)$/.test(getComputedStyle(b).display)) b = b.parentElement;
          if (!b) continue;
          const bs = getComputedStyle(b);
          if (bs.overflowX !== 'visible') continue; // bilinçli kırpma (ellipsis / kaydırma)
          const r = el.getBoundingClientRect(), br = b.getBoundingClientRect();
          if (r.right > br.right + 1) liste.push({ oge: tanim(el), fark: Math.round(r.right - br.right), tur: 'satır içi → ' + tanim(b) });
        } else {
          if (s.overflowX !== 'visible' || !el.clientWidth) continue;
          if (el.scrollWidth > el.clientWidth + 1) liste.push({ oge: tanim(el), fark: el.scrollWidth - el.clientWidth, tur: 'kutu' });
        }
      }
      return { ornek: liste.slice(0, 15), toplam: liste.length };
    },
    // #9 aynı esnek satırdaki denetimler aynı boyda (fark ≤ 1 px)
    satirBoy() {
      const sec = '.ck-btn, .ck-girdi, .ck-seg, select, input:not([type=checkbox]):not([type=radio]):not([type=hidden])';
      const gruplar = new Map();
      for (const el of document.querySelectorAll(sec)) {
        if (!gorunur(el) || el.closest('dialog:not([open])')) continue;
        if (!el.matches('.ck-seg') && el.parentElement && el.parentElement.closest('.ck-seg')) continue; // segment içi düğmeler segmentin parçası
        const p = el.parentElement; if (!p) continue;
        const ps = getComputedStyle(p);
        if (!/flex/.test(ps.display) || !/^row/.test(ps.flexDirection)) continue;
        if (!gruplar.has(p)) gruplar.set(p, []);
        gruplar.get(p).push(el);
      }
      const ihlal = [];
      for (const [p, els] of gruplar) {
        const rs = els.map((el) => ({ el, r: el.getBoundingClientRect() }));
        const kullanildi = new Set();
        for (const a of rs) {
          if (kullanildi.has(a)) continue;
          const satir = rs.filter((b) => !kullanildi.has(b) && b.r.top < a.r.bottom - 1 && b.r.bottom > a.r.top + 1);
          satir.forEach((b) => kullanildi.add(b));
          if (satir.length < 2) continue;
          const hs = satir.map((b) => b.r.height);
          const fark = Math.max(...hs) - Math.min(...hs);
          if (fark > 1) ihlal.push({ kap: tanim(p), fark: Math.round(fark * 10) / 10, ogeler: satir.map((b) => tanim(b.el).split(' "')[0] + ' ' + Math.round(b.r.height)).join(', ') });
        }
      }
      return ihlal;
    },
    // #17 ≥ 860 px: .ck-izgara son satırında yarıdan az dolduran tek kart olmamalı
    izgara() {
      const ihlal = [];
      for (const g of document.querySelectorAll('.ck-izgara')) {
        if (!gorunur(g)) continue;
        const cs = Array.from(g.children).filter((c) => gorunur(c));
        if (cs.length < 2) continue;
        const satirlar = [];
        for (const c of cs) { const t = Math.round(c.getBoundingClientRect().top); const s = satirlar.find((x) => Math.abs(x.t - t) <= 2); if (s) s.n.push(c); else satirlar.push({ t, n: [c] }); }
        if (satirlar.length < 2) continue;
        const son = satirlar[satirlar.length - 1].n;
        const gw = g.getBoundingClientRect().width;
        if (son.length === 1 && son[0].getBoundingClientRect().width < gw * 0.5) ihlal.push({ oge: tanim(g), satir: satirlar.length, doluluk: Math.round(son[0].getBoundingClientRect().width / gw * 100) });
      }
      return ihlal;
    },
    // #9 süreler ⊆ --ck-t-* (dinlenme durumundaki hesaplanan değerler; ::before/::after dahil; sonsuz animasyon hariç)
    sureler() {
      const kok = getComputedStyle(document.documentElement);
      const ms = (v) => (/ms$/.test(v) ? parseFloat(v) : parseFloat(v) * 1000);
      const izinli = new Set([1, 2, 3, 4].map((i) => Math.round(ms(kok.getPropertyValue('--ck-t-' + i).trim()))));
      izinli.add(0);
      const ihlal = [];
      const bak = (el, sahte) => {
        const s = getComputedStyle(el, sahte);
        for (const d of s.transitionDuration.split(',')) { const v = Math.round(ms(d.trim())); if (!izinli.has(v)) ihlal.push({ oge: tanim(el) + (sahte || ''), tur: 'transition', ms: v }); }
        if (s.animationName && s.animationName !== 'none') {
          const adlar = s.animationName.split(','), sureler = s.animationDuration.split(','), tekrar = s.animationIterationCount.split(',');
          adlar.forEach((ad, i) => {
            if ((tekrar[i % tekrar.length] || '').trim() === 'infinite') return;
            const v = Math.round(ms((sureler[i % sureler.length] || '0s').trim()));
            if (!izinli.has(v)) ihlal.push({ oge: tanim(el) + (sahte || ''), tur: 'animation ' + ad.trim(), ms: v });
          });
        }
      };
      for (const el of document.querySelectorAll('*')) { bak(el); bak(el, '::before'); bak(el, '::after'); }
      return { izinli: Array.from(izinli).sort((a, b) => a - b), ornek: ihlal.slice(0, 15), toplam: ihlal.length };
    },
    // #9 APG gezici tabindex: tablist / radiogroup içinde tek tabindex=0 ve o seçili öğe
    gruplar() {
      const liste = [];
      for (const g of document.querySelectorAll('[role=tablist], [role=radiogroup]')) {
        if (!gorunur(g)) continue;
        const rol = g.getAttribute('role') === 'tablist' ? 'tab' : 'radio';
        const ogeler = Array.from(g.querySelectorAll('[role=' + rol + ']')).filter((x) => gorunur(x) && !x.matches(':disabled, [aria-disabled="true"]'));
        if (ogeler.length < 2) continue;
        const ozn = rol === 'tab' ? 'aria-selected' : 'aria-checked';
        const id = 'ck-grup-' + liste.length;
        g.setAttribute('data-ck-grup', id);
        ogeler.forEach((x, i) => x.setAttribute('data-ck-grup-oge', id + '-' + i));
        const sifir = ogeler.filter((x) => x.tabIndex === 0);
        const secili = ogeler.findIndex((x) => x.getAttribute(ozn) === 'true');
        liste.push({ id, oge: tanim(g), rol, n: ogeler.length, sifir: sifir.length, seciliSifir: secili >= 0 && ogeler[secili].tabIndex === 0, secili, ozn });
      }
      return liste;
    },
    grupDurum(id, ozn) {
      const ogeler = Array.from(document.querySelectorAll('[data-ck-grup-oge^="' + id + '-"]'));
      return { odak: ogeler.indexOf(document.activeElement), secili: ogeler.findIndex((x) => x.getAttribute(ozn) === 'true') };
    },
    // #9 çekmece: odak .ck-yan içinde mi; scrim noktası
    cekmeceOdak() { const a = document.activeElement; const yan = document.querySelector('.ck-yan'); return { icerde: !a || a === document.body || Boolean(yan && yan.contains(a)), odak: tanim(a) }; },
    scrimNokta() {
      const sc = document.querySelector('.ck-scrim'); if (!sc || !gorunur(sc)) return null;
      const x = innerWidth - 6, y = Math.round(innerHeight / 2);
      const ust = document.elementFromPoint(x, y);
      return { x, y, scrimde: Boolean(ust && ust.closest('.ck-scrim')), ust: tanim(ust) };
    },
    cekmeceAcik: () => document.documentElement.getAttribute('data-cekmece') === 'acik',
    tasma() {
      const g = document.documentElement.clientWidth;
      const belge = document.documentElement.scrollWidth - g;
      const ogeler = [];
      for (const el of document.body.querySelectorAll('*')) {
        if (!gorunur(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.right <= g + 1 && r.left >= -1) continue;
        if (kaydirmaKabi(el)) continue; // kaydırma kabı içinde taşma bilinçlidir (ör. tablo, sekme şeridi)
        if (ogeler.some((o) => o.el.contains(el))) continue;
        ogeler.push({ el, sag: Math.round(r.right - g), sol: Math.round(r.left) });
      }
      return { belge, ogeler: ogeler.slice(0, 15).map((o) => ({ oge: tanim(o.el), sag: o.sag, sol: o.sol })) };
    },
    hedef(esik, oneri) {
      const sec = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=radio], [role=tab], [role=checkbox], [role=switch], [role=button], [role=link], [role=menuitem], [role=option], [tabindex="0"]:not([role=tabpanel]):not([role=region]):not([role=dialog])';
      const kucuk = [], dokunmatik = [];
      let sayi = 0;
      for (const el of document.querySelectorAll(sec)) {
        if (!gorunur(el) || el.closest('dialog:not([open])')) continue;
        sayi++;
        let r = el.getBoundingClientRect();
        let w = r.width, h = r.height;
        if (el.labels && el.labels.length) for (const l of el.labels) { const lr = l.getBoundingClientRect(); w = Math.max(w, lr.width); h = Math.max(h, lr.height); }
        // Satır içi bağlantı istisnası (WCAG 2.5.8 "Inline"): metin akışındaki <a>.
        if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') {
          const ust = el.parentElement;
          const metin = Array.from(ust.childNodes).some((n) => n.nodeType === 3 && n.nodeValue.trim());
          if (metin) continue;
        }
        if (w < esik - 0.5 || h < esik - 0.5) kucuk.push({ oge: tanim(el), w: Math.round(w), h: Math.round(h) });
        else if (oneri && (w < oneri - 0.5 || h < oneri - 0.5)) dokunmatik.push({ oge: tanim(el), w: Math.round(w), h: Math.round(h) });
      }
      return { sayi, kucuk: kucuk.slice(0, 20), kucukToplam: kucuk.length, dokunmatik: dokunmatik.slice(0, 20), dokunmatikToplam: dokunmatik.length };
    },
    odakOlc() {
      const el = document.activeElement;
      if (!el || el === document.body) return { yok: true };
      const s = getComputedStyle(el);
      const ow = parseFloat(s.outlineWidth) || 0;
      const halkaOutline = s.outlineStyle !== 'none' && ow >= 2;
      const halkaGolge = /(?:^|,)\s*(?:rgba?\([^)]*\)|#\w+|\w+)?\s*0(?:px)?\s+0(?:px)?\s+0(?:px)?\s+([2-9]|\d{2,})(?:\.\d+)?px/.test(s.boxShadow) || /\b0px 0px 0px ([2-9]|\d{2,})px\b/.test(s.boxShadow);
      // #5 halka/zemin kontrastı (WCAG 1.4.11 / 2.4.13 ≥ 3:1): halka rengi, çizildiği yüzeye bileştirilir.
      // ofset ≥ 0 → halka öğenin dışında (ebeveyn zemini); negatif ofset ya da inset gölge → öğenin kendi zemini.
      let halkaRenk = null, icte = false;
      if (s.outlineStyle !== 'none' && ow > 0) { halkaRenk = s.outlineColor; icte = parseFloat(s.outlineOffset) < 0; }
      else if (halkaGolge) { const m = s.boxShadow.match(/(rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]{3,8})/i); if (m) halkaRenk = m[1]; icte = /inset/.test(s.boxShadow); }
      let halkaOran = null, halkaBilinmiyor = false;
      if (halkaRenk) {
        const z = zemin(icte ? el : (el.parentElement || el));
        const c = renk(halkaRenk);
        if (!z) halkaBilinmiyor = true;
        else halkaOran = c[3] ? Math.round(oran(ust(c, z), z) * 100) / 100 : 0;
      }
      // #16 kit sayfası: halka rengi --ck-focus, kalınlık --ck-focus-w, ofset ∈ {--ck-focus-off, 0, −w, --ck-s4 (sekme paneli)}
      let token = null;
      const odakTok = s.getPropertyValue('--ck-focus').trim();
      if (odakTok && s.outlineStyle !== 'none' && !matchMedia('(forced-colors: active)').matches) {
        const w = parseFloat(s.getPropertyValue('--ck-focus-w')) || 0;
        const off = parseFloat(s.getPropertyValue('--ck-focus-off')) || 0;
        const s4 = parseFloat(s.getPropertyValue('--ck-s4')) || 4;
        const sorun = [];
        if (hex(renk(s.outlineColor)) !== hex(renk(odakTok))) sorun.push('renk ' + hex(renk(s.outlineColor)) + ' ≠ --ck-focus ' + hex(renk(odakTok)));
        if (Math.abs(ow - w) > 0.1) sorun.push('kalınlık ' + ow + 'px ≠ --ck-focus-w ' + w + 'px');
        const of = parseFloat(s.outlineOffset) || 0;
        if (![off, 0, -w, s4].some((v) => Math.abs(v - of) < 0.1)) sorun.push('ofset ' + of + 'px ∉ {' + off + ', 0, ' + (-w) + ', ' + s4 + '}');
        token = sorun;
      }
      const r = el.getBoundingClientRect();
      let ortulu = false, ortuOge = '';
      if (r.width && r.height) {
        const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
        const ust = document.elementFromPoint(x, y);
        if (ust && ust !== el && !el.contains(ust) && !ust.contains(el)) {
          // label/ikon gibi tetikleyicinin kendi parçaları sayılmaz
          const lbl = ust.closest('label');
          if (!(lbl && el.labels && Array.from(el.labels).includes(lbl))) { ortulu = true; ortuOge = tanim(ust); }
        }
      }
      return {
        oge: tanim(el), ozellik: el.tagName + '|' + (el.id || '') + '|' + Array.from(el.classList).join('.'),
        halka: halkaOutline || halkaGolge, outline: s.outlineStyle + ' ' + s.outlineWidth, halkaOran, halkaBilinmiyor, token, golge: s.boxShadow === 'none' ? '' : s.boxShadow.slice(0, 60),
        gorunur: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
        ortulu, ortuOge
      };
    },
    tetikleyiciler() {
      const liste = [];
      for (const el of document.querySelectorAll('[aria-expanded], [data-ck-modal-ac]')) {
        if (!gorunur(el) || el.closest('dialog') || el.matches('[role=combobox]')) continue;
        const id = 'ck-denetim-' + liste.length;
        el.setAttribute('data-ck-denetim', id);
        liste.push({ id, oge: tanim(el) });
      }
      return liste;
    },
    acikDurum(id) {
      const el = document.querySelector('[data-ck-denetim="' + id + '"]');
      const dlg = document.querySelector('dialog[open]');
      const odak = document.activeElement;
      // Tetikleyici yeniden çizilip DOM'dan düştüyse çökme yerine "kayıp" döner (odak tetikleyiciye dönemez).
      if (!el) return { kayip: true, acik: Boolean(dlg), odakTetikte: false, odakIcerde: Boolean(dlg && dlg.contains(odak)), odak: tanim(odak) };
      return {
        acik: el.getAttribute('aria-expanded') === 'true' || Boolean(dlg),
        odakTetikte: odak === el,
        odakIcerde: Boolean(dlg ? dlg.contains(odak) : (el.getAttribute('aria-controls') && document.getElementById(el.getAttribute('aria-controls'))?.contains(odak))),
        odak: tanim(odak)
      };
    },
    // Tur 2 #10 kabuk: üst çubuk boyu, marka sütununun sağ kenarı = yan menünün sağ kenarı (.ck-ust__marka genişliği
    // --ck-side − s8 ve .ck-ust sol dolgusu s8 olduğu için genişlik değil KENAR karşılaştırılır), birincil eylem ve ilk
    // tablo satırı ilk ekranda, ilk ekranda tamamı görünen satır sayısı.
    kabuk() {
      const kutu = (sec) => { const e = document.querySelector(sec); return e && gorunur(e) ? e.getBoundingClientRect() : null; };
      const ru = kutu('.ck-ust'), rm = kutu('.ck-ust__marka'), ry = kutu('.ck-yan');
      const birincil = Array.from(document.querySelectorAll('[data-ck-birincil]')).find((e) => gorunur(e));
      const satirlar = Array.from(document.querySelectorAll('table tbody tr')).filter((tr) => gorunur(tr));
      const ilk = satirlar[0] ? satirlar[0].getBoundingClientRect() : null;
      const tam = satirlar.filter((tr) => { const q = tr.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight + 0.5; }).length;
      return {
        ustBoy: ru ? Math.round(ru.height * 10) / 10 : null,
        markaFark: rm && ry ? Math.round((rm.right - ry.right) * 10) / 10 : null,
        menu: document.documentElement.getAttribute('data-menu') === 'dar' ? 'dar' : 'genis',
        birincil: birincil ? { oge: tanim(birincil), alt: Math.round(birincil.getBoundingClientRect().bottom) } : null,
        birincilIsaretli: document.querySelectorAll('[data-ck-birincil]').length,
        // Tur 3 #6: görünür alanda (ilk ekran) aynı anda çizilen dolgulu birincil düğme sayısı (STANDART: ekranda bir tane)
        birincilDolgu: Array.from(document.querySelectorAll('.ck-btn--birincil')).filter((e) => {
          if (!gorunur(e) || e.closest('dialog:not([open])')) return false;
          const q = e.getBoundingClientRect();
          return q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth;
        }).map(tanim),
        ilkSatirAlt: ilk ? Math.round(ilk.bottom) : null, satir: satirlar.length, gorunenSatir: tam, yukseklik: innerHeight
      };
    },
    // Tur 3 #13: dar ekran (≤ 560 px, bilesenler.css kırılımı) ölçülebilir soruları. env(safe-area-inset-bottom)
    // başsız Chrome'da 0 çözülür; bu yüzden alt çubuğa uyan stil kuralının METNİNDE safe-area-inset-bottom aranır.
    dar() {
      const tablo = Array.from(document.querySelectorAll('table')).filter((t) => gorunur(t) && getComputedStyle(t).display === 'table')
        .map((t) => ({ oge: tanim(t), izinli: t.hasAttribute('data-ck-tablo-izin') }));
      const adaylar = Array.from(document.querySelectorAll('body *')).filter((e) => {
        if (!gorunur(e) || e.closest('dialog, .ck-toast-bolge, [role="status"], [role="alert"]')) return false;
        const cs = getComputedStyle(e);
        if (cs.position !== 'fixed') return false;
        const q = e.getBoundingClientRect();
        return q.bottom >= innerHeight - 1 && q.width >= innerWidth * 0.9 && e.querySelectorAll('a[href], button').length >= 2;
      });
      const kurallar = [];
      const gez = (liste) => { for (const r of liste) { if (r.cssRules && r.cssRules.length && !r.selectorText) gez(r.cssRules); if (r.selectorText) kurallar.push(r); } };
      for (const s of document.styleSheets) { try { gez(s.cssRules); } catch { /* başka kökenli sayfa: okunamaz */ } }
      const altBar = adaylar.slice(0, 1).map((e) => {
        const q = e.getBoundingClientRect();
        const ogeler = Array.from(e.querySelectorAll('a[href], button')).filter(gorunur).map((x) => x.getBoundingClientRect().height);
        const guvenli = kurallar.some((r) => { try { return e.matches(r.selectorText) && /safe-area-inset-bottom/.test(r.style.getPropertyValue('padding-bottom') + r.style.getPropertyValue('padding') + r.style.getPropertyValue('padding-block-end') + r.cssText); } catch { return false; } });
        return { oge: tanim(e), boy: Math.round(q.height), ogeMin: ogeler.length ? Math.round(Math.min(...ogeler)) : 0, guvenli };
      })[0] || null;
      return { tablo, altBar };
    },
    // Tur 3 #14: WCAG 1.4.12 metin aralığı; kırpılan/taşan metin sayısı (eşik 0). Biçim: satır 1,5, harf .12em,
    // sözcük .16em, paragraf sonrası 2em (https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html).
    metinAraligi() {
      const s = document.createElement('style');
      s.textContent = '*{line-height:1.5 !important;letter-spacing:.12em !important;word-spacing:.16em !important}p{margin-bottom:2em !important}';
      document.head.appendChild(s);
      return true;
    },
    kirpilan() {
      const sonuc = [];
      for (const el of metinOgeleri()) {
        const cs = getComputedStyle(el);
        // Görsel olarak gizli (ekran okuyucu) metin kırpma sayılmaz: 1 px kutu ya da clip/clip-path ile saklanan öğe (.ck-gizli)
        const q = el.getBoundingClientRect();
        if (q.width <= 1 || q.height <= 1 || (cs.clip && cs.clip !== 'auto') || /inset\(50%\)/.test(cs.clipPath)) continue;
        const ox = el.scrollWidth - el.clientWidth, oy = el.scrollHeight - el.clientHeight;
        const kesik = (cs.overflowX === 'hidden' || cs.overflowX === 'clip' || cs.textOverflow === 'ellipsis') && ox > 1;
        const dikey = (cs.overflowY === 'hidden' || cs.overflowY === 'clip') && oy > 1;
        if (kesik || dikey) sonuc.push(tanim(el) + (kesik ? ' +' + ox + 'px yatay' : '') + (dikey ? ' +' + oy + 'px dikey' : ''));
      }
      return sonuc;
    },
    // Tur 2 #8 hiyerarşi: ≥ 32 px görünür metin en çok 1 öğe (yalnız ana KPI)
    hiyerarsi: () => metinOgeleri().filter((el) => parseFloat(getComputedStyle(el).fontSize) >= 31.5).map((el) => tanim(el) + ' ' + getComputedStyle(el).fontSize),
    // Tur 2 #27 font-feature-settings: body ve KPI değeri --ck-ff'yi hesaplanmış değerde taşımalı
    ff() {
      const norm = (v) => {
        if (!v || v.trim() === 'normal') return '';
        const m = Array.from(v.matchAll(/["']([A-Za-z0-9]{4})["']\s*(\d+|on|off)?/g)).map((x) => x[1] + '=' + (x[2] === undefined || x[2] === 'on' ? '1' : x[2] === 'off' ? '0' : x[2]));
        return m.filter((x) => !x.endsWith('=0')).sort().join(',');
      };
      const bekl = norm(getComputedStyle(document.documentElement).getPropertyValue('--ck-ff'));
      const sorun = [];
      const govde = norm(getComputedStyle(document.body).fontFeatureSettings);
      if (govde !== bekl) sorun.push('body ' + (govde || 'normal') + ' ≠ --ck-ff ' + (bekl || 'normal'));
      for (const el of Array.from(document.querySelectorAll('.ck-kpi__deger')).filter((e) => gorunur(e)).slice(0, 4)) {
        const d = norm(getComputedStyle(el).fontFeatureSettings);
        if (d !== bekl) sorun.push(tanim(el) + ' ' + (d || 'normal') + ' ≠ --ck-ff');
      }
      return { bekl: bekl || 'normal', sorun };
    },
    // Tur 2 #2 sayı biçimi: sayısal hücre ve KPI değeri tabular-nums; görünür metinde ISO tarih (2026-12-06) ve
    // binlik ayırıcısız ondalık (1234.5) olmamalı (tr-TR: 6 Ara 2026, 1.234,5). code/pre/kbd/girdi değerleri hariç.
    sayiBicim() {
      const sayisal = /^[-−+]?\s*[₺$€%]?\s*[\d.,\s]*\d[\d.,\s]*(%|₺|\$|€|TL|gün|ay|adet|puan)?$/;
      const tabularsiz = [];
      for (const el of document.querySelectorAll('td, th, .ck-kpi__deger, [data-ck-sayi]')) {
        if (!gorunur(el)) continue;
        const t = (el.textContent || '').trim();
        if (!t || !sayisal.test(t)) continue;
        if (!/tabular-nums/.test(getComputedStyle(el).fontVariantNumeric)) tabularsiz.push(tanim(el));
      }
      const ham = [];
      for (const el of metinOgeleri()) {
        if (el.closest('code, pre, kbd, samp, [data-ck-ham]')) continue;
        const t = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(' ');
        const m = t.match(/\b\d{4}-\d{2}-\d{2}\b/) || t.match(/(^|[^\d.,])(\d{4,}\.\d+)\b/);
        if (m) ham.push({ oge: tanim(el), deger: (m[2] || m[0]).trim() });
      }
      return { tabularsiz: tabularsiz.slice(0, 8), tabularsizToplam: tabularsiz.length, ham: ham.slice(0, 8), hamToplam: ham.length };
    },
    // Tur 2 #2 satır uzunluğu: birden çok satıra kırılan paragrafta içerik genişliği / 1ch ≤ 80
    // (1ch = öğenin kendi yazı yüzünde "0" genişliği, tuvalde ölçülür; DOM'a dokunulmaz)
    satirUzunlugu() {
      const uzun = [];
      for (const el of document.querySelectorAll('p, li, dd, blockquote, .ck-sayfa-bas__alt')) {
        if (!gorunur(el) || el.closest('nav, table, .ck-ust, .ck-yan')) continue;
        const s = getComputedStyle(el);
        const lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.4;
        const r = el.getBoundingClientRect();
        if (r.height < lh * 1.8) continue; // tek satır: okuma uzunluğu sorunu yok
        cx.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
        const ch = cx.measureText('0').width || parseFloat(s.fontSize) * 0.55;
        const ic = r.width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
        const n = Math.round(ic / ch);
        if (n > 80) uzun.push({ oge: tanim(el), ch: n });
      }
      return uzun.slice(0, 8);
    },
    // Tur 2 #6 dokunmatikte tablo satırı (table-cell kipindeki td) ≥ 44 px; kart kipindeki tablolar sayılmaz
    tdBoy(esik) {
      const kisa = [];
      for (const tr of document.querySelectorAll('table tbody tr')) {
        if (!gorunur(tr)) continue;
        const td = tr.querySelector('td');
        if (!td || getComputedStyle(td).display !== 'table-cell') continue;
        const h = tr.getBoundingClientRect().height;
        if (h < esik - 0.5) kisa.push({ oge: tanim(tr), h: Math.round(h * 10) / 10 });
      }
      return kisa;
    },
    // Tur 2 #3 platform fontu: ğıİş içeren görünür metin öğelerini işaretle (CDP CSS.getPlatformFontsForNode okur)
    trIsaretle() {
      const liste = [];
      for (const el of metinOgeleri()) {
        if (liste.length >= 12) break;
        const t = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('');
        if (!/[ğıİşĞŞ]/.test(t)) continue;
        const aile = getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
        if (/mono/i.test(aile)) continue;
        el.setAttribute('data-ck-trf', String(liste.length));
        liste.push({ oge: tanim(el), aile });
      }
      return liste;
    },
    // Tur 2 #3 ham hata metni: kullanıcıya görünen metinde tarayıcı/JS hata izi
    hamHata(isaret) {
      const t = document.body.innerText || '';
      const desen = /TypeError|Failed to fetch|NetworkError|\bstack\b|at \w+ \(/;
      const m = t.match(desen);
      return { ham: m ? t.slice(Math.max(0, m.index - 30), m.index + 50).replace(/\s+/g, ' ') : '', isaret: isaret ? t.includes(isaret) : false };
    },
    parlaklik: () => { const b = getComputedStyle(document.body).backgroundColor; return Math.round(lum(renk(renk(b)[3] > 0 ? b : getComputedStyle(document.documentElement).backgroundColor)) * 1000) / 1000; },
    cls: () => Math.round((window.__ckCls || 0) * 10000) / 10000,
    // Tuval zemini: body saydamsa html zemini tuvale yayılır (CSS Backgrounds 3 §2.11.2)
    temaRenk: () => { const b = getComputedStyle(document.body).backgroundColor; return renk(b)[3] > 0 ? b : getComputedStyle(document.documentElement).backgroundColor; }
  };
  return true;
})()`;

const CLS_GOZCU = `window.__ckCls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ckCls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}`;

/* ---------------- Ana akış ---------------- */
const rapor = { sayfa: URL_, tarih: new Date().toISOString(), chrome: '', kosular: [], konsol: [], ozet: {} };
let oturum;

async function degerlendir(ifade) {
  const r = await cdp('Runtime.evaluate', { expression: ifade, returnByValue: true, awaitPromise: true }, oturum);
  if (r.exceptionDetails) throw new Error('Sayfa betiği hatası: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
}
// 1.3: sayfa aç + yüklenmeyi bekle. Page.navigate loaderId döndürmezse gezinme aynı belge içindedir (yalnız # değişti;
// loadEventFired hiç gelmez): o zaman sayfa yenilenir. Ardından --hazir seçicisi görünene dek beklenir.
const hazirUyari = [];
async function hazirBekle(baglam) {
  if (!HAZIR) return true;
  const ifade = `(() => { const l = [...document.querySelectorAll(${JSON.stringify(HAZIR)})]; return l.some((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); })()`;
  const son = Date.now() + HAZIR_MS;
  while (Date.now() < son) { if (await degerlendir(ifade).catch(() => false)) return true; await bekle(100); }
  hazirUyari.push(`hazır işareti "${HAZIR}" ${HAZIR_MS} ms içinde görünmedi (${baglam}): ölçüm uygulama çizilmeden yapıldı`);
  return false;
}
async function sayfaAc(url, baglam, ms = 15000) {
  const yuk = olayBekle('Page.loadEventFired', ms);
  const r = await cdp('Page.navigate', { url }, oturum);
  if (r && r.errorText) { yuk.catch(() => {}); throw new Error(`sayfa açılamadı (${url}): ${r.errorText}`); }
  if (r && !r.loaderId) {
    yuk.catch(() => {});
    const y2 = olayBekle('Page.loadEventFired', ms);
    await cdp('Page.reload', { ignoreCache: false }, oturum);
    await y2;
  } else await yuk;
  await hazirBekle(baglam);
}
async function tus(key) {
  const k = { Tab: [9, 'Tab', ''], Enter: [13, 'Enter', '\r'], Escape: [27, 'Escape', ''], ArrowRight: [39, 'ArrowRight', ''], ArrowLeft: [37, 'ArrowLeft', ''] }[key];
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code: k[1], windowsVirtualKeyCode: k[0], nativeVirtualKeyCode: k[0], ...(k[2] ? { text: k[2] } : {}) }, oturum);
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code: k[1], windowsVirtualKeyCode: k[0], nativeVirtualKeyCode: k[0] }, oturum);
}

// Çekmeceyi kitin kendi API'siyle kapat (inert geri alınsın); kit yoksa yalnız özniteliği kaldır.
const CEKMECE_KAPAT = `(window.ck && window.ck.cekmece ? window.ck.cekmece.kapat(false) : document.documentElement.removeAttribute('data-cekmece'))`;
async function tikla(x, y) {
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }, oturum);
}

// Tur 2 #3 platform fontu: ğıİş içeren metin hangi yüzle ÇİZİLDİ (CSS.getPlatformFontsForNode). Inter yüklenmemiş,
// unicode-range Türkçe harfleri kapsamıyor ya da font-family yanlışsa sistem yedeği görünür → HATA.
async function platformFont() {
  const sonuc = { oge: [], hata: [] };
  try {
    const liste = await degerlendir('__ck.trIsaretle()');
    if (!liste.length) return sonuc;
    await cdp('DOM.enable', {}, oturum);
    await cdp('CSS.enable', {}, oturum);
    const { root } = await cdp('DOM.getDocument', { depth: 0 }, oturum);
    const { nodeIds } = await cdp('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-ck-trf]' }, oturum);
    for (const id of nodeIds) {
      const a = await cdp('DOM.getAttributes', { nodeId: id }, oturum);
      const sira = Number(a.attributes[a.attributes.indexOf('data-ck-trf') + 1]);
      const bilgi = liste[sira] || { oge: '?', aile: '' };
      const { fonts } = await cdp('CSS.getPlatformFontsForNode', { nodeId: id }, oturum);
      const cizilen = (fonts || []).map((f) => f.familyName + ' ×' + f.glyphCount);
      sonuc.oge.push({ oge: bilgi.oge, aile: bilgi.aile, cizilen: cizilen.join(', ') });
      const bekl = bilgi.aile.toLowerCase();
      // Ad eşlemesi: çizilen ad beklenenle başlamalı (Tur 3 #26: kitte Inter Tight yok; "Inter Tight" çizilirse yabancı yüzdür)
      const uyar = (ad) => { const x = ad.toLowerCase(); return x.startsWith(bekl) && !x.startsWith(bekl + ' tight'); };
      const yabanci = (fonts || []).filter((f) => !uyar(f.familyName) && f.glyphCount > 0);
      if (bekl && yabanci.length) sonuc.hata.push(`${bilgi.oge}: font-family "${bilgi.aile}" ama ${yabanci.map((f) => f.familyName).join(', ')} ile çizildi`);
    }
  } catch (e) {
    sonuc.hata.push('platform fontu okunamadı: ' + String(e.message || e).slice(0, 120));
  } finally {
    await degerlendir(`document.querySelectorAll('[data-ck-trf]').forEach((e) => e.removeAttribute('data-ck-trf')); true`).catch(() => {});
    await cdp('CSS.disable', {}, oturum).catch(() => {});
    await cdp('DOM.disable', {}, oturum).catch(() => {});
  }
  return sonuc;
}

async function kosu(genislik, tema, yalnizSure = false) {
  const dokunmatik = genislik < 600;
  await cdp('Emulation.setDeviceMetricsOverride', { width: genislik, height: YUKSEKLIK(genislik), deviceScaleFactor: 1, mobile: dokunmatik }, oturum);
  await cdp('Emulation.setTouchEmulationEnabled', dokunmatik ? { enabled: true, maxTouchPoints: 5 } : { enabled: false }, oturum);
  await cdp('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-color-scheme', value: tema === 'koyu' ? 'dark' : 'light' },
    { name: 'prefers-reduced-motion', value: HAREKET || yalnizSure ? 'no-preference' : 'reduce' }
  ] }, oturum);
  const konsolBas = rapor.konsol.length;
  await sayfaAc(URL_, `${genislik} px / ${tema}`);
  await bekle(700); // geç yüklenen font/görsel kaymaları da sayılsın
  await degerlendir(SAYFA_YARDIMCI);
  if (yalnizSure) {
    // #9 süre denetimi hareket açıkken yapılır (reduce altında tüm --ck-t-* = 1ms olur, ölçüm anlamsızlaşır)
    rapor.sure = { genislik, tema, ...(await degerlendir('__ck.sureler()')) };
    await degerlendir('localStorage.clear(); sessionStorage.clear(); true');
    return;
  }
  const k = { genislik, tema, dokunmatik, isaretci: await degerlendir(`matchMedia('(pointer: coarse)').matches ? 'kaba' : 'ince'`), arkaPlan: await degerlendir('__ck.temaRenk()') };
  k.cls = await degerlendir('__ck.cls()');
  k.tasma = await degerlendir('__ck.tasma()');
  k.hedef = await degerlendir(`__ck.hedef(24, ${dokunmatik && k.isaretci === 'kaba' ? 44 : 0})`);
  k.metinTasma = await degerlendir('__ck.metinTasma()');
  k.kontrast = await degerlendir('__ck.metinKontrast()');
  k.tipo = await degerlendir(`__ck.tipografi(${JSON.stringify(FS_REM)})`);
  k.h1 = await degerlendir('__ck.h1()');
  k.satir = await degerlendir('__ck.satirBoy()');
  k.izgara = genislik >= 860 ? await degerlendir('__ck.izgara()') : [];
  // Tur 2 #10 kabuk (+ #8 hiyerarşi, #27 ff, #2 sayı biçimi / satır uzunluğu, #6 dokunmatik satır)
  await degerlendir('scrollTo(0, 0); true');
  k.kabuk = await degerlendir('__ck.kabuk()');
  if (genislik >= 860 && await degerlendir(`Boolean(document.querySelector('[data-ck-daralt]'))`)) {
    // Menü öteki kipe alınır, marka/yan kenarı ölçülür, eski kipe dönülür (geçiş süresi reduce altında 1 ms; 350 ms pay)
    await degerlendir(`(document.querySelector('[data-ck-daralt]').click(), true)`); await bekle(350);
    k.kabukDar = await degerlendir('__ck.kabuk()');
    await degerlendir(`(document.querySelector('[data-ck-daralt]').click(), true)`); await bekle(350);
  }
  k.hiyerarsi = await degerlendir('__ck.hiyerarsi()');
  k.ff = await degerlendir('__ck.ff()');
  k.sayi = await degerlendir('__ck.sayiBicim()');
  k.satirUzun = await degerlendir('__ck.satirUzunlugu()');
  k.tdKisa = dokunmatik ? await degerlendir('__ck.tdBoy(44)') : [];
  if (genislik <= 560) k.dar = await degerlendir('__ck.dar()');
  if (!rapor.platformFont) rapor.platformFont = await platformFont();
  if (EKRAN && CIKTI) {
    const s = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, oturum);
    const kl = join(resolve(CIKTI), 'ekran'); mkdirSync(kl, { recursive: true });
    writeFileSync(join(kl, `${genislik}-${tema}.png`), Buffer.from(s.data, 'base64'));
  }

  // Odak gezintisi: belge başından Tab'la; ilk odak atlama bağlantısı olmalı.
  await degerlendir('document.activeElement && document.activeElement.blur(); scrollTo(0, 0); true');
  const odaklar = [], gorulen = new Set();
  for (let i = 0; i < 200; i++) {
    await tus('Tab');
    const o = await degerlendir('__ck.odakOlc()');
    if (o.yok) break;
    const anahtar = o.ozellik + '|' + o.oge;
    if (gorulen.has(anahtar)) break; // tur tamamlandı
    gorulen.add(anahtar);
    odaklar.push(o);
  }
  k.odak = {
    sayi: odaklar.length,
    ilk: odaklar[0]?.oge || '(yok)',
    halkasiz: odaklar.filter((o) => !o.halka).map((o) => ({ oge: o.oge, outline: o.outline })),
    gorunmez: odaklar.filter((o) => !o.gorunur).map((o) => o.oge),
    ortulu: odaklar.filter((o) => o.ortulu).map((o) => ({ oge: o.oge, ortu: o.ortuOge })),
    halkaDusuk: odaklar.filter((o) => o.halkaOran !== null && o.halkaOran < 3).map((o) => ({ oge: o.oge, oran: o.halkaOran })),
    halkaBilinmiyor: odaklar.filter((o) => o.halkaBilinmiyor).map((o) => o.oge),
    halkaMin: odaklar.reduce((m, o) => (o.halkaOran === null ? m : Math.min(m, o.halkaOran)), 99),
    tokenSorun: odaklar.filter((o) => o.token && o.token.length).map((o) => ({ oge: o.oge, sorun: o.token.join('; ') }))
  };
  if (k.odak.halkaMin === 99) k.odak.halkaMin = null;

  // Klavye sözleşmesi: Enter aç → Esc kapat → odak tetikleyicide.
  const tetikler = await degerlendir('__ck.tetikleyiciler()');
  k.klavye = [];
  for (const t of tetikler) {
    await degerlendir(`(document.querySelector('[data-ck-denetim="${t.id}"]')?.focus(), true)`);
    await tus('Enter');
    await bekle(60);
    const acik = await degerlendir(`__ck.acikDurum('${t.id}')`);
    // #9 odak tuzağı: modal diyalog ya da çekmece açıkken 20 Tab odağı içeride tutar (body: tarayıcı kromu durağı)
    const cekmeceMi = await degerlendir(`Boolean(document.querySelector('[data-ck-denetim="${t.id}"]')?.hasAttribute('data-ck-cekmece'))`);
    const modalMi = await degerlendir(`Boolean(document.querySelector('dialog[open]'))`);
    // Tur 3 #13: dar ekranda açık diyalog tam genişlik (alt sayfa) olmalı; ±1 px
    if (modalMi && genislik <= 560) {
      const d = await degerlendir(`(() => { const g = document.querySelector('dialog[open]'); const q = g.getBoundingClientRect(); return { oge: __ck.tanim(g), w: Math.round(q.width), vw: document.documentElement.clientWidth }; })()`);
      if (Math.abs(d.w - d.vw) > 1) (k.diyalogDar ||= []).push(d);
    }
    let kacis = '';
    if (acik.acik && (cekmeceMi || modalMi)) {
      for (let i = 0; i < 20 && !kacis; i++) {
        await tus('Tab');
        const d = cekmeceMi ? await degerlendir('__ck.cekmeceOdak()')
          : await degerlendir(`(() => { const a = document.activeElement, g = document.querySelector('dialog[open]'); return { icerde: !a || a === document.body || Boolean(g && g.contains(a)), odak: __ck.tanim(a) }; })()`);
        if (!d.icerde) kacis = d.odak;
      }
    }
    // Tur 2 #14: modal içinde ipucu varsa ilk Esc YALNIZ ipucunu gizler, modal açık kalır (WCAG 1.4.13).
    let ipucuSorun = '';
    if (acik.acik && modalMi) {
      const ip = await degerlendir(`(() => { const g = document.querySelector('dialog[open]'); const k = g && g.querySelector('.ck-ipucu-kap'); const b = k && k.querySelector('button, a, [tabindex]'); if (!b) return false; b.focus(); return true; })()`);
      if (ip) {
        await tus('Escape');
        await bekle(60);
        const s = await degerlendir(`(() => { const g = document.querySelector('dialog[open]'); const k = g && g.querySelector('.ck-ipucu-kap'); const t = k && k.querySelector('.ck-ipucu'); return { modalAcik: Boolean(g), gizli: Boolean(k && k.hasAttribute('data-gizle')), gorunur: Boolean(t && (() => { const c = getComputedStyle(t); return c.display !== 'none' && c.visibility !== 'hidden' && parseFloat(c.opacity) > 0; })()) }; })()`);
        if (!s.modalAcik) ipucuSorun = 'modal içi ipucunda ilk Esc modalı da kapattı';
        else if (!s.gizli || s.gorunur) ipucuSorun = 'modal içi ipucu ilk Esc ile gizlenmedi';
        if (!s.modalAcik) await degerlendir(`(document.querySelector('[data-ck-denetim="${t.id}"]')?.focus(), true)`);
      }
    }
    await tus('Escape');
    await bekle(60);
    const kapali = await degerlendir(`__ck.acikDurum('${t.id}')`);
    const sorun = [];
    if (acik.kayip || kapali.kayip) sorun.push('tetikleyici Enter/Esc sonrası yeniden çizildi (DOM\'dan düştü); odak korunamaz');
    if (!acik.acik) sorun.push('Enter ile açılmadı');
    if (kapali.acik) sorun.push('Esc ile kapanmadı');
    if (!kapali.odakTetikte) sorun.push('odak tetikleyiciye dönmedi (' + kapali.odak + ')');
    if (kacis) sorun.push('odak tuzaktan kaçtı (20 Tab içinde): ' + kacis);
    if (ipucuSorun) sorun.push(ipucuSorun);
    // #9 çekmece: scrim tıklaması kapatır
    if (cekmeceMi && !kapali.acik) {
      await degerlendir(`(document.querySelector('[data-ck-denetim="${t.id}"]')?.focus(), true)`);
      await tus('Enter');
      await bekle(60);
      const n = await degerlendir('__ck.scrimNokta()');
      if (!n) sorun.push('çekmece açıkken scrim görünmüyor');
      else if (!n.scrimde) sorun.push('scrim noktası örtülü: ' + n.ust);
      else {
        await tikla(n.x, n.y);
        await bekle(60);
        if (await degerlendir('__ck.cekmeceAcik()')) sorun.push('scrim tıklaması çekmeceyi kapatmadı');
      }
      await degerlendir(`${CEKMECE_KAPAT}; true`);
    }
    k.klavye.push({ oge: t.oge, gecti: sorun.length === 0, sorun, acikkenOdak: acik.odak });
    // Bir sonraki tetikleyiciden önce açık kalan her şeyi kapat (Esc başarısızsa).
    if (kapali.acik) await degerlendir(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); ${CEKMECE_KAPAT}; true`);
  }

  // #9 APG gezici tabindex: tek tabindex=0 (seçili), ArrowRight odak + seçimi taşır, ArrowLeft geri alır
  k.grup = [];
  for (const g of await degerlendir('__ck.gruplar()')) {
    const sorun = [];
    if (g.sifir !== 1) sorun.push(`tabindex=0 olan ${g.sifir} öğe (beklenen 1)`);
    else if (!g.seciliSifir) sorun.push('tabindex=0 seçili öğede değil');
    const bas = g.secili >= 0 ? g.secili : 0;
    await degerlendir(`(document.querySelector('[data-ck-grup-oge="${g.id}-${bas}"]').focus(), true)`);
    await tus('ArrowRight'); await bekle(40);
    const sag = await degerlendir(`__ck.grupDurum('${g.id}', '${g.ozn}')`);
    const bek = (bas + 1) % g.n;
    if (sag.odak !== bek) sorun.push(`ArrowRight odağı ${bek}. öğeye taşımadı (odak ${sag.odak})`);
    if (sag.secili !== bek) sorun.push(`ArrowRight seçimi taşımadı (seçili ${sag.secili})`);
    await tus('ArrowLeft'); await bekle(40);
    const sol = await degerlendir(`__ck.grupDurum('${g.id}', '${g.ozn}')`);
    if (sol.odak !== bas || (g.secili >= 0 && sol.secili !== bas)) sorun.push('ArrowLeft ilk duruma dönmedi');
    k.grup.push({ oge: g.oge, rol: g.rol, gecti: !sorun.length, sorun });
  }
  await degerlendir('localStorage.clear(); sessionStorage.clear(); true'); // koşular birbirini etkilemesin (tema/marka/menü tercihi)
  k.konsol = rapor.konsol.slice(konsolBas);
  rapor.kosular.push(k);
}

function degerlendirKosu(k) {
  const hata = [], uyari = [];
  if (k.tasma.belge > 0) hata.push(`belge ${k.tasma.belge} px yatay taşıyor`);
  for (const o of k.tasma.ogeler) hata.push(`taşan öğe ${o.oge} (sağ +${o.sag}, sol ${o.sol})`);
  for (const h of k.hedef.kucuk) hata.push(`hedef < 24 px: ${h.oge} ${h.w}×${h.h}`);
  if (k.hedef.dokunmatikToplam) (KATI ? hata : uyari).push(`kaba işaretçide < 44 px hedef: ${k.hedef.dokunmatikToplam} adet (ör. ${k.hedef.dokunmatik.slice(0, 3).map((h) => `${h.oge} ${h.w}×${h.h}`).join('; ')})`);
  for (const t of k.metinTasma.ornek) hata.push(`metin taşıyor (${t.tur}): ${t.oge} +${t.fark} px`);
  if (k.metinTasma.toplam > k.metinTasma.ornek.length) hata.push(`… metin taşması toplam ${k.metinTasma.toplam}`);
  for (const c of k.kontrast.ihlal) hata.push(`metin kontrastı ${c.oran}:1 < ${c.esik}:1: ${c.oge} (${c.renk} / ${c.zemin})`);
  if (k.kontrast.ihlalToplam > k.kontrast.ihlal.length) hata.push(`… metin kontrastı ihlali toplam ${k.kontrast.ihlalToplam}`);
  if (k.kontrast.bilinmeyen) uyari.push(`zemini degrade/görsel olduğu için ölçülemeyen metin: ${k.kontrast.bilinmeyen} öğe (elle bakılmalı)`);
  for (const [ad, ad2] of [['boy', 'yazı boyu --ck-fs-* dışında'], ['aile', 'yazı ailesi kit dışı'], ['agirlik', 'yazı ağırlığı kural dışı']]) {
    if (k.tipo[ad].toplam) hata.push(`${ad2}: ${k.tipo[ad].toplam} öğe (ör. ${k.tipo[ad].ornek.slice(0, 4).map((x) => `${x.oge} = ${x.deger}`).join('; ')})`);
  }
  if (k.h1.length !== 1) hata.push(`görünür h1 sayısı ${k.h1.length} (beklenen 1)${k.h1.length ? ': ' + k.h1.join('; ') : ''}`);
  for (const s of k.satir) hata.push(`aynı satırda boy farkı ${s.fark} px: ${s.kap} → ${s.ogeler}`);
  for (const g of k.izgara) hata.push(`ızgara son satırında tek kart %${g.doluluk} genişlikte: ${g.oge}`);
  for (const o of k.odak.halkaDusuk) hata.push(`odak halkası kontrastı ${o.oran}:1 < 3:1: ${o.oge}`);
  if (k.odak.halkaBilinmiyor.length) uyari.push(`halka zemini degrade/görsel, ölçülemedi: ${k.odak.halkaBilinmiyor.slice(0, 3).join('; ')}`);
  for (const o of k.odak.tokenSorun) hata.push(`odak halkası token dışı: ${o.oge} — ${o.sorun}`);
  for (const g of k.grup) if (!g.gecti) hata.push(`gezici tabindex (${g.rol}): ${g.oge} — ${g.sorun.join(', ')}`);
  for (const o of k.odak.halkasiz) hata.push(`odak halkası yok/ince: ${o.oge} (${o.outline})`);
  for (const o of k.odak.gorunmez) hata.push(`odaklanan öğe görünmüyor: ${o}`);
  for (const o of k.odak.ortulu) hata.push(`odaklanan öğe örtülü: ${o.oge} ← ${o.ortu}`);
  if (!/atla|skip/i.test(k.odak.ilk)) uyari.push(`ilk Tab durağı atlama bağlantısı değil: ${k.odak.ilk}`);
  for (const t of k.klavye) if (!t.gecti) hata.push(`klavye: ${t.oge} — ${t.sorun.join(', ')}`);
  for (const c of k.konsol) hata.push(`konsol: ${c}`);
  if (k.cls > 0.1) hata.push(`CLS ${k.cls} > 0,1`);
  else if (k.cls >= 0.02) uyari.push(`CLS ${k.cls} ≥ 0,02 (kit hedefi)`);
  // Tur 2 #10 kabuk
  const kb = k.kabuk;
  if (kb) {
    if (kb.ustBoy === null) uyari.push('kabuk: görünür .ck-ust yok (kit kabuğu kullanılmıyor mu?)');
    else if (Math.abs(kb.ustBoy - 48) > 0.5) hata.push(`kabuk: .ck-ust yüksekliği ${kb.ustBoy} px (beklenen 48 = --ck-bar)`);
    for (const x of [kb, k.kabukDar].filter(Boolean)) {
      if (x.markaFark !== null && Math.abs(x.markaFark) > 1) hata.push(`kabuk: .ck-ust__marka sağ kenarı .ck-yan sağ kenarından ${x.markaFark} px kayık (menü ${x.menu})`);
    }
    if (k.genislik >= 860 && kb.satir) {
      if (!kb.birincilIsaretli) (UYGULAMA || KATI ? hata : uyari).push('kabuk: [data-ck-birincil] işaretli birincil eylem yok — E1 ölçülemedi');
      else if (!kb.birincil) hata.push('kabuk: [data-ck-birincil] görünür değil');
      else if (kb.birincil.alt > kb.yukseklik) hata.push(`kabuk: birincil eylem ilk ekranın altında (${kb.birincil.oge} alt ${kb.birincil.alt} > ${kb.yukseklik})`);
      if (kb.ilkSatirAlt !== null && kb.ilkSatirAlt > kb.yukseklik) hata.push(`kabuk: ilk tablo satırı ilk ekranın altında (alt ${kb.ilkSatirAlt} > ${kb.yukseklik})`);
      // ≥ 10 satır sayfa başlığı içeriğine (KPI şeridi, filtre) bağlı; yalnız --kati altında HATA (Tur 2 #10 kısmen)
      if (kb.satir >= 10 && kb.gorunenSatir < 10) (KATI ? hata : uyari).push(`kabuk: ilk ekranda ${kb.gorunenSatir} tablo satırı tam görünüyor (hedef ≥ 10)`);
    }
    // YARGIC engelleyici #11: dar ekranda birincil eylem gizlenmiş olamaz (kaydırarak erişilebilir olması yeter)
    if (k.genislik < 600 && kb.birincilIsaretli && !kb.birincil) hata.push(`kabuk: ${k.genislik} px'te [data-ck-birincil] görünmüyor (birincil eylem dar ekranda erişilemez)`);
    // Tur 3 #3: ürün sayfasında (--uygulama / --kati) işaret yoksa E1 her genişlikte ölçülemedi sayılır (≥ 860 ve satırlı
    // sayfa yukarıda yazıldı; burada geri kalan genişlikler)
    if ((UYGULAMA || KATI) && !kb.birincilIsaretli && !(k.genislik >= 860 && kb.satir)) hata.push(`kabuk: ${k.genislik} px — [data-ck-birincil] işareti yok, E1 ölçülemedi`);
    // Tur 3 #6: ilk ekranda en çok bir dolgulu birincil düğme
    if (kb.birincilDolgu && kb.birincilDolgu.length > 1) hata.push(`birincil düğme: ilk ekranda ${kb.birincilDolgu.length} adet .ck-btn--birincil (en çok 1): ${kb.birincilDolgu.slice(0, 4).join('; ')}`);
  }
  // Tur 3 #13 dar ekran (≤ 560 px)
  if (k.dar) {
    for (const t of k.dar.tablo) (t.izinli ? uyari : hata).push(`dar ekran: ${k.genislik} px'te tablo düzeni (display: table) — kart kipine geçmeli (.ck-tablo--kart): ${t.oge}${t.izinli ? ' [data-ck-tablo-izin]' : ''}`);
    const a = k.dar.altBar;
    if (a) {
      if (a.ogeMin < 56) hata.push(`dar ekran: alt çubuk öğesi ${a.ogeMin} px < 56 (--ck-alt-bar): ${a.oge}`);
      if (!a.guvenli) hata.push(`dar ekran: alt çubuk padding-bottom env(safe-area-inset-bottom) içermiyor: ${a.oge}`);
    }
  }
  for (const d of k.diyalogDar || []) hata.push(`dar ekran: açık diyalog ${d.w} px ≠ görünür alan ${d.vw} px: ${d.oge}`);
  // Tur 2 #8 hiyerarşi
  if (k.hiyerarsi && k.hiyerarsi.length > 1) hata.push(`hiyerarşi: ≥ 32 px ${k.hiyerarsi.length} öğe (en çok 1 ana KPI): ${k.hiyerarsi.slice(0, 4).join('; ')}`);
  // Tur 2 #27 font-feature-settings
  if (k.ff) for (const s of k.ff.sorun) hata.push(`font-feature-settings: ${s}`);
  // Tur 2 #2 sayı biçimi + satır uzunluğu
  if (k.sayi) {
    if (k.sayi.tabularsizToplam) hata.push(`sayısal hücrede tabular-nums yok: ${k.sayi.tabularsizToplam} öğe (ör. ${k.sayi.tabularsiz.slice(0, 3).join('; ')})`);
    for (const h of k.sayi.ham) hata.push(`ham sayı/tarih biçimi "${h.deger}": ${h.oge} (tr-TR: 6 Ara 2026, 1.234,5)`);
  }
  for (const u of k.satirUzun || []) hata.push(`satır uzunluğu ${u.ch}ch > 80: ${u.oge}`);
  // Tur 2 #6 dokunmatikte tablo satırı ≥ 44
  if (k.tdKisa && k.tdKisa.length) (KATI ? hata : uyari).push(`dokunmatikte tablo satırı < 44 px: ${k.tdKisa.length} satır (ör. ${k.tdKisa.slice(0, 3).map((x) => `${x.oge} ${x.h}`).join('; ')})`);
  return { hata, uyari };
}

/* ---------------- --performans (Tur 1 #13) ---------------- */
// Yeni belgeye eklenir: LCP (ilk girdiye kadar), Event Timing (etkileşim başına en uzun süre), uzun görevler.
const PERF_GOZCU = `(function () {
  const p = window.__ckPerf = { lcp: 0, lcpOge: '', olay: {}, ad: {}, okunan: {}, uzun: [], etkBas: Infinity };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { p.lcp = e.startTime; p.lcpOge = e.element ? e.element.tagName.toLowerCase() + (e.element.className && typeof e.element.className === 'string' ? '.' + e.element.className.trim().split(/\\s+/)[0] : '') : ''; } }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.interactionId) continue; if (e.duration > (p.olay[e.interactionId] || 0)) { p.olay[e.interactionId] = e.duration; p.ad[e.interactionId] = e.name; } } }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) p.uzun.push({ bas: Math.round(e.startTime), ms: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  p.yeni = () => { let ms = 0, ad = ''; for (const id in p.olay) { if (p.okunan[id]) continue; p.okunan[id] = 1; if (p.olay[id] > ms) { ms = p.olay[id]; ad = p.ad[id]; } } return { ms: Math.round(ms), ad }; };
  p.inp = () => Math.round(Math.max(0, ...Object.values(p.olay)));
  p.sayi = () => Object.keys(p.olay).length;
  // form gönderimi sayfayı yeniden yüklemesin: kabarcık evresinde (uygulamanın işleyicisi önce çalışır)
  addEventListener('submit', (e) => e.preventDefault());
})();`;
// Adım hedefi: görünür, devre dışı olmayan, inert/hidden altında olmayan ilk öğe; ortasının koordinatı.
const PERF_HEDEF = `((tur, ozel) => {
  const sec = { menu: 'button[aria-expanded="false"], [role="button"][aria-expanded="false"]', sekme: '[role="tab"][aria-selected="false"]',
    filtre: 'input[type="checkbox"], [role="switch"], button[aria-pressed], [role="radio"][aria-checked="false"], input[type="radio"]:not(:checked)',
    form: 'form button[type="submit"], form button:not([type]), form input[type="submit"]' }[tur];
  const uygun = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.disabled && e.getAttribute('aria-disabled') !== 'true' && !e.closest('[inert], [hidden], [aria-hidden="true"]'); };
  // Tur 2 #4: tema seçici ve önizleme marka seçici ölçüm hedefi değildir (uygulamanın işi değil, tema değişimi tüm sayfayı boyar)
  const disla = (e) => !e.closest('[data-ck-tema], #marka-sec, [data-ck-perf-disla]');
  const formdanDugme = (e) => (e && e.tagName === 'FORM' ? e.querySelector('button[type="submit"], button:not([type]), input[type="submit"]') : e);
  let e = null, kaynak = '';
  if (ozel) { e = formdanDugme([...document.querySelectorAll(ozel)].find(uygun) || null); kaynak = '--etkilesim'; }
  if (!e) { const isa = [...document.querySelectorAll('[data-ck-perf="' + tur + '"]')].map(formdanDugme).filter(Boolean).find(uygun); if (isa) { e = isa; kaynak = 'data-ck-perf'; } }
  if (!e) { e = [...document.querySelectorAll(sec)].filter(disla).find(uygun) || null; kaynak = 'ilk eşleşme'; }
  if (!e) return null;
  e.scrollIntoView({ block: 'center', inline: 'nearest' });
  const r = e.getBoundingClientRect();
  return { kaynak, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), oge: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '') };
})`;
const PERF_ADIMLAR = ['menu', 'menuKapat', 'sekme', 'filtre', 'form'];
const ortanca = (d) => { const s = d.filter((x) => x != null).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : Math.round((s[s.length / 2 - 1] + s[s.length / 2]) / 2)) : null; };

async function perfEtkilesim(olc = true) {
  const adimlar = [];
  const oku = async () => (olc ? degerlendir('__ckPerf.yeni()') : {});
  if (olc) await degerlendir('__ckPerf.yeni(); __ckPerf.etkBas = performance.now(); true'); // yüklemedeki girdileri say dışı bırak
  let menuAcik = false;
  for (const ad of PERF_ADIMLAR) {
    if (ad === 'menuKapat') {
      if (!menuAcik) { adimlar.push({ ad, oge: null }); continue; }
      await tus('Escape');
      await bekle(500);
      adimlar.push({ ad, oge: 'Esc', kaynak: 'tuş', ...(await oku()) });
      await degerlendir(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); ${CEKMECE_KAPAT}; true`);
      await bekle(300); await oku();
      continue;
    }
    const h = await degerlendir(`${PERF_HEDEF}(${JSON.stringify(ad)}, ${JSON.stringify(ETK_OZEL[ad] || '')})`);
    if (!h) { adimlar.push({ ad, oge: null }); continue; }
    await bekle(200);
    await tikla(h.x, h.y);
    await bekle(500); // Event Timing girdisi sonraki boyamadan sonra gelir; CPU 4× yavaş
    adimlar.push({ ad, oge: h.oge, kaynak: h.kaynak, ...(await oku()) });
    if (ad === 'menu') menuAcik = true;
  }
  return adimlar;
}

async function perfYukle() {
  await sayfaAc(URL_, 'performans', 60000);
  await bekle(1500); // geç gelen font/görsel LCP adayı olabilir; ilk girdiden önce okunur
}

async function performans() {
  const p = { genislik: 390, tema: 'acik', ag: PERF_AG, cpu: PERF_CPU, tekrar: PERF_TEKRAR, kosular: [], kapsam: [] };
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: YUKSEKLIK(390), deviceScaleFactor: 1, mobile: true }, oturum);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, oturum);
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'no-preference' }] }, oturum);
  // gizli (arka plan) sekmede boyama girdileri (FCP/LCP) yazılmaz: sekme öne alınır, odak öykünülür
  await cdp('Page.bringToFront', {}, oturum);
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }, oturum);
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: PERF_GOZCU }, oturum);
  await cdp('Network.setCacheDisabled', { cacheDisabled: true }, oturum);
  try {
    await cdp('Network.emulateNetworkConditions', PERF_AG, oturum);
    await cdp('Emulation.setCPUThrottlingRate', { rate: PERF_CPU }, oturum);
    for (let i = 0; i < PERF_TEKRAR; i++) {
      await perfYukle();
      const lcp = await degerlendir('({ ms: Math.round(__ckPerf.lcp), oge: __ckPerf.lcpOge })');
      const adimlar = await perfEtkilesim();
      await bekle(300);
      const son = await degerlendir('({ inp: __ckPerf.inp(), sayi: __ckPerf.sayi(), uzun: __ckPerf.uzun.filter((u) => u.bas >= __ckPerf.etkBas && u.ms > 50) })');
      // INP yalnız etkileşim adımlarından (yüklemedeki olası girdiler okunan sayıldı)
      const inp = adimlar.reduce((m, a) => Math.max(m, a.ms || 0), 0);
      p.kosular.push({ lcp: lcp.ms || null, lcpOge: lcp.oge, inp, etkilesim: adimlar.filter((a) => a.oge).length, adimlar, uzun: son.uzun });
      await degerlendir('localStorage.clear(); sessionStorage.clear(); true');
    }
  } finally {
    await cdp('Emulation.setCPUThrottlingRate', { rate: 1 }, oturum);
    await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, oturum);
  }
  // Kapsam: kısıtsız ayrı koşu (precise coverage ölçümü zamanlamayı bozar, medyana katılmaz)
  const sayfalar = new Map();
  const f = (m) => { if (m.method === 'CSS.styleSheetAdded') sayfalar.set(m.params.header.styleSheetId, m.params.header); };
  dinleyici.add(f);
  try {
    await cdp('Profiler.enable', {}, oturum);
    await cdp('Profiler.startPreciseCoverage', { callCount: false, detailed: true }, oturum);
    await cdp('DOM.enable', {}, oturum);
    await cdp('CSS.enable', {}, oturum);
    await cdp('CSS.startRuleUsageTracking', {}, oturum);
    sayfalar.clear(); // CSS.enable önceki belgenin sayfalarını da bildirir; yalnız yeni yüklemenin kimlikleri sayılır
    await perfYukle();
    await perfEtkilesim();
    await bekle(300);
    const js = (await cdp('Profiler.takePreciseCoverage', {}, oturum)).result;
    const css = (await cdp('CSS.stopRuleUsageTracking', {}, oturum)).ruleUsage;
    await cdp('Profiler.stopPreciseCoverage', {}, oturum);
    const koken = new URL(URL_).origin + '/';
    const ayni = (u) => u && u.startsWith(koken);
    for (const sc of js) {
      if (!ayni(sc.url)) continue;
      const araliklar = sc.functions.flatMap((fn) => fn.ranges);
      const boy = Math.max(0, ...araliklar.map((r) => r.endOffset));
      if (!boy) continue;
      // iç içe aralıklar: büyükten küçüğe uygula, en içteki aralığın sayımı kazanır (V8 block coverage)
      const b = new Uint8Array(boy);
      araliklar.sort((x, y) => (y.endOffset - y.startOffset) - (x.endOffset - x.startOffset));
      for (const r of araliklar) b.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset);
      let kullanilan = 0; for (const x of b) kullanilan += x;
      p.kapsam.push({ dosya: sc.url.slice(koken.length), tur: 'JS', bayt: boy, kullanilmayan: boy - kullanilan });
    }
    // CSS: güncel Chrome ruleUsage'da yalnız KULLANILAN kuralları döndürür (used:false gelmez). DevTools Coverage
    // gibi hesaplanır: kullanılmayan = dosya boyu − kullanılan yaprak kural aralıklarının birleşimi. Başka bir
    // aralığı içeren aralık (@layer/@media kabı) sayılmaz, yoksa tüm katman "kullanılmış" görünür. Yorum ve
    // boşluk kullanılmayan sayılır (DevTools ile aynı), bu yüzden CSS oranı yalnız bilgidir.
    const cssAralik = new Map();
    for (const r of css) {
      const h = sayfalar.get(r.styleSheetId);
      if (!h || !ayni(h.sourceURL) || !r.used) continue;
      if (!cssAralik.has(r.styleSheetId)) cssAralik.set(r.styleSheetId, { h, a: [] });
      cssAralik.get(r.styleSheetId).a.push(r);
    }
    const cssTop = new Map();
    for (const [id, h] of sayfalar) {
      if (!ayni(h.sourceURL) || h.disabled || cssTop.has(h.sourceURL)) continue;
      const a = cssAralik.get(id)?.a || [];
      const yaprak = a.filter((r) => !a.some((q) => q !== r && r.startOffset <= q.startOffset && r.endOffset >= q.endOffset && (r.endOffset - r.startOffset) > (q.endOffset - q.startOffset)));
      const boy = Math.round(h.length || 0);
      const b = new Uint8Array(boy);
      for (const r of yaprak) b.fill(1, Math.max(0, r.startOffset), Math.min(boy, r.endOffset));
      let k = 0; for (const x of b) k += x;
      cssTop.set(h.sourceURL, { bayt: boy, kullanilmayan: boy - k });
    }
    for (const [u, t] of cssTop) if (t.bayt) p.kapsam.push({ dosya: u.slice(koken.length), tur: 'CSS', ...t });
    for (const k of p.kapsam) k.oran = k.bayt ? Math.round((k.kullanilmayan / k.bayt) * 1000) / 10 : 0;
  } finally {
    dinleyici.delete(f);
    try { await cdp('CSS.disable', {}, oturum); await cdp('Profiler.disable', {}, oturum); } catch { /* yok say */ }
    await cdp('Network.setCacheDisabled', { cacheDisabled: false }, oturum);
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }, oturum);
  }
  p.lcp = ortanca(p.kosular.map((k) => k.lcp));
  p.inp = ortanca(p.kosular.map((k) => k.inp));
  const hata = [], uyari = [];
  if (p.lcp == null) uyari.push('LCP ölçülemedi (largest-contentful-paint girdisi yok)');
  else if (p.lcp > PERF_LCP_MS) hata.push(`LCP medyanı ${p.lcp} ms > ${PERF_LCP_MS} ms (Yavaş 4G + 4× CPU, ${PERF_TEKRAR} koşu)`);
  const etkSayi = Math.max(0, ...p.kosular.map((k) => k.etkilesim));
  if (!etkSayi) uyari.push('INP ölçülemedi: etkileşim listesindeki hedeflerden hiçbiri sayfada yok');
  else if (p.inp > PERF_INP_MS) hata.push(`INP medyanı ${p.inp} ms > ${PERF_INP_MS} ms (en kötü etkileşim; ${PERF_TEKRAR} koşu)`);
  // Tur 2 #5 tek cümle: "koşu başına en kötü etkileşimin 5 koşu medyanı ≤ 100 ms ve hiçbir koşuda > 200 ms yok"
  p.kosular.forEach((k, i) => { if (k.inp > PERF_INP_TEK_MS) hata.push(`INP ${i + 1}. koşuda ${k.inp} ms > ${PERF_INP_TEK_MS} ms (tek koşu tavanı)`); });
  // Tur 2 #4 hedef kaynağı: ilk eşleşme → UYARI (ölçülen öğe sayfanın asıl etkileşimi olmayabilir)
  p.hedefler = (p.kosular[0]?.adimlar || []).filter((a) => a.oge && a.ad !== 'menuKapat').map((a) => ({ ad: a.ad, oge: a.oge, kaynak: a.kaynak }));
  for (const h of p.hedefler) if (h.kaynak === 'ilk eşleşme') uyari.push(`INP hedefi "${h.ad}" ilk eşleşmeden seçildi (${h.oge}); data-ck-perf="${h.ad}" ya da --etkilesim ${h.ad}=<seçici> ile işaretleyin`);
  const uzun = p.kosular.flatMap((k) => k.uzun);
  if (uzun.length) uyari.push(`etkileşim sırasında > 50 ms uzun görev: ${uzun.length} adet (en uzun ${Math.max(...uzun.map((u) => u.ms))} ms, ${PERF_TEKRAR} koşu toplamı)`);
  for (const k of p.kapsam) if (k.tur === 'JS' && k.oran > 10) uyari.push(`kullanılmayan JS %${k.oran} > %10: ${k.dosya} (senaryo: aynı etkileşim listesi)`);
  p.hatalar = hata; p.uyarilar = uyari;
  return p;
}

/* ---------------- Tur 2: tema, kesik ağ, sahte yanıt, ad tablosu ---------------- */
// Ortak hazırlık: masaüstü 1280, açık sistem teması, hareket azaltılmış, temiz depolama, yardımcılar enjekte.
async function hazirla(genislik = 1280, sistem = 'light', url = URL_) {
  const dokunmatik = genislik < 600;
  await cdp('Emulation.setDeviceMetricsOverride', { width: genislik, height: YUKSEKLIK(genislik), deviceScaleFactor: 1, mobile: dokunmatik }, oturum);
  await cdp('Emulation.setTouchEmulationEnabled', dokunmatik ? { enabled: true, maxTouchPoints: 5 } : { enabled: false }, oturum);
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: sistem }, { name: 'prefers-reduced-motion', value: 'reduce' }] }, oturum);
  await sayfaAc(url, `hazırlık ${genislik} px`);
  await bekle(400);
  await degerlendir('localStorage.clear(); sessionStorage.clear(); true');
  await degerlendir(SAYFA_YARDIMCI);
}
async function yenidenYukle() {
  const yuk = olayBekle('Page.loadEventFired');
  await cdp('Page.reload', { ignoreCache: false }, oturum);
  await yuk;
  await hazirBekle('yenileme');
  await bekle(400);
  await degerlendir(SAYFA_YARDIMCI);
}
const KOYU_ESIK = 0.2, ACIK_ESIK = 0.5; // body zemini göreli parlaklığı (WCAG lum): koyu < 0,2, açık > 0,5

// Tur 2 #11 tema üç adım: (1) sistem açıkken elle Koyu seçimi kazanır, (2) seçim yenilemede İLK BOYAMADAN önce
// uygulanır (tema-boot.js), (3) Sistem seçilince işletim sistemi tercihini izler.
async function temaTest() {
  const t = { adimlar: [], hata: [], uyari: [] };
  const temaUrl = TEMA_SAYFA || URL_;
  await hazirla(1280, 'light', temaUrl);
  const var_ = await degerlendir(`Boolean(document.querySelector('[data-ck-tema] [data-deger="koyu"]'))`);
  if (!var_) { t.uyari.push(`tema seçici ([data-ck-tema] içinde data-deger="koyu|sistem") yok${TEMA_SAYFA ? ` (${TEMA_SAYFA})` : ' (tema seçici başka rotadaysa --tema-sayfa verin)'}: Açık/Koyu/Sistem denetlenemedi`); return t; }
  // 1.3: seçenek yoksa çökme yerine HATA (önceden e.click() TypeError fırlatıp tüm denetimi düşürüyordu)
  const sec = async (d) => {
    const ok = await degerlendir(`(() => { const l = [...document.querySelectorAll('[data-ck-tema] [data-deger="${d}"]')]; const e = l.find((x) => x.getClientRects().length) || l[0]; if (!e) return false; e.click(); return true; })()`);
    if (!ok) t.hata.push(`tema: [data-ck-tema] içinde data-deger="${d}" seçeneği yok`);
    return ok;
  };
  const durum = async () => ({ tema: await degerlendir(`document.documentElement.getAttribute('data-theme') || ''`), lum: await degerlendir('__ck.parlaklik()') });
  // 1
  await sec('koyu'); await bekle(150);
  const d1 = await durum();
  t.adimlar.push({ adim: 'açık sistemde Koyu seç', ...d1, gecti: d1.lum < KOYU_ESIK });
  if (d1.lum >= KOYU_ESIK) t.hata.push(`tema: sistem açıkken elle Koyu seçimi uygulanmadı (body parlaklığı ${d1.lum}, data-theme="${d1.tema}")`);
  // 2: yeni belgede <body> ayrıştırılmaya başladığı an (head'deki eşzamanlı tema-boot.js bitmiş, henüz hiçbir
  //    gövde içeriği boyanmamış) data-theme okunur; MutationObserver çalışmazsa ilk rAF yedek gözcüdür.
  const IZLE = `(() => { const kaydet = (an) => { if (!window.__ckIlkKare && document.documentElement) window.__ckIlkKare = { tema: document.documentElement.getAttribute('data-theme') || '', an }; };
    new MutationObserver((l, o) => { if (document.body) { kaydet('body'); o.disconnect(); } }).observe(document, { childList: true, subtree: true });
    requestAnimationFrame(() => kaydet('raf')); })();`;
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: IZLE }, oturum);
  try {
    await yenidenYukle();
    const ilk = await degerlendir('window.__ckIlkKare || null');
    const d2 = await durum();
    const ilkKoyu = ilk && /^(koyu|dark)$/.test(ilk.tema);
    t.adimlar.push({ adim: 'yenile: ilk karede tema' + (ilk ? ` (${ilk.an})` : ''), tema: ilk ? ilk.tema : '(okunamadı)', lum: d2.lum, gecti: Boolean(ilkKoyu) && d2.lum < KOYU_ESIK });
    if (!ilk) t.uyari.push('tema: ilk kare okunamadı (body/rAF gözcüsü çalışmadı)');
    else if (!ilkKoyu) t.hata.push(`tema: yenilemede ilk karede data-theme="${ilk.tema}" (beklenen koyu): seçim boyamadan önce uygulanmıyor, açık tema yanıp söner`);
    if (d2.lum >= KOYU_ESIK) t.hata.push(`tema: yenilemeden sonra Koyu seçimi korunmadı (parlaklık ${d2.lum})`);
  } finally {
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }, oturum);
  }
  // 3
  await sec('sistem'); await bekle(150);
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }, { name: 'prefers-reduced-motion', value: 'reduce' }] }, oturum);
  await bekle(200);
  const d3 = await durum();
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] }, oturum);
  await bekle(200);
  const d4 = await durum();
  t.adimlar.push({ adim: 'Sistem + işletim sistemi koyu', ...d3, gecti: d3.lum < KOYU_ESIK });
  t.adimlar.push({ adim: 'Sistem + işletim sistemi açık', ...d4, gecti: d4.lum > ACIK_ESIK });
  if (d3.lum >= KOYU_ESIK) t.hata.push(`tema: Sistem seçiliyken işletim sistemi koyuya geçince sayfa koyulaşmadı (parlaklık ${d3.lum})`);
  if (d4.lum <= ACIK_ESIK) t.hata.push(`tema: Sistem seçiliyken işletim sistemi açığa geçince sayfa açılmadı (parlaklık ${d4.lum})`);
  await degerlendir('localStorage.clear(); sessionStorage.clear(); true');
  return t;
}

// Tur 2 #3 kesik ağ (--ag-kes): ağ kapalıyken etkileşim listesi yürütülür; kullanıcıya görünen metinde
// TypeError / Failed to fetch / NetworkError / stack / "at f (" olmamalı (ham hata gösterme yasağı).
async function agKes() {
  const s = { istek: 0, hata: [], uyari: [] };
  await hazirla(1280, 'light');
  await degerlendir(`addEventListener('submit', (e) => e.preventDefault()); true`);
  const say = (m) => { if (m.method === 'Network.requestWillBeSent' && m.sessionId === oturum) s.istek++; };
  dinleyici.add(say);
  const kb = rapor.konsol.length;
  try {
    await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, oturum);
    s.adimlar = (await perfEtkilesim(false)).filter((a) => a.oge).map((a) => a.ad + ': ' + a.oge);
    await bekle(1500);
    const r = await degerlendir('__ck.hamHata()');
    s.ham = r.ham;
    if (r.ham) s.hata.push(`kesik ağda kullanıcıya ham hata metni görünüyor: "${r.ham}"`);
    if (!s.istek) s.uyari.push('kesik ağ: etkileşimler hiç ağ isteği yapmadı; hata yolu sınanmadı (uygulama sayfasında yeniden çalıştırın)');
  } finally {
    dinleyici.delete(say);
    await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, oturum);
    rapor.konsol.length = kb; // kesik ağın "yüklenemedi" kayıtları beklenen sonuçtur, konsol hatası sayılmaz
  }
  return s;
}

// Tur 2 #3 sahte yanıt (--sahte-yanit 422,500): her XHR/fetch isteği verilen kodla ve gövdesinde KIRMIZI-GOVDE-123
// olan JSON ile yanıtlanır. Bu işaret DOM'da görünürse sunucu gövdesi kullanıcıya ham basılıyor demektir → HATA.
async function sahteYanit(kod) {
  const s = { kod, yakalanan: 0, hata: [], uyari: [] };
  const govde = Buffer.from(JSON.stringify({ error: ISARET, message: ISARET, detail: ISARET })).toString('base64');
  const f = (m) => {
    if (m.method !== 'Fetch.requestPaused' || m.sessionId !== oturum) return;
    s.yakalanan++;
    cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: kod, responseHeaders: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }], body: govde }, oturum).catch(() => {});
  };
  dinleyici.add(f);
  const kb = rapor.konsol.length;
  try {
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*', resourceType: 'XHR', requestStage: 'Request' }, { urlPattern: '*', resourceType: 'Fetch', requestStage: 'Request' }] }, oturum);
    await hazirla(1280, 'light');
    await degerlendir(`addEventListener('submit', (e) => e.preventDefault()); true`);
    s.adimlar = (await perfEtkilesim(false)).filter((a) => a.oge).map((a) => a.ad + ': ' + a.oge);
    await bekle(1500);
    const r = await degerlendir(`__ck.hamHata(${JSON.stringify(ISARET)})`);
    if (r.isaret) s.hata.push(`${kod} yanıtının gövdesi (${ISARET}) kullanıcıya gösteriliyor`);
    if (r.ham) s.hata.push(`${kod} yanıtında ham hata metni görünüyor: "${r.ham}"`);
    if (!s.yakalanan) s.uyari.push(`sahte ${kod}: sayfa hiç XHR/fetch isteği yapmadı; hata gövdesi yolu sınanmadı`);
  } finally {
    dinleyici.delete(f);
    await cdp('Fetch.disable', {}, oturum).catch(() => {});
    rapor.konsol.length = kb; // 4xx/5xx yanıtlarının konsol kayıtları beklenen sonuçtur
  }
  return s;
}

// Tur 3 #15 geri bildirim (--sahte-yanit ile birlikte): her XHR/fetch 2 sn bekletilip 503 ile yanıtlanır. Her etkileşim
// adımında istek doğduysa tıklamadan sonraki 100 ms içinde DOM'da görünür bir durum değişikliği aranır: hedefin kendisinde
// ya da atasında/içinde öznitelik (aria-busy, disabled, aria-disabled, class, data-*), metin değişikliği; ya da sayfanın
// herhangi bir yerinde aria-busy, [role=status]/[aria-live] içinde metin. Hiçbiri yoksa HATA (kullanıcı 2 sn boyunca
// "bir şey oldu mu?" diye kalır). Eşik: RAIL "yanıt 100 ms içinde" (https://web.dev/articles/rail).
const GB_GOZCU = `(() => {
  const gb = window.__ckGb = { t0: 0, hedef: null, var: false, ne: '' };
  addEventListener('pointerdown', (e) => { gb.t0 = performance.now(); gb.hedef = e.target; gb.var = false; gb.ne = ''; }, true);
  new MutationObserver((kayit) => {
    if (!gb.t0 || gb.var || performance.now() - gb.t0 > ${GERIBILDIRIM_MS}) return;
    const h = gb.hedef && gb.hedef.closest('button, a, [role], input, select, form') || gb.hedef;
    for (const r of kayit) {
      const n = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      if (!n) continue;
      const ilgili = h && (n === h || n.contains(h) || h.contains(n));
      const canli = n.closest('[role="status"], [role="alert"], [aria-live], .ck-toast-bolge');
      const mesgul = r.type === 'attributes' && r.attributeName === 'aria-busy';
      if ((ilgili && r.type !== 'attributes') || (ilgili && /^(aria-busy|disabled|aria-disabled|class|data-.+)$/.test(r.attributeName || '')) || canli || mesgul) {
        gb.var = true; gb.ne = r.type + (r.attributeName ? ':' + r.attributeName : '') + ' @ ' + (n.tagName || '').toLowerCase(); return;
      }
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true });
  return true;
})()`;
async function geriBildirim() {
  const s = { adimlar: [], hata: [], uyari: [] };
  let bekleyenIstek = 0, adimIstek = 0;
  const f = (m) => {
    if (m.method !== 'Fetch.requestPaused' || m.sessionId !== oturum) return;
    bekleyenIstek++; adimIstek++;
    setTimeout(() => { cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 503, responseHeaders: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }], body: Buffer.from('{}').toString('base64') }, oturum).catch(() => {}).finally(() => { bekleyenIstek--; }); }, 2000);
  };
  dinleyici.add(f);
  const kb = rapor.konsol.length;
  try {
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*', resourceType: 'XHR', requestStage: 'Request' }, { urlPattern: '*', resourceType: 'Fetch', requestStage: 'Request' }] }, oturum);
    await hazirla(1280, 'light');
    await degerlendir(`addEventListener('submit', (e) => e.preventDefault()); true`);
    await degerlendir(GB_GOZCU);
    for (const ad of PERF_ADIMLAR.filter((a) => a !== 'menuKapat')) {
      const h = await degerlendir(`${PERF_HEDEF}(${JSON.stringify(ad)}, ${JSON.stringify(ETK_OZEL[ad] || '')})`);
      if (!h) { s.adimlar.push({ ad, oge: null }); continue; }
      adimIstek = 0;
      await tikla(h.x, h.y);
      await bekle(300);
      const g = await degerlendir('({ var: __ckGb.var, ne: __ckGb.ne })');
      const r = { ad, oge: h.oge, istek: adimIstek, geribildirim: g.var ? g.ne : '' };
      if (adimIstek && !g.var) s.hata.push(`geri bildirim: ${ad} (${h.oge}) istek 2 sn sürerken ${GERIBILDIRIM_MS} ms içinde görünür durum değişikliği yok (aria-busy / disabled / metin)`);
      s.adimlar.push(r);
      for (let i = 0; i < 30 && bekleyenIstek > 0; i++) await bekle(100);
      await tus('Escape'); await degerlendir(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); ${CEKMECE_KAPAT}; true`);
    }
    if (!s.adimlar.some((a) => a.istek)) s.uyari.push('geri bildirim: etkileşimler hiç XHR/fetch isteği yapmadı; 100 ms geri bildirim sınanmadı');
  } finally {
    dinleyici.delete(f);
    for (let i = 0; i < 30 && bekleyenIstek > 0; i++) await bekle(100);
    await cdp('Fetch.disable', {}, oturum).catch(() => {});
    rapor.konsol.length = kb;
  }
  return s;
}

// Tur 3 #4 CSP: kitin ilkesi gerçek yüklemede sınanır ve securitypolicyviolation olayları toplanır (her ihlal HATA).
//   yerleşik sunucu : başlık sunucudan gelir (CSP_VARSAYILAN ya da --csp).
//   http(s) hedef   : belge yanıtı Fetch (Response aşaması) ile durdurulur, gövde aynen geri verilir ve
//                     Content-Security-Policy başlığı EKLENİR (sitenin kendi ilkesi de varsa ikisi birlikte uygulanır).
//   file:// / --csp yok / enjeksiyon olmadı : "CSP sınanmadı" uyarısı (YARGIC: kanıt eksik sayılır).
const CSP_GOZCU = `(() => { window.__ckCsp = []; addEventListener('securitypolicyviolation', (e) => {
  window.__ckCsp.push(e.effectiveDirective + ' ← ' + (e.blockedURI || 'satır içi') + (e.sourceFile ? ' (' + e.sourceFile.split('/').pop() + ':' + e.lineNumber + ')' : ''));
}, true); })();`;
async function cspKosu() {
  const s = { durum: '', ihlal: [], hata: [], uyari: [] };
  if (!CSP) { s.durum = 'CSP sınanmadı (--csp yok)'; s.uyari.push('CSP sınanmadı: --csp yok verildi'); return s; }
  if (!sunucu && !/^https?:/.test(URL_)) { s.durum = 'CSP sınanmadı (file://)'; s.uyari.push('CSP sınanmadı: file:// hedefe başlık eklenemez; yerel dosyayı --sayfa <yol> ile ver (yerleşik sunucu)'); return s; }
  let enjekte = 0;
  const f = async (m) => {
    if (m.method !== 'Fetch.requestPaused' || m.sessionId !== oturum) return;
    const p = m.params;
    try {
      if (p.responseStatusCode === undefined) { await cdp('Fetch.continueRequest', { requestId: p.requestId }, oturum); return; }
      const g = await cdp('Fetch.getResponseBody', { requestId: p.requestId }, oturum);
      const basliklar = (p.responseHeaders || []).filter((h) => !/^(content-length|content-encoding)$/i.test(h.name));
      basliklar.push({ name: 'Content-Security-Policy', value: CSP });
      await cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: p.responseStatusCode, responseHeaders: basliklar, body: g.base64Encoded ? g.body : Buffer.from(g.body).toString('base64') }, oturum);
      enjekte++;
    } catch { await cdp('Fetch.continueRequest', { requestId: p.requestId }, oturum).catch(() => {}); }
  };
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: CSP_GOZCU }, oturum);
  if (!sunucu) { dinleyici.add(f); await cdp('Fetch.enable', { patterns: [{ urlPattern: '*', resourceType: 'Document', requestStage: 'Response' }] }, oturum); }
  const kb = rapor.konsol.length;
  try {
    await hazirla(1280, 'light');
    await degerlendir(`document.querySelectorAll('[data-ck-tema] [data-deger="koyu"]').forEach((e) => e.click()); true`);
    await bekle(300);
    s.ihlal = await degerlendir('window.__ckCsp || []');
    if (!sunucu && !enjekte) { s.durum = 'CSP sınanmadı (başlık eklenemedi)'; s.uyari.push('CSP sınanmadı: belge yanıtına başlık eklenemedi'); return s; }
    s.durum = sunucu ? 'yerleşik sunucu başlığı' : 'belge yanıtına başlık eklendi (Fetch)';
    for (const v of s.ihlal) s.hata.push('CSP ihlali: ' + v);
  } finally {
    if (!sunucu) { dinleyici.delete(f); await cdp('Fetch.disable', {}, oturum).catch(() => {}); }
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }, oturum).catch(() => {});
    // İhlallerin "Refused to …" konsol kayıtları zaten HATA olarak sayıldı; çift sayılmasın
    rapor.konsol.length = kb;
  }
  return s;
}

// Tur 3 #14 metin aralığı (--metin-araligi): WCAG 1.4.12 biçimi her genişlikte açık temada enjekte edilir; belge
// taşması, metin taşması ve kırpılan metin (overflow hidden/clip, text-overflow: ellipsis) sayısı 0 olmalı.
async function metinAraligiKosu() {
  const s = { satir: [], hata: [] };
  for (const g of GENISLIKLER) {
    await hazirla(g, 'light');
    await degerlendir('__ck.metinAraligi()');
    await bekle(150);
    const t = await degerlendir('__ck.tasma()');
    const m = await degerlendir('__ck.metinTasma()');
    const kir = await degerlendir('__ck.kirpilan()');
    s.satir.push({ genislik: g, belge: t.belge, metin: m.toplam, kirpilan: kir.length });
    if (t.belge > 0) s.hata.push(`metin aralığı ${g} px: belge ${t.belge} px yatay taşıyor`);
    for (const o of m.ornek.slice(0, 3)) s.hata.push(`metin aralığı ${g} px: metin taşıyor ${o.oge} +${o.fark} px`);
    for (const o of kir.slice(0, 5)) s.hata.push(`metin aralığı ${g} px: metin kırpılıyor ${o}`);
    if (kir.length > 5) s.hata.push(`metin aralığı ${g} px: … kırpılan toplam ${kir.length}`);
  }
  return s;
}

// Tur 3 #14 yakınlaştırma (--yakinlastirma 200): 1280 × 800 pencere %200 = 640 × 400 CSS px, deviceScaleFactor 2.
// Belge yatay taşması, metin taşması, görünür h1 ve [data-ck-birincil] erişimi denetlenir (WCAG 1.4.4 / 1.4.10).
async function yakinlastirmaKosu() {
  const oran = YAKINLASTIRMA / 100;
  const w = Math.round(1280 / oran), h = Math.round(800 / oran);
  const s = { oran: YAKINLASTIRMA, genislik: w, yukseklik: h, hata: [] };
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: oran, mobile: false }, oturum);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }, oturum);
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] }, oturum);
  await sayfaAc(URL_, `yakınlaştırma %${YAKINLASTIRMA}`);
  await bekle(400);
  await degerlendir('localStorage.clear(); sessionStorage.clear(); true');
  await degerlendir(SAYFA_YARDIMCI);
  const t = await degerlendir('__ck.tasma()');
  const m = await degerlendir('__ck.metinTasma()');
  const kb = await degerlendir('__ck.kabuk()');
  s.belge = t.belge; s.metin = m.toplam;
  if (t.belge > 0) s.hata.push(`yakınlaştırma %${YAKINLASTIRMA} (${w} px): belge ${t.belge} px yatay taşıyor`);
  for (const o of t.ogeler.slice(0, 3)) s.hata.push(`yakınlaştırma %${YAKINLASTIRMA}: taşan öğe ${o.oge}`);
  for (const o of m.ornek.slice(0, 3)) s.hata.push(`yakınlaştırma %${YAKINLASTIRMA}: metin taşıyor ${o.oge} +${o.fark} px`);
  if (kb.birincilIsaretli && !kb.birincil) s.hata.push(`yakınlaştırma %${YAKINLASTIRMA}: [data-ck-birincil] görünmüyor`);
  return s;
}

// Tur 2 #10 ad tablosu (--ad-tablosu; YARGIC K6 konsol betiğinin yerine): yan menüdeki her bağlantı için
// menü etiketi = görünür h1 = kırıntının son öğesi = document.title başı (tr-TR küçük harfle karşılaştırma).
async function adTablosu() {
  const a = { satir: [], hata: [], uyari: [] };
  await hazirla(1280, 'light');
  const norm = (x) => String(x || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
  const baglantilar = await degerlendir(`[...document.querySelectorAll('.ck-yan a[href]')].filter((e) => e.getClientRects().length && !e.closest('.ck-ust__marka')).map((e) => { const m = e.querySelector('.ck-yan__metin'); let t = m ? m.textContent : ''; if (!t) { const k = e.cloneNode(true); k.querySelectorAll('.ck-yan__sayac, svg, [aria-hidden="true"]').forEach((x) => x.remove()); t = k.textContent; } return t.replace(/\\s+/g, ' ').trim(); })`);
  if (!baglantilar.length) { a.uyari.push('ad tablosu: görünür .ck-yan a[href] yok'); return a; }
  const oku = `(() => { const h = [...document.querySelectorAll('h1')].find((e) => e.getClientRects().length); const iz = [...document.querySelectorAll('.ck-iz li')].filter((e) => e.getClientRects().length).pop(); return { url: location.pathname + location.search, h1: h ? h.textContent.replace(/\\s+/g, ' ').trim() : '', iz: iz ? iz.textContent.replace(/\\s+/g, ' ').trim() : '', baslik: document.title }; })()`;
  for (let i = 0; i < baglantilar.length && i < 30; i++) {
    if (i) await hazirla(1280, 'light');
    const once = await degerlendir(oku);
    await degerlendir('window.__ckAyni = 1; true');
    const tamYukleme = olayBekle('Page.loadEventFired', 8000).then(() => true, () => false);
    await degerlendir(`(() => { const l = [...document.querySelectorAll('.ck-yan a[href]')].filter((e) => e.getClientRects().length && !e.closest('.ck-ust__marka')); l[${i}].click(); return true; })()`);
    await bekle(600);
    if (!(await degerlendir('typeof window.__ckAyni !== "undefined"'))) { await tamYukleme; await bekle(300); }
    const sonra = await degerlendir(oku);
    const etiket = baglantilar[i];
    const r = { etiket, h1: sonra.h1, iz: sonra.iz, baslik: sonra.baslik, sonuc: 'tamam' };
    const gezinmedi = sonra.url === once.url && sonra.h1 === once.h1;
    const ad = norm(etiket);
    if (norm(sonra.h1) !== ad && gezinmedi) { r.sonuc = 'gezinme yok'; a.uyari.push(`ad tablosu: "${etiket}" tıklanınca sayfa/h1 değişmedi (tek sayfalık örnek mi?)`); }
    else {
      const s = [];
      if (norm(sonra.h1) !== ad) s.push(`h1 "${sonra.h1}"`);
      if (sonra.iz && norm(sonra.iz) !== ad) s.push(`kırıntı "${sonra.iz}"`);
      if (!sonra.iz) s.push('kırıntı yok');
      if (!norm(sonra.baslik).startsWith(ad)) s.push(`title "${sonra.baslik}"`);
      if (s.length) { r.sonuc = s.join(', '); a.hata.push(`ad tablosu: menü "${etiket}" ↔ ${s.join(', ')}`); }
    }
    a.satir.push(r);
  }
  return a;
}

let cikisKodu = 0;
try {
  ws = new WebSocket(await portBekle());
  await new Promise((ok, red) => { ws.onopen = ok; ws.onerror = () => red(new Error('CDP bağlantısı kurulamadı')); });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && bekleyen.has(m.id)) {
      const b = bekleyen.get(m.id); bekleyen.delete(m.id);
      if (m.error) b.red(new Error(`${b.method}: ${m.error.message}`)); else b.ok(m.result);
      return;
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') rapor.konsol.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
    if (m.method === 'Runtime.exceptionThrown') rapor.konsol.push('istisna: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0].slice(0, 200));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') rapor.konsol.push('log: ' + m.params.entry.text.slice(0, 200) + (m.params.entry.url ? ' ' + m.params.entry.url.split('/').pop() : ''));
    // ERR_CACHE_MISS: önbellek kapalıyken (--performans) Chrome'un iç yeniden doğrulama denemesi; ağ hatası değil
    if (m.method === 'Network.loadingFailed' && !m.params.canceled && m.params.errorText !== 'net::ERR_CACHE_MISS') rapor.konsol.push('yüklenemedi: ' + m.params.errorText);
    for (const f of dinleyici) f(m);
  };
  rapor.chrome = (await cdp('Browser.getVersion')).product;
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  ({ sessionId: oturum } = await cdp('Target.attachToTarget', { targetId, flatten: true }));
  await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map((m) => cdp(m, {}, oturum)));
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: CLS_GOZCU }, oturum);

  for (const g of GENISLIKLER) for (const t of TEMALAR) await kosu(g, t);
  if (!HAREKET) await kosu(GENISLIKLER[GENISLIKLER.length - 1], TEMALAR[0], true);
  else rapor.sure = { genislik: GENISLIKLER[0], tema: TEMALAR[0], ...(await degerlendir('__ck.sureler()')) };
  // Tur 2: tema üç adım (varsayılan açık), kesik ağ, sahte 4xx/5xx yanıt, ad tablosu. Performanstan ÖNCE çalışır
  // (performans koşusu ağ/CPU kısıtı ve önbellek ayarı bırakmasın diye).
  if (TEMA_TEST) rapor.temaTest = await temaTest();
  if (AG_KES) rapor.agKes = await agKes();
  if (SAHTE_KODLAR.length) { rapor.sahte = []; for (const kod of SAHTE_KODLAR) rapor.sahte.push(await sahteYanit(kod)); }
  if (SAHTE_KODLAR.length) rapor.geriBildirim = await geriBildirim();
  if (METIN_ARALIGI) rapor.metinAraligi = await metinAraligiKosu();
  if (YAKINLASTIRMA) rapor.yakinlastirma = await yakinlastirmaKosu();
  rapor.csp = await cspKosu();
  if (AD_TABLOSU) rapor.adTablosu = await adTablosu();
  if (PERF) { const kb = rapor.konsol.length; rapor.performans = await performans(); rapor.performans.konsol = rapor.konsol.slice(kb); }

  let topHata = 0, topUyari = 0;
  // Sayfa geneli hatalar: süre kümesi (#9) ve tema farkı (#11)
  const genel = [];
  if (rapor.sure) for (const x of rapor.sure.ornek) genel.push(`süre token dışı: ${x.oge} ${x.tur} ${x.ms} ms ∉ {${rapor.sure.izinli.join(', ')}}`);
  if (rapor.sure && rapor.sure.toplam > rapor.sure.ornek.length) genel.push(`… süre ihlali toplam ${rapor.sure.toplam}`);
  if (TEMALAR.includes('acik') && TEMALAR.includes('koyu')) {
    for (const g of GENISLIKLER) {
      const a = rapor.kosular.find((k) => k.genislik === g && k.tema === 'acik'), b = rapor.kosular.find((k) => k.genislik === g && k.tema === 'koyu');
      if (a && b && a.arkaPlan === b.arkaPlan) genel.push(`${g} px: açık ve koyu temada body zemini aynı (${a.arkaPlan}) — koyu tema yok`);
    }
  }
  const genelUyari = [];
  if (rapor.platformFont) genel.push(...rapor.platformFont.hata.map((h) => 'platform fontu: ' + h));
  for (const x of [rapor.temaTest, rapor.agKes, ...(rapor.sahte || []), rapor.adTablosu, rapor.geriBildirim, rapor.metinAraligi, rapor.yakinlastirma, rapor.csp].filter(Boolean)) { genel.push(...(x.hata || [])); genelUyari.push(...(x.uyari || [])); }
  if (hazirUyari.length) { rapor.hazir = [...new Set(hazirUyari)]; genel.push(...rapor.hazir); }
  rapor.genel = genel; rapor.genelUyari = genelUyari;
  topHata += genel.length; topUyari += genelUyari.length;
  const satirlar = [];
  const kabukOzet = (k) => { const b = k.kabuk; if (!b || b.ustBoy === null) return '—'; return `${b.ustBoy} / ${b.markaFark ?? '—'}${k.kabukDar ? ` · ${k.kabukDar.markaFark ?? '—'}` : ''} / ${b.birincil ? b.birincil.alt : b.birincilIsaretli ? 'gizli' : '—'} / ${b.satir ? `${b.gorunenSatir}/${b.satir}` : '—'}`; };
  for (const k of rapor.kosular) {
    const { hata, uyari } = degerlendirKosu(k);
    k.hatalar = hata; k.uyarilar = uyari;
    topHata += hata.length; topUyari += uyari.length;
    satirlar.push(`| ${k.genislik} | ${k.tema} | ${k.isaretci} | ${k.tasma.belge} / ${k.metinTasma.toplam} | ${k.hedef.sayi} / ${k.hedef.kucukToplam} / ${k.hedef.dokunmatikToplam} | ${k.odak.sayi} / ${k.odak.halkasiz.length} / ${k.odak.ortulu.length} | ${k.odak.halkaMin ?? '—'} | ${k.kontrast.sayi} / ${k.kontrast.ihlalToplam} / ${k.kontrast.enDusuk ?? '—'} | ${k.tipo.boy.toplam + k.tipo.aile.toplam + k.tipo.agirlik.toplam} | ${k.klavye.filter((x) => x.gecti).length}/${k.klavye.length} | ${k.grup.filter((x) => x.gecti).length}/${k.grup.length} | ${k.konsol.length} | ${k.cls} | ${kabukOzet(k)} | ${hata.length} | ${uyari.length} |`);
  }
  const pf = rapor.performans;
  if (pf) {
    for (const x of pf.konsol) pf.hatalar.push('konsol (performans koşusu): ' + x);
    topHata += pf.hatalar.length; topUyari += pf.uyarilar.length;
  }
  const ADIM_AD = { menu: 'menü aç', menuKapat: 'menü kapat (Esc)', sekme: 'sekme', filtre: 'filtre/seçim', form: 'form gönder' };
  const perfMd = pf ? [
    `## Performans (${pf.genislik} px, ${pf.tema}, Yavaş 4G: RTT ${pf.ag.latency} ms / ${(pf.ag.downloadThroughput * 8) / 1000} kbps / ${(pf.ag.uploadThroughput * 8) / 1000} kbps, CPU ${pf.cpu}×, önbellek kapalı, ${pf.tekrar} koşu)`, '',
    `- Medyan: **LCP ${pf.lcp ?? '—'} ms** (eşik ${PERF_LCP_MS}) · **INP ${pf.inp ?? '—'} ms** (eşik ${PERF_INP_MS}; < 16 ms etkileşim Event Timing'e düşmez, 0 yazılır)`, '',
    `| Koşu | LCP ms | LCP öğesi | INP ms | ${PERF_ADIMLAR.map((a) => ADIM_AD[a]).join(' | ')} | Uzun görev |`,
    `|---|---|---|---|${PERF_ADIMLAR.map(() => '---').join('|')}|---|`,
    ...pf.kosular.map((k, i) => `| ${i + 1} | ${k.lcp ?? '—'} | ${k.lcpOge || '—'} | ${k.inp} | ${k.adimlar.map((a) => (a.oge ? `${a.ms}` : 'yok')).join(' | ')} | ${k.uzun.length} |`), '',
    '| Etkileşim adımı | Öğe | Seçim kaynağı |', '|---|---|---|',
    ...(pf.hedefler || []).map((h) => `| ${ADIM_AD[h.ad] || h.ad} | ${h.oge} | ${h.kaynak} |`), '',
    '| Kapsam: dosya | Tür | Boy (JS bayt, CSS karakter) | Kullanılmayan | % |', '|---|---|---|---|---|',
    ...pf.kapsam.map((k) => `| ${k.dosya} | ${k.tur} | ${k.bayt} | ${k.kullanilmayan} | ${k.oran} |`), '',
    ...pf.hatalar.map((h) => `- HATA: ${h}`), ...pf.uyarilar.map((u) => `- uyarı: ${u}`), ''
  ] : [];
  rapor.ozet = { hata: topHata, uyari: topUyari };
  const pfn = rapor.platformFont, tt = rapor.temaTest, ak = rapor.agKes, at = rapor.adTablosu;
  const ekMd = [
    ...(pfn && pfn.oge.length ? ['## Platform fontu (ğıİş içeren öğeler, CSS.getPlatformFontsForNode)', '', '| Öğe | font-family ilk aile | Çizilen yüz × glif |', '|---|---|---|', ...pfn.oge.map((o) => `| ${o.oge} | ${o.aile} | ${o.cizilen || '—'} |`), ''] : []),
    ...(tt && tt.adimlar.length ? ['## Tema üç adım (1280 px)', '', '| Adım | data-theme | body parlaklığı | Sonuç |', '|---|---|---|---|', ...tt.adimlar.map((a) => `| ${a.adim} | ${a.tema || '—'} | ${a.lum ?? '—'} | ${a.gecti ? 'geçti' : 'KALDI'} |`), ''] : []),
    ...(ak ? ['## Kesik ağ (--ag-kes)', '', `- Ağ isteği: ${ak.istek}; adımlar: ${(ak.adimlar || []).join('; ') || 'yok'}; ham hata metni: ${ak.ham ? `"${ak.ham}"` : 'yok'}`, ''] : []),
    ...((rapor.sahte || []).length ? ['## Sahte yanıt (--sahte-yanit)', '', '| Kod | Yakalanan istek | Hata |', '|---|---|---|', ...rapor.sahte.map((x) => `| ${x.kod} | ${x.yakalanan} | ${x.hata.length} |`), ''] : []),
    ...(rapor.geriBildirim ? ['## Geri bildirim ≤ 100 ms (RAIL; istekler 2 sn bekletilip 503 döner)', '', '| Adım | Öğe | İstek | ≤ 100 ms değişiklik | Sonuç |', '|---|---|---|---|---|', ...rapor.geriBildirim.adimlar.map((r) => `| ${ADIM_AD[r.ad] || r.ad} | ${r.oge || 'yok'} | ${r.istek ?? '—'} | ${r.geribildirim || '—'} | ${!r.oge ? 'sınanmadı' : !r.istek ? 'istek yok' : r.geribildirim ? 'geçti' : 'KALDI'} |`), ''] : []),
    ...(rapor.metinAraligi ? ['## Metin aralığı (WCAG 1.4.12)', '', '| Genişlik | Belge taşma px | Metin taşma | Kırpılan |', '|---|---|---|---|', ...rapor.metinAraligi.satir.map((r) => `| ${r.genislik} | ${r.belge} | ${r.metin} | ${r.kirpilan} |`), ''] : []),
    ...(rapor.yakinlastirma ? [`## Yakınlaştırma %${rapor.yakinlastirma.oran} (WCAG 1.4.4 / 1.4.10)`, '', `- CSS görünüm: ${rapor.yakinlastirma.genislik}×${rapor.yakinlastirma.yukseklik}; belge taşma ${rapor.yakinlastirma.belge} px; metin taşma ${rapor.yakinlastirma.metin}`, ''] : []),
    ...(rapor.csp ? ['## CSP', '', `- ${rapor.csp.durum}; ihlal: ${rapor.csp.ihlal.length}`, ...rapor.csp.ihlal.map((v) => `  - ${v}`), ''] : []),
    ...(at && at.satir.length ? ['## Ad tablosu (--ad-tablosu)', '', '| Menü etiketi | h1 | Kırıntı son öğe | document.title | Sonuç |', '|---|---|---|---|---|', ...at.satir.map((r) => `| ${r.etiket} | ${r.h1 || '—'} | ${r.iz || '—'} | ${r.baslik || '—'} | ${r.sonuc} |`), ''] : [])
  ];
  const md = [
    `# Sayfa denetimi`, '', `- Sayfa: \`${SAYFA_ADI}\`${sunucu ? ` (yerleşik sunucu${CSP ? ', CSP başlığı açık' : ', CSP yok'})` : ''}`, `- Tarayıcı: ${rapor.chrome} (headless, prefers-reduced-motion: ${HAREKET ? 'no-preference' : 'reduce'})`, `- Tarih: ${rapor.tarih}`, '',
    `- Kip: ${KATI ? '--kati (kaba işaretçide < 44 px hata)' : 'normal (kaba işaretçide < 44 px uyarı)'}; süre denetimi: ${rapor.sure ? `${rapor.sure.genislik} px / ${rapor.sure.tema}, no-preference, ${rapor.sure.toplam} ihlal` : 'yok'}`, '',
    '| Genişlik | Tema | İşaretçi | Taşma: belge px / metin | Hedef: sayı / <24 / <44 | Odak: durak / halkasız / örtülü | Halka min oran | Metin: sayı / <eşik / min oran | Tipografi ihlali | Klavye aç-kapat | Gezici grup | Konsol | CLS | Kabuk: üst px / marka farkı (geniş · dar) / birincil alt px / görünen satır | Hata | Uyarı |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|', ...satirlar, '',
    ...(genel.length || genelUyari.length ? ['## Sayfa geneli', ...genel.map((h) => `- HATA: ${h}`), ...genelUyari.map((u) => `- uyarı: ${u}`), ''] : []),
    ...ekMd,
    ...perfMd,
    ...rapor.kosular.flatMap((k) => (k.hatalar.length || k.uyarilar.length) ? [`## ${k.genislik} px / ${k.tema}`, ...k.hatalar.map((h) => `- HATA: ${h}`), ...k.uyarilar.map((u) => `- uyarı: ${u}`), ''] : []),
    `**Toplam: ${topHata} hata, ${topUyari} uyarı**`, ''
  ].join('\n');
  console.log(md);
  if (CIKTI) {
    const kl = resolve(CIKTI); mkdirSync(kl, { recursive: true });
    writeFileSync(join(kl, 'sayfa-denetim.json'), JSON.stringify(rapor, null, 2));
    writeFileSync(join(kl, 'sayfa-denetim.md'), md);
  }
  cikisKodu = topHata ? 1 : 0;
} catch (e) {
  console.error('Denetim çalışmadı: ' + e.message);
  cikisKodu = 2;
} finally {
  // Bağlantı hiç açılmadıysa cdp() yanıt beklemeye takılır (süreç asılı kalır): yalnız açık soketle ve süre sınırıyla kapat.
  if (ws && ws.readyState === 1) { try { await Promise.race([cdp('Browser.close'), bekle(3000)]); } catch { /* zaten kapanmış olabilir */ } }
  try { ws && ws.close(); } catch { /* yok say */ }
  if (sunucu) sunucu.close();
  await new Promise((r) => { if (chrome.exitCode !== null) r(); else { chrome.once('exit', r); setTimeout(() => { chrome.kill(); r(); }, 5000); } });
  // Geçici profil çöp kutusuna (rm yok): macOS'ta /usr/bin/trash, yoksa bırakılır ve yolu yazılır.
  if (kendiProfil) {
    const tr = existsSync('/usr/bin/trash') ? spawnSync('/usr/bin/trash', [PROFIL]) : { status: 1 };
    if (tr.status !== 0) console.error(`Geçici profil silinemedi, elle kaldırın: ${PROFIL}`);
  }
}
process.exit(cikisKodu);
