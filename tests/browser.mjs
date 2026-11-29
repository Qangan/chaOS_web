import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { PNG } from "pngjs";
import { startServer } from "../web/server.mjs";

let browser;
let server;
let pagesServer;
let page;

try {
  server = await startServer(0);
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    ...(process.env.CHROME_EXECUTABLE
      ? { executablePath: process.env.CHROME_EXECUTABLE }
      : {}),
  });
  page = await browser.newPage();
  await page.goto(url);
  assert.equal(await page.evaluate(() => crossOriginIsolated), true);
  await page.waitForFunction(
    () => ["booted", "error"].includes(window.__chaos?.phase),
    null,
    { timeout: 120_000 },
  );
  const state = await page.evaluate(() => window.__chaos);
  assert.equal(state.phase, "booted", `Emulator output: ${state.log}`);
  assert.match(state.log, /BOOT_OK/);
  assert.match(state.log, /SYSCALL_OK/);
  assert.equal(await page.locator("#status").textContent(), "chaOS запущена");

  const image = PNG.sync.read(await page.locator("#screen").screenshot());
  let litPixels = 0;
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i] + image.data[i + 1] + image.data[i + 2] > 150) litPixels += 1;
  }
  assert.ok(litPixels > 100, `VGA canvas has only ${litPixels} lit pixels`);
  console.log(`Browser boot, user-mode syscall, and VGA rendering OK (${litPixels} lit pixels)`);

  await page.goto("about:blank");
  pagesServer = await startServer(0, false);
  await page.goto(`http://127.0.0.1:${pagesServer.address().port}`);
  await page.waitForFunction(() => crossOriginIsolated, null, { timeout: 20_000 });
  assert.equal(await page.evaluate(() => !!navigator.serviceWorker.controller), true);
  console.log("Static-host service worker isolation OK");
} catch (error) {
  await mkdir("test-results", { recursive: true });
  await page?.screenshot({ path: "test-results/browser.png" }).catch(() => {});
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.closeAllConnections();
  await new Promise((resolve) => server?.close(resolve) ?? resolve());
  pagesServer?.closeAllConnections();
  await new Promise((resolve) => pagesServer?.close(resolve) ?? resolve());
}
