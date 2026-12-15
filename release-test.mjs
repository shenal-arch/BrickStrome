import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.argv[2] || "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().startsWith("http"))
      errors.push("Network dependency " + r.url());
  });
  page.setDefaultTimeout(14000);
  await page.goto(
    pathToFileURL(path.resolve(process.argv[3] || "dist/Brickstorm.html")).href,
  );
  await page.locator("#how").click();
  await page.locator("#buttons button").first().click();
  const portraits = page.locator("#portraits button");
  assert.equal(await portraits.count(), 10);
  for (const [key, name] of [
    ["9", "Cinderbloom"],
    ["0", "Dayforge"],
  ]) {
    await page.keyboard.press(key);
    assert.equal(
      await page
        .locator('#portraits [aria-pressed="true"] img')
        .getAttribute("alt"),
      name,
    );
  }
  await portraits.nth(3).click();
  await page.locator("#play").click();
  await page.waitForFunction(
    () => document.querySelector("#playerName").textContent === "Jetfin",
  );
  for (const [key, name] of [
    ["9", "Cinderbloom"],
    ["0", "Dayforge"],
    ["q", "Briarwake"],
  ]) {
    await page.keyboard.press(key);
    await page.waitForFunction(
      (name) => document.querySelector("#playerName").textContent === name,
      name,
    );
  }
  await page.keyboard.press("1");
  await page.keyboard.press("Space");
  await page.waitForTimeout(210);
  await page.keyboard.press("Space");
  await page.keyboard.down("w");
  await page.keyboard.down("k");
  await page.waitForTimeout(1460);
  await page.keyboard.up("w");
  await page.keyboard.press("3");
  await page.keyboard.press("f");
  await page.waitForTimeout(950);
  await page.keyboard.up("k");
  await page.keyboard.press("Escape");
  await page.locator("#buttons").waitFor();
  console.log(await page.locator("#hud").innerText());
  assert.equal(await page.locator("#playerName").textContent(), "Voltcrest");
  assert.equal(await page.locator("#heading").textContent(), "Paused");
  await page.locator("#buttons button").first().click();
  await page.reload();
  await page.locator("#play").waitFor();
  assert.equal(await page.locator("#play").textContent(), "CONTINUE");
  await page.locator("#play").click();
  await page.waitForFunction(
    () => document.querySelector("#playerName").textContent === "Jetfin",
  );
  // Browser profile is temporary. Exercise the original, pre-expansion save format.
  const oldSave = {
    phase: 5,
    score: 9876,
    rare: 3,
    broken: [],
    taken: [],
    active: [0, 1],
    kills: 34,
    k: 1,
  };
  const key = "brickstorm.neon.harbor.v1";
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, JSON.stringify(value)),
    [key, oldSave],
  );
  await page.reload();
  await page.locator("#play").click();
  await page.waitForFunction(
    () => document.querySelector("#chapter").textContent === "Mission 06 / 20",
  );
  const main = await page.evaluate((key) => localStorage.getItem(key), key);
  assert.equal(JSON.parse(main).score, oldSave.score);
  assert.equal(JSON.parse(main).rare, 3);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Title screen" }).click();
  await page.locator("#missions").click();
  assert.equal(await page.locator(".levels button").count(), 10);
  await page.locator('[data-phase="6"]').click();
  await page.waitForFunction(
    () => document.querySelector("#chapter").textContent === "Mission 07 / 20",
  );
  await page.keyboard.down("w");
  await page.keyboard.down("Shift");
  await page.keyboard.press("Space");
  await page.waitForTimeout(200);
  await page.keyboard.press("Space");
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  await page.reload();
  await page.locator("#missions").click();
  await page.getByRole("button", { name: /Resume 07/i }).click();
  await page.waitForFunction(
    () => document.querySelector("#area").textContent === "CLOUDLINE",
  );
  assert.equal(
    await page.evaluate((key) => localStorage.getItem(key), key),
    main,
  );
  await page.reload();
  await page.locator("#play").click();
  await page.waitForFunction(
    () => document.querySelector("#chapter").textContent === "Mission 06 / 20",
  );
  const checkpoint = await page.evaluate(
    (key) => localStorage.getItem(key),
    key,
  );
  await page.reload();
  await page.click("#setup");
  assert.equal(await page.locator("[data-rank]").count(), 5);
  await page.click('[data-rank="3"]');
  await page.locator("#buttons button").first().click();
  await page.click("#operations");
  await page.getByRole("button", { name: "Launch operation" }).click();
  await page.waitForFunction(() =>
    document.querySelector("#chapter").textContent.includes("Ghost Pier"),
  );
  for (let key of ["c", "x", "z"]) await page.keyboard.press(key);
  assert.equal(await page.locator("#modal").isVisible(), false);
  await page.keyboard.press("r");
  await page.keyboard.press("q");
  await page.keyboard.press("5");
  await page.waitForFunction(
    () => document.querySelector("#playerName").textContent === "Tideglass",
  );
  await page.reload();
  await page.click("#operations");
  await page.getByRole("button", { name: /Resume.*Silent entry/i }).click();
  await page.waitForFunction(() =>
    document.querySelector("#chapter").textContent.includes("Ghost Pier"),
  );
  assert.equal(
    await page.evaluate((key) => localStorage.getItem(key), key),
    checkpoint,
  );
  console.log(
    "PASS: solo controls, Heroic, switching and independent Nightwatch save",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Audio settings" }).click();
  assert.equal(await page.locator("input[type=range]").count(), 6);
  const values = () =>
    page
      .locator("input[type=range]")
      .evaluateAll((a) => a.map((b) => +b.value));
  assert.deepEqual(await values(), [80, 45, 85, 80, 40, 65]);
  await page.locator('[data-bus="music"]').fill("29");
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "Unmute", exact: true }).waitFor();
  await page.reload();
  await page.click("#audioSettings");
  assert.deepEqual(await values(), [80, 29, 85, 80, 40, 65]);
  await page.getByRole("button", { name: "Reset defaults" }).click();
  assert.deepEqual(await values(), [80, 45, 85, 80, 40, 65]);
  await page.keyboard.press("Escape");
  await page.click("#sound button:last-child");
  await page.keyboard.press("m");
  assert.equal(await page.locator("#difficulty").textContent(), "HEROIC");
  assert.ok((await page.locator("#sound").innerText()).includes("SOUND ON"));
  console.log("PASS: audio settings, sliders, mute, persistence and reset");
  await page.evaluate(
    (key) =>
      localStorage.setItem(
        key + ".ops",
        JSON.stringify({
          stage: 5,
          phase: 8,
          score: 4680,
          progress: 0,
          bonuses: 2,
          taken: [],
          active: [],
          broken: [],
          rare: 0,
          k: 6,
          kills: 17,
        }),
      ),
    key,
  );
  await page.reload();
  await page.click("#operations");
  await page.getByRole("button", { name: /Resume.*Circuit breaker/i }).click();
  await page.waitForFunction(() =>
    document.querySelector("#chapter").textContent.includes("Last Light"),
  );
  assert.equal(
    (await page.locator("#score").textContent()).replace(/\D/g, ""),
    "4680",
  );
  assert.equal(
    await page.evaluate((key) => localStorage.getItem(key), key),
    checkpoint,
  );
  console.log(
    "PASS: version 2 Nightwatch checkpoint and original campaign remain independent",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: v1 score and collectibles, Mission Select, isolated checkpoints",
  );
  console.log(
    "PASS: offline release loads, responds to inputs, pauses, reloads and continues",
  );
} finally {
  await browser.close();
}
