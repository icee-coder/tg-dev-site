import { validateInquiry } from "./validation.js";

const MAX_BODY = 8192;

function reply(status, body, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff"
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("empty");
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      throw new Error("too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const allowed = origin && origin === env.ALLOWED_ORIGIN ? origin : null;
    if (!allowed) return reply(403, { ok: false });
    if (new URL(request.url).pathname !== "/inquiry") return reply(404, { ok: false }, allowed);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": allowed, "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin"
      } });
    }
    if (request.method !== "POST") return reply(405, { ok: false }, allowed);
    if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) {
      return reply(415, { ok: false }, allowed);
    }
    if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY) {
      return reply(413, { ok: false }, allowed);
    }
    if (!env.BOT_TOKEN || !env.OWNER_CHAT_ID || !env.IP_LIMIT || !env.TOTAL_LIMIT) {
      return reply(503, { ok: false }, allowed);
    }
    const ip = request.headers.get("CF-Connecting-IP");
    if (!ip) return reply(403, { ok: false }, allowed);
    try {
      const [perIp, total] = await Promise.all([
        env.IP_LIMIT.limit({ key: ip }), env.TOTAL_LIMIT.limit({ key: "all" })
      ]);
      if (!perIp.success || !total.success) return reply(429, { ok: false }, allowed);
    } catch {
      return reply(503, { ok: false }, allowed);
    }
    let data;
    try { data = await readBody(request); }
    catch { return reply(400, { ok: false }, allowed); }
    if (!data || (data.website && data.website !== "")) return reply(400, { ok: false }, allowed);
    // Older open tabs may still submit the previous form without a name.
    const { errors, value } = validateInquiry({
      ...data, name: data.name === undefined ? "Не указано" : data.name
    });
    if (Object.keys(errors).length) return reply(400, { ok: false, errors }, allowed);
    const { name, message, contact, contactType } = value;
    const contactLabel = { telegram: "Telegram", email: "Email", phone: "Телефон" }[contactType];
    const text = `Новая заявка с сайта-визитки\n\nИмя: ${name}\nВопрос: ${message}\n${contactLabel}: ${contact}`;
    try {
      const response = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.OWNER_CHAT_ID, text, link_preview_options: { is_disabled: true } }),
        signal: AbortSignal.timeout(10000)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) return reply(502, { ok: false }, allowed);
      return reply(200, { ok: true }, allowed);
    } catch {
      return reply(502, { ok: false }, allowed);
    }
  }
};
