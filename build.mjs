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
 const {requestMusic,station}=await import('./catalog.mjs');
 const {onRequestGet}=await import('./functions/api/music.js');
 const {execFileSync}=await import('node:child_process');
 execFileSync('node',['--check','music.js']);
 for(const q of ['Khatta Flow','Malanga','Arijit Singh','Karan Aujla']){
  try {
   const response=await onRequestGet({request:new Request('https://example.com/api/music?q='+encodeURIComponent(q)),env:{}});
   const data=await response.json();
   console.log('Music check',q,response.status,data.songs?.length,data.songs?.[0]?.artist);
   const videoId=data.songs?.[0]?.video;
   if(!videoId)continue;
   const player=await requestMusic('player',{videoId});
   console.log('Music check',q,player.playabilityStatus?.status,player.streamingData?.adaptiveFormats?.filter(f=>f.url&&f.mimeType.startsWith('audio/')).length||0);
   if(q==='Khatta Flow'||q==='Karan Aujla'){
    console.log('Music check radio',(await station(videoId,'radio')).songs.length);
    console.log('Music check lyrics',!!(await station(videoId,'lyrics')).lyrics);
   }
  }catch(e){console.log('Music check failed',e.message)}
 }
}
