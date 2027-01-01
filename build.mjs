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

if(process.env.CF_PAGES_BRANCH==='music-innertube-check'){
 const host='https://rashal-dev.pages.dev';
 const js=await (await fetch(host+'/music.js?release=c994298')).text();
 console.log('Live check interface',js.includes('showExtra'));
 for(const q of ['Khatta Flow','Malanga','Arijit Singh','Karan Aujla','qVcHlaFZf6A&mode=radio','qVcHlaFZf6A&mode=lyrics']){
  try{
   const res=await fetch(host+'/api/music?q='+q,{signal:AbortSignal.timeout(19000)});
   const data=await res.json();
   console.log('Live check',q,res.status,data.songs?.length,!!data.lyrics,data.error||'');
  }catch{console.log('Live check failed',q)}
 }
}
