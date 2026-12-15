import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.text().includes("PASS") || m.text().includes("route"))
      console.log(m.text());
  });
  await page.goto(pathToFileURL(path.resolve("dist/test.html")).href);
  await page.waitForSelector("#play");
  const click = (selector) => page.locator(selector).click({ timeout: 6000 });
  const shot = async (name) => {
    if (process.argv.includes("--shots"))
      await page.screenshot({ path: "../" + name + ".jpg" });
  };
  await click("#missions");
  await click('[data-tab="1"]');
  assert.equal(await page.locator("[data-phase]").count(), 10);
  await shot("hard");
  await click('[data-phase="10"]');
  await page.waitForFunction(() => dev.state.time > 0.14);
  await shot("heights");
  await page.keyboard.press("Escape");
  await page.getByText("Title screen", { exact: true }).click();
  await click("#missions");
  await click('[data-tab="2"]');
  assert.equal(await page.locator("[data-phase]").count(), 5);
  await click('[data-phase="21"]');
  await page.evaluate(() => {
    const d = dev,
      a = d.district;
    if (a.step.type !== "collect") throw Error("side launch");
    // Set up the last delivery. Finish via the real keyboard event.
    d.begin({ phase: 21, slot: "side", progress: 1 });
    d.P.p.copy(a.points[0].p);
    d.interact();
    d.P.p.copy(a.points[1].p);
  });
  await page.keyboard.press("e");
  await page.waitForSelector('[data-mode="story"]', { timeout: 4000 });
  await shot("dialogue");
  const heading = () => page.locator("#heading").textContent();
  assert.equal(await heading(), "Driftblade");
  await page.keyboard.press("Space");
  assert.equal(await heading(), "Briarwake");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await heading(), "Driftblade");
  await page.keyboard.press("Escape");
  await page.waitForSelector('[data-mode="sideWon"]');
  await click("#buttons button:first-child");
  assert.equal(await page.locator(".levels i").count(), 1);
  await page.reload();
  await click("#missions");
  await click('[data-tab="3"]');
  await click('[data-scene="s0"]');
  await page.keyboard.press("Enter");
  await page.keyboard.press("KeyE");
  await page.keyboard.press("Space");
  assert.equal(
    await page.locator('[data-mode="missions"] [data-scene]').count(),
    1,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: side completion, dialogue controls, portrait selection, log persistence and replay",
  );
  for (const [phase, name] of [
    [12, "garden"],
    [16, "vault"],
  ]) {
    await page.evaluate((phase) => dev.begin({ phase, slot: "select" }), phase);
    await page.waitForFunction(() => dev.state.time > 0.1);
    await shot(name);
  }
  await page.evaluate(() => {
    const d = dev,
      { P: p, state: s, district: a, keys: k } = d;
    const check = (pass, msg) => {
      if (!pass)
        throw Error(
          msg +
            " " +
            JSON.stringify({
              phase: s.phase,
              progress: s.progress,
              mode: s.mode,
              why: s.reason,
              goal: d.goal()?.p,
              hp: p.hp,
              pos: p.p,
              time: s.remaining,
              step: a.step?.type,
            }),
        );
    };
    const legacy = {
      phase: 10,
      score: 9412,
      active: [0, 1],
      taken: [1],
      broken: [],
      k: 6,
    };
    localStorage.setItem(d.saveKey, JSON.stringify(legacy));
    check(d.read().phase === d.FREE, "v3 free roam");
    d.begin(d.read());
    check(!d.zone && s.score === 9412, "v3 city");
    d.begin({ slot: "ops", stage: 3 });
    const backup = JSON.stringify([d.read(), d.read("ops")]);
    d.begin({ slot: "select", phase: 12 });
    d.district.alarm();
    check(a.detected && d.enemies.length >= 3, "alarm");
    s.remaining = 0.01;
    d.tick(0.02);
    check(s.mode === "lost", "timeout loss");
    d.begin(d.read("select"));
    check(!a.detected && p.stealth, "clean retry");
    d.begin({ slot: "select", phase: 10, progress: 2 });
    a.target.hit(300);
    check(s.mode === "lost", "relay loss");
    d.begin({ slot: "select", phase: 16, progress: 1 });
    p.p.copy(d.goal().p);
    d.interact();
    a.dropLock = 0;
    a.drop();
    check(
      !a.carrying && d.actionText() === "Pick up cargo",
      "cargo recoverable",
    );
    d.begin({ slot: "select", phase: 13 });
    p.p.copy(a.points[0].p);
    let before = s.remaining;
    d.interact();
    check(!a.count && s.remaining === before - 3, "pattern penalty");
    console.log(
      "PASS: legacy free roam, timeout, retries, alarm, relay failure, cargo recovery and circuit penalty",
    );
    // Drive a solo player using movement, collision, combat, clocks and interactions.
    const original = Math.random;
    let seed = 551;
    Math.random = () =>
      (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    p.k = 2;
    let total = 0;
    for (let phase = 10; phase < 26; phase++) {
      if (phase === d.FREE) continue;
      const side = phase > d.FREE,
        slot = side ? "side" : "select";
      d.begin({ slot, phase });
      const spec = a.spec;
      check(a.active && a.step && s.remaining > 0, "load " + phase);
      for (let i = 0; i < spec.steps.length; i++) {
        const step = spec.steps[i],
          type = step.type;
        check(d.read(slot).progress === i, "saved leg");
        d.begin(d.read(slot));
        d.hud();
        check(d.missionInfo() && d.goal() && a.step === step, "objective");
        total++;
        if (type === "boss") break; // Three-phase duels in campaign.mjs
        let attempt = 0;
        do {
          if (attempt++) d.begin(d.read(slot));
          for (
            let frame = 0;
            s.mode === "play" && s.progress === i && frame < 3800;
            frame++
          ) {
            const goal = d.goal(),
              q = goal.p;
            const dist = Math.hypot(q.x - p.p.x, q.z - p.p.z);
            p.yaw = Math.atan2(q.x - p.p.x, p.p.z - q.z);
            k.clear();
            k.add("ShiftLeft");
            if (dist > (goal.f ? 3.1 : 0.66)) k.add("KeyW");
            const obstacle = d.zone.blocks.some((b) =>
              d.inside(
                p.p
                  .clone()
                  .add(
                    new d.T.Vector3(
                      Math.sin(p.yaw) * 4,
                      0,
                      -Math.cos(p.yaw) * 4,
                    ),
                  ),
                b,
                0.52,
              ),
            );
            if (
              p.ground &&
              ((q.y > p.p.y + 0.8 && dist < 8) ||
                obstacle ||
                a.pulseIn < 0.44 ||
                d.hazards.some(
                  (h) =>
                    h.time < 0.36 && h.g.position.distanceTo(p.p) < h.r + 1,
                ))
            )
              d.jump();
            if (p.jumps === 1 && p.v.y < 2 && (q.y > 2.8 || obstacle)) d.jump();
            if (!p.stealth) {
              k.add("KeyK");
              if (!p.cd[p.k] && d.enemies.some((e) => e.p.distanceTo(p.p) < 16))
                d.power();
            }
            if (type === "valve" || type === "sneak") k.add("KeyE");
            const dial = d.calibration();
            if (
              d.actionText() &&
              (!dial || Math.abs(dial.needle - dial.center) < 0.055)
            )
              d.interact();
            if (s.mode === "play" && s.progress === i) d.tick(1 / 60);
          }
          k.clear();
          if (s.mode === "lost")
            console.log(
              "route retry",
              phase,
              i,
              s.reason,
              JSON.stringify(p.p),
              a.count,
            );
        } while (s.mode === "lost" && attempt < 3);
        check(
          s.mode !== "lost" && (s.progress === i + 1 || s.mode !== "play"),
          "could not finish",
        );
      }
      if (!a.boss)
        check(
          s.mode === (side ? "sideWon" : "arrival") &&
            s.finished === (side ? "s" + (phase - d.sideStart) : "m" + phase),
          "outcome",
        );
      console.log("PASS route", spec.title);
    }
    Math.random = original;
    check(
      JSON.stringify([d.read(), d.read("ops")]) === backup,
      "checkpoint separation",
    );
    check(total === 41, "objective count " + total);
    d.title();
    console.log(
      "PASS: loaded all 41 objectives, played 38 non-boss legs, isolated saves",
    );
  });
  // Give this temporary profile a pre-dialogue checkpoint and check its log.
  await page.evaluate(() => {
    localStorage.setItem(
      dev.saveKey,
      JSON.stringify({
        phase: 10,
        score: 9412,
        active: [0, 1],
        taken: [1],
        broken: [],
        k: 6,
      }),
    );
  });
  await page.reload();
  await click("#missions");
  await click('[data-tab="3"]');
  assert.equal(await page.locator('[data-scene^="m"]').count(), 10);
  await click('[data-scene="m0"]');
  assert.equal(await heading(), "Rimefall");
  await page.keyboard.press("Escape");
  // Fixture for checking all portraits, lines and replay exits, even late scenes.
  await page.evaluate(() => {
    const archive = {};
    for (const [prefix, n] of [
      ["m", 20],
      ["s", 5],
      ["n", 8],
    ])
      for (let i = 0; i < n; i++) archive[prefix + i] = i % 10;
    localStorage.setItem("brickstorm.story.v1", JSON.stringify(archive));
  });
  await page.reload();
  await click("#missions");
  await click('[data-tab="3"]');
  const count = await page.evaluate(() => {
    let lines = 0;
    const nodes = () => document.querySelectorAll("[data-scene]");
    if (nodes().length !== 33) throw Error("incomplete archive");
    for (let i = 0; i < 33; i++) {
      nodes()[i].click();
      let n = 0;
      while (dev.state.mode === "story" && ++n < 8) {
        if (
          !document
            .querySelector(".speaker img")
            .src.startsWith("data:image/") ||
          !document.querySelector(".line").innerText ||
          !document.querySelector("#heading").textContent
        )
          throw Error("Missing speaker or line " + i);
        document.querySelector("#buttons button").click();
        lines++;
      }
      if (n < 3 || dev.state.mode !== "missions")
        throw Error("Broken scene " + i);
    }
    return lines;
  });
  console.log(
    "PASS: legacy archive and all 33 scene replays across " + count + " lines",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
