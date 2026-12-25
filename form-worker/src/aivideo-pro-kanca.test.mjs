// node --test src/aivideo-pro-kanca.test.mjs — vpux32b: B2B kanca kütüphanesi (PRO_KANCA) ve otomatik kanca adayı (kancaAday).
// Saf fonksiyonlar; LLM/ağ/D1 yok. Kullanıcıya soru yok: sunucu aday verir, yönetmen seçer, denetim kanca_tur ∈ aday ister (sema testi).
import { test } from "node:test";
import assert from "node:assert/strict";

const { PRO_KANCA, KANCA_VARSAYILAN, KANCA_YEDEK, KANCA_HAVUZ, kancaAday, kancaIsaret, istemRakam, kancaSatirlari, ISTEM_RAKAM_MAX } = await import("./aivideo-pro-kanca.js");
const { PRO_KANCA_ID, PRO_KANCA_OYUN, PRO_OYUN_BICIM, PRO_BICIM, PRO_BICIM_BETA, kancaAdaySuz, kancaIzin } = await import("./aivideo-pro-sema.js");

const B2B = PRO_KANCA_ID.filter(x => x !== PRO_KANCA_OYUN);
const TOHUM = Array.from({ length: 64 }, (_, i) => i * 2654435761 % 0x100000000);
const idler = istem => kancaIsaret(istem).map(x => x.id);

test("vpux32b PRO_KANCA: 16 B2B aile + oyun, sıra ve kimlikler şemadaki PRO_KANCA_ID ile birebir; donuk; her B2B ailesinde TR/EN kalıp, uygun/değil ve işaret var", () => {
  assert.deepEqual(PRO_KANCA.map(k => k.id), [...PRO_KANCA_ID]);
  assert.deepEqual(B2B, ["liste", "hata", "atliyor", "keske", "karsi_sezgi", "gizli_bedel", "kimlik", "senaryo", "once_sonra", "tek_degisiklik", "soru", "kontrol", "perde_arkasi", "karsilastirma", "rakam", "uyari"]);
  assert.equal(PRO_KANCA_ID.at(-1), "oyun");
  assert.ok(Object.isFrozen(PRO_KANCA) && Object.isFrozen(PRO_KANCA_ID) && PRO_KANCA.every(Object.isFrozen));
  for (const k of PRO_KANCA) {
    for (const a of ["tr", "en", "uygun", "degil"]) assert.ok(typeof k[a] === "string" && k[a].trim().length > 3, `${k.id}.${a}`);
    assert.equal(!!k.isaret, k.id !== PRO_KANCA_OYUN, k.id + " işaret");
  }
  // oyun biçimleri = İkili seç + beta biçimler (sohbet ve konu B2B ailesi alır)
  assert.deepEqual([...PRO_OYUN_BICIM].sort(), ["ikili_sec", ...PRO_BICIM_BETA].sort());
  assert.ok(PRO_OYUN_BICIM.every(b => PRO_BICIM.includes(b)) && !PRO_OYUN_BICIM.includes("konu") && !PRO_OYUN_BICIM.includes("sohbet"));
  assert.deepEqual([...KANCA_VARSAYILAN], ["liste", "kimlik", "soru"]);
  // Berkay'ın "%90 şunu atlıyor" örneği kuralla uyumlu hâliyle: oran yok, "çoğu"
  assert.ok(!PRO_KANCA.some(k => /%|yüzde|percent/i.test(k.tr + k.en)), "kalıplarda oran yok (D1)");
  assert.match(PRO_KANCA.find(k => k.id === "atliyor").tr, /çoğu zaman/);
  // CTA kancada yok: kalıplarda takip/kaydet/yorum çağrısı yok
  assert.ok(!PRO_KANCA.some(k => /takip et|kaydet|yorumlara|follow|subscribe|comment below/i.test(k.tr + k.en)));
});

test("vpux32b kancaAday: Berkay'ın day trader istemi → adaylar {liste, tek_degisiklik, kimlik, senaryo} içinden 3 tane (her tohumda); D1'deki istem de B2B ailesinden", () => {
  const kume = new Set(["liste", "tek_degisiklik", "kimlik", "senaryo"]);
  assert.deepEqual(new Set(idler("day trader'ın gününü değiştirecek şeyler")), kume);
  const ilkler = new Set();
  for (const t of TOHUM) {
    const a = kancaAday("day trader'ın gününü değiştirecek şeyler", t, "tr");
    assert.equal(a.length, 3);
    assert.equal(new Set(a).size, 3, "tekrar yok");
    assert.ok(a.every(x => kume.has(x)), a.join());
    ilkler.add(a[0]);
  }
  assert.deepEqual(ilkler, kume, "tohumla dört aile de başa geçer (çeşitlilik)");
  for (const t of TOHUM) {
    const a = kancaAday("Day trader bir günde nasıl işlemler almalıdır?", t, "tr");
    assert.ok(a.every(x => ["senaryo", "kimlik", "liste"].includes(x)), a.join());
  }
  // TR istem + dil en: işaretler iki dilde birlikte, sonuç aynı
  assert.deepEqual(kancaAday("day trader'ın gününü değiştirecek şeyler", 7, "en"), kancaAday("day trader'ın gününü değiştirecek şeyler", 7, "tr"));
});

test("vpux32b kancaAday: aynı tohum aynı sırayı, farklı tohum farklı ilk adayı verir; rakamsız istemde rakam asla aday değil; oyun asla aday değil", () => {
  const istem = "SaaS satış ekibi için soğuk arama hataları";
  assert.deepEqual(kancaAday(istem, 42, "tr"), kancaAday(istem, 42, "tr"));
  assert.notEqual(kancaAday(istem, 0, "tr")[0], kancaAday(istem, 1, "tr")[0]);
  const DERLEM = [...TR_B2B, ...EN_B2B, ...OYUN_ISTEM, ...YANLIS_POZITIF.map(x => x[0]), "", "x", "   "];
  for (const s of DERLEM) for (const t of TOHUM.slice(0, 16)) {
    const a = kancaAday(s, t, "tr");
    assert.equal(a.length, 3, s);
    assert.ok(!a.includes(PRO_KANCA_OYUN), "oyun aday değil: " + s);
    assert.ok(a.every(x => B2B.includes(x)), s);
    if (!/\d/.test(s)) assert.ok(!a.includes("rakam"), "rakamsız istemde rakam yok: " + s);
    assert.deepEqual(kancaAdaySuz(a), a, "sunucu süzgecinden aynen geçer");
  }
  // rakamlı istemde rakam havuzda (aday olabilir)
  assert.ok(idler("Günde 15 dakikada LinkedIn profilini güncelle").includes("rakam"));
  assert.ok(TOHUM.some(t => kancaAday("Günde 15 dakikada LinkedIn profilini güncelle", t, "tr").includes("rakam")));
  // işaret yoksa varsayılan aileler (tohumla döner)
  assert.deepEqual(new Set(kancaAday("Kurumsal kimlik", 0, "tr")), new Set(KANCA_VARSAYILAN));
  assert.deepEqual(kancaAday("Kurumsal kimlik", 0, "tr"), ["liste", "kimlik", "soru"]);
  assert.deepEqual(kancaAday("Kurumsal kimlik", 1, "tr"), ["kimlik", "soru", "liste"]);
  // bir işaret varsa varsayılanlarla tamamlanır, havuz en çok 5 aile
  assert.deepEqual(kancaAday("Excel mi Notion mı?", 0, "tr"), ["karsilastirma", "liste", "kimlik"]);
  const cok = "5 hata, efsane, maliyet, saat 9 toplantı, önce ve sonra, kontrol listesi, risk, tek değişiklik, CFO için rutin, yorum";
  assert.ok(kancaIsaret(cok).length > KANCA_HAVUZ);
  const havuz = new Set(TOHUM.flatMap(t => kancaAday(cok, t, "tr")));
  assert.ok(havuz.size <= KANCA_HAVUZ, [...havuz].join());
  // bozuk girdi fırlatmaz
  for (const v of [null, undefined, 5, {}, [], "ğ".repeat(5000)]) assert.equal(kancaAday(v, -3, "xx").length, 3);
  for (const t of [NaN, -1, 1.5, "3", null]) assert.deepEqual(kancaAday(istem, t, "tr"), kancaAday(istem, 0, "tr"), String(t));
});

test("vpux32b inceleme 1: havuz 3'ten az eşleşmede varsayılan + yedekle 5'e tamamlanır, en güçlü aile her adayda; zayıf işaretli istemde tohum kümeyi değiştirir; haric (ücretsiz tekrarda kaynağın kanca_tur'u) hiç aday olmaz", () => {
  assert.deepEqual([...KANCA_YEDEK], ["tek_degisiklik", "hata", "atliyor", "karsi_sezgi"]);
  assert.ok(Object.isFrozen(KANCA_YEDEK) && [...KANCA_VARSAYILAN, ...KANCA_YEDEK].every(x => B2B.includes(x) && x !== "rakam"));
  assert.equal(new Set([...KANCA_VARSAYILAN, ...KANCA_YEDEK]).size, 7);
  for (const s of [...TR_B2B, ...EN_B2B, "Kurumsal kimlik", "Excel mi Notion mı?"]) {
    const es = idler(s), kume = new Set();
    for (const t of TOHUM) {
      const a = kancaAday(s, t, "tr");
      a.forEach(x => kume.add(x));
      if (es.length) assert.ok(a.includes(es[0]), `${s}: en güçlü aile ${es[0]} her adayda (${a})`);
      // ücretsiz tekrar: kaynağın seçtiği her aday dışarıda kalır, liste yine 3 B2B ailesi
      for (const x of a) {
        const b = kancaAday(s, (t + 1) >>> 0, "tr", x);
        assert.ok(b.length === 3 && !b.includes(x) && b.every(y => B2B.includes(y)), `${s} haric ${x} → ${b}`);
      }
    }
    assert.ok(kume.size <= KANCA_HAVUZ, s);
    if (es.length < 3) assert.ok(kume.size > 3, `${s}: zayıf işarette tohum kümeyi değiştirir (${[...kume]})`);
  }
  assert.deepEqual(new Set(TOHUM.flatMap(t => kancaAday("Kurumsal kimlik", t, "tr"))), new Set(["liste", "kimlik", "soru", "tek_degisiklik", "hata"]));
  assert.deepEqual(kancaAday("Excel mi Notion mı?", 0, "tr", ["liste", "x", 3]), ["karsilastirma", "kimlik", "soru"], "dizi haric; bilinmeyen öğe yok sayılır");
  assert.deepEqual(kancaAday("Excel mi Notion mı?", 0, "tr", "karsilastirma"), ["liste", "kimlik", "soru"], "çapa haricse eşleşmesiz pencere");
  for (const h of [null, undefined, 5, {}, "", "oyun"]) assert.deepEqual(kancaAday("Excel mi Notion mı?", 9, "tr", h), kancaAday("Excel mi Notion mı?", 9, "tr"), String(h));
});

test("vpux32b inceleme 2: rakam işareti sayı başına (basamak değil); harfe bitişik rakam ve yalın 19xx/20xx yılı rakam ailesini aday yapmaz; istemRakam B2B/Q4'ten sayı sızdırmaz, yılı tutar", () => {
  const p = s => kancaIsaret(s).find(x => x.id === "rakam")?.puan || 0;
  assert.equal(p("2026'da 5 hata"), 1);
  assert.equal(p("1500 TL ile 12 ayda 3,5 kat"), 3, "en çok 3, her sayı bir");
  assert.equal(p("12345"), 1, "tek sayı tek eşleşme");
  for (const s of ["B2B", "Q4", "H1 2026", "2026 trendleri", "1999'dan beri", "B2B2C", "SaaS B2B 2025"]) assert.equal(p(s), 0, s);
  for (const s of ["%20 indirim", "15dk", "2026.5 sürümü", "10x büyüme", "Günde 15 dakika"]) assert.ok(p(s) > 0, s);
  for (const t of TOHUM.slice(0, 16)) assert.ok(!kancaAday("B2B SaaS şirketleri için 2026 içerik trendleri", t, "tr").includes("rakam"));
  assert.deepEqual(istemRakam("B2B Q4 planı 2026, H1'de 3 hedef"), [3, 2026]);
});

test("vpux32b inceleme 5–6: kalıplar konuya nötr — EN karsi_sezgi kendi \"yanlış deme\" kuralına uyar; sabit sayı, saat ve trader dili yok ({n}/{saat} yer tutucu)", () => {
  const k = id => PRO_KANCA.find(x => x.id === id);
  assert.doesNotMatch(k("karsi_sezgi").en, /\bwrong\b/i);
  assert.doesNotMatch(k("karsi_sezgi").tr, /yanlış/i);
  for (const x of PRO_KANCA) {
    if (x.id === PRO_KANCA_OYUN) continue;
    assert.doesNotMatch(x.tr + " " + x.en, /\d|piyasa|işleme|market|\bthe open\b/i, x.id);
  }
  assert.match(k("rakam").tr, /\{n\}/);
  assert.match(k("senaryo").tr, /\{saat\}/);
});

// 20 TR + 10 EN B2B konusu: üçü de B2B ailesi, beklenen aile havuzda
const TR_B2B = ["SaaS satış ekibinin pazartesi sabahı yaptığı hatalar", "İK ekibi için işe alım sürecinde 5 adım", "Muhasebecilerin yıl sonunda atladığı kontroller",
  "Emlakçılar için ilan fotoğrafı ipuçları", "E-ticaret sitelerinde sepeti terk etmenin gizli maliyeti", "Kurucuların ilk yıl keşke bilseydim dediği şeyler",
  "B2B pazarlamada en yaygın efsane", "LinkedIn DM stratejisi", "WhatsApp Business ile satış", "Excel mi Notion mı?", "Toplantı notunu e-postayla mı panelden mi paylaşmalı",
  "Satış temsilcileri için soğuk arama rutini", "Müşteri hizmetlerinde dönüşüm: önce ve sonra", "Avukatların sözleşmede dikkat etmesi gereken riskler",
  "Yazılımcılar için kod inceleme kontrol listesi", "Restoran sahipleri için menü fiyatlama", "KOBİ'ler için nakit akışı", "Pazarlamacının gününü değiştirecek tek alışkanlık",
  "Kendini test et: satış hunin ne kadar sağlıklı?", "Danışmanlar için teklif yazımı"];
const EN_B2B = ["5 mistakes CFOs make with cash flow", "Myths about cold email", "Before and after: our onboarding", "HubSpot vs a spreadsheet for small teams",
  "How to choose your CRM", "Pick the right pricing model", "The morning routine of top sales reps", "One habit that changes a founder's week",
  "What do you think about four-day weeks?", "Don't launch before you check this"];
const OYUN_ISTEM = ["1–6 arası bir kart seç: pazarlama taktiği", "Bir fincan seç, bu hafta hangi tipsin", "Burçlara göre müşteri tipleri", "İlk ne gördün?", "Bir mum seç, cevap sonraki videoda"];
// [istem, beklenen havuzdaki aile]
const BEKLENEN = [["SaaS satış ekibinin pazartesi sabahı yaptığı hatalar", ["hata", "kimlik", "senaryo"]], ["Muhasebecilerin yıl sonunda atladığı kontroller", ["atliyor", "kimlik"]],
  ["E-ticaret sitelerinde sepeti terk etmenin gizli maliyeti", ["gizli_bedel"]], ["Kurucuların ilk yıl keşke bilseydim dediği şeyler", ["keske", "kimlik", "liste"]],
  ["B2B pazarlamada en yaygın efsane", ["karsi_sezgi"]], ["Excel mi Notion mı?", ["karsilastirma"]], ["Toplantı notunu e-postayla mı panelden mi paylaşmalı", ["karsilastirma", "senaryo"]],
  ["Müşteri hizmetlerinde dönüşüm: önce ve sonra", ["once_sonra"]], ["Avukatların sözleşmede dikkat etmesi gereken riskler", ["uyari", "kimlik"]],
  ["Yazılımcılar için kod inceleme kontrol listesi", ["atliyor", "kimlik"]], ["Pazarlamacının gününü değiştirecek tek alışkanlık", ["tek_degisiklik", "liste", "kimlik"]],
  ["Kendini test et: satış hunin ne kadar sağlıklı?", ["kontrol"]], ["Satış temsilcileri için soğuk arama rutini", ["perde_arkasi", "kimlik"]],
  ["5 mistakes CFOs make with cash flow", ["hata", "kimlik", "rakam"]], ["Myths about cold email", ["karsi_sezgi"]], ["Before and after: our onboarding", ["once_sonra"]],
  ["HubSpot vs a spreadsheet for small teams", ["karsilastirma"]], ["The morning routine of top sales reps", ["senaryo", "perde_arkasi", "kimlik"]],
  ["One habit that changes a founder's week", ["tek_degisiklik", "kimlik"]], ["What do you think about four-day weeks?", ["soru"]], ["Don't launch before you check this", ["uyari"]],
  ["How to choose your CRM", ["liste"]], ["Day trader bir günde nasıl işlemler almalıdır?", ["senaryo", "kimlik", "liste"]]];
// Yanlış pozitif tuzakları: [istem, bu ailelerden HİÇBİRİ eşleşmemeli] — kelime kökünün başka anlamı (TR ekleri, EN kelime içleri)
const YANLIS_POZITIF = [["Teknoloji şirketleri için teklif yazımı", ["tek_degisiklik"]], ["Gündem takibi için haber bülteni", ["senaryo"]], ["Bu hatalardan kaçının", ["kontrol"]],
  ["Saatçi dükkanı için Instagram", ["senaryo"]], ["Yolculuk sektöründe müşteri deneyimi", ["liste", "keske"]], ["Seyahat acentesi için kampanya", ["liste"]],
  ["Hatay'da restoran açmak", ["hata"]], ["Cooperation across departments", ["kimlik"]], ["Opening hours for clinics", ["senaryo"]], ["Today's market recap", ["senaryo"]],
  ["Sakin bir ofis düzeni", ["uyari"]], ["Daily standup notes", ["senaryo"]], ["Kurumsal kimlik", ["kimlik"]], ["Yorgun ekipler için motivasyon", ["soru"]],
  ["Ürün fotoğrafı çekimi", ["kimlik", "rakam"]], ["Cevap sonraki videoda değil, bu videoda", ["rakam"]], ["Teklif hazırlama süreci", ["tek_degisiklik", "atliyor"]],
  // inceleme 32b-2 ve 32b-7: harfe bitişik rakam ve yalın yıl sayı değil; virgülle ayrılan iki soru eki kıyas değil
  ["B2B satış ekipleri için LinkedIn'de güven kazanmanın yolları", ["rakam"]], ["B2B SaaS şirketleri için 2026 içerik trendleri", ["rakam"]],
  ["Q4 planning for B2B sales teams", ["rakam"]], ["H1 hedefleri ve B2C2B kanalları", ["rakam"]], ["İşe yarar mı, değer mi?", ["karsilastirma"]],
  ["Bu araç pahalı mı; ekip kullanır mı?", ["karsilastirma"]]];

test("vpux32b kancaAday tablo: 20 TR + 10 EN B2B konusu üç B2B adayı alır; beklenen aileler havuzda; TR ve EN yanlış pozitif tuzakları eşleşmez", () => {
  assert.equal(TR_B2B.length, 20);
  assert.equal(EN_B2B.length, 10);
  for (const s of [...TR_B2B, ...EN_B2B]) {
    const a = kancaAday(s, 3, s === s.normalize("NFC") && /[çğıöşüİ]/i.test(s) ? "tr" : "en");
    assert.equal(a.length, 3, s);
    assert.ok(a.every(x => B2B.includes(x)), s + " → " + a);
  }
  for (const [s, bek] of BEKLENEN) {
    const h = idler(s).slice(0, KANCA_HAVUZ);
    for (const b of bek) assert.ok(h.includes(b), `${s} → ${b} havuzda yok (${h})`);
  }
  for (const [s, yok] of YANLIS_POZITIF) {
    const h = idler(s);
    for (const y of yok) assert.ok(!h.includes(y), `${s} → ${y} yanlış pozitif (${h})`);
  }
  // seçim oyunu istemi de B2B adayı alır (kanca_tur oyunu biçim belirler, denetimde kancaIzin)
  for (const s of OYUN_ISTEM) assert.ok(kancaAday(s, 0, "tr").every(x => B2B.includes(x)), s);
});

test("vpux32b kancaAdaySuz / kancaIzin: bilinmeyen, oyun ve tekrar düşer, en çok 3; dizi değil ya da boş → null; oyun biçiminde yalnız oyun", () => {
  assert.deepEqual(kancaAdaySuz(["liste", "kimlik", "soru"]), ["liste", "kimlik", "soru"]);
  assert.deepEqual(kancaAdaySuz(["liste", "liste", "oyun", "<b>", "senaryo", 3, "hata", "uyari"]), ["liste", "senaryo", "hata"]);
  for (const v of [null, undefined, "liste", {}, [], ["oyun"], ["x"], [1, 2]]) assert.equal(kancaAdaySuz(v), null, JSON.stringify(v));
  assert.deepEqual(kancaAdaySuz(["__proto__", "constructor", "rakam"]), ["rakam"]);
  for (const b of PRO_OYUN_BICIM) assert.deepEqual(kancaIzin(b, ["liste"]), ["oyun"], b);
  for (const b of ["konu", "sohbet", "bilinmeyen"]) assert.deepEqual(kancaIzin(b, ["liste", "hata"]), ["liste", "hata"], b);
});

test("vpux32b istemRakam: istemdeki sayılar artan ve tekrarsız (ondalık , ya da .), en çok 20; rakamsız/bozuk istem boş", () => {
  assert.deepEqual(istemRakam("Günde 15 dakika, 3,5 saat, 09:29, 2020–2025, yine 15"), [3.5, 9, 15, 29, 2020, 2025]);
  assert.deepEqual(istemRakam("Day trader'ın gününü değiştirecek şeyler"), []);
  for (const v of [null, undefined, 5, {}, ""]) assert.ok(Array.isArray(istemRakam(v)));
  assert.equal(istemRakam(Array.from({ length: 40 }, (_, i) => String(i)).join(" ")).length, ISTEM_RAKAM_MAX);
  assert.deepEqual(istemRakam("%90 şunu atlıyor"), [90]);
});

test("vpux32b kancaSatirlari: 17 satır, tablo sırasıyla; her satır kimlik, TR ve EN kalıbı, Uygun ve Değil taşır; yalnız tablodan (girdiden bağımsız)", () => {
  const s = kancaSatirlari();
  assert.equal(s.length, PRO_KANCA.length);
  s.forEach((x, i) => {
    const k = PRO_KANCA[i];
    assert.ok(x.startsWith(`- ${k.id} — "${k.tr}" / "${k.en}". Uygun: `), x);
    assert.ok(x.includes(`. Değil: ${k.degil}.`), x);
    assert.ok(!/[`<>]|\$\{/.test(x), "kod/etiket yok: " + x);
  });
  assert.deepEqual(kancaSatirlari(), s);
});

test("vpux32b CPU: kancaAday 2000 kod noktalı kötü durum istemlerinde medyan ≤ 1 ms, p99 ≤ 2 ms (YOL ölçütü; CF 10 ms bütçesi; ısınmadan sonra)", () => {
  const kotu = ["mi ".repeat(667), "ğ ".repeat(1000), "a".repeat(2000), "1 ".repeat(1000), "hata yanlış kaçın efsane maliyet saat gün toplantı ".repeat(40).slice(0, 2000),
    "Day trader'ın gününü değiştirecek şeyler ".repeat(50).slice(0, 2000), "m".repeat(1999) + "?"].map(s => [...s].slice(0, 2000).join(""));
  for (const s of kotu) assert.ok([...s].length <= 2000);
  for (let i = 0; i < 30; i++) for (const s of kotu) kancaAday(s, i, "tr");
  const tur = () => {
    const xs = [];
    for (let i = 0; i < 60; i++) for (const s of kotu) { const t = performance.now(); kancaAday(s, i, "tr"); xs.push(performance.now() - t); }
    xs.sort((a, b) => a - b);
    return [xs[Math.floor(xs.length * 0.5)], xs[Math.floor(xs.length * 0.99)]];
  };
  const r = [tur(), tur(), tur()];
  const med = Math.min(...r.map(x => x[0])), p99 = Math.min(...r.map(x => x[1]));
  assert.ok(med <= 1, `medyan ${med.toFixed(3)} ms`);
  assert.ok(p99 <= 2, `p99 ${p99.toFixed(3)} ms`);
});
