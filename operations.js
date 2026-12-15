import { CIVILIAN } from "./cast.js";
import {
  T,
  V,
  PI,
  TAU,
  cos,
  sin,
  group,
  scene,
  cyl,
  box,
  mesh,
  ring,
  flat,
  geo,
  clamp,
} from "./kit.js";
import { zone, animateZone } from "./zones.js";
import { pose, figure, names, accents } from "./figures.js";
import { settings, grade } from "./balance.js";
import { sound } from "./audio.js";

export const stages = [
  [
    5,
    "Silent entry",
    "Reach the far console unseen for a bonus. Hold V to sneak. E links the terminal.",
    0,
    28,
    72,
  ],
  [
    5,
    "Open the cells",
    "Clear the guards and press E at all three pods before lockdown.",
    0,
    21,
    105,
  ],
  [
    5,
    "Safe passage",
    "Stay within the escort ring. Protect the evacuees on their way south.",
    0,
    -26,
    84,
  ],
  [
    7,
    "Whiteout",
    "Escort the rover to the outpost. Keep its hull intact and destroy attackers.",
    0,
    40,
    92,
  ],
  [
    7,
    "Cold countdown",
    "Hold E at each pulse bomb until its glyph goes green. The whole circuit shares a timer.",
    0,
    35,
    72,
  ],
  [
    8,
    "Circuit breaker",
    "Activate the relay with E. Route the current through three marked crystals and reach the high lock.",
    0,
    18,
    110,
  ],
  [
    8,
    "Hold the line",
    "Defend the central beacon until the surge ends. Stay close to keep the barrier powered.",
    0,
    5,
    36,
  ],
  [
    9,
    "Event horizon",
    "Fight the Warden. Shut down its gold links with E and outrun its orbital strikes.",
    0,
    14,
    180,
  ],
];
export const arcs = ["Ghost Pier", "Cold Front", "Last Light"];
export const arcIndex = (n) => (n < 3 ? 0 : n < 5 ? 1 : 2);
const green = flat(0x4dffaf),
  gold = flat(0xffda39),
  pink = flat(0xff4681),
  cyan = flat(0x60eaff);
const passive = new T.MeshBasicMaterial({
  color: 0xff4c58,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  side: T.DoubleSide,
});
export function makeOps(w) {
  const {
    P,
    state: S,
    enemies,
    keys,
    spawn,
    clear,
    fail,
    next,
    damage,
    ray,
    burst,
    pulse,
    say,
    nearest,
    missionAction,
    missionGoal,
    missionPrompt,
    telegraph,
    drawPods,
    prepareMission,
    sweeps,
  } = w;
  const o = { active: false };
  const D = () => settings.difficulty;
  const near = (p, r = 3) => P.p.distanceTo(p) < r;
  function stop() {
    if (o.wall && zone) {
      const i = zone.blocks.indexOf(o.wall);
      if (i >= 0) zone.blocks.splice(i, 1);
    }
    if (o.root) {
      scene.remove(o.root);
      o.root = null;
    }
    if (zone)
      for (const a of zone.nodes) {
        a.g.visible = true;
      }
    o.active = false;
    o.protectedUnit = null;
  }
  function marker(x, z, c = gold, h = 0) {
    let g = group(o.root, x, h, z);
    cyl(g, 0x152344, 1, 0.25, 0, 0.14, 0);
    cyl(g, 0x25488e, 0.48, 1.18, 0, 0.78, 0);
    let signal = ring(g, c, 1.84, 0.077, 0, 0.12, 0);
    let gem = mesh(
      g,
      geo("opGem", () => new T.OctahedronGeometry(0.55)),
      c,
      0,
      1.94,
      0,
    );
    let a = { g, p: g.position, gem, signal, done: false };
    o.markers.push(a);
    return a;
  }
  function protect(p, hp, label) {
    let target = {
      p,
      hp,
      max: hp,
      label,
      objective: true,
      inv: 0,
      hit(n) {
        if (target.inv > 0 || S.mode !== "play") return;
        let defended = P.hp > 0 && P.guard > 0 && P.p.distanceTo(p) < 6;
        target.hp = Math.max(
          0,
          target.hp - Math.ceil(n * (defended ? 0.22 : 1)),
        );
        target.inv = 0.52;
        burst(p, 0xff6340, 3);
        if (!target.hp)
          fail(
            label + " lost. Defend the marked area and keep attackers away.",
          );
      },
    };
    o.protectedUnit = target;
  }
  function begin() {
    const n = S.stage,
      config = stages[n];
    Object.assign(o, {
      active: true,
      n,
      root: group(scene),
      markers: [],
      seconds: config[5] * (n === 6 ? 0.73 + 0.19 * D() : 1.16 - D() * 0.12),
      time: 0,
      delay: 2.4,
      count: 0,
      alarm: false,
      warning: 0,
      hold: 0,
      linked: false,
      support: false,
      points: 0,
      protectedUnit: null,
      objective: null,
      bonus: null,
    });
    P.p.set(config[3], 0, config[4]);
    zone.timer = 0;
    zone.sweepClock = 0;
    o.wall = null;
    o.bypass = 0;
    o.nextPulse = 5.5;
    if (n <= 2)
      for (let a of zone.nodes) {
        a.cage.visible = n !== 2;
        a.g.visible = n !== 2;
        a.signal.material = gold;
      }
    if (n === 0) {
      P.stealth = true;
      o.terminal = marker(0, -27);
      for (let j = 0; j < 3 + D(); j++) {
        let e = spawn(
          (j % 2 ? 1 : -1) * 4,
          19 - (40 * j) / (2 + D()),
          0,
          "scout",
        );
        e.scan = j * 1.8 + Math.random();
        e.arc = mesh(
          e.g,
          geo(
            "sensor",
            () => new T.CircleGeometry(10, 32, PI / 2 - 0.66, 1.32),
          ),
          passive,
          0,
          0.12,
          0,
        );
        e.arc.rotation.x = PI / 2;
        e.arc.castShadow = false;
      }
    }
    if (n === 1) {
      prepareMission();
      if (D() > 1) spawn(0, -12, 0, "medic");
    }
    if (n === 2) {
      o.cart = group(o.root, 0, 0, -22);
      P.yaw = PI;
      o.people = [0, 1, 2].map((i) => {
        let f = figure(CIVILIAN, i);
        o.cart.add(f.g);
        f.g.position.x = (i - 1) * 1.5;
        f.g.scale.setScalar(0.88);
        f.g.rotation.y = 0;
        return f;
      });
      o.ring = ring(o.cart, green, 7, 0.076, 0, 0.11, 0);
      protect(o.cart.position, 155, "Civilians");
      marker(0, 28, cyan);
    }
    if (n === 3 || n === 4) {
      zone.rover.g.visible = n === 3;
      if (n === 3) {
        zone.rover.p.z = 36;
        protect(zone.rover.p, 180, "Rover");
        marker(0, -39, cyan);
      } else {
        const total = D() >= 3 ? 4 : 3,
          side = Math.random() < 0.5 ? -1 : 1;
        for (let i = 0; i < total; i++) {
          let a = marker(
            (i % 2 ? -side : side) * 9,
            22 - (i * 54) / (total - 1),
            pink,
          );
          for (let j = 0; j < 3; j++)
            ring(a.g, pink, 0.62, 0.045, 0, 0.56 + j * 0.27, 0);
          spawn(a.p.x - 2 * side, a.p.z - 3, 0, i % 2 ? "brute" : "drone");
        }
      }
    }
    if (n === 5) {
      o.sequence = [1, 2, 0];
      if (Math.random() < 0.5) o.sequence = [2, 1, 0];
      for (let a of zone.nodes) a.signal.material = a.color;
      for (let i of [-1, 1]) spawn(8 * i, -5, 0, "turret").plated = true;
      o.bulkhead = group(o.root, 0, 0, -6);
      o.wall = { x: 0, z: -6, h: 4.25, w: 5.4, d: 0.46 };
      zone.blocks.push(o.wall);
      for (let i = -4; i <= 4; i++) {
        box(o.bulkhead, 0x34435f, 1.18, 4.24, 0.88, i * 1.2, 2.12, 0);
        box(
          o.bulkhead,
          i % 2 === 0 ? gold : pink,
          0.86,
          0.29,
          0.94,
          i * 1.2,
          1.52,
          0,
        ).rotation.z = 0.55;
        cyl(o.bulkhead, 0x5d7692, 0.26, 0.17, i * 1.2, 4.32, 0);
      }
      o.relay = marker(0, 7, cyan);
      o.tower = marker(0, -9, gold, 3.15);
      cyl(o.root, 0x272c57, 0.58, 3.15, 0, 1.58, -9);
    }
    if (n === 6) {
      const a = marker(0, 0, cyan);
      o.ring = ring(a.g, green, 7, 0.068, 0, 0.108, 0);
      protect(a.p, 180, "Beacon");
    }
    if (n === 7) {
      prepareMission();
      const b = enemies.find((e) => e.boss);
      b.title = "Rift Warden Ω";
      b.magic = 1.4;
      o.delay = 4;
    }
    if ([0, 1, 3, 4, 5, 6].includes(n)) {
      let x = (zone.w - 2) * (Math.random() < 0.5 ? 1 : -1);
      let g = group(o.root, x, 1, n === 5 || n === 6 ? -18 : zone.d - 7);
      mesh(
        g,
        geo("starChip", () => new T.OctahedronGeometry(0.49)),
        flat(0xa578ff),
      );
      ring(g, cyan, 0.58, 0.042, 0, 0, 0);
      o.bonus = g;
    }
  }
  function wave(p) {
    const max = 4 + Math.floor(D() * 0.75);
    if (enemies.filter((e) => !e.hacked).length >= max) return;
    let a = Math.random() * TAU;
    const count = Math.min(
      max - enemies.filter((e) => !e.hacked).length,
      2 + Math.floor(D() * 0.5) + (Math.random() < 0.19 ? 1 : 0),
    );
    for (let i = 0; i < count; i++) {
      let v = a + (TAU * i) / count;
      let x = clamp(p.x + cos(v) * 13, -zone.w + 1, zone.w - 1),
        z = clamp(p.z + sin(v) * 12, -zone.d + 1, zone.d - 1);
      if (
        zone.blocks.some(
          (b) =>
            Math.abs(x - b.x) < b.w + 0.75 && Math.abs(z - b.z) < b.d + 0.75,
        )
      )
        x = 0;
      let kind =
        i === 0
          ? "raider"
          : i === 1 && D() > 1
            ? "brute"
            : Math.random() < 0.46
              ? "drone"
              : "brawler";
      if (i === count - 1 && D() >= 2 && o.count % 2 === 1) kind = "medic";
      let e = spawn(x, z, 0, kind);
      e.raid = !!o.protectedUnit && i % 2 === 0;
      pulse(e.p, 0xff3497, 2.6);
    }
    o.count++;
    sound("alert");
    say("Reinforcements  /  Wave " + o.count, 1.3);
  }
  function alert() {
    if (!P.stealth) return;
    P.stealth = false;
    o.alarm = true;
    for (let e of enemies) if (e.arc) e.arc.visible = false;
    wave(P.p);
    sound("alert");
    say("Alarm!  /  Fight through to the console", 2.15);
  }
  function scout(e, dt) {
    if (!P.stealth || e.kind !== "scout") return false;
    e.g.rotation.y = Math.sin(o.time * 0.9 + e.scan) * 1.6 + e.scan;
    e.p.x = e.origin.x + sin(o.time * 1.595 + e.scan) * 3.4;
    let d = P.p.clone().sub(e.p),
      a = Math.atan2(d.x, d.z);
    if (
      P.veil <= 0 &&
      d.length() < 9.1 &&
      (cos(a - e.g.rotation.y) > 0.79 || d.length() < 1.72) &&
      clear(e.p, P.p)
    ) {
      o.warning += dt * (keys.has("KeyV") ? 0.48 : 1.44) * (1 + D() * 0.21);
    }
    pose(e.f, o.time, 0.43);
    return true;
  }
  function goal() {
    switch (o.n) {
      case 0:
        return o.terminal;
      case 1:
      case 7:
        return missionGoal();
      case 2:
      case 3:
        return o.protectedUnit;
      case 4:
        return nearest(o.markers.filter((a) => !a.done));
      case 5:
        return !o.linked
          ? o.relay
          : o.points === 3
            ? o.tower
            : zone.nodes[o.sequence[o.points]];
      case 6:
        return near(o.protectedUnit.p, 7)
          ? nearest(enemies) || o.protectedUnit
          : o.protectedUnit;
    }
  }
  function prompt() {
    if (o.n === 1 || o.n === 7) return missionPrompt();
    let a = goal();
    if (!a || !near(a.p, 2.92)) return "";
    if (o.n === 0) return "Override terminal";
    if (o.n === 4) return "Hold to disarm  " + Math.round(o.hold * 100) + "%";
    if (o.n === 5)
      return !o.linked
        ? "Charge relay"
        : o.points === 3
          ? "Power aerial lock"
          : "Link " + a.label;
    return "";
  }
  function action() {
    if (o.n === 1 || o.n === 7) {
      missionAction();
      return;
    }
    if (!prompt()) return;
    if (o.n === 0) {
      if (P.stealth) {
        S.score += 750;
        S.bonuses++;
      }
      next();
      return;
    }
    if (o.n === 5) {
      if (!o.linked) {
        o.linked = true;
        o.relay.signal.material = green;
        pulse(o.relay.p, 0x42fcff, 4);
        sound("objective");
        say("Relay charged  /  Follow the gold marker");
      } else {
        const g = goal();
        if (o.points === 3 && P.p.y < 1.8) {
          say("Double jump or fly to the aerial lock");
          return;
        }
        ray(
          o.relay.p.clone().add(V(0, 1.62, 0)),
          g.p.clone().add(V(0, 1.6, 0)),
          accents[P.k],
          0.19,
          0.84,
        );
        if (o.points === 3) {
          next();
          return;
        }
        const match = [
          [3, 5],
          [1, 4, 0, 8],
          [2, 6, 7, 9],
        ][o.points];
        let tech = match.includes(P.k);
        if (!tech && !o.bypass) {
          o.bypass = 1.55;
          say("Manual link  /  Stay by the crystal");
          return;
        }
        if (o.bypass) return;
        finishLink(g, true);
      }
    }
  }
  function finishLink(a, specialist) {
    if (specialist) S.score += 120;
    if (o.points === 0)
      for (let e of enemies)
        if (e.kind === "turret") {
          e.plated = false;
          if (specialist) {
            e.hacked = true;
            e.attack = 0.1;
            pulse(e.p, 0x22ffc9, 2);
            e.f.head.rotation.y = PI;
          } else e.stun = 6;
        }
    if (o.points === 1) {
      o.bulkhead.visible = false;
      zone.blocks.splice(zone.blocks.indexOf(o.wall), 1);
      o.wall = null;
      for (let i of [-4, 0, 4]) burst(V(i, 1, -6), 0x56dcff, 12);
      for (let e of enemies) if (!e.boss) e.stun = specialist ? 4.5 : 1.4;
    }
    if (o.points === 2) {
      P.ice = specialist ? 12 : 4;
      ray(a.p.clone().add(V(0, 1.5, 0)), o.tower.p, 0x44ddff, 0.31, 1.2);
    }
    a.signal.material = green;
    o.points++;
    sound("objective");
    sound("save");
    pulse(a.p, 0x38ffba, 4);
    say(specialist ? "Specialist link  +120" : "Manual link complete");
  }
  function tick(dt) {
    o.time += dt;
    o.seconds -= dt;
    zone.timer += dt;
    animateZone(zone.timer);
    if (o.bonus) {
      o.bonus.rotation.y = o.time * 3;
      o.bonus.position.y = 1 + 0.32 * sin(o.time * 3);
      if (near(o.bonus.position, 1.72)) {
        o.bonus.visible = false;
        o.bonus = null;
        S.score += 450;
        S.bonuses++;
        sound("reward");
        say("Secret shard  +450");
        sound("stud");
      }
    }
    for (let a of o.markers) a.gem.rotation.y = o.time * 2.9;
    if (o.protectedUnit) o.protectedUnit.inv -= dt;
    if (o.seconds <= 0) {
      if (o.n === 6) next();
      else fail("Time expired. Retry this stage from its checkpoint.");
      return;
    }
    if (o.n === 0) {
      if (
        keys.has("KeyJ") ||
        keys.has("KeyK") ||
        P.hit > 0 ||
        P.cast > 0 ||
        o.warning >= 1
      )
        alert();
      o.warning = Math.max(0, o.warning - dt * 0.17);
    }
    if (o.n === 1) {
      drawPods();
      if (o.time > 15 && !o.support) {
        o.support = true;
        spawn(0, -11, 0, "raider");
        say("Patrol inbound");
        sound("alert");
      }
    }
    if (o.n === 2 || o.n === 3) {
      let p = o.protectedUnit.p,
        go = near(p, o.n === 2 ? 7 : 6.5);
      if (o.n === 2) {
        for (let f of o.people) pose(f, o.time, go ? 0.63 : 0);
        if (go) p.z += dt * 3.27;
        o.ring.material = go ? green : gold;
        if (p.z >= 27) {
          next();
          return;
        }
      } else {
        zone.rover.signal.material = go ? green : gold;
        if (go) p.z -= dt * 4.34;
        if (p.z <= -39) {
          next();
          return;
        }
      }
    }
    if (o.n === 4) {
      let a = goal();
      if (keys.has("KeyE") && near(a.p, 2.92) && P.hp > 0) {
        o.hold += dt / (P.k === 3 || P.k === 5 ? 0.78 : 2 + D() * 0.29);
        if (o.hold >= 1) {
          a.done = true;
          a.gem.material = a.signal.material = green;
          o.points++;
          sound("objective");
          o.hold = 0;
          sound("save");
          S.score += 150;
          if (o.points === o.markers.length) {
            next();
            return;
          }
          say("Pulse bomb disabled");
        }
      } else o.hold = 0;
    }
    if (o.n === 5 || o.n === 6) {
      sweeps(dt);
      if (o.n === 5 && o.bypass) {
        if (!near(goal().p, 3.16)) {
          o.bypass = 0;
          say("Link interrupted");
        } else if ((o.bypass -= dt) <= 0) {
          o.bypass = 0;
          finishLink(goal(), false);
        }
      }
      if (o.n === 6 && !near(o.protectedUnit.p, 7)) o.protectedUnit.hit(4);
    }
    if (o.n === 6 && (o.nextPulse -= dt) <= 0) {
      o.nextPulse = 7.4 - D() * 0.63;
      if (Math.random() < 0.55) telegraph(P.p, 3.9, 1.75, false);
      else telegraph(o.protectedUnit.p, 7, 1.48, true);
      say("Power surge  /  Watch the rings");
    }
    if ((o.delay -= dt) <= 0) {
      o.delay =
        10.9 -
        D() * 0.9 -
        grade(S) * 0.63 +
        Math.random() * 1.81 +
        (P.hp < 35 ? 1.8 : 0);
      if (o.n === 7) {
        telegraph(P.p, 3.8, 1.62, false);
        o.delay = 6.5 - D() * 0.62;
        if (D() >= 2 && enemies.length < 2 && Math.random() < 0.4)
          spawn(P.p.x > 0 ? -10 : 10, 5, 0, "raider");
      } else if (o.n >= 2 || o.alarm) wave(o.protectedUnit?.p || P.p);
    }
  }
  function info() {
    let p = o.protectedUnit,
      desc = stages[o.n][2];
    let time = Math.ceil(o.seconds);
    let status =
      Math.floor(time / 60) + ":" + String(time % 60).padStart(2, "0");
    if (p)
      status += "  •  " + p.label + " " + Math.ceil((p.hp / p.max) * 100) + "%";
    if (o.n === 0 && o.alarm)
      desc = "Alert! Reach the far console and press E.";
    if (o.n === 0)
      status +=
        "  •  " +
        (o.alarm
          ? "Alert"
          : P.veil > 0
            ? "Hidden " + P.veil.toFixed(1) + "s"
            : "Exposure " + Math.round(o.warning * 100) + "%");
    if (o.n === 1)
      status +=
        "  •  " + zone.nodes.filter((a) => !a.cage.visible).length + "/3";
    if (o.n === 4) status += "  •  " + o.points + "/" + o.markers.length;
    if (o.n === 5) {
      status += "  •  " + o.points + "/4";
      desc = o.bypass
        ? "Stay beside the crystal  /  " + o.bypass.toFixed(1) + "s"
        : !o.linked
          ? "Press E at the central relay to route power."
          : o.points === 3
            ? "Double jump or fly to the raised lock. Press E in the air."
            : "E at " +
              goal().label +
              "  •  " +
              [
                "Hack turrets with 4 or 6",
                "Break the barrier with 1, 2, 5 or 9",
                "Stop the bars with 3, 7, 8 or 0",
              ][o.points];
    }
    return { desc, status };
  }
  return Object.assign(o, {
    begin,
    stop,
    goal,
    prompt,
    action,
    tick,
    info,
    scout,
    alert,
  });
}
