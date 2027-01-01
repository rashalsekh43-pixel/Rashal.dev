import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/music.js";

const query = (q, env = {}) =>
  onRequestGet({
    request: new Request(
      "https://portfolio.example/api/music?q=" + encodeURIComponent(q),
    ),
    env,
  });
assert.equal((await query(" ")).status, 400);
assert.equal((await query("a".repeat(101))).status, 400);
assert.deepEqual(await (await query("song")).json(), { configured: false });
const env = { YOUTUBE_API_KEY: "test-only" };
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const db = new DatabaseSync(":memory:");
db.exec(
  readFileSync("functions/api/music.js", "utf8").match(/CREATE TABLE[^;]+;/)[0],
);
env.CONTACT_DB = {
  prepare: (sql) => ({
    bind:
      (...args) =>
      () => ({ results: db.prepare(sql).all(...args) }),
  }),
  batch: (queries) => queries.map((q) => q()),
};
// Inspect outbound parameters and simulate a network outage. Never fabricate songs.
let calls = 0;
globalThis.fetch = async (url, options) => {
  calls++;
  assert.equal(url.searchParams.get("q"), "name & artist");
  assert.equal(url.searchParams.get("videoEmbeddable"), "true");
  assert.equal(options.headers["X-Goog-Api-Key"], env.YOUTUBE_API_KEY);
  assert(!url.href.includes(env.YOUTUBE_API_KEY));
  throw Error("offline");
};
for (let i = 0; i < 6; i++)
  assert.equal((await query("name & artist", env)).status, 503);
assert.equal((await query("name & artist", env)).status, 429);
assert.equal(calls, 6);
console.log("Validation, network failure and SQLite music limit passed");
