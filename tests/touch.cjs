const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  try {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/api/contact", (r) =>
      r.fulfill({ json: { sitekey: null } }),
    );
    await p.route("**/board.js", async (r) => {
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
    await p.route("**/prints/*.webp", (r) =>
      r.fulfill({ path: "assets/favicon.svg", contentType: "image/svg+xml" }),
    );
    await p.goto("http://127.0.0.1:4173/#moneta");
    const c = await p.context().newCDPSession(p);
    const touch = (type, points) =>
      c.send("Input.dispatchTouchEvent", {
        type: "touch" + type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      });
    const swipe = async (y) => {
      await touch("Start", [[300, y]]);
      await touch("Move", [[88, y]]);
      await touch("End", []);
      await p.waitForTimeout(250);
    };
    assert.equal(await p.textContent(".titlebar strong"), "Moneta");
    await swipe(155);
    assert.equal(await p.textContent(".titlebar strong"), "Cloudlet");
    await p.tap(".titlebar button:first-child");
    await p.evaluate(() =>
      document.querySelector("#board").scrollIntoView({ block: "center" }),
    );
    await p.waitForTimeout(300);
    const z0 = await p.evaluate(() => z);
    await touch("Start", [
      [120, 370],
      [220, 370],
    ]);
    await touch("Move", [
      [75, 370],
      [290, 370],
    ]);
    await touch("End", []);
    await p.waitForTimeout(300);
    assert((await p.evaluate(() => z)) > z0);
    await p.tap("#reset");
    await p.tap("#canvas button:first-of-type");
    await p.waitForSelector("#viewer[open]", { timeout: 2500 });
    await swipe(385);
    assert((await p.textContent("#viewer span")).includes("2 /"));
    assert.deepEqual(errors, []);
    console.log(
      "Touch pinch, project and viewer swipe, reduced motion and #moneta passed",
    );
  } finally {
    await browser.close();
  }
})();
