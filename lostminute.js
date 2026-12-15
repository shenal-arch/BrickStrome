import {
  T,
  PI,
  TAU,
  sin,
  cos,
  clamp,
  V,
  scene,
  group,
  mesh,
  box,
  cyl,
  flat,
  ring,
  geo,
} from "./kit.js";
import { zone, animateZone } from "./zones.js";
import { settings } from "./balance.js";
import { sound } from "./audio.js";
import { figure, pose } from "./figures.js";
import { CIVILIAN } from "./cast.js";

// Positions use [east, south, elevation]. Each leg is a retry checkpoint.
const leg = (type, seconds, task, points, extra = {}) => ({
  type,
  seconds,
  task,
  points,
  ...extra,
});
const chapter = (title, map, start, steps) => ({ title, map, start, steps });
const duel = (kind, title) =>
  leg(
    "boss",
    kind === "warden" ? 195 : 155,
    "Break the shield. Evade the last phase to expose the core.",
    [[0, -7]],
    { kind, title },
  );
const roof = 10,
  garden = 11,
  vault = 12,
  pier = 5,
  pass = 7,
  forge = 8,
  orbit = 9;
export const hard = [
  chapter(
    "Dead Air",
    roof,
    [0, 21],
    [
      leg("guard", 43, "Clear the antenna crew. Press E at the transmitter.", [
        [-13, 13],
      ]),
      leg("dial", 35, "Retune the receiver. Hit E in green three times.", [
        [13, -13],
      ]),
      leg("hold", 44, "Guard the recording inside the circle.", [[0, -19]], {
        duration: 19,
      }),
    ],
  ),
  chapter(
    "Saltwater Trail",
    pier,
    [0, 26],
    [
      leg(
        "race",
        32,
        "Double jump onto the containers. Cross the rings in order.",
        [
          [-9, 19, 3.5],
          [8, 9, 3.5],
          [-7, -6, 3.5],
          [0, -16],
          [-15, -13],
        ],
      ),
      leg(
        "carry",
        40,
        "Take the recorder to the skiff. Hits can knock it loose.",
        [
          [-12, -16],
          [11, 23],
        ],
      ),
      leg(
        "guard",
        45,
        "Defeat Driftblade and release the mooring with E.",
        [[2, 24]],
        { elite: true },
      ),
    ],
  ),
  chapter(
    "Under Glass",
    garden,
    [0, 22],
    [
      leg(
        "sneak",
        42,
        "Slip past the search beams to the gate. Hold E to open it.",
        [[0, -20]],
      ),
      leg("escort", 45, "Walk with the gardener. Keep the green circle safe.", [
        [0, -20],
        [0, 18],
      ]),
      leg(
        "hold",
        39,
        "Protect the nursery while the doors close.",
        [[13, 14]],
        { duration: 17 },
      ),
    ],
  ),
  chapter(
    "Backfeed",
    forge,
    [0, 19],
    [
      leg(
        "pattern",
        44,
        "Route the current at the numbered switches.",
        [
          [-12, 2],
          [0, -16],
          [12, 2],
        ],
        { code: [2, 1, 3, 2] },
      ),
      leg(
        "guard",
        45,
        "Clear the sentries. Double jump and press E at the high lock.",
        [[0, 6, 3.8]],
        { elite: true },
      ),
      leg("dial", 32, "Time three presses of E to ground the furnace.", [
        [-11, -15],
      ]),
    ],
  ),
  chapter(
    "False Witness",
    roof,
    [0, 22],
    [
      leg(
        "collect",
        36,
        "Find the four violet fragments. Touch them to break the illusion.",
        [
          [-14, -12],
          [14, 12],
          [-7, 7, 1.65],
          [7, -7, 1.65],
        ],
        { mirrors: true },
      ),
      leg("dial", 32, "Hold the rooftop frequency. E in green, three times.", [
        [0, 0],
      ]),
      duel("vesper", "Vesper Coil • Reflection"),
    ],
  ),
  chapter(
    "Thin Ice",
    pass,
    [0, 40],
    [
      leg("race", 29, "Sprint through the slalom before the ice gives way.", [
        [-7, 31],
        [7, 19],
        [-7, 9],
        [8, -3],
        [0, -13],
        [8, -23],
        [0, -33],
      ]),
      leg("escort", 51, "Escort the engineer back through the storm.", [
        [0, -34],
        [0, 22],
      ]),
      leg("carry", 34, "Recover the lantern. Bring it to the lookout.", [
        [-11, 16],
        [8, -29],
      ]),
    ],
  ),
  chapter(
    "Undertow",
    vault,
    [0, 22],
    [
      leg(
        "valve",
        52,
        "Hold E at all four pumps. Jump the electrical pulses.",
        [
          [-8, 8, 1.76],
          [8, -8, 1.76],
          [8, 8, 1.76],
          [-8, -8, 1.76],
        ],
      ),
      leg("carry", 36, "Take the pressure seal through the flooded vault.", [
        [0, -21],
        [0, 20],
      ]),
      leg(
        "hold",
        49,
        "Keep the drain online through the last surges.",
        [[0, 0]],
        { duration: 23 },
      ),
    ],
  ),
  chapter(
    "The Long Bell",
    garden,
    [0, 22],
    [
      leg("hold", 34, "Protect the west bell while it winds.", [[-14, 10]], {
        duration: 14,
      }),
      leg("race", 19, "Catch the chime. Cross each ring before it fades.", [
        [-8, 8, 1.15],
        [0, 1],
        [8, -8, 1.15],
        [15, -14],
      ]),
      leg(
        "hold",
        39,
        "Hold the east bell against the second wave.",
        [[15, -14]],
        { duration: 19 },
      ),
      leg(
        "guard",
        43,
        "Stop Driftblade and ring the last bell with E.",
        [[0, -21]],
        { elite: true },
      ),
    ],
  ),
  chapter(
    "Borrowed Fire",
    forge,
    [0, 19],
    [
      leg(
        "pattern",
        48,
        "Reverse the circuit. Use E at the numbered switches.",
        [
          [-12, 2],
          [0, -16],
          [12, 2],
        ],
        { code: [3, 1, 2, 3, 2, 1] },
      ),
      leg("carry", 36, "Carry the hot core over the sweeping bars.", [
        [-13, 14],
        [13, -16],
      ]),
      duel("kilnlock", "Kilnlock • Overdrive"),
    ],
  ),
  chapter(
    "Six Seventeen",
    orbit,
    [0, 15],
    [
      leg("valve", 47, "Hold E to recover the voices from all four relays.", [
        [-12, 10],
        [12, -10],
        [-12, -10],
        [12, 10],
      ]),
      leg(
        "hold",
        49,
        "Protect the broadcast. The whole harbor is listening.",
        [[0, 0]],
        { duration: 24 },
      ),
      duel("warden", "Rift Warden • Last Echo"),
    ],
  ),
];
export const sides = [
  chapter(
    "Lost Property",
    pier,
    [0, 27],
    [
      leg(
        "collect",
        50,
        "Collect five lost suitcases. Check the container tops.",
        [
          [-9, 19, 3.5],
          [13, 12],
          [15, -2],
          [-7, -6, 3.5],
          [2, -25],
        ],
      ),
      leg("carry", 38, "Bring the brass suitcase back to the ferry.", [
        [0, -26],
        [0, 25],
      ]),
    ],
  ),
  chapter(
    "Pirate Radio",
    roof,
    [0, 19],
    [
      leg("dial", 32, "Catch the signal. E in green, three times.", [
        [-14, -12],
      ]),
      leg(
        "hold",
        39,
        "Defend the rooftop radio until the song ends.",
        [[13, 12]],
        { duration: 18 },
      ),
    ],
  ),
  chapter(
    "Seed Library",
    garden,
    [0, 20],
    [
      leg("sneak", 40, "Sneak to the seed vault and hold E at the lock.", [
        [0, -20],
      ]),
      leg("valve", 39, "Hold E at three beds to water the seeds.", [
        [-8, -8, 1.15],
        [8, 8, 1.15],
        [-8, 8, 1.15],
      ]),
    ],
  ),
  chapter(
    "Blue Shift",
    pass,
    [0, 40],
    [
      leg("race", 25, "Follow the blue rescue flares through the pass.", [
        [9, 29],
        [-8, 18],
        [0, 7],
        [8, -6],
        [-8, -17],
        [0, -33],
      ]),
      leg("escort", 44, "Guide the stranded medic to the heated shelter.", [
        [0, -32],
        [0, 12],
      ]),
    ],
  ),
  chapter(
    "After Hours",
    vault,
    [0, 21],
    [
      leg(
        "pattern",
        41,
        "Restore the night shift logs in the order shown.",
        [
          [-14, -13],
          [14, 13],
          [0, 0],
        ],
        { code: [3, 2, 1, 3] },
      ),
      leg(
        "guard",
        48,
        "Defeat the night watchman and punch out with E.",
        [[-10, 14]],
        { elite: true },
      ),
    ],
  ),
];
export const FREE = 10 + hard.length,
  sideStart = FREE + 1;
export const specFor = (n) =>
  n >= sideStart ? sides[n - sideStart] : hard[n - 10];
const gold = flat(0xffd338),
  cyan = flat(0x4bfbff),
  green = flat(0x55ff9c),
  red = flat(0xff3560),
  violet = flat(0xd570ff);
const vec = ([x, z, h = 0]) => V(x, h, z);
export function makeDistrict(w) {
  const {
    P,
    state: S,
    spawn,
    enemies,
    nearest,
    keys,
    fail,
    next,
    telegraph,
    save,
    burst,
    pulse,
    say,
    elite,
    hurt,
    sweeps,
    clearTemp,
  } = w;
  const D = () => settings.difficulty;
  const a = { active: false };
  let step, root, actor;
  const near = (p, r = 2.65) => P.p.distanceTo(p) < r;
  function reset() {
    if (root) root.removeFromParent();
    root = null;
    a.target = null;
    a.boss = null;
    a.floor = null;
    a.points = [];
    a.beams = [];
  }
  function stop() {
    if (!a.active) return;
    reset();
    for (const n of zone.nodes) n.g.visible = true;
    a.active = false;
    P.stealth = false;
  }
  function beacon(point, i) {
    const p = vec(point),
      g = group(root, ...p.toArray());
    const col =
      step.type === "collect" ? violet : step.type === "race" ? cyan : gold;
    const radius = ["hold", "escort"].includes(step.type)
      ? 5.6
      : step.type === "race"
        ? 2.14
        : 1.85;
    const signal = ring(g, col, radius, 0.078, 0, 0.13, 0);
    let top = group(g);
    if (step.type === "race") {
      for (let s of [-1, 1]) {
        box(g, cyan, 0.12, 2, 0.12, 1.96 * s, 1, 0);
        cyl(g, 0x183051, 0.23, 0.35, s * 1.96, 0.18, 0);
      }
      box(g, cyan, 4, 0.105, 0.105, 0, 2.4, 0);
    } else if (step.type === "escort") {
      if (!i) {
        actor ??= figure(CIVILIAN, 2);
        g.add(actor.g);
      }
    } else if ((step.type === "carry" && !i) || step.type === "collect") {
      box(top, 0x402064, 0.82, 0.65, 0.62, 0, 0.84, 0, 0.06);
      box(top, col, 0.22, 0.68, 0.65, 0, 0.84, 0);
      ring(top, col, 0.22, 0.036, 0, 1.16, 0).rotation.x = 0;
    } else {
      cyl(g, 0x182f58, 0.78, 0.29, 0, 0.16, 0);
      cyl(g, col, 0.63, 0.12, 0, 0.35, 0);
      cyl(g, 0x214974, 0.39, 1, 0, 0.86, 0);
      mesh(
        top,
        geo("relayJewel", () => new T.OctahedronGeometry(0.48)),
        col,
        0,
        1.9,
        0,
      );
      if (step.type === "pattern") {
        for (let j = 0; j <= i; j++)
          box(g, cyan, 0.21, 0.63, 0.21, (j - i / 2) * 0.42, 3, 0);
      }
    }
    return { p: g.position, g, signal, top, i, done: false };
  }
  function raid(around, amount = 2) {
    const cap = (step.type === "boss" ? 3 : 5) + Math.floor(D() / 2);
    const start = Math.random() * TAU;
    for (let i = 0; i < amount && enemies.length < cap; i++) {
      const angle = start + (i * TAU) / amount;
      let x = clamp(around.x + cos(angle) * 12, -zone.w + 1, zone.w - 1);
      let z = clamp(around.z + sin(angle) * 12, -zone.d + 1, zone.d - 1);
      if (
        zone.blocks.some(
          (b) => Math.abs(x - b.x) < b.w + 1 && Math.abs(z - b.z) < b.d + 1,
        )
      )
        x = 0;
      if (Math.hypot(x - P.p.x, z - P.p.z) < 4) z = P.p.z > 0 ? -7 : 7;
      let type = step.mirrors
        ? "copy"
        : ["raider", "drone", "brawler", "medic", "brute"][(a.wave + i) % 5];
      if (D() === 0 && type === "brute") type = "brawler";
      const e = spawn(x, z, 0, type);
      e.raid = !!a.target && i % 2 === 0;
      pulse(e.p, 0xff4681, 2);
    }
    a.wave++;
  }
  function protect() {
    const hp = step.type === "hold" ? 154 : 136;
    a.target = {
      hp,
      max: hp,
      p: a.points[0].p,
      objective: true,
      inv: 0,
      hit(n) {
        if (this.inv > 0 || S.mode !== "play") return;
        this.inv = 0.55;
        this.hp = Math.max(
          0,
          this.hp - Math.ceil(n * (P.guard > 0 && near(this.p, 6) ? 0.28 : 1)),
        );
        burst(this.p, 0xff6553, 4);
        if (!this.hp)
          fail(
            "The escort or relay was lost. Stay close and intercept the attackers.",
          );
      },
    };
  }
  function enter() {
    reset();
    root = group(scene);
    step = a.spec.steps[S.progress];
    Object.assign(a, {
      count: 0,
      hold: 0,
      time: 0,
      wave: 0,
      step,
      focus: null,
      detected: false,
      exposure: 0,
      beams: [],
      pulseIn: 6,
      warning: false,
      dropLock: 0,
      carrying: false,
      raidIn: 7.6,
      blast: 5.5,
      lock: 0,
    });
    S.remaining = step.seconds * (1.11 - 0.093 * D());
    P.stealth = step.type === "sneak";
    a.points = step.type === "boss" ? [] : step.points.map(beacon);
    if (step.type === "race")
      a.points.forEach((p, i) => (p.g.visible = i === 0));
    if (step.type === "escort" || step.type === "hold") protect();
    if (step.type === "escort") {
      // Only the moving ring carries a passenger.
      a.end = vec(step.points[1]);
      const end = a.points[1];
      a.points[0].g.add(actor.g);
      actor.g.position.set(0, 0, 0);
      ring(end.g, cyan, 1.7, 0.12, 0, 0.25, 0);
    }
    if (step.type === "boss") {
      const boss = spawn(0, -7, 0, step.kind);
      boss.title = step.title;
      boss.magic = 2.1;
      a.boss = boss;
      if (step.kind === "warden")
        for (const n of zone.nodes) {
          n.g.visible = true;
          n.light.visible = n.signal.visible = false;
        }
    } else if (step.type === "sneak") {
      for (let j = 0; j < 4; j++) {
        const beam = group(root, 0, 0.1, 14 - 9 * j);
        ring(beam, red, 4.4, 0.09, 0, 0, 0);
        cyl(beam, red, 0.035, 10, 0, 5, 0);
        cyl(beam, 0x24305f, 0.8, 0.5, 0, 9.5, 0);
        a.beams.push(beam);
      }
    } else {
      const q = a.points[0].p;
      if (step.elite) elite(q.x, clamp(q.z - 3, -zone.d + 1, zone.d - 1));
      const amount =
        step.type === "guard" || step.mirrors
          ? 4
          : step.type === "race"
            ? 1
            : 2;
      raid(q, amount + (D() >= 3 ? 1 : 0));
    }
    if (zone.phase === 12) {
      a.floor = box(
        root,
        flat(0xff355a),
        zone.w * 2,
        0.018,
        zone.d * 2,
        0,
        0.037,
        0,
      );
      a.floor.visible = false;
    }
  }
  function begin(spec) {
    a.active = true;
    a.spec = spec;
    zone.timer = zone.sweepClock = 0;
    for (const n of zone.nodes) n.g.visible = false;
    if (!spec.steps[S.progress]) S.progress = 0;
    const start = S.checkpoint || spec.start;
    P.p.copy(vec(start));
    enter();
    faceGoal();
  }
  function faceGoal() {
    const aim = goal()?.p;
    if (aim && P.p.distanceTo(aim) > 1) {
      P.yaw = Math.atan2(aim.x - P.p.x, P.p.z - aim.z);
      P.angle = PI - P.yaw;
    }
  }
  function finish() {
    if (S.mode !== "play") return;
    S.score += 180 + Math.max(0, Math.floor(S.remaining) * 3);
    const quiet = step.type === "sneak" && !a.detected;
    if (quiet) S.score += 400;
    if (++S.progress === a.spec.steps.length) {
      next();
      return;
    }
    // A new objective starts with the previous leg's last safe position.
    S.checkpoint = [
      P.p.x,
      P.p.z,
      zone.blocks.find(
        (b) =>
          Math.abs(b.x - P.p.x) < b.w + 0.39 &&
          Math.abs(b.z - P.p.z) < b.d + 0.39,
      )?.h || 0,
    ];
    for (const e of enemies) e.g.removeFromParent();
    enemies.length = 0;
    clearTemp();
    S.salvo = null;
    S.attackGap = 0;
    S.lastAttack = null;
    S.repeat = 0;
    P.hp = Math.min(100, P.hp + 28);
    P.inv = 1.65;
    P.volley = 0;
    enter();
    save();
    sound("save");
    say((quiet ? "Undetected  +400  /  " : "Checkpoint  /  ") + step.task, 2.3);
  }
  function goal() {
    if (!a.active || S.mode !== "play") return null;
    if (S.anchor) return S.anchor;
    switch (step.type) {
      case "boss":
        return a.boss.locked && a.boss.kind === "warden"
          ? nearest(zone.nodes.filter((n) => n.light.visible))
          : a.boss;
      case "guard":
        return nearest(enemies) || a.points[0];
      case "race":
        return a.points[a.count];
      case "valve":
      case "collect":
        return a.focus || nearest(a.points.filter((p) => !p.done));
      case "carry":
        return a.points[+a.carrying];
      case "pattern":
        return a.points[step.code[a.count] - 1];
      default:
        return a.points[0];
    }
  }
  function dial() {
    if (!a.active || step.type !== "dial") return null;
    return {
      near: near(a.points[0].p),
      needle: 0.5 - 0.49 * cos(a.time * (2.54 + 0.22 * D())),
      center: [0.31, 0.7, 0.48][a.count],
      w: 0.164 - 0.015 * D(),
      n: a.count,
    };
  }
  function prompt() {
    const p = goal();
    if (!p || !near(p.p)) return "";
    if (step.type === "pattern") {
      const here = a.points.find((b) => near(b.p));
      return here ? "Set switch " + (here.i + 1) : "";
    }
    if (["valve", "sneak"].includes(step.type))
      return "Hold to link  " + Math.floor(100 * a.hold) + "%";
    if (step.type === "boss")
      return a.boss.kind === "warden" && a.boss.locked
        ? "Disconnect pylon"
        : "";
    if (step.type === "guard") return enemies.length ? "" : "Release lock";
    if (step.type === "carry")
      return a.carrying ? "Deliver cargo" : "Pick up cargo";
    if (step.type === "dial") return "Sync in green  " + a.count + "/3";
    return "";
  }
  function mistake() {
    S.remaining = Math.max(0.05, S.remaining - 3);
    sound("invalid");
    say("Out of sync  /  −3 seconds");
    telegraph(P.p, 2.7, 1.5, false);
  }
  function action() {
    if (step.type === "pattern") {
      const here = a.points.find((b) => near(b.p));
      if (!here) return;
      if (here !== goal()) {
        mistake();
        return;
      }
      pulse(here.p, 0x67ffdd, 2);
      sound("objective");
      if (++a.count === step.code.length) finish();
      return;
    }
    if (!prompt()) return;
    if (step.type === "guard") {
      finish();
      return;
    }
    if (step.type === "boss") {
      const n = goal();
      n.signal.visible = n.light.visible = false;
      sound("break");
      burst(n.p, 0x69ffef, 10);
      if (!zone.nodes.some((q) => q.light.visible)) {
        const b = a.boss;
        b.locked = b.shield.visible = false;
        b.attack = 1.35;
        b.magic = 2.7;
        P.hp = Math.min(100, P.hp + 26);
        say("Shield down  /  Strike now");
      }
    } else if (step.type === "carry") {
      if (a.carrying) {
        finish();
        return;
      }
      a.carrying = true;
      a.dropLock = 1.8;
      a.points[0].signal.visible = false;
      sound("reward");
      say("Cargo secured  /  Avoid hits");
    } else if (step.type === "dial" && a.lock <= 0) {
      const v = dial();
      a.lock = 0.34;
      if (Math.abs(v.needle - v.center) > v.w) {
        mistake();
        return;
      }
      sound("objective");
      if (++a.count === 3) finish();
    }
  }
  function drop() {
    if (!a.active || !a.carrying || a.dropLock > 0) return;
    a.carrying = false;
    const p = a.points[0];
    p.signal.visible = true;
    p.p.copy(P.p);
    p.p.y = 0;
    for (const b of zone.blocks)
      if (
        Math.abs(b.x - p.p.x) < b.w + 0.5 &&
        Math.abs(b.z - p.p.z) < b.d + 0.5
      )
        p.p.y = b.h;
    say("Cargo dropped  /  E to recover");
    sound("alert");
  }
  function alarm() {
    if (!P.stealth) return;
    P.stealth = false;
    a.detected = true;
    S.remaining = Math.max(0.1, S.remaining - 6);
    raid(P.p, 4);
    sound("alert");
    say("Alert  /  Reinforcements  /  −6 seconds");
  }
  function info() {
    let msg = step.task;
    if (step.type === "pattern")
      msg =
        "E at switches in order  " +
        step.code.map((n, i) => (i < a.count ? "✓" : String(n))).join(" → ") +
        "   •   Count the lights.";
    if (step.type === "hold")
      msg =
        step.task +
        "  •  " +
        Math.floor((100 * a.hold) / step.duration) +
        "% charged";
    if (a.boss && !a.boss.locked)
      msg = {
        vesper: "Watch the mirror copy. Strike the foe with the boss bar.",
        kilnlock: "Leap over paired vent blasts and sweeping bars.",
        warden: "Echo strikes follow your path. Dodge sideways.",
      }[a.boss.kind];
    if (step.type === "boss" && a.boss.locked)
      msg =
        a.boss.kind === "warden"
          ? "E at both lit pylons to drop the shield."
          : "Use E at the gold seal.";
    if (
      step.type === "race" ||
      step.type === "collect" ||
      step.type === "valve"
    )
      msg += "  " + a.count + "/" + a.points.length;
    if (step.type === "sneak" && !a.detected)
      msg += "  Exposure " + Math.round(a.exposure * 100) + "%";
    if (a.target)
      msg +=
        "  •  " + Math.ceil((100 * a.target.hp) / a.target.max) + "% integrity";
    return [S.progress + 1 + "/" + a.spec.steps.length, msg];
  }
  function rematch(dt) {
    // Hold the extra pattern during shield puzzles and exposed-core windows.
    const b = a.boss;
    if (b.locked || b.exposed > 0) {
      a.blast = Math.max(2.6, a.blast);
      return;
    }
    if ((a.blast -= dt) > 0) return;
    a.blast = 9.5 - b.stage * 0.85 - D() * 0.51;
    if (b.kind === "vesper") {
      // The reflection arrives at the player's mirror position across the roof.
      if (!enemies.some((e) => e.kind === "copy")) {
        const x = clamp(-P.p.x, -17, 17);
        const z = Math.abs(P.p.z) < 4 ? (P.p.z > 0 ? -12 : 12) : -P.p.z;
        const mirror = spawn(Math.abs(x) < 11 ? 0 : x, z, 0, "copy");
        pulse(mirror.p, 0xcf7cff, 3);
      }
      telegraph(P.p, 3.6, 1.7, false);
    } else if (b.kind === "kilnlock") {
      // A pair of staggered furnace vents leave a lane for retreat.
      const pos = P.p.clone();
      telegraph(pos, 4.9, 1.7, true);
      pos.z += pos.z < 0 ? 6 : -6;
      telegraph(pos, 4.9, 2.45, true);
    } else {
      // Echo strikes trace the direction of travel. Sidestep the line.
      const dir = P.v.clone();
      dir.y = 0;
      if (dir.length() < 1) dir.set(sin(P.yaw), 0, -cos(P.yaw));
      dir.normalize();
      for (let i = 0; i <= b.stage + 1; i++)
        telegraph(
          P.p.clone().addScaledVector(dir, 4 * i),
          3.05,
          1.72 + 0.35 * i,
          false,
        );
    }
  }
  function tick(dt) {
    a.time += dt;
    zone.timer += dt;
    animateZone(zone.timer);
    a.lock -= dt;
    a.dropLock -= dt;
    if (zone.phase === 8) sweeps(dt);
    if (S.mode !== "play") return;
    if (zone.phase === 12) {
      a.pulseIn -= dt;
      if (a.pulseIn < 1.75 && !a.warning) {
        a.warning = true;
        say("Floor surge  /  Jump or climb!", 1.6);
        sound("warning");
      }
      a.floor.visible = a.pulseIn < 1.75 && sin(17 * a.pulseIn) > 0;
      if (a.pulseIn < 0) {
        if (P.p.y < 1.04 && P.ice <= 0) hurt(17);
        a.pulseIn = 6.8 - 0.5 * D();
        a.warning = false;
        a.floor.visible = false;
      }
    }
    if (S.mode !== "play") return;
    for (const n of a.points) n.top.rotation.y = a.time * 2;
    if (a.carrying) {
      a.points[0].p.copy(P.p);
      a.points[0].p.y += 1.97;
    }
    if (step.type === "sneak") {
      for (const [j, beam] of a.beams.entries()) {
        beam.position.x = sin(a.time * 1.2 + j * 1.6) * 13;
        if (P.stealth && P.veil <= 0 && near(beam.position, 4.4))
          a.exposure += dt * (keys.has("KeyV") ? 0.8 : 2.35);
      }
      if (a.exposure >= 1) alarm();
      a.exposure = Math.max(0, a.exposure - dt * 0.34);
    }
    if (a.boss) rematch(dt);
    else if ((a.blast -= dt) <= 0 && !P.stealth) {
      a.blast = 8 - D() * 0.72;
      telegraph(
        P.p,
        step.type === "race" ? 2.5 : 3.45,
        1.56,
        D() < 2 || Math.random() < 0.38,
      );
    }
    if (
      !["guard", "boss", "race"].includes(step.type) &&
      !P.stealth &&
      (a.raidIn -= dt) <= 0
    ) {
      a.raidIn = 10.2 - D() * 0.93;
      raid(a.target?.p || P.p);
    }
    const focus = goal();
    if (!focus) return;
    if (step.type === "escort" || step.type === "hold") {
      a.target.inv -= dt;
      const go = near(focus.p, 5.6);
      focus.signal.material = go ? green : gold;
      if (step.type === "escort") {
        const dir = a.end.clone().sub(focus.p);
        actor.g.rotation.y = Math.atan2(dir.x, dir.z);
        pose(actor, a.time, go ? 0.64 : 0);
        if (go) focus.p.addScaledVector(dir.normalize(), dt * 3.32);
        if (focus.p.distanceTo(a.end) < 0.25) finish();
      } else if (go && (a.hold += dt) >= step.duration) finish();
      return;
    }
    if (step.type === "collect" || step.type === "race") {
      if (!near(focus.p, step.type === "race" ? 2.25 : 1.82)) return;
      focus.done = true;
      focus.g.visible = false;
      sound("reward");
      pulse(focus.p, 0xffdf42, 2);
      if (++a.count === a.points.length) {
        finish();
        return;
      }
      if (step.type === "race") a.points[a.count].g.visible = true;
    } else if (step.type === "valve" || step.type === "sneak") {
      if (keys.has("KeyE") && near(focus.p)) {
        a.focus = focus;
        a.hold += dt / (1.3 + 0.1 * D());
        if (a.hold >= 1) {
          a.focus = null;
          a.hold = 0;
          focus.done = true;
          focus.signal.material = green;
          focus.top.visible = false;
          sound("objective");
          if (++a.count === a.points.length) finish();
        }
      } else {
        a.hold = 0;
        a.focus = null;
      }
    }
  }
  return Object.assign(a, {
    begin,
    stop,
    goal,
    prompt,
    info,
    tick,
    action,
    drop,
    alarm,
    dial,
  });
}
