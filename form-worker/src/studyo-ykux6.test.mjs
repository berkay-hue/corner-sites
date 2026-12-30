// 27.12 Yayın kuyruğu ykux6 — tek zaman kaynağı, kuyruk dışı yüzeyler (bilinen hata 2; B4 a onaylı).
// studyo-linkedin-yayin.js, studyo-kurgu-yayin.js (köprü kipi; GENEL zaten öyleydi) ve studyo-blog-yayin.js (Y-5) gün/saati İstanbul saatiyle
// okur ve yazar (istOku/istDeger + timeZone TZ_IST), run_at / at kuyruktaki gibi "+03:00" gider; girdinin altında "İstanbul saati (GMT+3)"
// ipucu; cihaz İstanbul dışındaysa kuyruktaki (ykux5 farkMetni) cümleyle "Senin saatin N saat ileride/geride." satırı. Yeni ortak modül yok.
// Davranış (4 bölge × 3 yüzey) testleri yüzeylerin kendi sahte DOM'larıyla: studyo-linkedin-l6, studyo-byux4, studyo-gkux8 ("ykux6:" testleri).
// Burada: saf yardımcıların bölge matrisi (vm), kuyrukla aynı metin, cihaz saatiyle okuma/yazma kalmadı, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const DOSYA = { li: "assets/studyo-linkedin-yayin.js", kr: "assets/studyo-kurgu-yayin.js", bl: "assets/studyo-blog-yayin.js" };
const KAYNAK = Object.fromEntries(Object.entries(DOSYA).map(([k, p]) => [k, oku(p)]));
const KUYRUK = oku("assets/studyo-kuyruk.js");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}
/* bir dosyanın zaman yardımcıları (aynı adlar üç dosyada) tek vm bağlamında: T dile göre */
const ADLAR = ["p2", "yerelDeger", "yerelOku", "duvar", "istOku", "istDeger", "istIso", "cihazFarkDk", "farkMetni", "tarihYaz", "istYaz"];
function yardimci(src, en) {
  const kod = ["var TZ_IST='Europe/Istanbul',tzF={};"].concat(ADLAR.map((a) => govde(src, "function " + a + "("))).join("\n");
  const ctx = { EN: en, T: (tr, e) => (en ? e : tr) };
  vm.createContext(ctx); vm.runInContext(kod + "\nthis.Y={" + ADLAR.map((a) => a + ":" + a).join(",") + "};", ctx);
  return ctx.Y;
}
const TZ_MATRIS = ["Europe/Istanbul", "UTC", "America/New_York", "Asia/Shanghai"];
function tzIle(tz, f) { const e = process.env.TZ; process.env.TZ = tz; try { return f(); } finally { if (e === undefined) delete process.env.TZ; else process.env.TZ = e; } }

test("a) saf yardımcılar 4 bölge × 3 yüzey: aynı girdi → aynı an, aynı +03:00, aynı metin; fark yalnız İstanbul dışında (kış + yaz)", () => {
  const ornek = [["2027-01-10T12:00", Date.UTC(2027, 0, 10, 9, 0)], ["2027-07-10T00:30", Date.UTC(2027, 6, 9, 21, 30)]];
  const BEK = { "Europe/Istanbul": [0, 0], UTC: [-180, -180], "America/New_York": [-480, -420], "Asia/Shanghai": [300, 300] };
  const gorulen = {};
  for (const tz of TZ_MATRIS) tzIle(tz, () => {
    for (const [ad, src] of Object.entries(KAYNAK)) for (const en of [false, true]) {
      const Y = yardimci(src, en);
      ornek.forEach(([v, ms], i) => {
        const r = Y.istOku(v);
        assert.equal(r.ms, ms, `${tz} ${ad} ${v}`);
        assert.equal(Y.istDeger(ms), v, `${tz} ${ad} istDeger`);
        assert.equal(Y.istIso(ms), v + ":00+03:00", `${tz} ${ad} istIso`);
        assert.equal(Date.parse(Y.istIso(ms)), ms);
        assert.equal(Y.cihazFarkDk(ms), BEK[tz][i], `${tz} ${ad} fark`);
        const k = (en ? "en " : "tr ") + i;
        const m = [Y.tarihYaz(ms), Y.istYaz(ms), Y.farkMetni(Y.cihazFarkDk(ms))];
        if (!gorulen[k]) gorulen[k] = {};
        (gorulen[k][m[0] + "|" + m[1]] = gorulen[k][m[0] + "|" + m[1]] || []).push(tz + " " + ad);
        assert.ok(m[1].endsWith(en ? " (Istanbul)" : " (İstanbul)"), m[1]);
        if (!BEK[tz][i]) assert.equal(m[2], "", `${tz}: İstanbul'da fark satırı yok`);
      });
      // saniyeli an (Hemen yolu): saniye korunur, dakikaya yuvarlanmaz
      assert.equal(Y.istIso(Date.UTC(2027, 0, 10, 9, 0, 42, 500)), "2027-01-10T12:00:42+03:00");
      assert.equal(Y.istOku("2027-02-30T10:00").kod, "bicim"); assert.equal(Y.istOku("").kod, "bicim");
    }
  });
  for (const [k, g] of Object.entries(gorulen)) assert.equal(Object.keys(g).length, 1, k + ": bütün bölge ve yüzeylerde tek metin " + JSON.stringify(g));
  assert.equal(tzIle("America/New_York", () => yardimci(KAYNAK.li, false).farkMetni(-480)), "Senin saatin 8 saat geride.");
  assert.equal(tzIle("Asia/Kolkata", () => yardimci(KAYNAK.bl, true).farkMetni(yardimci(KAYNAK.bl, true).cihazFarkDk(Date.UTC(2027, 0, 10)))), "Your clock is 2 hours 30 minutes ahead.");
});

test("b) fark cümlesi ve kuralı kuyruktakiyle (ykux5 farkMetni / cihazFarkDk) aynı; yeni ortak modül yok", () => {
  const norm = (s) => s.replace(/\s+/g, "").replace(/\bL\(/g, "T(").replace(/function\w+\(/, "function(");
  const kq = norm(govde(KUYRUK, "function farkMetni("));
  for (const [ad, src] of Object.entries(KAYNAK)) {
    assert.equal(norm(govde(src, "function farkMetni(")), kq, ad + ": farkMetni kuyrukla bayt bayt aynı (L→T)");
    const c = govde(src, "function cihazFarkDk(");
    assert.ok(c.includes("/^(Europe\\/Istanbul|Asia\\/Istanbul|Turkey)$/") && c.includes("-new Date(an).getTimezoneOffset()"), ad);
    assert.ok(!/import\s|require\(|studyo-zaman/.test(src), ad + ": ortak modül yok");
  }
  assert.ok(KUYRUK.includes("L('İstanbul saati (GMT+3)', 'Istanbul time (GMT+3)')"), "kuyruk form ipucu aynı ad");
});

test("c) cihaz saatiyle okuma/yazma kalmadı: girdi istOku, değer/min/max istDeger, gösterim timeZone TZ_IST, gövde istIso", () => {
  for (const [ad, src] of Object.entries(KAYNAK)) {
    const k = yorumsuz(src);
    assert.doesNotMatch(k, /yerelOku\(ti\.value\)/, ad + ": cihaz saatiyle okuma yok");
    assert.doesNotMatch(k, /ti\.(min|max|value)=yerelDeger\(/, ad + ": cihaz saatiyle değer yok");
    assert.doesNotMatch(k, /\?istDeger\([^)]*\):yerelDeger\(/, ad + ": kipe göre ayrım yok");
    assert.ok(govde(src, "function tarihYaz(").includes("timeZone:TZ_IST"), ad + ": tarihYaz İstanbul");
    // yerelOku/yerelDeger yalnız Intl saat dilimi yoksa (istOku/istDeger yedeği) çağrılır
    for (const f of ["yerelOku(", "yerelDeger("]) {
      const yer = k.split(f).length - 2;
      assert.ok(yer <= 1, `${ad}: ${f} yalnız yedek (${yer})`);
    }
  }
  assert.ok(KAYNAK.li.includes("return kanalIs(t,istIso(ms),medya,iz);"), "LinkedIn iş gövdesi +03:00");
  const liKalan = [govde(KAYNAK.li, "function istIso("), govde(KAYNAK.li, "function tarihYaz(")].reduce((s, g) => s.replace(g, ""), yorumsuz(KAYNAK.li));
  assert.ok(!/toISOString\(\)/.test(liKalan), "LinkedIn: yedekler dışında ISO (Z) yok");
  assert.equal((KAYNAK.kr.match(/runAt:istIso\(ms\)/g) || []).length, 2, "Video + Görsel gönderimi +03:00");
  assert.ok(KAYNAK.kr.includes("return {ok:true,ms:r.ms,runAt:istIso(r.ms)};"), "GENEL planDenetle +03:00");
  assert.ok(KAYNAK.bl.includes("at=istIso(Math.max(ms,Date.now()));atSec=new Date(ms).toISOString();"), "Blog push at +03:00; yerel kayıt ISO");
  assert.ok(KAYNAK.bl.includes("function kayitAt(g){return g.at?istDeger(Date.parse(g.at)):''}"), "kayıttan kurulan saat İstanbul");
  // köprü kipi: 5 dk sınırı ve hata metinleri aynı, saat geçişinde olmayan saat GENEL'in metniyle
  assert.ok(KAYNAK.kr.includes("else if(planli){var po=istOku(ti.value);ms=po.ms;"));
  assert.ok(KAYNAK.kr.includes("if(po.kod==='yok'){hataYaz(planHata('yok',taslak),ti);return}"));
  assert.ok(KAYNAK.kr.includes("if(!(ms>=Date.now()+ERKEN-60000&&ms<=Date.now()+uzak()-60000)){hataYaz(hataMetni(taslak?'run_at':'run_at_media'),ti);return}}"));
});

test("d) ipucu 'İstanbul saati (GMT+3)' (TR + EN) üç yüzeyde; fark satırı ipucunun hemen altında, gizli başlar, girdi ikisini okur; satır içi stil / HTML dizesi yok", () => {
  for (const [ad, src, on] of [["li", KAYNAK.li, "li-yy-fark"], ["kr", KAYNAK.kr, "kr-yy-fark"], ["bl", KAYNAK.bl, "bl-yy-fark"]]) {
    assert.ok(src.includes("İstanbul saati (GMT+3). ") && src.includes("Istanbul time (GMT+3). "), ad);
    assert.ok(!/Saat bu cihazın saat diliminde|this device’s time zone|Saat Türkiye saatiyle/.test(src), ad + ": eski ipucu yok");
    assert.ok(src.includes(`var fk=el('p','ipucu ${on}');fk.id=on+'tarih-fark';fk.hidden=true;`), ad);
    assert.ok(src.includes("tk.appendChild(tip);tk.appendChild(fk);"), ad + ": ipucunun hemen altında");
    const k = yorumsuz(src);
    assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|style=/.test(k), ad);
  }
  assert.ok(KAYNAK.bl.includes("function tipIds(){return fk.hidden?tip.id:tip.id+' '+fk.id}"));
  assert.ok(!KAYNAK.kr.includes("(Türkiye saati)"), "sonuçta tek ad: (İstanbul)");
});

test("f) inceleme: Blog 'şimdi' kaydı da İstanbul + ek (iç içe parantez yok); köprü/GENEL planlı sonuçta ad parantezsiz; saat geçişi metni 'İstanbul'", () => {
  const g = govde(KAYNAK.bl, "function gecmisCumle(");
  assert.ok(g.includes("var t=istYaz(g.at?Date.parse(g.at):g.ts);") && !g.includes("tarihYaz("), "iki dal da istYaz");
  assert.ok(!/gönderildi \('\+t|\('\+t\+'\)/.test(g), "saat parantez içinde değil (istYaz zaten '(İstanbul)' ekler)");
  assert.ok(g.includes("gönderildi: '+t+'.'") && g.includes("as a draft: '+t+'.'") && g.includes("“'+ad+'”: '+t+'.'"), "TR + EN iki nokta");
  for (const en of [false, true]) {
    const Y = yardimci(KAYNAK.bl, en), ms = Date.parse("2026-12-27T12:00:00Z");
    const ctx = { T: (tr, e) => (en ? e : tr), istYaz: Y.istYaz, tarihYaz: Y.tarihYaz };
    vm.createContext(ctx); vm.runInContext(g + "\nthis.f=gecmisCumle;", ctx);
    const m = ctx.f({ mode: "draft", ts: ms }, "Kuzey");
    assert.ok(m.endsWith(en ? " 15:00 (Istanbul)." : " 15:00 (İstanbul)."), m);
    assert.equal((m.match(/\(/g) || []).length, 1, m);
    for (const tz of TZ_MATRIS) assert.equal(tzIle(tz, () => ctx.f({ mode: "publish", ts: ms }, "Kuzey")), ctx.f({ mode: "publish", ts: ms }, "Kuzey"), tz);
  }
  assert.ok(KAYNAK.kr.includes("[T('Planlandı: ','Scheduled: ')+gr.filter(function(g){return !g.h}).map(function(g){return istYaz(g.ms)+' · '+adlar(g.l)}).join('; ')]"), "ad parantezsiz");
  assert.ok(!KAYNAK.kr.includes("' ('+adlar(iyi)+') · '"), "eski iki parantez yok");
  assert.ok(KAYNAK.kr.includes("Bu saat İstanbul saatinde yok") && KAYNAK.kr.includes("does not exist in Istanbul time") && !/Türkiye saatinde|Türkiye time/.test(KAYNAK.kr));
});

test("e) ?v: studyo-kurgu-yayin.js f29 (8 sayfa), studyo-linkedin-yayin.js f18 (TR + EN ana sayfa), studyo-blog-yayin.js f18 (Blog TR + EN); eski sürüm yok", () => {
  const V = { "studyo-kurgu-yayin.js": ["f47", 8, /f(1[0-9]|2[0-8]|3[5789]|4[0-6])"/], "studyo-linkedin-yayin.js": ["f30", 2, /f([1-9]|1[0-7])"/], "studyo-blog-yayin.js": ["f20", 2, /f([1-9]|1[0-7])"/] };
  const html = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } }; gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [y, , eski]] of Object.entries(V)) {
      const q = f.replace(/[.-]/g, "\\$&");
      const tum = h.match(new RegExp(`/assets/${q}\\?v=[a-z0-9]+"`, "g")) || [];
      for (const x of tum) { assert.equal(x, `/assets/${f}?v=${y}"`, p); assert.doesNotMatch(x, eski, p); }
      say[f] = (say[f] || 0) + tum.length;
    }
  }
  for (const [f, [, n]] of Object.entries(V)) assert.equal(say[f], n, f);
});
