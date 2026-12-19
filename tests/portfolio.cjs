const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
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
      assert(Math.abs(box.width - width * .87) < 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      console.log(width, height, box);
      await page.screenshot({path: width+'.jpg',quality: 77,fullPage: true});
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.click('.film a');
    await page.waitForSelector('#panel[open]');
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:1280,height:960});
    const rows = page.locator('.index a');
    for (let i=0; i<5; i++) {
      await rows.nth(i).hover();
      assert(await page.locator('.film a').nth(i).evaluate(a=>a.classList.contains('selected')));
      await page.locator('.film a').nth(i).click();
      await page.waitForSelector('#panel[open]');
      await page.locator('#detail img').evaluate(img=>img.decode());
      assert.equal(await page.locator('#detail a[target]').count(),2);
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(i=>location.hash===document.querySelectorAll('.film a')[(i+1)%5].hash,i);
      await page.click('.close');
    }
    await rows.first().focus();
    await page.keyboard.press('ArrowDown');
    assert(await rows.nth(1).evaluate(a => document.activeElement === a));
    await page.keyboard.press('Enter');
    await page.waitForSelector('#panel[open]');
    await page.keyboard.press('Escape');
    await page.click('header a[href="#about"]');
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
    console.log('Passed portfolio browser checks');
  } finally {
    await browser.close();
  }
})();
