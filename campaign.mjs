import { chromium } from "playwright-core";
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
  page.on("pageerror", (x) => console.log("ERROR", x.stack));
  page.on("console", (m) => console.log(m.type(), m.text().slice(0, 600)));
  await page.goto(pathToFileURL(path.resolve("dist/test.html")).href);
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
    p.k = 2;
    d.begin(null);
    jump();
    step(20);
    jump();
    step(15);
    check(p.p.y > 3, "jump");
    step(85);
    check(p.ground, "ground");
    walk(0, 35);
    step(60 * 25);
    log("death");
    check(s.mode === "lost", "failure screen");
    d.begin(d.saved());
    check(p.hp === 100, "respawn");
    walk(0, 39);
    power();
    attack(3);
    log("rescue");
    check(en.length === 0, "patrol");
    walk(0, 31);
    interact();
    check(s.mode === "brief", "brief");
    d.resume();
    walk(0, 26.3);
    walk(-16, 26.3, false, true);
    interact();
    step(71);
    log("lift");
    check(p.p.y > 5, "lift");
    power();
    attack(3);
    walk(-16, 16, true);
    interact();
    log("first relay");
    check(s.active.length === 1, "first relay");
    let cp = d.saved();
    d.begin(cp);
    check(s.active.length === 1, "relay checkpoint");
    walk(0, -26.3, true);
    walk(16, -26.3, true, true);
    interact();
    step(71);
    power();
    walk(16, -16, true);
    interact();
    log("second relay");
    check(s.phase === 2, "second relay");
    d.resume();
    walk(0, -16, true);
    walk(-6, -16, true);
    duel();
    log("Vesper Coil");
    check(s.phase === 3, "Vesper Coil defeated");
    d.resume();
    walk(0, -16);
    walk(0, 5.8, true);
    walk(11, 5.8, true);
    attack(3);
    log("first core");
    walk(30, 5.8, true, true);
    walk(32, -11, true);
    power();
    attack(3);
    walk(32, -30, true);
    walk(40, -31, true);
    attack(4);
    log("cores");
    check(s.phase === 4, "generators");
    d.resume();
    walk(48, -31, true, true);
    walk(48, -39, true, true);
    duel();
    log("kilnlock");
    const advance = (phase) => {
      check(
        s.phase === phase && s.mode === "arrival" && d.read().phase === phase,
        "transition to " + (phase + 1),
      );
      d.begin(d.saved());
      step(3);
    };
    advance(5);
    walk(0, 12, true);
    walk(-15, 12, true);
    power();
    attack(3);
    interact();
    check(s.progress === 1, "pod one");
    d.begin(d.saved());
    check(s.progress === 1 && en.length === 6, "pod checkpoint");
    walk(0, 0, true);
    walk(15, -2, true);
    power();
    attack(3);
    interact();
    check(s.progress === 3, "pod two");
    walk(0, 0, true);
    walk(0, -24, true);
    walk(-5, -24, true);
    attack(4);
    interact();
    log("pier");
    advance(6);
    for (let j = 0; j < 8; j++) {
      let g = goal().p;
      p.yaw = Math.atan2(g.x - p.p.x, p.p.z - g.z);
      k.add("KeyW");
      k.add("ShiftLeft");
      step(10);
      jump();
      step(16);
      jump();
      for (let i = 0; i < 65 && s.mode === "play"; i++) {
        const gap = Math.hypot(p.p.x - g.x, p.p.z - g.z);
        if (gap < 1.05) break;
        p.yaw = Math.atan2(g.x - p.p.x, p.p.z - g.z);
        step();
      }
      k.clear();
      step(75);
      if (
        s.progress === j &&
        s.mode === "play" &&
        Math.hypot(g.x - p.p.x, g.z - p.p.z) < 4.2
      )
        walk(g.x, g.z);
      check(s.mode === "arrival" || s.progress === j + 1, "gate " + (j + 1));
      if (j === 2) {
        d.begin(d.saved());
        p.yaw = Math.PI / 2;
        k.add("KeyW");
        step(105);
        k.clear();
        check(
          s.progress === 3 && p.p.distanceTo(g) < 2.7,
          "missed jump recovery",
        );
        d.begin(d.saved());
      }
    }
    log("skyway");
    advance(7);
    step(200);
    check(goal().p.z > 33, "escort must wait");
    for (let i = 0; i < 4000 && s.mode === "play"; i++) {
      if (en.length) {
        k.delete("KeyW");
        k.add("KeyK");
        if (i % 64 === 0) jump();
        if (p.cd[p.k] <= 0) power();
      } else {
        k.delete("KeyK");
        if (d.calibration()?.hit && d.calibration()?.near) interact();
        if (p.p.z > goal().p.z + 3) k.add("KeyW");
        else k.delete("KeyW");
      }
      step();
    }
    k.clear();
    log("rover");
    advance(8);
    power();
    walk(11, 3, true);
    interact();
    check(s.progress === 0, "wrong crystal");
    for (let j = 0; j < 4; j++) {
      if (en.some((e) => e.elite)) {
        walk(0, 4, true, true);
        for (let r = 0; r < 780 && en.some((e) => e.elite); r++) {
          k.add("KeyK");
          if (r % 60 === 0) jump();
          if (!p.cd[p.k]) power();
          step();
        }
        k.clear();
        check(!en.some((e) => e.elite), "Driftblade");
      }
      let g = goal().p;
      walk(g.x, g.z, true, true);
      step(22);
      interact();
      check(s.mode === "arrival" || s.progress === j + 1, "crystal " + j);
      if (j === 1) {
        check(s.progress === 2, "crystal checkpoint");
        d.begin(d.saved());
        power();
      }
    }
    log("foundry");
    advance(9);
    duel();
    log("warden");
    check(s.mode === "arrival" && s.phase === 10, "second campaign arc");
    d.begin(d.saved());
    step(60);
    check(d.saved().phase === 10, "first expansion map");
    d.begin({ ...d.saved(), phase: d.FREE });
    step(60);
    check(d.saved().phase === 20, "free roam");
    for (const a of d.secrets) {
      p.p.copy(a.p);
      p.v.set(0, 0, 0);
      step(2);
    }
    check(s.rare === 10 && d.read().rare === 10, "blue studs persist");
    check(d.pads.length === 12, "lift count");
    for (let pad of d.pads) {
      p.p.copy(pad.p);
      p.v.set(0, 0, 0);
      interact();
      step(70);
      check(p.ground && Math.abs(p.p.y - pad.h) < 0.01, "lift height");
    }
    for (const phase of [14, 18, 19]) {
      d.begin({ phase, slot: "select", progress: 2 });
      duel();
      check(
        s.mode === (phase === 19 ? "victory" : "arrival"),
        "expansion duel " + phase,
      );
    }
    console.log("PASS: campaign, checkpoints, all lifts and blue stud pickups");
  });
} finally {
  await browser.close();
}
