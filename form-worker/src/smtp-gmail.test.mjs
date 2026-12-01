// Gmail API yolu (GOOGLE_* secret'ları varsa): smtp.js önce token alır, sonra users/me/messages/send; SMTP soketi açılmaz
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

const m = { to: "uye@ornek.test", from: { email: "berkay@ornek.test", name: "Social Media Corner" }, subject: "E-postanı doğrula", text: "ğüşiöç", html: "<p>h</p>" };
let n = 0;
// Her test kendi refresh token'ını kullanır: modüldeki token önbelleği testler arasında karışmasın
const genv = (extra = {}) => ({ GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "csec", GOOGLE_REFRESH_TOKEN: `rt${++n}`, SMTP_USER: "berkay@ornek.test", ...extra });
const res = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function mockFetch(handler) {
  const calls = [], orig = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return handler(String(url), init, calls.length); };
  return { calls, restore: () => { globalThis.fetch = orig; } };
}

test("gmail yolu: token alınır, ham MIME base64url ile gönderilir, token isolate içinde tekrar kullanılır", async () => {
  const env = genv();
  const f = mockFetch(url => url.includes("oauth2") ? res(200, { access_token: "at1", expires_in: 3599 }) : res(200, { id: "g1" }));
  try {
    assert.deepEqual(await smtpSend(env, m), { messageId: "g1" });
    await smtpSend(env, m);
    const urls = f.calls.map(c => c.url);
    assert.deepEqual(urls, ["https://oauth2.googleapis.com/token", "https://gmail.googleapis.com/gmail/v1/users/me/messages/send", "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"]);
    const form = new URLSearchParams(f.calls[0].init.body);
    assert.equal(form.get("grant_type"), "refresh_token");
    assert.equal(form.get("refresh_token"), env.GOOGLE_REFRESH_TOKEN);
    const send = f.calls[1].init;
    assert.equal(send.headers.authorization, "Bearer at1");
    const { raw } = JSON.parse(send.body);
    assert.match(raw, /^[A-Za-z0-9_-]+$/);
    const mime = Buffer.from(raw, "base64url").toString("utf8");
    assert.match(mime, /^From: =\?UTF-8\?B\?[^?]+\?= <berkay@ornek\.test>\r\n/);
    assert.match(mime, /\r\nTo: <uye@ornek\.test>\r\n/);
    const subj = mime.match(/\r\nSubject: =\?UTF-8\?B\?([^?]+)\?=/)[1];
    assert.equal(Buffer.from(subj, "base64").toString("utf8"), m.subject);
    assert.ok(mime.includes(Buffer.from(m.text).toString("base64")));
  } finally { f.restore(); }
});

test("gmail yolu: SMTP_PASS ve cf olmadan da hazır; cf açık olsa bile önce gmail, gönderen hesap adresi", () => {
  const env = genv({ MAIL_YOLU: "cf", EMAIL: { send: async () => { throw new Error("cf çağrılmamalı"); } }, EMAIL_FROM: "noreply@ornek.test" });
  assert.equal(smtpReady(env), true);
  assert.equal(smtpFrom(env), "berkay@ornek.test");
  assert.equal(smtpFrom(genv({ SMTP_FROM: "info@ornek.test" })), "info@ornek.test");
});

test("GOOGLE_* eksikse eski davranış (cf ya da SMTP)", () => {
  const cf = { MAIL_YOLU: "cf", EMAIL: {}, EMAIL_FROM: "noreply@ornek.test", GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "csec", SMTP_USER: "u@ornek.test" };
  assert.equal(smtpReady(cf), true);
  assert.equal(smtpFrom(cf), "noreply@ornek.test");
  assert.equal(smtpReady({ GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "csec", GOOGLE_REFRESH_TOKEN: "rt" }), false);
});

test("token alınamazsa Google'ın hata kodu okunur biçimde döner (secret yazılmaz)", async () => {
  const env = genv();
  const f = mockFetch(() => res(400, { error: "invalid_grant", error_description: "Token has been expired or revoked." }));
  try {
    await assert.rejects(smtpSend(env, m), { message: "gmail api: Google oturumu açılamadı (invalid_grant: Token has been expired or revoked.)" });
    assert.equal(f.calls.length, 1);
  } finally { f.restore(); }
});

test("gönderim reddi: durum + Google mesajı; 401'de token önbelleği düşer", async () => {
  const env = genv();
  let send = 0;
  const f = mockFetch(url => url.includes("oauth2") ? res(200, { access_token: `at${f.calls.length}`, expires_in: 3599 })
    : ++send === 1 ? res(401, { error: { message: "Invalid Credentials" } }) : res(403, { error: { message: "Request had insufficient authentication scopes." } }));
  try {
    await assert.rejects(smtpSend(env, m), { message: "gmail api 401: Invalid Credentials" });
    await assert.rejects(smtpSend(env, m), { message: "gmail api 403: Request had insufficient authentication scopes." });
    assert.equal(f.calls.filter(c => c.url.includes("oauth2")).length, 2);
  } finally { f.restore(); }
});

test("başlık enjeksiyonu: gmail yolunda da \\r\\n içeren adres reddedilir, ağ çağrısı yok", async () => {
  const f = mockFetch(() => { throw new Error("fetch çağrılmamalı"); });
  try {
    await assert.rejects(smtpSend(genv(), { ...m, to: "a@b.c\r\nBcc: x@y.z" }), { message: "smtp: geçersiz adres" });
  } finally { f.restore(); }
});
