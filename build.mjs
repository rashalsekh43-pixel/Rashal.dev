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

if(process.env.CF_PAGES_BRANCH==='music-innertube-check'){
 const {requestMusic,tracks,nodes}=await import('./catalog.mjs');
 const videoId='qVcHlaFZf6A';
 for(const [method,params] of [['search',{query:'Khatta Flow',params:'EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D'}],['next',{videoId,playlistId:'RDAMVM'+videoId}],['player',{videoId}]]){
  try {
   const data=await requestMusic(method,params);
   console.log('Music check',method,'songs',tracks(data).length,'lyrics tabs',nodes(data,'tabRenderer').length,'status',data.playabilityStatus?.status,'direct audio',data.streamingData?.adaptiveFormats?.filter(f=>f.url&&f.mimeType.startsWith('audio/')).length||0);
  } catch(e){console.log('Music check',method,e.message)}
 }
}
