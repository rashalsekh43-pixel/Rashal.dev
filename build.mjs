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
 const {execFileSync}=await import('node:child_process');
 const fs=await import('node:fs');
 const files=[...fs.readFileSync('script.js','utf8').matchAll(/file: "(Sm\.music\/[^"]+\.mp3)"/g)];
 for(const [,file] of files)if(fs.statSync('dist/'+file).size<100000)throw Error('Missing music');
 console.log('Live check music files',files.length);
 execFileSync('npm',['install','--no-save','--ignore-scripts','--no-audit','--no-fund','playwright-core@1.56.1','@sparticuz/chromium@141.0.0'],{stdio:'inherit'});
 const chrome=(await import('@sparticuz/chromium')).default;
 const {chromium}=await import('playwright-core');
 const browser=await chromium.launch({args:chrome.args,executablePath:await chrome.executablePath()});
 const server=(await import('node:child_process')).spawn('node',['preview.mjs'],{env:{...process.env,PORT:'4173'}});
 try{
  await new Promise(r=>setTimeout(r,1200));
  const page=await browser.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>console.log('Live check JS error',e.message));
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:840});
   await page.goto('https://rashal-dev.pages.dev/?verify=91ef41b',{waitUntil:'domcontentloaded'});
   await page.click('#vibeBtn');await page.click('#onlineBtn');
   await page.click('#ytPlay');
   await page.waitForFunction(()=>Number(document.querySelector('#ytSeek').value)>0);
   console.log('Live check audio',width,await page.innerText('#musicStatus'),await page.inputValue('#ytSeek'),await page.locator('iframe').count());
   await page.click('#ytNext');
   await page.waitForFunction(()=>Number(document.querySelector('#ytSeek').value)>0);
   console.log('Live check next',await page.innerText('#ytNow'));
   await page.click('#ytPlay');
   await page.fill('#query','https://music.youtube.com/watch?v=78iVnV4HU9Y');
   await page.press('#query','Enter');
   await page.waitForSelector('#attachAudio');
   const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#attachAudio')]);
   await chooser.setFiles(files[0][1]);
   await page.waitForFunction(()=>Number(document.querySelector('#ytSeek').value)>0);
   console.log('Live check file',await page.innerText('#musicStatus'));
   await page.click('#playerMinimise');
   const before=Number(await page.inputValue('#ytSeek'));
   await page.waitForFunction(x=>Number(document.querySelector('#ytSeek').value)>x,before);
   console.log('Live check mini',width,await page.isVisible('#ytExpand'));
  }
 } finally {server.kill();await browser.close()}
}
