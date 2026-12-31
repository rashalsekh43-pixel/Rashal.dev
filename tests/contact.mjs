import { onRequestPost } from "../functions/api/contact.js";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("contact.sql", "utf8"));
const env = {
  CONTACT_DB: {
    prepare: (sql) => ({
      bind:
        (...values) =>
        () => ({ results: db.prepare(sql).all(...values) }),
    }),
    batch: (queries) => queries.map((q) => q()),
  },
  STATICFORMS_ACCESS_KEY: "test",
  RATE_SALT: "test",
};
const data = {
  name: "Test",
  email: "test@example.com",
  message: "Test request",
};
async function post(body = {}, origin = "https://example.com", settings = env) {
  const request = new Request("https://example.com/api/contact", {
    method: "POST",
    body: JSON.stringify({ ...data, ...body }),
    headers: { Origin: origin, "Content-Type": "application/json" },
  });
  return onRequestPost({ request, env: settings });
}
let success = true,
  mail;
globalThis.fetch = async (url, opts) => {
  if (url.includes("turnstile")) return Response.json({ success: false });
  mail = JSON.parse(opts.body);
  return Response.json({ success });
};
assert.equal((await post({ email: "bad" })).status, 400);
assert.equal((await post({ message: " " })).status, 400);
assert.equal((await post({ website: "spam" })).status, 400);
assert.equal((await post({}, "https://other.com")).status, 403);
assert.equal((await post({}, undefined, {})).status, 503);
assert.equal(
  (
    await post({ token: "invalid" }, undefined, {
      ...env,
      TURNSTILE_SITE_KEY: "site",
      TURNSTILE_SECRET: "key",
    })
  ).status,
  403,
);
assert.equal((await (await post()).json()).accepted, true);
assert.equal(mail.subject, "Portfolio letter");
assert.equal(mail.apiKey, env.STATICFORMS_ACCESS_KEY);
assert.equal((await post({ resume: true })).status, 200);
assert.equal(mail.subject, "Portfolio résumé request");
success = false;
assert.equal((await post()).status, 502);
assert.equal((await post()).status, 429);
console.log("Contact handler, provider stub and SQLite limits passed");
