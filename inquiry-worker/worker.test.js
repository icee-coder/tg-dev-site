import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const origin = "https://icee-coder.github.io";
const env = {
  ALLOWED_ORIGIN: origin, BOT_TOKEN: "test-token", OWNER_CHAT_ID: "123",
  IP_LIMIT: { limit: async () => ({ success: true }) },
  TOTAL_LIMIT: { limit: async () => ({ success: true }) }
};
function request(body = { name: "Анна", message: "Вопрос", contact: "@test_user" }, headers = {}, method = "POST") {
  return new Request("https://example.workers.dev/inquiry", {
    method, headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1", ...headers },
    ...(method === "POST" ? { body: JSON.stringify(body) } : {})
  });
}

test("delivers only to configured owner and confirms Telegram success", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.telegram.org/bottest-token/sendMessage");
    const payload = JSON.parse(options.body);
    assert.equal(payload.chat_id, "123");
    assert.match(payload.text, /Анна/);
    assert.match(payload.text, /@test_user/);
    return Response.json({ ok: true });
  });
  const response = await worker.fetch(request(), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
  assert.equal(send.mock.callCount(), 1);
});

test("rejects foreign origins, invalid inputs, oversized bodies and spam", async () => {
  assert.equal((await worker.fetch(request(undefined, { Origin: "https://evil.example" }), env)).status, 403);
  for (const body of [
    { name: "Анна", message: "", contact: "@test_user" },
    { name: "Анна", message: "Hello", contact: "bad!" },
    { name: "Анна", message: "x".repeat(9000), contact: "@test_user" },
    { name: "Анна", message: "Hello", contact: "@test_user", website: "spam" }
  ]) assert.equal((await worker.fetch(request(body), env)).status, 400);
  assert.equal((await worker.fetch(request(undefined, {}, "OPTIONS"), env)).status, 204);
});

test("fails closed when rate limited, unconfigured or Telegram fails", async (t) => {
  assert.equal((await worker.fetch(request(), { ...env, BOT_TOKEN: "" })).status, 503);
  assert.equal((await worker.fetch(request(), { ...env, IP_LIMIT: { limit: async () => ({ success: false }) } })).status, 429);
  t.mock.method(globalThis, "fetch", async () => Response.json({ ok: false }, { status: 403 }));
  const response = await worker.fetch(request(), env);
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { ok: false });
});
