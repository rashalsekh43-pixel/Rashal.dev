const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'})});
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://api.staticforms.dev/**', route =>
      route.fulfill({json: {success: true}, headers: {'Access-Control-Allow-Origin': '*'}}));
    await page.route('**/api/projects', route =>
      route.fulfill({json: [{title:'API test', tags:['HTML'], code_url:'https://github.com/'}]}));
    await page.goto('http://127.0.0.1:4173/');
    await page.waitForTimeout(1200);
    for (const [width,height] of [[1280,960],[1440,810],[390,844],[320,568]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(250);
      const box = await page.locator('main').boundingBox();
      assert(Math.abs(box.width - width) < 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      console.log(width, height, box);
      await page.screenshot({path: width+'.jpg',quality: 77,fullPage: true});
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.click('.photos');
    await page.click('#work a');
    await page.locator('#detail img').evaluate(img=>img.decode());
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:1280,height:960});
    const rows = page.locator('#work a');
    const count = await rows.count();
    assert.equal(count, 6);
    for (let i=0; i<count; i++) {
      await page.click('.photos');
      await rows.nth(i).click();
      await page.locator('#detail img').evaluate(img=>img.decode());
      assert.equal(await page.locator('#detail a[target]').count(),2);
      if (i === count - 1) {
        assert.equal(await page.textContent('#heading'), 'Cloudlet');
        assert.equal(await page.getAttribute('#detail a', 'href'), 'https://cloudlet.rashalsekh43.workers.dev/');
        assert.equal(await page.getAttribute('#detail a:nth-child(2)', 'href'), 'https://github.com/rashalsekh43-pixel/cloudlet-download');
        await page.screenshot({path: 'cloudlet-case.jpg'});
      }
      const next = await rows.nth((i+1)%count).getAttribute('href');
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(hash=>location.hash===hash,next);
      await page.click('.close');
    }
    await page.click('.photos');
    await rows.first().waitFor({state: 'visible'});
    await rows.first().focus();
    await page.keyboard.press('ArrowDown');
    assert(await rows.nth(1).evaluate(a => document.activeElement === a));
    await page.keyboard.press('Enter');
    await page.waitForSelector('#detail img');
    await page.waitForSelector('#panel[open]');
    await page.keyboard.press('Escape');
    await page.click('.feature');
    await page.waitForSelector('#detail img');
    assert.equal(await page.textContent('#heading'), 'Moneta');
    await page.click('.close');
    await page.click('.profile');
    await page.waitForSelector('#bio');
    assert.equal(await page.textContent('#totalTracks'), '12');
    assert.equal(await page.textContent('#totalWork'), String(count));
    const posts = page.locator('#postGrid button');
    assert.equal(await posts.count(), Number(await page.textContent('#totalPosts')));
    await page.screenshot({path: 'profile.jpg'});
    assert.equal(await posts.count(), 4);
    for (const post of await posts.all()) {
      await post.scrollIntoViewIfNeeded();
      const src = await post.locator('img').evaluate(async img => {
        await img.decode();
        return img.src;
      });
      assert(src.endsWith('-thumb.webp'));
      await post.click();
      const full = await page.locator('#postImage').evaluate(async img => {
        await img.decode();
        return img.src;
      });
      assert.equal(full, src.replace('-thumb.webp', '.webp'));
      await page.click('#exitPost');
    }
    await posts.first().click();
    await page.locator('#postImage').evaluate(img => img.decode());
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>document.querySelector('#pageNumber').textContent.startsWith('2 /'));
    await page.keyboard.press('Escape');
    await page.waitForSelector('#postViewer',{state:'hidden'});
    await page.click('#profileTracks');
    await page.waitForSelector('#collection');
    await page.click('#onlineBtn');
    await page.click('#playerClose');
    await page.click('#skills summary');
    assert(await page.locator('#skills').evaluate(el=>el.open));
    await page.waitForSelector('#more a');
    await page.click('#bio a[href="#contact"]');
    await page.fill('#contactName','Test');
    await page.fill('#contactEmail','test@example.com');
    await page.fill('#contactMessage','Hello');
    await page.click('#contactSubmit');
    await page.waitForSelector('#formStatus.success');
    await page.keyboard.press('Escape');
    await page.click('#vibeBtn');
    assert(await page.locator('audio').evaluate(a=>a.paused));
    assert.equal(await page.locator('#queue .song').count(), 4);
    await page.screenshot({path: 'music.jpg'});
    await page.setViewportSize({width: 320, height: 568});
    assert(await page.locator('#retroPlayer').evaluate(el => el.scrollWidth <= el.clientWidth));
    await page.screenshot({path: 'music-mobile.jpg'});
    await page.route('https://www.youtube.com/iframe_api', route => route.fulfill({
      contentType: 'application/javascript',
      body: `window.YT = {Player: class {
        constructor(target, options) {
          window.options = options;
          target.textContent = 'Test player';
          options.events.onReady();
        }
        destroy() { window.options = null; }
      }};
      window.onYouTubeIframeAPIReady();`
    }));
    const submit = async value => {
      await page.fill('#query', value);
      await page.click('#songSearch button');
    };
    await submit('https://example.com/watch?v=qVcHlaFZf6A');
    assert.equal(await page.locator('#screen').isVisible(), false);
    await submit('https://music.youtube.com/watch?v=qVcHlaFZf6A');
    await page.waitForFunction(()=>window.options?.videoId === 'qVcHlaFZf6A');
    assert.equal(await page.evaluate(()=>window.options.playerVars.autoplay),0);
    await page.setViewportSize({width: 1280, height: 960});
    await submit('https://music.youtube.com/playlist?list=PL1234567890');
    await page.waitForFunction(()=>window.options?.playerVars.list === 'PL1234567890');
    await page.click('#resetQueue');
    await page.route('**/api/music?*', route=>route.fulfill({json:{configured:false}}));
    await page.fill('#query','seedhe maut');
    assert.equal(await page.locator('.local-result').count(),12);
    await page.fill('#query','maut akatsuki');
    await page.click('.local-result');
    await page.waitForFunction(()=>!document.querySelector('audio').paused);
    await page.click('#onlineBtn');
    await submit('Nanchaku');
    await page.waitForSelector('#results .song');
    assert.equal(await page.locator('#results .song').count(),1);
    await page.route('**/api/music?*', route=>route.fulfill({json:{
      songs:[{video:'abcdefghijk',title:'Test song',artist:'Test artist'}]
    }}));
    await submit('test');
    await page.click('[aria-label="Queue Test song"]');
    assert.equal(await page.locator('#queue .song').count(),5);
    await page.click('[aria-label="Remove Test song"]');
    await page.click('#queue button');
    await page.waitForSelector('#screen');
    await page.evaluate(()=>window.options.events.onError({data:150}));
    await page.click('.local-fallback');
    await page.waitForFunction(()=>!document.querySelector('audio').paused);
    assert.equal(await page.textContent('#retroTrackTitle'), 'KHATTA FLOW');
    await page.click('#onlineBtn');
    assert(await page.locator('audio').evaluate(a=>a.paused));
    await page.click('#localBtn');
    assert(await page.evaluate(()=>window.options === null));
    await page.click('#retroPlay');
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>0);
    await page.click('#retroNext');
    await page.click('#playerMinimise');
    await page.click('#vibeBtn');
    await page.click('#playerClose');
    assert(await page.locator('audio').evaluate(a=>a.paused));
    for (const file of ['legal-hub','cookie-policy','refund-policy','privacy-policy','terms','serious']) {
      await page.goto('http://127.0.0.1:4173/'+file+'.html');
      assert(await page.locator('a[href^="index.html"]').count());
    }
    assert.deepEqual(errors,[]);
    const phone = await browser.newPage({hasTouch:true, viewport:{width:390,height:844}});
    const home = 'http://127.0.0.1:4173/';
    // Simulate both sensor permission models independently of the runner's Chrome version.
    await phone.addInitScript(() => {
      const gated = sessionStorage.getItem('gated') === 'yes';
      Object.defineProperty(DeviceOrientationEvent, 'requestPermission', {
        configurable: true, value: gated ? async () => window.permission : undefined
      });
    });
    await phone.goto(home);
    assert.equal(await phone.getAttribute('#tilt','aria-pressed'), 'true');
    await phone.evaluate(() => window.dispatchEvent(
      new DeviceOrientationEvent('deviceorientation', {beta:20,gamma:10})));
    await phone.waitForSelector('main.motion');
    await phone.click('#tilt');
    await phone.reload();
    assert.equal(await phone.getAttribute('#tilt','aria-pressed'), 'false');
    await phone.click('#tilt');
    await phone.reload();
    assert.equal(await phone.getAttribute('#tilt','aria-pressed'), 'true');
    await phone.evaluate(() => sessionStorage.setItem('gated', 'yes'));
    await phone.goto('http://127.0.0.1:4173/');
    await phone.click('.profile');
    await phone.waitForSelector('#bio');
    await phone.waitForTimeout(500);
    await phone.screenshot({path: 'profile-mobile.jpg'});
    assert(await phone.locator('#panel').evaluate(el => el.scrollWidth <= el.clientWidth));
    await phone.click('#postGrid button');
    await phone.waitForSelector('#postViewer');
    await phone.click('#exitPost');
    await phone.click('.close');
    await phone.evaluate(()=>window.permission='denied');
    await phone.click('#tilt');
    assert.equal(await phone.getAttribute('#tilt','aria-pressed'), 'false');
    await phone.evaluate(()=>window.permission='granted');
    await phone.click('#tilt');
    await phone.evaluate(()=>{
      for (const [beta,gamma] of [[30,0],[48,18]]) {
        window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta,gamma}));
      }
    });
    await phone.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('main').style.getPropertyValue('--dx')))>3);
    await phone.reload();
    await phone.evaluate(() => window.dispatchEvent(
      new DeviceOrientationEvent('deviceorientation', {beta:20,gamma:10})));
    await phone.waitForSelector('main.motion');
    assert.equal(await phone.getAttribute('#tilt','aria-pressed'), 'true');
    await phone.waitForTimeout(550);
    await phone.screenshot({path:'tilt.jpg'});
    await phone.click('#vibeBtn');
    assert.equal(await phone.locator('main.motion').count(),0);
    await phone.click('#playerClose');
    await phone.click('#tilt');
    assert.equal(await phone.getAttribute('#tilt','aria-pressed'),'false');
    await phone.emulateMedia({reducedMotion:'reduce'});
    await phone.waitForSelector('#tilt',{state:'hidden'});
    await phone.close();
    console.log('Passed portfolio browser checks');
    if (process.env.CI) {
      // Check integration with the live provider separately from deterministic tests.
      const live = await browser.newPage();
      live.on('console', message => {
        if (message.text().startsWith('YouTube player error')) console.log(message.text());
      });
      live.on('requestfailed', request => {
        if (request.url().includes('youtube.com/iframe_api')) console.log('API request failed', request.failure());
      });
      await live.goto('http://127.0.0.1:4173/');
      await live.click('#vibeBtn');
      await live.click('#queue button');
      try {
        await live.waitForFunction(() =>
          document.querySelector('#musicStatus').textContent.includes('Press play'),
          null, {timeout: 15000});
        console.log('Live YouTube player ready', await live.locator('#screen iframe').boundingBox());
      } catch {
        console.log('::warning::Live YouTube player unavailable on this runner',
          await live.textContent('#musicStatus'), await live.locator('#screen iframe').count());
      }
    }
  } finally {
    await browser.close();
  }
})();
