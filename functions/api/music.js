import { catalog, station } from '../../catalog.mjs';
// Run once on production D1:
// CREATE TABLE IF NOT EXISTS music_limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
const windows = new Map();
const reply = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": body.songs ? "public, max-age=900" : "no-store",
      ...(status === 429 ? { "Retry-After": "60" } : {}),
    },
  });

async function permitted(request, env) {
  const now = Date.now(),
    minute = Math.floor(now / 60000);
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode([env.RATE_SALT, minute, ip].join("|")),
  );
  const bucket = Array.from(new Uint8Array(hash)).join(".");
  const db = env.CONTACT_DB;
  if (!db) {
    // Preview deployments have no access to the production contact database.
    for (const [key, w] of windows)
      if (w.minute !== minute) windows.delete(key);
    const hits = (windows.get(bucket)?.hits || 0) + 1;
    if (windows.size >= 2000) return false;
    windows.set(bucket, { minute, hits });
    return hits <= 6;
  }
  const [, count] = await db.batch([
    db.prepare("DELETE FROM music_limits WHERE expires <= ?").bind(minute),
    db
      .prepare(
        "INSERT INTO music_limits VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits",
      )
      .bind(bucket, minute + 1),
  ]);
  return count.results[0].hits <= 6;
}

export async function onRequestGet({ request, env, waitUntil }) {
  const q = new URL(request.url).searchParams
    .get("q")
    ?.trim()
    .replace(/\s+/g, " ");
  if (!q || q.length > 100 || /^https?:/i.test(q))
    return reply({ error: "invalid" }, 400);
  const mode=new URL(request.url).searchParams.get('mode')||'search';
  if(!['search','radio','lyrics'].includes(mode) || (mode!=='search'&&!/^[\w-]{11}$/.test(q)))
    return reply({error:'invalid'},400);
  const cache = globalThis.caches?.default;
  const key = new URL(
    "/api/music?mode="+mode+"&q=" + encodeURIComponent(mode==="search"?q.toLowerCase():q),
    request.url,
  ).href;
  try {
    const hit = await cache?.match(key);
    if (hit) return hit;
    if (!(await permitted(request, env))) return reply({ error: "slow" }, 429);
    try {
      const data=mode==='search'?await catalog(q):await station(q,mode);
      const result=reply(data);
      if(cache && waitUntil && data.songs) waitUntil(cache.put(key,result.clone()).catch(()=>{}));
      return result;
    } catch {
      if(mode!=='search'||!env.YOUTUBE_API_KEY) return reply({error:'unavailable'},503);
    }
    const url = new URL("https://www.googleapis.com/youtube/v3/search");
    url.search = new URLSearchParams({
      part: "snippet",
      q,
      type: "video",
      videoCategoryId: "10",
      maxResults: "8",
      videoEmbeddable: "true",
      videoSyndicated: "true",
      fields: "items(id/videoId,snippet(title,channelTitle))",
    });
    const res = await fetch(url, {
      headers: { "X-Goog-Api-Key": env.YOUTUBE_API_KEY },
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const reason = data?.error?.errors?.[0]?.reason || "";
      if (/quota|dailyLimit/i.test(reason))
        return reply({ error: "quota" }, 503);
      if (res.status === 429 || /rateLimit/i.test(reason))
        return reply({ error: "slow" }, 429);
      return reply({ error: "unavailable" }, 503);
    }
    const songs = data.items
      .filter((i) => /^[\w-]{11}$/.test(i.id?.videoId))
      .map(({ id, snippet }) => ({
        video: id.videoId,
        title: snippet.title,
        artist: snippet.channelTitle,
      }));
    const result = reply({ songs });
    if (cache && waitUntil)
      waitUntil(cache.put(key, result.clone()).catch(() => {}));
    return result;
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}
