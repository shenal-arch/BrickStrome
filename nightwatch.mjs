import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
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
  page.on("pageerror", (x) => {
    errors.push(x.message);
    console.log("ERROR", x.stack);
  });
  page.on("console", (m) => console.log(m.type(), m.text().slice(0, 600)));
  await page.goto(pathToFileURL(path.resolve("dist/test.html")).href);
  await page.waitForSelector("#play");
  // Cross the pier exit in a real animation frame. A tick-only test bypasses
  // the HUD and the Deploy screen between the pier and the rover map.
  await page.evaluate(() => {
    dev.begin({ slot: "ops", stage: 2, score: 4524 });
    dev.switchTo(9);
    dev.ops.protectedUnit.p.z = 26.999;
    dev.P.p.set(0, 0, 25);
  });
  const deploy = async (stage, name) => {
    await page.waitForFunction(
      (n) => dev.state.stage === n && dev.state.mode === "story",
      stage,
      { timeout: 8000 },
    );
    assert.deepEqual(errors, []);
    if (stage === 3) await page.keyboard.press("Escape");
    else
      for (let line = 0; line < 3; line++) await page.keyboard.press("Space");
    await page
      .locator('#modal[data-mode="opsNext"]')
      .waitFor({ timeout: 5000 });
    assert.equal(await page.locator("#heading").textContent(), name);
    const cp = await page.evaluate(() => dev.read("ops"));
    assert.equal(cp.stage, stage);
    assert.equal(cp.k, 9);
    assert.ok(cp.score > 4524);
    const button = page.locator("#buttons button").first();
    assert.equal(await button.textContent(), "Deploy");
    await button.click({ timeout: 8000 });
    await page.waitForFunction(
      (n) =>
        dev.state.mode === "play" && dev.ops.n === n && dev.ops.time > 0.05,
      stage,
    );
    assert.equal(await page.locator("#task").textContent(), name);
    assert.deepEqual(errors, []);
  };
  await deploy(3, "Whiteout");
  await page.evaluate(() => {
    dev.ops.protectedUnit.p.z = -38.999;
    dev.P.p.set(0, 0, -37);
  });
  await deploy(4, "Cold countdown");
  console.log(
    "PASS: Safe passage to Whiteout to Cold countdown with rendered HUD, checkpoints and Deploy",
  );
  await page.reload();
  await page.waitForSelector("#play");
  await page.evaluate(() => {
    let d = dev,
      {
        state: s,
        P: p,
        enemies: en,
        keys: k,
        goal,
        interact,
        tick,
        power,
        jump,
        switchTo,
        stations,
        crates,
        generators,
      } = d;
    function log(tag) {
      console.log(
        tag,
        JSON.stringify({
          phase: s.phase,
          mode: s.mode,
          pos: p.p.toArray().map(Math.round),
          hp: p.hp,
          points: s.score,
          foes: en.map((e) => [
            e.kind,
            e.hp,
            Math.round(e.p.x),
            Math.round(e.p.z),
          ]),
          active: s.active,
          goal: goal()?.p?.toArray(),
          gen: generators.map((e) => e.hp),
        }),
      );
    }
    const check = (cond, msg) => {
      if (!cond) {
        log(msg);
        throw Error(msg);
      }
    };
    const step = (n = 1) => {
      for (let i = 0; i < n && s.mode === "play"; i++) tick(1 / 60);
    };
    function walk(x, z, shoot = false, hop = false, range = 0.71) {
      k.add("KeyW");
      k.add("ShiftLeft");
      if (shoot) k.add("KeyK");
      for (let i = 0; i < 750 && s.mode === "play"; i++) {
        if (Math.hypot(x - p.p.x, z - p.p.z) < range) break;
        p.yaw = Math.atan2(x - p.p.x, p.p.z - z);
        if (hop && i % 81 === 21) jump();
        step();
      }
      k.clear();
      step(45);
      check(
        Math.hypot(x - p.p.x, z - p.p.z) < range + 1.1,
        "walk to " + x + " " + z,
      );
    }
    function attack(n = 12, key = "KeyK") {
      k.add(key);
      step(n * 60);
      k.clear();
    }
    function duel() {
      let b = en.find((e) => e.boss),
        seen = new Set();
      check(!!b, "boss spawn");
      for (let i = 0; i < 6400 && s.mode === "play" && en.includes(b); i++) {
        seen.add(b.stage);
        let aim = b.locked ? goal() : b;
        if (!aim) throw Error("no goal");
        let r = Math.hypot(aim.p.x - p.p.x, aim.p.z - p.p.z);
        p.yaw = Math.atan2(aim.p.x - p.p.x, p.p.z - aim.p.z);
        k.add("ShiftLeft");
        if (r > (b.locked ? 1.55 : 7.4)) k.add("KeyW");
        else k.delete("KeyW");
        if (b.locked && r < 2.2 && Math.abs(p.p.y - aim.p.y) < 1.93) interact();
        let threat = d.hazards.find(
          (h) => h.time < 0.28 && p.p.distanceTo(h.g.position) < h.r + 1,
        );
        if (threat && p.dodgeCd <= 0) d.dodge();
        else if (
          p.ground &&
          ((b.wind > 0 && b.wind < 0.19) || i % 58 === 0 || threat?.jumpable)
        )
          jump();
        if (
          !b.locked &&
          b.stage === 2 &&
          b.exposed <= 0 &&
          d.hazards.some((h) => h.boss === b && h.time > 0.34)
        )
          k.add("KeyD");
        else k.delete("KeyD");
        if (
          !p.cd[p.k] &&
          p.powerLock <= 0 &&
          ((!b.locked && b.stage < 2) || b.exposed > 0 || en.length > 2)
        )
          power();
        if (
          en.some((e) => e.hp > 0 && !e.locked && e.p.distanceTo(p.p) < 2.85)
        ) {
          k.add("KeyJ");
          k.delete("KeyK");
        } else {
          k.delete("KeyJ");
          k.add("KeyK");
        }
        step();
      }
      k.clear();
      log("boss " + b.kind);
      check(seen.size === 3 && b.hp <= 0, "all three " + b.kind + " phases");
    }

    const { ops, begin, settings } = d;
    const next = (n) => {
      log("stage " + n);
      check(
        s.stage === n && s.mode === "opsNext" && d.read("ops").stage === n,
        "stage " + n,
      );
      begin(d.saved("ops"));
      step(3);
    };
    p.k = 2;
    begin({ slot: "ops", stage: 0 });
    walk(0, -27, true);
    check(ops.alarm, "alarm path");
    interact();
    next(1);
    walk(0, 12, true);
    walk(-15, 12, true);
    power();
    attack(3);
    interact();
    walk(0, 0, true);
    walk(15, -2, true);
    attack(4);
    interact();
    walk(0, 0, true);
    walk(0, -24, true);
    walk(-5, -24, true);
    power();
    attack(4);
    interact();
    next(2);
    for (let dir of [1, -1]) {
      k.add("KeyK");
      p.yaw = dir === 1 ? Math.PI : 0;
      for (let j = 0; j < 2500 && s.mode === "play"; j++) {
        const a = ops.protectedUnit;
        if ((a.p.z - p.p.z) * dir > 3) k.add("KeyW");
        else k.delete("KeyW");
        if (!p.cd[p.k] && en.some((e) => e.p.distanceTo(p.p) < 10)) power();
        step();
      }
      k.clear();
      next(dir === 1 ? 3 : 4);
    }
    for (let i = 0; i < 3; i++) {
      const a = goal().p;
      walk(a.x, a.z, true, true);
      if (!p.cd[p.k]) power();
      k.add("KeyE");
      step(154);
      k.clear();
    }
    next(5);
    walk(0, 7, true, true);
    interact();
    check(ops.linked, "powered");
    for (let i = 0; i < 3; i++) {
      const a = goal().p;
      walk(a.x, a.z, true, true);
      interact();
      k.add("KeyK");
      if (!p.cd[p.k]) power();
      step(116);
      k.clear();
      check(ops.points === i + 1, "link " + i);
    }
    walk(0, -9, true, true);
    jump();
    step(17);
    jump();
    step(12);
    interact();
    next(6);
    walk(0, 2);
    k.add("KeyK");
    for (let i = 0; i < 2900 && s.mode === "play"; i++) {
      if (p.ground && i % 63 === 0) jump();
      if (d.hazards.some((a) => a.time < 0.21) && p.dodgeCd <= 0) d.dodge();
      if (!p.cd[p.k] && en.some((e) => e.p.distanceTo(p.p) < 11)) power();
      if (Math.abs(p.p.x) > 1) {
        p.yaw = p.p.x > 0 ? -Math.PI / 2 : Math.PI / 2;
        k.add("KeyW");
      } else k.delete("KeyW");
      step();
    }
    k.clear();
    next(7);
    duel();
    check(s.mode === "opsWon" && p.k === 2, "operation victory");
    console.log("PASS: eight solo operation stages without switching");
    for (let i = 0; i < 5; i++) {
      settings.difficulty = i;
      begin({ slot: "ops", stage: 0 });
      check(en.length === 3 + i, "patrol tier");
      ops.seconds = 0.05;
      step(5);
      check(s.mode === "lost", "timer");
      begin({ slot: "ops", stage: 4 });
      check(ops.markers.length === (i >= 3 ? 4 : 3), "glyphs");
    }
    settings.difficulty = 1;
    for (let n of [2, 3, 6]) {
      begin({ slot: "ops", stage: n });
      ops.protectedUnit.hit(900);
      check(s.mode === "lost", "protection");
    }
    p.k = 7;
    begin({ slot: "ops", stage: 0 });
    k.add("KeyW");
    k.add("ShiftLeft");
    step(25);
    power();
    step(280);
    k.clear();
    check(p.stealth, "quiet");
    interact();
    check(s.bonuses === 1, "bonus");
    begin({ slot: "select", phase: 8 });
    switchTo(6);
    power();
    check(p.ice > 4, "freeze");
    jump();
    step(15);
    k.add("Space");
    jump();
    step(102);
    check(p.p.y > 4.7, "flight");
    for (let id = 0; id < d.heroes.length; id++) {
      p.k = id;
      begin({ slot: "ops", stage: 5 });
      const activate = () => {
        const a = goal();
        p.p.copy(a.p);
        interact();
      };
      activate();
      for (let j = 1; j <= 3; j++) {
        activate();
        step(101);
        check(ops.points === j, "solo link " + j + " with " + id);
      }
      activate();
      check(s.mode === "opsNext" && s.stage === 6, "solo lock " + id);
    }
    begin({ slot: "select", phase: 2 });
    s.remaining = 0.04;
    step(5);
    check(s.mode === "lost", "countdown");
    begin({ slot: "select", phase: 7, progress: 2 });
    check(d.calibration()?.n === 0, "legacy rover checkpoint");
    interact();
    check(d.calibration()?.n === 0, "mistimed rotor");
    begin({ slot: "select", phase: 0 });
    const beforeCache = s.score;
    p.p.set(3, 0, 42);
    interact();
    check(s.switches === 1 && s.score - beforeCache === 650, "cache");
    begin(d.saved("select"));
    check(s.switches === 1, "cache saved");
    console.log(
      "PASS: every hero cleared the solo relay, countdown, rotor and secret checkpoint",
    );

    check(d.heroes.length === 10 && p.cd.length === 10, "ten hero slots");
    check(d.mentor.g.name === "Tickwright", "mentor");
    for (const [phase, role] of [
      [2, "Vesper Coil"],
      [4, "Kilnlock"],
      [9, "Rift Warden"],
    ]) {
      begin({ slot: "select", phase });
      check(
        en.some((e) => e.boss && e.g.name === role),
        role + " rig",
      );
    }
    const lineup = (hero) => {
      begin({ slot: "select", phase: 0 });
      switchTo(hero);
      k.clear();
      p.p.set(0, 0, 52);
      const offsets = [
        [0, 3],
        [0, 7],
        [4, 7],
        [0, 13],
      ];
      en.forEach((e, i) => {
        e.p.set(offsets[i][0], 0, 52 - offsets[i][1]);
        e.hp = e.max = 180;
        e.stun = 7;
      });
      return [...en];
    };
    const burned = lineup(8);
    power();
    check(
      burned[0].hp === 143 && burned[1].hp === 143 && burned[2].hp === 180,
      "ember radius",
    );
    switchTo(9);
    power();
    check(!p.cd[9] && p.cd[8] > 0, "shared recovery");
    step(190);
    check(
      burned[0].hp === 101 && burned[1].hp === 101 && !burned[1].embers,
      "three burn ticks after switching",
    );
    const pierced = lineup(9);
    power();
    check(
      pierced.map((e) => e.hp).join(",") === "70,70,180,70",
      "piercing line excludes flanks",
    );
    step(91);
    power();
    check(pierced[0].hp === 70 && p.cd[9] > 0, "sun lance cooldown");
    for (const id of [8, 9]) {
      const [target] = lineup(id);
      target.p.z = 50;
      k.add("KeyJ");
      step(2);
      k.clear();
      check(Number.isFinite(target.hp) && target.hp < 180, "melee " + id);
      const hp = target.hp;
      k.add("KeyK");
      step(36);
      k.clear();
      check(Number.isFinite(target.hp) && target.hp < hp, "ranged " + id);
    }
    console.log(
      "PASS: ten slots, mentor, boss rigs, burns, solar piercing, cooldowns and attacks",
    );
    for (let n = 0; n < d.heroes.length; n++) {
      switchTo(n);
      check(d.heroes.filter((h) => h.g.visible).length === 1, "one hero");
    }
    console.log(
      "PASS: tiers, objectives, solo switching, stealth, flight and freezing",
    );
  });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
