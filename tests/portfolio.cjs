const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    const errors = [],
      requests = [];
    let accept = false;
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    await page.route("**/api/contact", (r) => {
      if (r.request().method() === "GET")
        return r.fulfill({ json: { sitekey: null } });
      requests.push(r.request().postDataJSON());
      return r.fulfill({ json: { accepted: accept } });
    });
    page.setDefaultTimeout(10000);
    await page.route("**/board.js", async (r) => {
      const src = require("node:fs").readFileSync("board.js", "utf8");
      const fixtures = [
        ["one", "one", "First", 75, 37, 486, -4],
        ["two", "two", "Second", 731, 45, 349, 4],
      ];
      await r.fulfill({
        contentType: "application/javascript",
        body: src.replace(
          "const photos = [];",
          "const photos = " + JSON.stringify(fixtures) + ";",
        ),
      });
    });
    await page.route("**/prints/*.webp", (r) =>
      r.fulfill({ path: "assets/favicon.svg", contentType: "image/svg+xml" }),
    );
    await page.goto("http://127.0.0.1:4173/");
    await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
    const click = (s) => page.locator(s).click();
    const visible = (s) => page.locator(s).waitFor({ state: "visible" });
    const shot = async (name) => {
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + ".jpg",
          quality: 90,
        });
    };
    await page.waitForTimeout(1100);
    for (const w of [360, 390, 430, 768, 1024, 1920, 1440]) {
      await page.setViewportSize({ width: w, height: w > 720 ? 900 : 800 });
      await page.waitForTimeout(100);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "width " + w,
      );
    }
    await click("#toggle");
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime > 0,
    );
    await click('[data-click="retroNext"]');
    await page.waitForFunction(
      () =>
        document.querySelector("audio").src.includes("Champions") &&
        document.querySelector("audio").duration > 0,
    );
    await page.locator("#seek").press("ArrowRight");
    await page.locator("#volume").press("ArrowLeft");
    await page.waitForFunction(() => localStorage.volume === "0.79");
    await click('[data-click="retroPrev"]');
    await click("#vibeBtn");
    await click("#localBtn");
    assert.equal(await page.locator(".retro-track").count(), 12);
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".cover img")].every(
        (img) => img.naturalWidth === 800,
      ),
    );
    assert.equal(await page.locator(".cover:not([inert])").count(), 5);
    assert.equal(
      await page
        .locator(".cover img")
        .evaluateAll((imgs) => new Set(imgs.map((i) => i.src)).size),
      8,
    );
    await click('[data-panel="listPanel"]');
    await click('.retro-track[data-index="2"]');
    assert.equal(await page.textContent("#retroTrackTitle"), "KODAK");
    assert.equal(await page.textContent("#nowArtist"), "King & Seedhe Maut");
    await page.waitForFunction(() => !document.querySelector("audio").paused);
    await click("#playerMinimise");
    await page.evaluate(() => (location.hash = "work"));
    await page.waitForFunction(() => !document.querySelector("audio").paused);
    await click("#toggle");
    console.log("Music controls, library, navigation passed");
    const folders = page.locator(".folder");
    assert.deepEqual(await folders.allTextContents(), [
      "Brewtake",
      "Influead",
      "Moneta",
      "Cloudlet",
      "Receipt Studio",
    ]);
    for (const folder of await folders.all()) {
      await folder.click();
      await page.waitForFunction(
        () => document.querySelector("#detail img").naturalWidth > 0,
      );
      assert.equal(
        await page.textContent(".titlebar strong"),
        await folder.textContent(),
      );
      await click('[aria-label="Maximise"]');
      await click('[aria-label="Maximise"]');
      await click('#finder [aria-label="Minimise"]');
      await click("#restore");
      await click(".titlebar button:first-child");
    }
    await folders.first().click();
    const bb = await page.locator(".titlebar").boundingBox();
    await page.mouse.move(bb.x + 145, bb.y + 20);
    await page.mouse.down();
    await page.mouse.move(bb.x + 188, bb.y + 30);
    await page.mouse.up();
    assert((await page.locator(".titlebar").boundingBox()).x > bb.x);
    await shot("project");
    await page.keyboard.press("Escape");
    console.log("Five folders, controls and drag passed");
    await page.evaluate(() =>
      document.querySelector("#board").scrollIntoView({ block: "center" }),
    );
    const move = async (x, y, dx, dy) => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 5 });
      await page.mouse.up();
    };
    const board = await page.locator("#board").boundingBox();
    await move(board.x + 28, board.y + 100, -60, -50);
    assert(await page.evaluate(() => x < 0 && y < 0));
    await click("#plus");
    assert(await page.evaluate(() => z > base));
    await click("#reset");
    await page.evaluate(() =>
      document.querySelector("#board").scrollIntoView({ block: "center" }),
    );
    const photo = page.locator("#canvas button").first();
    let pos = await photo.boundingBox();
    await move(pos.x + 100, pos.y + 100, 40, 15);
    assert(await page.evaluate(() => localStorage.board.includes("one")));
    await photo.click();
    await visible("#viewer");
    await page.keyboard.press("ArrowRight");
    assert((await page.textContent("#viewer span")).includes("2 /"));
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Escape");
    await click("#reset");
    await click("#gallery");
    await click("#grid button:last-child");
    await visible("#viewer");
    await page.keyboard.press("Escape");
    console.log("Board, gallery, keyboard and viewer passed");
    await click("#send");
    assert.equal(requests.length, 0);
    await page.fill("[name=name]", "Visitor");
    await page.fill("[name=email]", "visitor@example.com");
    await page.fill("textarea", "Test message");
    await click("#send");
    await page.waitForSelector("#send:enabled");
    assert.equal(await page.inputValue("textarea"), "Test message");
    assert(await page.isHidden(".receipt"));
    accept = true;
    await click("#send");
    await page.waitForTimeout(1650);
    await shot("seal");
    await page.waitForTimeout(730);
    await shot("post");
    await visible("#again");
    await click("#again");
    await page.setViewportSize({ width: 390, height: 844 });
    await click("#resume");
    await page.fill("[name=name]", "Visitor");
    await page.fill("[name=email]", "visitor@example.com");
    await click("#send");
    await visible("#again");
    assert.equal(requests.length, 3);
    assert(requests[2].resume && requests[2].message.includes("résumé"));
    await shot("accepted");
    assert.deepEqual(errors, []);
    console.log(
      "Validation, failed delivery, retry, letter and mobile résumé passed, console clean",
    );
  } finally {
    await browser.close();
  }
})();
