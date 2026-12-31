// Development server. Bind only to loopback, use an ephemeral local counter.
import { createServer } from "node:http";
import { readFileSync, createReadStream, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { resolve, extname, sep } from "node:path";
import { onRequestGet, onRequestPost } from "./functions/api/contact.js";
import { onRequestGet as music } from "./functions/api/music.js";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("contact.sql", "utf8"));
const env = {
  ...process.env,
  CONTACT_DB: {
    prepare: (sql) => ({
      bind:
        (...values) =>
        () => ({ results: db.prepare(sql).all(...values) }),
    }),
    batch: (queries) => queries.map((q) => q()),
  },
};
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".mp3": "audio/mpeg",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".json": "application/json",
};
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1:" + port);
    if (["/api/contact", "/api/music"].includes(url.pathname)) {
      const body = [];
      for await (const buf of req) {
        body.push(buf);
        if (Buffer.concat(body).length > 24000) {
          res.writeHead(413).end();
          return;
        }
      }
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        body: body.length ? Buffer.concat(body) : undefined,
      });
      const handler =
        url.pathname === "/api/music"
          ? music
          : req.method === "POST"
            ? onRequestPost
            : onRequestGet;
      const response = await handler({ request, env });
      res
        .writeHead(response.status, Object.fromEntries(response.headers))
        .end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const path = resolve(
      "dist",
      "." +
        decodeURIComponent(
          url.pathname === "/"
            ? "/index.html"
            : url.pathname === "/api/projects"
              ? "/projects.json"
              : url.pathname,
        ),
    );
    if (!path.startsWith(resolve("dist") + sep) || !statSync(path).isFile())
      throw Error();
    const size = statSync(path).size,
      range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = Number(range?.[1] || 0),
      end = Math.min(size - 1, Number(range?.[2] || size - 1));
    if (start > end) {
      res.writeHead(416).end();
      return;
    }
    res.writeHead(range ? 206 : 200, {
      "Content-Type": types[extname(path)] || "application/octet-stream",
      "Content-Length": end - start + 1,
      "Accept-Ranges": "bytes",
      ...(range
        ? { "Content-Range": "bytes " + start + "-" + end + "/" + size }
        : {}),
    });
    createReadStream(path, { start, end }).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
