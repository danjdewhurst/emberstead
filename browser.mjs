import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { roomClientFiles } from "simwren/server";
import project from "./dist/simwren.js";
import { bots } from "./dist/bot.js";
import { game } from "./dist/game.js";

const files = { "/": ["text/html", "index.html"], "/client.js": ["text/javascript", "dist/client.js"] };
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const root = await mkdtemp(join(tmpdir(), "emberstead-"));
process.env.EMBERSTEAD_SAVES = root;
const errors = [];
const fox = await browser.newPage({ viewport: { width: 1180, height: 820 } });
const sage = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
const pages = [fox, sage];
for (const p of pages) {
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push(e.message));
}
let host;
async function listen(rooms, port = 0) {
  host = rooms
    ? project.createRoomHost({ ...files, ...roomClientFiles() })
    : project.createHost({
        ...files,
        "/simwren-client.js": ["text/javascript", fileURLToPath(import.meta.resolve("simwren/client"))],
      });
  host.server.listen(port, "127.0.0.1");
  await once(host.server, "listening");
  return "http://127.0.0.1:" + host.server.address().port;
}
async function stop() {
  if (!host) return;
  await host.rooms?.stop();
  for (const socket of host.sockets.clients) socket.terminate();
  host.sockets.close();
  host.server.close();
  await once(host.server, "close");
  host = undefined;
}
async function enter(url) {
  for (const p of pages) await p.goto(url);
  await fox.getByText("Create room").click();
  const invite = await fox.locator("input[readonly]").inputValue();
  await sage.locator("input:not([readonly])").fill(invite);
  await sage.locator("input:not([readonly])").press("Enter");
  for (const page of pages) await page.locator('[data-action="wood"]:enabled').waitFor();
}
async function shot(page, name) {
  if (process.env.CAPTURE) await page.screenshot({ path: "docs/" + name + ".png" });
}
try {
  const local = await listen(false);
  await fox.goto(local);
  await fox.getByText("Open a second tab to play").waitFor();
  await shot(fox, "after");
  await fox.goto("about:blank");
  await stop();
  const url = await listen(true);
  await enter(url);
  await sage.getByText("Guide", { exact: true }).tap();
  await sage.getByText("Back to camp").tap();
  let s = game.initial();
  for (let n = 0; n < 18; n++) {
    const moves = bots.map((bot) => bot(s));
    if (n === 4) {
      await shot(fox, "night");
      await shot(sage, "mobile");
    }
    for (const [i, p] of pages.entries()) {
      const button = p.locator('[data-action="' + moves[i].action + '"]');
      if (i === 1) await button.tap();
      else await button.click();
      if (i === 0) await fox.getByText("Wait for your partner").waitFor();
    }
    s = game.step(s, moves);
    for (const p of pages)
      await p.getByText(s.outcome ? "You survived all three nights!" : "Choose your action").waitFor();
    if (n === 5) {
      await sage.reload();
      await sage.locator('[data-action="wood"]:enabled').waitFor();
      await sage.getByText("day 2 / 3", { exact: true }).waitFor();
    }
  }
  for (const page of pages) {
    await page.getByText("Wins · 1").waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  }
  await Promise.all(pages.map((p) => p.goto("about:blank")));
  const port = host.server.address().port;
  await stop();
  await listen(true, port);
  await enter(url);
  for (const p of pages) await p.getByText("Wins · 1").waitFor();
  assert.deepEqual(errors, []);
  console.log("Two players survived, resumed after reload and kept their wins across a host restart.");
} finally {
  await browser.close();
  await stop();
  await rm(root, { recursive: true, force: true });
}
