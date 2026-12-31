const reply = (status, body = { accepted: false }) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export function onRequestGet({ env }) {
  return reply(200, { sitekey: env.TURNSTILE_SITE_KEY || null });
}
export async function onRequestPost({ request, env }) {
  const origin = new URL(request.url).origin;
  if (request.headers.get("Origin") !== origin) return reply(403);
  if (
    !/^application\/json(?:;|$)/i.test(
      request.headers.get("content-type") || "",
    )
  )
    return reply(415);
  if (Number(request.headers.get("content-length")) > 24000) return reply(413);
  let data;
  try {
    const body = await request.text();
    if (body.length > 24000) return reply(413);
    data = JSON.parse(body);
  } catch {
    return reply(400);
  }
  if (
    !data ||
    data.website ||
    ["name", "message", "email"].some(
      (k) => typeof data[k] !== "string" || !data[k].trim(),
    )
  )
    return reply(400);
  const name = data.name.trim(),
    email = data.email.trim(),
    message = data.message.trim();
  if (
    name.length > 90 ||
    /[\r\n]/.test(name) ||
    message.length > 3000 ||
    email.length > 254 ||
    !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.split("@").length !== 2
  )
    return reply(400);
  if (
    !env.CONTACT_DB ||
    !env.STATICFORMS_ACCESS_KEY ||
    !env.RATE_SALT ||
    !!env.TURNSTILE_SITE_KEY !== !!env.TURNSTILE_SECRET
  )
    return reply(503);
  try {
    const bucket = Math.floor(Date.now() / 600000);
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode([env.RATE_SALT, ip, bucket].join("|")),
    );
    const key = Array.from(new Uint8Array(hash)).join(".");
    const db = env.CONTACT_DB;
    const [, counter] = await db.batch([
      db.prepare("DELETE FROM contact_limit WHERE bucket < ?").bind(bucket - 1),
      db
        .prepare(
          "INSERT INTO contact_limit (id,bucket,hits) VALUES (?, ?, 1) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits",
        )
        .bind(key, bucket),
    ]);
    if (counter.results[0].hits > 4) return reply(429);
    if (env.TURNSTILE_SECRET) {
      if (
        typeof data.token !== "string" ||
        !data.token ||
        data.token.length > 2048
      )
        return reply(400);
      const check = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET,
            response: data.token,
          }),
          signal: AbortSignal.timeout(4500),
        },
      );
      const verdict = await check.json();
      if (
        !check.ok ||
        !verdict.success ||
        verdict.hostname !== new URL(origin).hostname
      )
        return reply(403);
    }
    const mail = await fetch("https://api.staticforms.dev/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        apiKey: env.STATICFORMS_ACCESS_KEY,
        name,
        email,
        replyTo: email,
        message,
        subject:
          data.resume === true
            ? "Portfolio résumé request"
            : "Portfolio letter",
      }),
      signal: AbortSignal.timeout(8500),
    });
    if (!mail.ok || (await mail.json()).success !== true) return reply(502);
    return reply(200, { accepted: true });
  } catch {
    return reply(502);
  }
}
