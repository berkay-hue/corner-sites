// "Garanti viral" ifadesi (F18-5): yaprak modül, içe aktarma yok. gonderi-hakem.js buradan alır ve aynı adla yeniden dışa verir (çağıranlar
// değişmez). vpux39: Viral Pro denetimi (aivideo-pro-sema.js) bunu doğrudan içe aktarır; gonderi-hakem generate.js ve cloudflare: modüllerini
// çektiği için sema modülü onu içe aktaramaz (Node testlerinde ve döngüde).
export const GARANTI_RE = /(?:garanti(?:li)?\s+viral(?:\s+(?:olur|olacak|olacaktır))?|viral\s+(?:olması\s+)?garanti(?:si|li|dir)?|guaranteed(?:\s+to\s+go)?\s+viral|viral\s+guarantee(?:d)?)/giu;
export const GARANTI_VAR = new RegExp(GARANTI_RE.source, "iu");
export const garantiSil = s => String(s).replace(GARANTI_RE, "").replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim();
