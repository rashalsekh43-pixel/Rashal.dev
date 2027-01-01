// Cloudflare compiles functions/ separately from the public assets.
import { cpSync, mkdtempSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
const root = mkdtempSync(".public-");
const names = [
  "assets",
  "prints",
  "Sm.music",

  "_redirects",
  "projects.json",
  "style.css",
  "legal.css",
  "music.css",
  "script.js",
  "desktop.js",
  "music.js",
  "board.js",
  "letter.js",
];
for (const name of readdirSync(".")) {
  if (
    names.includes(name) ||
    name.endsWith(".html") ||
    name.endsWith(".mp3") ||
    name.endsWith(".ttf")
  )
    cpSync(name, join(root, name), { recursive: true });
}
for (const id of ["cloudlet", "moneta", "receipt"]) {
  const path = "images/" + id + ".webp";
  cpSync(path, join(root, path));
}
rmSync("dist", { force: true, recursive: true });
renameSync(root, "dist");
console.log(
  "Built static assets in dist. Run Pages from the repository root to include functions/.",
);

if (process.env.CF_PAGES_BRANCH === 'music-innertube-check') {
  const {execFileSync}=await import('node:child_process');
  execFileSync('node',['--check','music.js']);
  execFileSync('node',['tests/music.mjs'],{stdio:'inherit'});
}
