import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.argv[2] || "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.url().startsWith("http")) errors.push(r.url());
  });
  p.on("console", (m) => {
    if (m.type() === "log") console.log(m.text());
  });
  await p.goto(pathToFileURL(path.resolve("dist/test.html")).href);
  await p.click("#audioSettings");
  if (process.env.BRICK_QA)
    await p.screenshot({ path: "audio.jpg", quality: 93 });
  await p.waitForFunction(
    () => dev.audio.diagnostics().ctx.state === "running",
  );
  await p.evaluate(async () => {
    const a = dev.audio.diagnostics();
    const check = (v, msg) => {
      if (!v) throw Error(msg);
    };
    const rms = (data) =>
      Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length);
    const tap = (node) => {
      const meter = a.ctx.createAnalyser();
      meter.fftSize = 4096;
      node.connect(meter);
      return () => {
        let data = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(data);
        return rms(data);
      };
    };
    window.level = Object.fromEntries(
      Object.entries({ ...a.buses, output: a.limiter }).map(([k, v]) => [
        k,
        tap(v),
      ]),
    );
    for (const name of Object.keys(a.bank)) {
      const wave = await a.buffer(name);
      const data = wave.getChannelData(0);
      let peak = 0;
      for (let sample of data) peak = Math.max(peak, Math.abs(sample));
      check(peak < 1 && rms(data) > 0.014, "Invalid asset " + name);
      if (name.endsWith("Strings") || name.endsWith("Drums"))
        check(
          wave.length ===
            (await a.buffer(name.replace(/(Strings|Drums)$/, ""))).length,
          "Layer sync",
        );
    }
    console.log(
      "PASS: " +
        Object.keys(a.bank).length +
        " PCM files have signal and aligned stems",
    );
  });
  const cue = async (id) => {
    await p.waitForFunction(
      (id) => dev.audio.diagnostics().sceneTrack?.id === id,
      id,
      { timeout: 8500 },
    );
    await p.waitForTimeout(520);
    const levels = await p.evaluate(() =>
      Object.fromEntries(
        Object.entries(level).map(([k, fn]) => [k, +fn().toFixed(5)]),
      ),
    );
    assert.ok(
      levels.output > 0.00005 && levels.music > 0.00005,
      id + JSON.stringify(levels),
    );
    console.log("PASS: " + id + " output RMS " + levels.output);
  };
  await cue("menu");
  await p.keyboard.press("m");
  await p.waitForTimeout(340);
  assert.ok(await p.evaluate(() => level.output() < 0.00001));
  await p.keyboard.press("m");
  await p.keyboard.press("Escape");
  await p.click("#play");
  await cue("fight");
  await p.keyboard.down("w");
  await p.keyboard.down("k");
  await p.waitForTimeout(645);
  await p.keyboard.press("Space");
  await p.keyboard.press("Space");
  await p.keyboard.up("w");
  await p.keyboard.up("k");
  await p.keyboard.press("r");
  await p.keyboard.press("Escape");
  await cue("pause");
  await p.evaluate(async () => {
    const d = dev,
      a = d.audio.diagnostics(),
      delay = (t) => new Promise((r) => setTimeout(r, t));
    const check = (x, m) => {
      if (!x) throw Error(m);
    };
    for (let k = 0; k < d.heroes.length; k++) {
      d.begin({ slot: "select", phase: 0 });
      d.switchTo(k);
      d.power();
      await delay(310);
      check(a.events.includes("power" + k), "hero " + k);
      check(level.character() > 0.0001, "power channel");
      check(d.heroes.filter((h) => h.g.visible).length === 1, "one hero");
    }
    d.begin({ slot: "ops", stage: 0 });
    d.ops.seconds = 8.8;
    d.P.hp = 20;
  });
  await cue("city");
  await p.waitForFunction(() =>
    ["heart", "tick"].every((x) => dev.audio.diagnostics().events.includes(x)),
  );
  await p.evaluate(() => {
    dev.ops.seconds = 0.06;
  });
  await cue("failure");
  await p.evaluate(() => {
    dev.begin({ slot: "select", phase: 4 });
  });
  await cue("boss");
  await p.evaluate(() => {
    dev.begin({ slot: "select", phase: 9 });
  });
  await cue("final");
  await p.evaluate(() => {
    const b = dev.enemies.find((e) => e.boss);
    b.stage = 2;
    b.ready = 2;
  });
  await p.waitForFunction(
    () => dev.audio.diagnostics().sceneTrack.layers[2]?.gain.value > 0.38,
  );
  await p.evaluate(() => {
    dev.begin({ slot: "ops", stage: 6 });
    dev.ops.seconds = 0.07;
  });
  await cue("victory");
  await p.evaluate(async () => {
    const a = dev.audio.diagnostics(),
      wait = (t) => new Promise((r) => setTimeout(r, t));
    for (let phase of [5, 6, 7, 8, 9]) {
      dev.begin({ slot: "select", phase });
      dev.keys.add("KeyW");
      await wait(510);
      if (!a.beds.length || level.environment() < 0.00001)
        throw Error("Ambience in " + phase);
    }
    dev.pause();
    await wait(1000);
    for (let [bus, id] of [
      ["character", "jump"],
      ["combat", "strike"],
      ["interface", "confirm"],
    ]) {
      dev.audio.sound(id);
      await wait(60);
      if (level[bus]() < 0.00001) throw Error(bus);
    }
    const all = Object.keys(a.bank);
    for (let id of all.slice(13, all.indexOf("wind"))) {
      dev.audio.sound(id);
      await wait(55);
      if (!a.events.includes(id)) throw Error("Missing sound playback " + id);
    }
    console.log(
      "PASS: character powers, combat, alarms, all effect samples, ambient buses and final layers",
    );
  });
  await p.evaluate(async () => {
    const a = dev.audio.diagnostics();
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((r) => setTimeout(r, 160));
    if (a.ctx.state !== "suspended") throw Error("hidden audio");
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((r) => setTimeout(r, 160));
    if (a.ctx.state !== "running") throw Error("resume");
    console.log(
      "PASS: hidden and visible event handlers suspend and resume audio",
    );
  });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
