// vparcpu ölçüm betikleri için geçici paket klasörü: $TMPDIR altında açılır, süreç biterken (process.exit dahil) `trash` ile
// Çöp'e taşınır (rm yok). --tut verilirse ya da trash yoksa klasör bırakılır ve yolu stderr'e yazılır.
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function geciciKlasor(onek) {
  const k = mkdtempSync(join(process.env.TMPDIR || tmpdir(), onek));
  process.on("exit", () => {
    if (process.argv.includes("--tut")) { console.error("geçici klasör bırakıldı:", k); return; }
    try { execFileSync("trash", [k], { stdio: "ignore" }); }
    catch { console.error("geçici klasör kaldı (trash yok), elle Çöp'e taşı:", k); }
  });
  return k;
}
