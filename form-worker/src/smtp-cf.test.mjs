// Cloudflare Email Sending yolu (MAIL_YOLU="cf"): smtp.js EMAIL bağlamasını kullanır, Gmail SMTP'ye hiç bağlanmaz
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    return next(spec, ctx);
  },
});
const { smtpReady, smtpFrom, smtpSend } = await import("./smtp.js");

const m = { to: "uye@ornek.test", from: { email: "noreply@ornek.test", name: "Social Media Corner" }, subject: "Doğrula", text: "t", html: "<p>h</p>" };
const cfEnv = (send, extra = {}) => ({ MAIL_YOLU: "cf", EMAIL_FROM: "noreply@ornek.test", EMAIL: { send }, ...extra });

test("cf yolu: EMAIL.send nesne biçimiyle çağrılır, soket açılmaz", async () => {
  const calls = [];
  const r = await smtpSend(cfEnv(async a => { calls.push(a); return { messageId: "x1" }; }), m);
  assert.deepEqual(r, { messageId: "x1" });
  assert.deepEqual(calls, [{ to: m.to, from: m.from, subject: m.subject, text: "t", html: "<p>h</p>" }]);
});

test("cf yolu: smtpReady ve smtpFrom SMTP secret'ı olmadan da hazır", () => {
  const env = cfEnv(async () => ({}));
  assert.equal(smtpReady(env), true);
  assert.equal(smtpFrom(env), "noreply@ornek.test");
});

test("cf kapalıysa ya da bağlama yoksa eski SMTP davranışı", () => {
  assert.equal(smtpReady({ MAIL_YOLU: "smtp", EMAIL: {}, EMAIL_FROM: "a@b.c" }), false);
  assert.equal(smtpReady({ MAIL_YOLU: "cf", EMAIL_FROM: "a@b.c" }), false);
  assert.equal(smtpFrom({ MAIL_YOLU: "cf", SMTP_USER: "u@b.c" }), "u@b.c");
  assert.equal(smtpReady({ MAIL_YOLU: "cf", SMTP_USER: "u@b.c", SMTP_PASS: "p" }), true);
});

test("cf hata kodu panelde okunur açıklamayla döner", async () => {
  const err = Object.assign(new Error("recipient not allowed on this plan"), { code: "E_RECIPIENT_PLAN_RESTRICTED" });
  await assert.rejects(smtpSend(cfEnv(async () => { throw err; }), m),
    { message: "cf e-posta E_RECIPIENT_PLAN_RESTRICTED (ücretsiz planda yalnız doğrulanmış adreslere gider: Workers Paid gerekli): recipient not allowed on this plan" });
  const dom = Object.assign(new Error("domain"), { code: "E_SENDER_DOMAIN_NOT_AVAILABLE" });
  await assert.rejects(smtpSend(cfEnv(async () => { throw dom; }), m), /onboard edilmemiş/);
  await assert.rejects(smtpSend(cfEnv(async () => { throw new TypeError("bad from"); }), m), /^Error: cf e-posta TypeError: bad from$|cf e-posta TypeError: bad from/);
});

test("cf yolu da başlık enjeksiyonlu adresi reddeder", async () => {
  let called = false;
  await assert.rejects(smtpSend(cfEnv(async () => { called = true; }), { ...m, to: "a@b.c\r\nBcc: x@y.z" }), /geçersiz adres/);
  assert.equal(called, false);
});
