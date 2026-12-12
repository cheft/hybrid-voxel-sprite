const { chromium } = require("playwright"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: [
      "--no-sandbox",
      "--enable-unsafe-webgpu",
      "--enable-unsafe-swiftshader",
      "--use-gl=angle",
      "--use-angle=swiftshader",
    ],
  });
  try {
    for (const [args, backend] of [
      ["?readback", "WebGPU"],
      ["?gl", "WebGL2"],
    ]) {
      const page = await browser.newPage({
        viewport: { width: 896, height: 504 },
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (e) => {
        if (e.type() === "error") errors.push(e.text().slice(0, 200));
      });
      await page.goto(pathToFileURL(path.resolve("index.html")).href + args);
      await page.waitForFunction(() => window.ready);
      const label = (id) => page.locator("#" + id).getAttribute("aria-label");
      assert.equal(
        await page.locator("body").getAttribute("data-backend"),
        backend,
      );
      await page.keyboard.press("Space");
      assert.equal(await label("play"), "继续");
      await page.keyboard.press("KeyS");
      assert.equal(await page.locator("#speed").textContent(), "0.5×");
      await page.locator("#sound").click();
      assert.equal(await label("sound"), "静音");
      await page.keyboard.press("KeyM");
      assert.equal(await label("sound"), "开启音效");
      await page.keyboard.press("KeyJ");
      assert.equal(await label("play"), "暂停");
      await page.locator("#stars").click();
      await page.keyboard.press("Space");
      await page.mouse.move(340, 270);
      await page.mouse.down();
      await page.mouse.move(460, 346);
      await page.mouse.up();
      await page.mouse.wheel(0, 30);
      await page.locator("#restart").click();
      await page.locator("#full").click();
      await page.waitForFunction(() => document.fullscreenElement !== null);
      await page.keyboard.press("KeyF");
      await page.waitForFunction(() => !document.fullscreenElement);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(450);
      assert.equal(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        true,
      );
      assert.deepEqual(errors, []);
      console.log(backend, "controls OK");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
