import {
  makeDistrict,
  hard,
  sides,
  specFor,
  FREE,
  sideStart,
} from "./lostminute.js";
export { FREE, sideStart };
import {
  T,
  scene,
  PI,
  TAU,
  cos,
  sin,
  clamp,
  V,
  group,
  mesh,
  box,
  cyl,
  flat,
  metal,
  ring,
  shade,
  geo,
} from "./kit.js";
import { settings, tuning, grade } from "./balance.js";
import { makeOps, stages } from "./operations.js";
import { figure, pose, accents, names, skills, cooldowns } from "./figures.js";
import {
  crates,
  studs,
  cars,
  obstacles,
  buildings,
  stations,
  generators,
  pads,
  traffic,
} from "./city.js";
import {
  zone,
  setZone,
  gates,
  relayOrder,
  animateZone,
  armor,
} from "./zones.js";
export { zone };
import { sound } from "./audio.js";
import { GUIDE, MIRROR, FOUNDRY, WARDEN, GHOST, BOT, combat } from "./cast.js";
export const heroes = names.map((_, i) => figure(i)),
  mentor = figure(GUIDE);
for (let f of [...heroes, mentor]) scene.add(f.g);
mentor.g.position.set(0, 0, 31);
shade(mentor.g, 3.5, 3.5);
const shadow = shade(scene, 2.4, 1.97);
const barrier = mesh(
  scene,
  new T.SphereGeometry(1.46, 18, 12),
  new T.MeshBasicMaterial({
    color: 0x4dbfff,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
  }),
);
barrier.visible = false;
export const hazards = [],
  enemies = [],
  shots = [],
  effects = [],
  drops = [],
  labels = [],
  keys = new Set();
export const P = {
  p: V(),
  v: V(),
  yaw: 0,
  angle: 0,
  pitch: 0.29,
  zoom: 6.6,
  hp: 100,
  k: 0,
  ground: true,
  jumps: 0,
  cd: Array(heroes.length).fill(0),
  atk: 0,
  cast: 0,
  combo: 0,
  guard: 0,
  hurt: 0,
  flight: null,
};
export const state = {
  mode: "menu",
  time: 0,
  phase: 0,
  score: 0,
  rare: 0,
  broken: [],
  taken: [],
  active: [],
  kills: 0,
  prompt: "",
  toast: "",
  toastTime: 0,
  saveOK: true,
};
const rank = () => settings.difficulty;
export function fail(reason) {
  if (state.mode !== "play") return;
  state.mode = "lost";
  state.reason = reason;
  keys.clear();
  sound("lost");
}
export const ops = makeOps({
  P,
  state,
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
});
export const district = makeDistrict({
  P,
  state,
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
});
export const chapters = [
  ["First response", "Defeat the patrol near Tickwright."],
  ["Skyline signal", "Use the cyan lifts and reconnect both roof relays."],
  ["Hall of mirrors", "Find the real Vesper Coil in Mirage Square."],
  ["Blackout", "Smash three pink generators to drop Kilnlock’s shield."],
  ["The last stand", "Defeat Kilnlock at North Pier."],
  [
    "Breakwater rescue",
    "Defeat each pod’s guards, then press E to free the dockworkers.",
  ],
  [
    "Skybridge run",
    "Sprint and double jump through the gold gates. Land inside each ring.",
  ],
  [
    "Frostline convoy",
    "Keep the rover moving by staying inside its green circle. Clear each ambush.",
  ],
  [
    "Solar foundry",
    "Press E at Moon, Sun, Star, then Sun. Jump over the red energy bars.",
  ],
  [
    "The Rift Engine",
    "Beat the Rift Warden. When its shield rises, use E on both lit pylons.",
  ],
  ...hard.map((x) => [x.title, x.steps[0].task]),
  ["City patrol", "Explore the rooftops and collect all 10 blue studs."],
  ...sides.map((x) => [x.title, x.steps[0].task]),
];
export const number = (n) => String(n).padStart(2, "0");
const home = [
  [0, 0, 52],
  [0, 0, 31],
  [-16, 0, -3],
  [0, 0, 0],
  [48, 0, -33],
  [0, 0, 27],
  [0, 0, 40],
  [0, 0, 40],
  [0, 0, 18],
  [0, 0, 14],
  [0, 0, 30],
];
export function say(text, seconds = 2) {
  state.toast = text;
  state.toastTime = seconds;
}
export const saveKey = "brickstorm.neon.harbor.v1";
const slotKey = (slot) =>
  slot === "side"
    ? saveKey + ".side"
    : slot === "ops"
      ? saveKey + ".ops"
      : slot === "select"
        ? saveKey + ".select"
        : saveKey;
export function read(slot = "main") {
  try {
    let s = JSON.parse(localStorage.getItem(slotKey(slot)));
    if (
      s &&
      (home[s.phase] || specFor(s.phase) || s.phase === FREE) &&
      Array.isArray(s.taken) &&
      Array.isArray(s.broken) &&
      Array.isArray(s.active)
    )
      return {
        ...s,
        slot,
        phase: s.phase === 10 && !s.edition ? FREE : s.phase,
      };
  } catch {
    state.saveOK = false;
  }
  return null;
}
const memory = new Map();
export function save() {
  const { phase, score, rare, broken, taken, active, kills } = state;
  const snapshot = JSON.stringify({
    edition: 4,
    checkpoint: state.checkpoint,
    sideDone: state.sideDone,
    slot: state.slot,
    switches: state.switches,
    calibrated: !!state.calibrated,
    stage: state.stage,
    bonuses: state.bonuses,
    progress: state.progress,
    phase,
    score,
    rare,
    broken,
    taken,
    active,
    kills,
    k: P.k,
  });
  memory.set(state.slot, snapshot);
  try {
    localStorage.setItem(slotKey(state.slot), snapshot);
  } catch {
    state.saveOK = false;
  }
}
export function saved(slot = state.slot || "main") {
  return memory.has(slot) ? JSON.parse(memory.get(slot)) : read(slot);
}
function remove(arr, o) {
  scene.remove(o.g);
  arr.splice(arr.indexOf(o), 1);
}
const templates = new Map();
function enemyFigure(k) {
  if (!templates.has(k)) templates.set(k, figure(k));
  let src = templates.get(k),
    g = src.g.clone(),
    body = g.children[0];
  let copy = (m) => m && body.children[src.body.children.indexOf(m)];
  return {
    k,
    g,
    body,
    head: copy(src.head),
    arms: src.arms.map(copy),
    legs: src.legs.map(copy),
    cape: copy(src.cape),
    held: src.held.map(
      (h) => copy(h.parent).children[h.parent.children.indexOf(h)],
    ),
  };
}
function spawn(x, z, y = 0, kind = "brawler", zone = -1) {
  if (rank() >= 2 && kind === "brawler" && zone < 0 && !state.ops) {
    const roll = Math.random();
    kind = roll < 0.17 ? "brute" : roll < 0.48 ? "raider" : kind;
  }
  let warden = kind === "warden",
    boss = warden || kind === "vesper" || kind === "kilnlock",
    clone = kind === "copy",
    k = warden
      ? WARDEN
      : kind === "kilnlock"
        ? FOUNDRY
        : kind === "vesper" || clone
          ? MIRROR
          : kind === "brute"
            ? GHOST
            : BOT;
  let f = enemyFigure(k);
  scene.add(f.g);
  let size = warden ? 1.84 : boss ? 1.33 : clone ? 1.06 : 0.91;
  if (kind === "brute") size = 1.23;
  if (kind === "turret") size = 0.78;
  f.g.scale.setScalar(size);
  f.g.position.set(x, y, z);
  let hp = warden
    ? 1080
    : kind === "kilnlock"
      ? 780
      : kind === "vesper"
        ? 520
        : clone
          ? 40
          : kind === "drone"
            ? 51
            : 64;
  const role = {
    brute: [124, 0xff8637],
    raider: [56, 0xff4268],
    medic: [61, 0x38ff9e],
    scout: [48, 0xffba22],
    turret: [90, 0xffef66],
  }[kind];
  if (role) {
    hp = role[0];
    let col = flat(role[1]);
    for (let s of [-1, 1])
      box(f.body, col, 0.26, 0.16, 0.46, s * 0.43, 1.42, 0);
    if (kind === "medic") {
      box(f.g, col, 0.47, 0.14, 0.08, 0, 2.69, 0);
      box(f.g, col, 0.14, 0.47, 0.08, 0, 2.69, 0);
    }
    if (kind === "turret") {
      cyl(f.g, 0x393753, 1.03, 0.73, 0, 0.46, 0);
      ring(f.g, col, 1, 0.084, 0, 0.88, 0);
    }
    if (kind === "raider")
      for (let s of [-1, 1])
        box(f.head, col, 0.071, 0.41, 0.23, s * 0.21, 0.35, 0).rotation.z =
          -s * 0.52;
  }
  let e = {
    dodge: 0,
    evade: 0,
    exposed: 0,
    bound: 0,
    flank: enemies.length % 2 ? 1 : -1,
    nova: 3 + Math.random() * 2,
    repair: 1.2,
    f,
    g: f.g,
    p: f.g.position,
    origin: V(x, y, z),
    hp,
    max: hp,
    boss,
    k,
    kind,
    zone,
    attack: 1 + Math.random() * 0.8,
    stun: 0,
    flash: 0,
    wind: 0,
    stage: 0,
    magic: 3.55,
    size,
    age: Math.random() * 5,
  };
  shade(f.g, 2.28, 1.97);
  if (kind === "drone") {
    ring(f.g, flat(0xff4875), 0.45, 0.047, 0, 2.44, 0);
  }
  if (!boss) e.hp = e.max = Math.round(hp * tuning.health);
  else {
    e.ready = 0;
    e.mark = ring(e.g, flat(0xffd743), 0.8, 0.084, 0, 1.08, 0);
    e.mark.visible = false;
    e.intro = false;
  }
  if (warden)
    Object.assign(e, armor(f), {
      title: "Rift Warden",
      locked: false,
      spin: 0,
    });
  enemies.push(e);
  return e;
}
function wave() {
  for (let e of [...enemies]) remove(enemies, e);
  for (let s of stations)
    for (let m of s.lights)
      m.material = flat(state.active.includes(s.id) ? 0x00ff98 : 0xff4c88);
  if (specFor(state.phase)) {
    district.begin(specFor(state.phase));
    return;
  }
  if (state.ops) {
    ops.begin();
    return;
  }
  switch (state.phase) {
    case 0:
      for (let [x, z] of [
        [-3, 31],
        [3, 34],
        [0, 38],
        [-4, 36],
      ])
        spawn(x, z, 0, z === 31 ? "drone" : "brawler");
      break;
    case 1:
      for (let s of stations)
        if (!state.active.includes(s.id)) {
          for (let i of [-1, 1])
            spawn(
              s.p.x + i * 3,
              s.p.z,
              s.p.y,
              i > 0 ? "drone" : "brawler",
              s.id,
            );
        }
      break;
    case 2:
      spawn(-16, -16, 0, "vesper");
      break;
    case 3:
      for (let c of generators)
        if (c.hp > 0) {
          spawn(c.p.x - 2.6, c.p.z + 1);
          spawn(c.p.x + 2, c.p.z - 2, 0, "drone");
        }
      break;
    case 4:
      spawn(48, -48, 0, "kilnlock");
      spawn(44, -49, 0, rank() === 0 ? "brawler" : "brute");
      spawn(52, -49, 0, "drone");
      break;
    case 5:
    case 6:
    case 7:
    case 8:
    case 9:
      prepareMission();
      break;
    case FREE:
      for (let [x, z] of [
        [0, -40],
        [-33, 30],
        [32, 29],
        [-48, 48],
      ])
        spawn(x, z);
  }
}
function clearTemp() {
  for (let arr of [shots, effects, drops, hazards])
    for (let a of arr) scene.remove(a.g);
  hazards.length =
    shots.length =
    effects.length =
    drops.length =
    labels.length =
      0;
}
export function start(data = null) {
  district.stop();
  ops.stop();
  clearChallenge();
  clearTemp();
  keys.clear();
  Object.assign(
    state,
    {
      mode: "play",
      slot: "main",
      checkpoint: null,
      sideDone: false,
      finished: null,
      stage: 0,
      bonuses: 0,
      reason: "",
      progress: 0,
      calibrated: false,
      time: 0,
      phase: 0,
      rare: 0,
      score: 0,
      broken: [],
      active: [],
      taken: [],
      kills: 0,
      prompt: "",
      toast: "",
    },
    data || {},
  );
  state.ops = state.slot === "ops";
  if (state.ops) state.phase = stages[state.stage][0];
  setZone(specFor(state.phase)?.map ?? state.phase);
  mentor.g.visible = !zone;
  for (let c of crates) {
    c.g.visible = !state.broken.includes(c.id);
    c.hp = c.g.visible
      ? c.kind === 2
        ? 105
        : c.kind === 1
          ? 20
          : c.kind === 3
            ? 53
            : 28
      : 0;
  }
  for (let a of studs) a.g.visible = !state.taken.includes(a.id);
  Object.assign(P, {
    hp: 100,
    yaw: 0,
    angle: PI,
    pitch: 0.285,
    ground: true,
    flight: null,
    jumps: 0,
    atk: 0,
    cast: 0,
    bufferTime: 0,
    hit: 0,
    guard: 0,
    hurt: 0,
    cd: Array(heroes.length).fill(0),
    volley: 0,
    inv: 1.5,
  });
  P.p.set(...(home[state.phase] || home[10]));
  if (zone?.phase === 9) P.pitch = 0.225;
  P.v.set(0, 0, 0);
  if (state.phase === 3) P.yaw = PI / 2;
  Object.assign(P, {
    fly: 0,
    veil: 0,
    ice: 0,
    stealth: false,
    stepTime: 0,
    dash: 0,
    evading: 0,
    dodgeCd: 0,
    powerLock: 0,
    combo: 0,
    rest: 0,
  });
  state.switches = data?.switches ?? 0;
  state.perfect = true;
  state.fanfare = 0;
  if (!heroes[P.k]) P.k = 0;
  switchTo(P.k, true);
  wave();
  prepareChallenge();
  state.initial = enemies.length;
  state.pressure = 0;
  state.reserve = 0;
  state.lastAttack = -1;
  state.repeat = 0;
  save();
  say(
    state.ops
      ? stages[state.stage][1] + "  /  Solo"
      : state.phase === 0
        ? "Move with WASD  •  Hold K to fire  •  Esc for help"
        : "Checkpoint  /  " + chapters[state.phase][0],
    3,
  );
  tick(0.001);
}
function next() {
  if (state.mode !== "play") return;
  state.finished = state.ops
    ? "n" + state.stage
    : state.slot === "side"
      ? "s" + (state.phase - sideStart)
      : "m" + state.phase;
  state.checkpoint = null;
  const noHits = state.perfect;
  if (noHits) {
    state.score += 250;
    sound("reward");
  }
  sound("objective");
  clearChallenge();
  if (state.ops) {
    state.score += 500 + Math.max(0, Math.round(ops.seconds) * 4);
    keys.clear();
    clearTemp();
    state.toastTime = 0;
    state.progress = 0;
    if (state.stage === stages.length - 1) {
      state.mode = "opsWon";
      sound("win");
      try {
        localStorage.setItem(
          saveKey + ".best",
          String(
            Math.max(
              state.score,
              Number(localStorage.getItem(saveKey + ".best")) || 0,
            ),
          ),
        );
      } catch {}
    } else {
      state.stage++;
      state.phase = stages[state.stage][0];
      state.mode = "opsNext";
      save();
      sound("save");
    }
    return;
  }
  if (state.slot === "side") {
    state.mode = "sideWon";
    state.sideDone = true;
    state.score += 750;
    state.progress = 0;
    keys.clear();
    clearTemp();
    save();
    sound("win");
    return;
  }
  state.phase++;
  state.progress = 0;
  if (state.phase >= 5) {
    for (let e of [...enemies]) remove(enemies, e);
    keys.clear();
    clearTemp();
    state.score += state.phase >= 6 ? 500 : 0;
    state.mode = state.phase === FREE ? "victory" : "arrival";
    save();
    sound(state.phase === FREE ? "win" : "save");
    state.toastTime = 0;
    return;
  }
  P.hp = 100;
  P.cd.fill(0);
  P.stealth = false;
  P.powerLock = 0;
  state.pressure = 0;
  state.reserve = 0;
  P.inv = 1.4;
  clearTemp();
  wave();
  prepareChallenge();
  state.mode = "brief";
  keys.clear();
  state.fanfare = 0;
  save();
  sound("save");
  say(
    (noHits
      ? "No hits  +250"
      : state.saveOK
        ? "Checkpoint saved"
        : "Session checkpoint") +
      "   /   " +
      chapters[state.phase][0],
    3,
  );
}
export function switchTo(k, silent = false) {
  if (k === P.k && !silent) return;
  if (!heroes[k]) return;
  heroes.forEach((h, i) => (h.g.visible = i === k));
  P.volley = 0;
  P.fly = 0;
  P.k = k;
  if (!silent) {
    sound("switch");
    sound("shot" + k, null, 0.45);
    burst(P.p, accents[k], 10);
    say(names[k] + "  /  " + skills[k], 1.24);
  }
  heroes[k].g.position.copy(P.p);
}
const dist = (a, b) => a.distanceTo(b);
function nearest(arr, p = P.p) {
  let best,
    d = Infinity;
  for (let a of arr) {
    let l = dist(p, a.p);
    if (l < d) {
      best = a;
      d = l;
    }
  }
  return best;
}
function nearPad() {
  return nearest(pads.filter((a) => dist(P.p, a.p) < 2.16));
}
function available(s) {
  return !state.active.includes(s.id);
}
function defended(s) {
  return enemies.some((e) => e.zone === s.id);
}
export function goal() {
  if (district.active) return district.goal();
  if (state.ops) return state.mode === "play" ? ops.goal() : null;
  if (zone) return missionGoal();
  if (state.anchor) return state.anchor;
  let phase = state.phase;
  if (phase === 0) return nearest(enemies) || { p: mentor.g.position };
  if (phase === 1) {
    let s = nearest(stations.filter(available));
    if (!s) return null;
    return Math.abs(P.p.y - s.p.y) > 3 ||
      Math.abs(P.p.x - s.p.x) > 8.9 ||
      Math.abs(P.p.z - s.p.z) > 8.9
      ? s.pad
      : nearest(enemies.filter((e) => e.zone === s.id)) || s;
  }
  if (phase === 3) return nearest(generators.filter((a) => a.hp > 0));
  return enemies.find((e) => e.boss);
}
export function actionText() {
  if (!P.hp) return "";
  if (nearSecret()) return "Unlock hidden cache";
  if (state.anchor && dist(state.anchor.p, P.p) < 3) return "Break the seal";
  if (district.active) return district.prompt();
  if (state.ops) return ops.prompt();
  if (P.flight) return "";
  if (zone) return missionPrompt();
  if (nearPad()) return "Ride roof lift";
  if (
    state.phase === 0 &&
    !enemies.length &&
    dist(mentor.g.position, P.p) < 3.3
  )
    return "Briefing with Tickwright";
  if (
    state.phase === 1 &&
    stations.some((s) => available(s) && !defended(s) && dist(s.p, P.p) < 3)
  )
    return "Reconnect relay";
  if (state.phase !== 0 && dist(mentor.g.position, P.p) < 3.3 && P.hp < 100)
    return "Restore health";
  return "";
}
export function interact() {
  if (!P.hp) return;
  if (nearSecret()) {
    let a = nearSecret();
    state.switches |= a.bit;
    a.g.visible = false;
    state.score += 650;
    sound("unlock");
    say("Secret cache  +650");
    save();
    return;
  }
  if (state.anchor && dist(state.anchor.p, P.p) < 3) {
    let b = enemies.find((e) => e.boss);
    b.locked = false;
    b.magic = 2.5;
    burst(state.anchor.p, 0xffcd32, 14);
    scene.remove(state.anchor.g);
    state.anchor = null;
    sound("objective");
    say("Seal broken  /  Attack now!");
    return;
  }
  if (district.active) {
    district.action();
    return;
  }
  if (state.ops) {
    ops.action();
    return;
  }
  if (zone) {
    missionAction();
    return;
  }
  let pad = nearPad();
  if (P.flight) return;
  if (pad) {
    P.flight = { from: P.p.clone(), to: V(pad.x, pad.h, pad.z), age: 0 };
    P.yaw = pad.p.z > pad.z ? 0 : PI;
    P.pitch = 0.42;
    P.v.set(0, 0, 0);
    sound("power");
    return;
  }
  if (dist(mentor.g.position, P.p) < 3.3) {
    if (state.phase === 0 && !enemies.length) {
      next();
    } else if (state.phase !== 0) {
      if (P.rest > 0) {
        sound("invalid");
        say("Recovery station recharging");
        return;
      }
      P.hp = 100;
      P.rest = 25;
      sound("reward");
    }
    return;
  }
  if (state.phase === 1) {
    let s = stations.find((s) => available(s) && dist(s.p, P.p) < 3);
    if (!s || defended(s)) return;
    state.active.push(s.id);
    s.lights.forEach((m) => (m.material = flat(0x00ff98)));
    if (state.active.length === 2) next();
    else {
      P.hp = 100;
      say("Relay online  •  Jump down to reach the next lift", 3);
      save();
      sound("save");
    }
  }
}
function pulse(p, c, size = 4) {
  let g = ring(scene, flat(c), 1, 0.034, p.x, p.y + 0.18, p.z);
  g.scale.setScalar(0.1);
  effects.push({ g, life: 0.43, expand: size });
}
function burst(p, c, n = 8) {
  for (let i = 0; i < n; i++) {
    let g = box(
      scene,
      i % 3 ? c : 0xffdd47,
      0.21,
      0.174,
      0.225,
      p.x,
      p.y + 0.84,
      p.z,
    );
    effects.push({
      g,
      life: 0.46 + Math.random() * 0.38,
      v: V(
        (Math.random() - 0.5) * 10,
        Math.random() * 6,
        (Math.random() - 0.5) * 10,
      ),
    });
  }
}
function ray(a, b, c, w = 0.043, life = 0.15) {
  let d = b.clone().sub(a),
    g = box(
      scene,
      flat(c),
      w,
      w,
      d.length(),
      ...a.clone().lerp(b, 0.5).toArray(),
    );
  g.lookAt(b);
  effects.push({ g, life, ray: true });
}
const ch = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function inside(p, b, r = 0) {
  return (
    p.y < b.h - 0.04 &&
    Math.abs(p.x - b.x) < b.w + r &&
    Math.abs(p.z - b.z) < b.d + r
  );
}
export function clear(a, b) {
  let d = b.clone().sub(a),
    n = Math.ceil(d.length() / 0.7),
    v = V();
  for (let i = 1; i < n; i++) {
    v.copy(a).addScaledVector(d, i / n);
    if ((zone?.blocks || buildings).some((b) => inside(v, b))) return false;
  }
  return true;
}
function move(p, x, z, r = 0.39, isPlayer = false) {
  let q = p.clone();
  function blocked() {
    if (zone) {
      if (zone.rover?.g.visible && isPlayer && q.y < 2.18) {
        const near = (v) =>
          Math.abs(v.x) < 1.71 && Math.abs(v.z - zone.rover.p.z) < 1.98;
        if (near(q) && !near(p)) return true;
      }
      return zone.blocks.some((b) => inside(q, b, r) && !inside(p, b, r));
    }
    if (isPlayer) {
      for (let { g, axis } of cars) {
        let near = (a) =>
          q.y < 1.84 &&
          Math.abs(a.x - g.position.x) < (axis === "x" ? 2.18 : 1.29) &&
          Math.abs(a.z - g.position.z) < (axis === "x" ? 1.29 : 2.18);
        if (near(q) && !near(p)) return true;
      }
      if (obstacles.some((b) => inside(q, b, r) && !inside(p, b, r)))
        return true;
    }
    return (
      buildings.some((b) => inside(q, b, r) && !inside(p, b, r)) ||
      crates.some((c) => {
        let near = (a) =>
          a.y < c.p.y + c.h - 0.04 &&
          Math.abs(a.x - c.p.x) < (c.w || 0.656) + r &&
          Math.abs(a.z - c.p.z) < (c.d || 0.656) + r;
        return c.hp > 0 && near(q) && !near(p);
      })
    );
  }
  let w = zone?.w || 63,
    d = zone?.d || 63;
  q.x = clamp(p.x + x, -w, w);
  if (blocked()) q.x = p.x;
  q.z = clamp(p.z + z, -d, d);
  if (blocked()) q.z = p.z;
  p.copy(q);
}
function floor(p) {
  if (zone) {
    if (state.phase === 6) {
      const pad = zone.platforms.find(
        (b) =>
          Math.abs(p.x - b.x) < b.w + 0.12 && Math.abs(p.z - b.z) < b.d + 0.12,
      );
      return pad && p.y >= pad.h - 0.43 ? pad.h : -30;
    }
    return (
      zone.blocks.find((b) => inside({ x: p.x, y: -1, z: p.z }, b, 0.39))?.h ||
      0
    );
  }
  let h = 0;
  for (let b of buildings)
    if (Math.abs(p.x - b.x) < b.w + 0.38 && Math.abs(p.z - b.z) < b.d + 0.38)
      h = b.h;
  for (let a of crates)
    if (
      a.hp > 0 &&
      Math.abs(p.x - a.p.x) < (a.w || 0.656) + 0.39 &&
      Math.abs(p.z - a.p.z) < (a.d || 0.656) + 0.39
    )
      h = Math.max(h, a.h);
  return h;
}
export function queueAttack(input) {
  if (P.flight) return;
  P.buffer = input;
  P.bufferTime = 0.22;
}
export function jump() {
  if (!P.hp || P.flight || P.jumps >= 2) return;
  P.v.y = P.jumps ? 9.65 : 11.2;
  P.ground = false;
  P.jumps++;
  sound(P.jumps === 2 ? "double" : "jump");
  if (P.jumps === 2) pulse(P.p, accents[P.k], 1.37);
}
function reward(p, num, heal = false) {
  for (let i = 0; i < num; i++) {
    let g = cyl(
      scene,
      heal ? 0x18ff75 : 0xffd528,
      0.203,
      0.124,
      ...p.toArray(),
      undefined,
      12,
    );
    drops.push({
      g,
      age: 0,
      heal,
      v: V(Math.random() * 6 - 3, 4 + Math.random() * 3, Math.random() * 6 - 3),
      base: p.y,
    });
  }
}
function damage(e, n, stun = 0.12, kind = "ability") {
  if (e.hp <= 0 || state.mode !== "play") return;
  if (e.locked || e.hacked) return;
  if (e.plated) {
    pulse(e.p, 0xffc135, 1.3);
    return;
  }
  if (e.boss && e.stage === 2 && e.exposed <= 0) {
    sound("block", e.p, 0.55);
    pulse(e.p, 0xffbf35, 1.6);
    return;
  }
  if (e.f && e.block > 0 && kind === "shot" && e.exposed <= 0) {
    sound("block", e.p);
    pulse(e.p, 0x58e8ff, 1.5);
    return;
  }
  if (e.exposed > 0) n = Math.round(n * 1.42);
  if (e.f) {
    if (kind === "power") {
      e.react = 2.2;
      e.block = 0;
      e.wind = 0;
    }
    if (kind === "melee") {
      e.block = 0;
      state.repeat = 0;
    }
    if (
      kind === "shot" &&
      e.kind !== "turret" &&
      e.stun < 0.4 &&
      e.exposed <= 0
    ) {
      e.burst = state.time - (e.last ?? -3) < 0.93 ? (e.burst || 0) + 1 : 1;
      e.last = state.time;
      if (e.burst >= 4) {
        n = Math.max(3, Math.round(n * 0.63));
        e.block = 0.47;
        e.burst = 0;
        e.react = 1.4;
      }
    }
    sound("impact", e.p, 0.69);
  }
  if (e.kind === "brute" && e.stun <= 0 && e.bound <= 0 && n < 24)
    n = Math.max(2, Math.round(n * 0.45));
  if (e.f && P.stealth) district.active ? district.alarm() : ops.alert();
  if (
    e.boss &&
    e.stage < 2 &&
    e.hp - n <= Math.round(((2 - e.stage) * e.max) / 3)
  ) {
    n = e.hp - Math.round(((2 - e.stage) * e.max) / 3);
    shiftBoss(e);
  }
  if (e.kind === 2 && state.phase !== 3) {
    say("Generator locked  /  Defeat Vesper Coil first", 1.5);
    return;
  }
  let was = e.hp;
  e.hp -= n;
  labels.push({
    p: e.p.clone().add(V(0, e.f ? e.size * 2.55 : 1.5, 0)),
    t: 0.67,
    s: Math.min(n, was),
  });
  burst(e.p, e.f ? 0xe73866 : 0xff9338, 4);
  if (e.f) {
    e.stun = Math.max(
      e.stun,
      e.boss
        ? Math.min(stun, 0.044)
        : e.kind === "brute"
          ? Math.min(0.24, stun)
          : stun,
    );
    e.flash = 0.138;
  }
  if (e.hp > 0) return;
  sound(e.f ? "defeat" : "brick", e.p);
  if (e.kind === 3) {
    for (let m of e.g.children)
      if (m.isMesh && !m.material.map) {
        for (let i = -2; i <= 2; i++)
          for (let j = 0; j < 3; j++) {
            let b = box(
              scene,
              j === 2 ? 0xffca12 : 0xeb4e2b,
              0.751,
              0.38,
              0.57,
              e.p.x + i * 0.85,
              e.p.y + 0.31 + j * 0.48,
              e.p.z,
            );
            effects.push({
              g: b,
              life: 0.86 + Math.random() * 0.35,
              v: V(i * 2, 2 + Math.random() * 5, Math.random() * 8 - 4),
            });
          }
      }
  }
  if (e.f) {
    state.kills++;
    state.score += e.boss ? 500 : 50;
    remove(enemies, e);
    burst(e.p, e.boss ? 0x28deab : 0x864ae3, 18);
    reward(e.p, 4);
    const interval = rank() === 0 ? 2 : rank() === 1 ? 3 : rank() + 2;
    if (
      Math.floor((state.kills * tuning.healingRate) / interval) >
      Math.floor(((state.kills - 1) * tuning.healingRate) / interval)
    )
      reward(e.p, 1, true);
    if (e.boss) {
      next();
      return;
    }
    if (state.phase === 0 && !enemies.length)
      say("Patrol cleared  /  Talk to Tickwright");
  } else {
    e.g.visible = false;
    state.broken.push(e.id);
    burst(e.p, 0xfb7433, 11);
    reward(e.p, e.kind === 1 ? 1 : 6, e.kind === 1);
    if (e.kind === 2) {
      state.score += 150;
      if (!generators.some((g) => g.hp > 0)) next();
      else {
        save();
        say("Generator destroyed  /  Checkpoint saved");
      }
    }
  }
}
function hurt(n) {
  if (P.guard > 0 || P.evading > 0) sound("block", null, 0.57);
  if (
    P.guard > 0 ||
    P.inv > 0 ||
    P.flight ||
    P.hp <= 0 ||
    state.mode !== "play"
  )
    return;
  P.hp = Math.max(
    0,
    Math.round(
      (P.hp - n * tuning.damage * [0.68, 1, 1.08, 1.17, 1.28][rank()]) * 100,
    ) / 100,
  );
  state.perfect = false;
  district.drop();
  P.hurt = 0.32;
  P.inv = 0.56;
  sound("hit");
  if (P.hp === 0) fail("Hero down. Retry from your last checkpoint.");
}
function targets(range) {
  const valid = (e) =>
    e.hp > 0 &&
    !e.locked &&
    !e.hacked &&
    !e.plated &&
    dist(e.p, P.p) <= range &&
    clear(P.p.clone().add(V(0, 1, 0)), e.p.clone().add(V(0, 1, 0)));
  const rating = (e) => {
    let a = Math.atan2(e.p.x - P.p.x, e.p.z - P.p.z);
    return dist(e.p, P.p) * (1 + 0.41 * (1 - cos(a - (PI - P.yaw))));
  };
  const sort = (a, b) => rating(a) - rating(b);
  return [
    ...enemies.filter(valid).sort(sort),
    ...(zone ? [] : crates)
      .filter((e) => valid(e) && (e.kind !== 2 || state.phase === 3))
      .sort(sort),
  ];
}
function face(p) {
  P.angle = Math.atan2(p.x - P.p.x, p.z - P.p.z);
}
function strike() {
  P.combo = (P.combo + 1) % 4;
  P.atk = 0.315;
  P.hit = 0.265;
  sound(P.combo === 0 ? "kick" : "strike");
  let list = targets(3.24);
  if (list.length) face(list[0].p);
  const phase = state.phase;
  for (let e of list)
    if (
      phase === state.phase &&
      cos(P.angle - Math.atan2(e.p.x - P.p.x, e.p.z - P.p.z)) > -0.37
    )
      damage(e, combat[P.k].melee + (P.combo === 0 ? 16 : 0), 0.26, "melee");
  let g = mesh(
    scene,
    geo("slash", () => new T.TorusGeometry(1.57, 0.049, 5, 24, 2.65)),
    flat(accents[P.k]),
    P.p.x,
    P.p.y + 1.12,
    P.p.z,
  );
  g.rotation.order = "YXZ";
  g.rotation.y = P.angle + 0.21;
  g.rotation.x = PI / 2 + 0.2;
  effects.push({ g, life: 0.143, ray: true });
}
function fire(a, b, enemy, n, target = null, type = 0) {
  let col = enemy
    ? type === FOUNDRY
      ? 0xff732f
      : type === WARDEN
        ? 0xd675ff
        : 0xff338c
    : accents[type];
  let g = group(scene, ...a.toArray()),
    v = b
      .clone()
      .sub(a)
      .normalize()
      .multiplyScalar(enemy ? 10.8 : 26);
  if (enemy || type === 3 || type === 8) {
    mesh(
      g,
      geo("orb", () => new T.IcosahedronGeometry(1, 1)),
      flat(col),
    ).scale.setScalar(enemy ? 0.236 : 0.177);
    if (!enemy)
      ring(g, flat(type === 8 ? 0xffdc4e : 0x49eaff), 0.221, 0.031, 0, 0, 0);
  } else if (type === 1) {
    for (let i = -1; i <= 1; i++)
      mesh(
        g,
        geo("claw", () => new T.TorusGeometry(0.35, 0.044, 5, 14, 2.5)),
        flat(col),
        0,
        0,
        i * 0.163,
      );
  } else if (type === 5 || type === 4) {
    for (let i = 0; i < 2; i++)
      ring(g, flat(col), 0.19 + i * 0.14, 0.038, 0, i * 0.105, 0);
  } else {
    mesh(
      g,
      geo("shard", () => new T.OctahedronGeometry(1)),
      flat(col),
    ).scale.set(0.15, 0.36, 0.106);
    if (type === 9 || type === 7)
      ring(g, flat(type === 9 ? 0xff9619 : 0x4dfcfe), 0.249, 0.037, 0, 0, 0);
    if (type === 2)
      box(g, flat(0xfff23c), 0.094, 0.53, 0.092, 0.073, 0.05, 0).rotation.z =
        -0.68;
  }
  shots.push({
    g,
    p: g.position,
    v,
    enemy,
    n,
    life: enemy ? 2.57 : 1.28,
    target,
    type,
    col,
  });
}
function shoot(auto = false) {
  let target = targets(22)[0],
    k = P.k;
  if (target) {
    face(target.p);
    state.repeat = state.lastAttack === target ? state.repeat + 1 : 1;
    state.lastAttack = target;
  } else P.angle = PI - P.yaw;
  let a = P.p.clone().add(V(0, 1.3, 0)),
    b = target
      ? target.p.clone().add(V(0, 1, 0))
      : a.clone().add(V(sin(P.angle) * 20, 0, cos(P.angle) * 20));
  fire(a, b, false, auto ? 21 : combat[k].ranged, target, k);
  if (!auto) P.atk = combat[k].interval;
  P.cast = 0.219;
  sound("shot" + k);
}
export function power() {
  let k = P.k;
  if (!P.hp || P.cd[k] > 0 || P.flight || P.powerLock > 0) {
    sound("invalid");
    return;
  }
  P.powerLock = 1.45;
  P.cd[k] = cooldowns[k];
  sound("charge", null, 0.5);
  sound("power" + k);
  say(skills[k], 1);
  if (P.stealth && k !== 7) district.active ? district.alarm() : ops.alert();
  if (k === 8 || k === 9) {
    P.cast = 0.32;
    if (k === 8) emberSpiral();
    else sunLance();
    return;
  }
  if (k >= 4) {
    pulse(P.p, accents[k], 6);
    heroPower(k);
    return;
  }
  let radius = [10, 6, 12, 0][k];
  pulse(P.p, accents[k], radius || 3);
  if (k === 1) {
    barrier.material.color.setHex(accents[k]);
    P.guard = 6;
  }
  if (k === 3) {
    P.volley = 12;
    P.burstTime = 0;
    return;
  }
  let phase = state.phase;
  for (let e of targets(radius)) {
    if (phase !== state.phase) break;
    let b = e.p.clone().add(V(0, 1, 0));
    if (k === 2) {
      let a = b.clone().add(V(0, 23, 0));
      for (let i = 4; i >= 0; i--) {
        let v = i
          ? b
              .clone()
              .add(V(Math.random() * 2 - 1, i * 4, Math.random() * 2 - 1))
          : b;
        ray(a, v, 0x83faff, 0.18, 0.316);
        a = v;
      }
      pulse(e.p, 0xc4fdff, 2.25);
    } else if (k === 0)
      ray(P.p.clone().add(V(0, 1, 0)), b, accents[0], 0.064, 0.294);
    damage(e, [38, 38, 97][k], k === 0 ? 4 : k === 2 ? 2.7 : 1.6, "power");
    if (k === 0 && e.f && e.hp > 0 && !e.boss)
      for (let i = 0; i < 4; i++) {
        let g = ring(
          scene,
          flat(accents[0]),
          0.68,
          0.041,
          e.p.x,
          e.p.y + 0.61 + i * 0.332,
          e.p.z,
        );
        g.rotation.z = sin(i) * 0.33;
        effects.push({ g, life: 4, tether: e });
      }
  }
}
function emberSpiral() {
  pulse(P.p, accents[8], 8);
  const phase = state.phase;
  for (const e of targets(8)) {
    if (state.phase !== phase || state.mode !== "play") break;
    if (!e.f || !enemies.includes(e)) continue;
    const stage = e.stage,
      hp = e.hp;
    burst(e.p, accents[8], 8);
    damage(e, 37, 0.45, "power");
    if (e.hp > 0 && e.hp < hp && stage === e.stage) {
      e.embers = 3;
      e.burnTime = 1;
    }
  }
}
function sunLance() {
  const foes = targets(22).filter((e) => e.f),
    phase = state.phase;
  const start = P.p.clone().add(V(0, 1.15, 0));
  if (foes.length) face(foes[0].p);
  else P.angle = PI - P.yaw;
  const dir = foes.length ? foes[0].p.clone().sub(P.p) : V();
  if (dir.lengthSq() < 0.001) dir.set(sin(P.angle), 0, cos(P.angle));
  dir.normalize();
  let end = start.clone();
  for (let i = 1; i <= 44; i++) {
    const next = start.clone().addScaledVector(dir, i * 0.5);
    if (!clear(start, next)) break;
    end = next;
  }
  ray(start, end, accents[9], 0.26, 0.37);
  ray(start, end, 0xffffef, 0.3, 0.16);
  pulse(P.p, accents[9], 2);
  for (const e of foes) {
    if (phase !== state.phase || state.mode !== "play") break;
    const offset = e.p.clone().sub(P.p),
      along = offset.dot(dir);
    if (
      along < 0 ||
      along > start.distanceTo(end) + 0.5 ||
      offset.addScaledVector(dir, -along).length() > 1.65 ||
      !enemies.includes(e)
    )
      continue;
    burst(e.p, accents[9], 8);
    damage(e, 110, 0.53, "power");
  }
}
function updatePlayer(dt) {
  P.cd = P.cd.map((t) => Math.max(0, t - dt));
  if (!P.hp) {
    heroes[P.k].g.position.copy(P.p);
    return;
  }
  let p = P.p,
    v = P.v;
  for (let s of ["inv", "hurt", "atk", "hit", "cast", "guard"])
    P[s] = Math.max(0, P[s] - dt);
  P.yaw += (+keys.has("ArrowRight") - keys.has("ArrowLeft")) * dt * 2.66;
  P.pitch = clamp(
    P.pitch + (+keys.has("ArrowDown") - keys.has("ArrowUp")) * dt * 1.6,
    -0.06,
    0.98,
  );
  if (P.flight) {
    let f = P.flight,
      a = clamp((f.age += dt), 0, 1);
    p.lerpVectors(f.from, f.to, Math.pow(a, 4));
    p.y =
      f.from.y +
      (f.to.y - f.from.y) * Math.min(1, a * 1.65) +
      sin(a * PI) * 4.5;
    P.ground = false;
    if (a === 1) {
      p.copy(f.to);
      P.ground = true;
      P.jumps = 0;
      P.flight = null;
    }
  } else {
    let x = +keys.has("KeyD") - keys.has("KeyA"),
      z = +keys.has("KeyS") - keys.has("KeyW");
    let speed =
      (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 10.8 : 6.2) /
      Math.max(1, Math.hypot(x, z));
    if (keys.has("KeyV")) speed *= 0.48;
    let a = 1 - Math.exp(-dt * (P.ground ? 18 : 9));
    v.x += ((x * cos(P.yaw) - z * sin(P.yaw)) * speed - v.x) * a;
    v.z += ((z * cos(P.yaw) + x * sin(P.yaw)) * speed - v.z) * a;
    if ((x || z) && P.hit <= 0 && P.cast <= 0) P.angle = Math.atan2(v.x, v.z);
    if (P.dash > 0) {
      move(p, P.evade.x * 17 * dt, P.evade.z * 17 * dt, 0.39, true);
    } else move(p, v.x * dt, v.z * dt, 0.39, true);
    v.y -= 25 * dt;
    if (
      [3, 4, 6].includes(P.k) &&
      P.jumps === 2 &&
      keys.has("Space") &&
      P.fly < 2.8 &&
      v.y <= 2
    ) {
      v.y = 1.65;
      P.fly += dt;
    }
    p.y += v.y * dt;
    let h = floor(p);
    if (p.y <= h && v.y <= 0) {
      if (!P.ground && v.y < -3) sound(v.y < -13 ? "slam" : "landing");
      p.y = h;
      P.ground = true;
      v.y = 0;
      P.jumps = 0;
      P.fly = 0;
    } else if (p.y > h + 0.04) {
      if (P.ground) P.jumps = 1;
      P.ground = false;
    }
    P.bufferTime -= dt;
    if (P.ground && Math.hypot(v.x, v.z) > 1.42 && (P.stepTime -= dt) <= 0) {
      const fast = Math.hypot(v.x, v.z) > 7;
      P.stepTime = fast ? 0.237 : 0.355;
      sound(
        zone?.phase === 7
          ? "ice"
          : zone?.phase === 5
            ? "deck"
            : zone || p.y > 3
              ? "metal"
              : "street",
        null,
        keys.has("KeyV") ? 0.36 : fast ? 1 : 0.78,
      );
    }
    if (P.atk <= 0 && P.dash <= 0) {
      if (P.bufferTime > 0) {
        if (P.buffer === "KeyJ") strike();
        else shoot();
        P.bufferTime = 0;
      } else if (keys.has("KeyJ")) strike();
      else if (keys.has("KeyK")) shoot();
    }
    if (P.volley > 0 && (P.burstTime -= dt) <= 0) {
      if (P.k === 3) shoot(true);
      P.burstTime = 0.102;
      P.volley--;
    }
  }
  let f = heroes[P.k];
  f.g.position.copy(p);
  f.g.rotation.z = P.dash > 0 ? sin((P.dash / 0.23) * PI) * 0.68 : 0;
  f.g.rotation.y +=
    Math.atan2(sin(P.angle - f.g.rotation.y), cos(P.angle - f.g.rotation.y)) *
    (1 - Math.exp(-dt * 23));
  pose(
    f,
    state.time,
    Math.min(1, Math.hypot(v.x, v.z) / 8),
    !P.ground,
    sin((P.hit / 0.265) * PI),
    sin((P.cast / 0.219) * PI),
    P.combo,
  );
  shadow.position.set(p.x, floor(p) + 0.081, p.z);
  barrier.visible = P.guard > 0;
  barrier.position.copy(p).y += 1.18;
}
const danger = new T.MeshBasicMaterial({
  color: 0xff2247,
  transparent: true,
  opacity: 0.27,
  depthWrite: false,
});
function telegraph(p, r, delay, jumpable, boss = null) {
  sound("warning", p, 0.57);
  const g = group(scene, p.x, 0.12 + (district.active ? floor(p) : 0), p.z);
  let fill = cyl(g, danger, r, 0.021, 0, 0, 0, r, 48);
  fill.castShadow = false;
  ring(g, flat(0xff2852), r, 0.061, 0, 0.034, 0);
  let timer = ring(g, flat(0xffdf90), 1, 0.055, 0, 0.043, 0);
  hazards.push({ g, timer, r, delay, time: delay, jumpable, boss });
}
function spells(dt) {
  for (let a of [...hazards]) {
    a.time -= dt;
    a.timer.scale.setScalar(Math.max(0.02, (a.r * a.time) / a.delay));
    if (a.time > 0) continue;
    let p = a.g.position;
    let threatened = ch(p, P.p) <= a.r && P.p.y < (a.jumpable ? 1.05 : 4.4);
    if (threatened) hurt(a.jumpable ? 23 : 17);
    if (a.boss && enemies.includes(a.boss) && !a.boss.locked) {
      const b = a.boss;
      if (!threatened || P.evading > 0 || P.guard > 0) {
        b.exposed = 3.9;
        b.dodge = 0;
        b.attack = 1.35;
        b.wind = 0;
        sound("unlock");
        say("Core exposed  /  Strike now!", 1.6);
      } else say("Dodge the next ring to expose the core");
    }
    if (!a.jumpable) ray(p, p.clone().add(V(0, 19, 0)), 0x56fbc2, 0.52, 0.37);
    pulse(p, a.jumpable ? 0xff5225 : 0x52ffc7, a.r);
    burst(p, 0xff7845, 14);
    sound("blast", p);
    remove(hazards, a);
  }
}
function injure(u, n) {
  if (u === P) hurt(n);
  else if (u?.objective) u.hit(n * tuning.damage);
}
function threat(e) {
  if (e.raid && (district.target || ops.protectedUnit))
    return district.target || ops.protectedUnit;
  if (P.veil > 0 && !e.boss && dist(P.p, e.p) > 3)
    return district.target || ops.protectedUnit;
  return P;
}
function reinforcements(dt) {
  if (
    rank() === 0 ||
    district.active ||
    state.phase < 2 ||
    state.ops ||
    !enemies.length ||
    state.phase === 6 ||
    state.phase === FREE
  )
    return;
  if (!enemies.some((e) => dist(e.p, P.p) < 14)) return;
  state.pressure += dt;
  if (
    state.pressure < state.flankAt + Math.min(3, (100 - P.hp) * 0.05) ||
    state.reserve >= Math.min(3, rank() + Math.floor(grade(state) / 3)) ||
    enemies.length > 5
  )
    return;
  const chief = nearest(enemies);
  if (!chief) return;
  state.reserve++;
  state.pressure = 0;
  let angle = P.yaw + Math.PI * 0.26 * (state.reserve % 2 ? 1 : -1);
  for (let s of [-1, 1]) {
    let v = P.p.clone().add(V(-sin(angle) * 10 + s * 3, 0, cos(angle) * 10));
    v.x = clamp(v.x, -(zone?.w || 62) + 1, (zone?.w || 62) - 1);
    v.z = clamp(v.z, -(zone?.d || 62) + 1, (zone?.d || 62) - 1);
    if (Math.abs(floor(v) - chief.p.y) > 0.5) v.copy(chief.origin);
    let a = spawn(
      v.x,
      v.z,
      chief.p.y,
      s === -1 ? "raider" : rank() >= 3 ? "medic" : "drone",
      chief.zone,
    );
    pulse(a.p, 0xfb396f, 2.4);
    if (rank() <= 2) break;
  }
  sound("alert");
  say("Incoming flank  /  Check your radar", 1.7);
}
function tacticsStep(e, dt) {
  if (e.bound > 0 || e.stun > 0 || e.locked) return false;
  if (e.hacked) {
    e.attack -= dt;
    const other = nearest(
      enemies.filter((v) => v !== e && !v.hacked && v.hp > 0),
      e.p,
    );
    if (other && e.attack <= 0) {
      e.attack = 1.1;
      ray(
        e.p.clone().add(V(0, 1, 0)),
        other.p.clone().add(V(0, 1, 0)),
        0x45ffac,
        0.1,
        0.22,
      );
      damage(other, 25);
    }
    return true;
  }
  if (e.kind === "medic" && (e.repair -= dt) <= 0) {
    let mate = nearest(
      enemies.filter(
        (a) => a !== e && a.hp < a.max && !a.boss && dist(e.p, a.p) < 12,
      ),
      e.p,
    );
    if (mate) {
      e.repair = 3;
      mate.hp = Math.min(mate.max, mate.hp + 25);
      ray(
        e.p.clone().add(V(0, 1, 0)),
        mate.p.clone().add(V(0, 1, 0)),
        0x3eff93,
        0.12,
        0.51,
      );
      pulse(mate.p, 0x56ff99, 1);
      return true;
    }
  }
  if (e.boss && e.stage > 0 && dist(e.p, P.p) < 20 && (e.nova -= dt) <= 0) {
    e.nova = 11.2 - rank() - 0.7 * e.stage;
    telegraph(e.p, 7, 1.26, true);
    say("Surge  /  Jump over the expanding wave", 1.25);
    state.salvo = { b: e, time: 1.26 };
  }

  if (
    rank() >= 1 &&
    e.exposed <= 0 &&
    !e.locked &&
    e.kind !== "brute" &&
    e.kind !== "turret" &&
    state.lastAttack === e &&
    state.repeat >= (rank() === 4 ? 2 : 4) &&
    e.evade <= 0
  ) {
    e.evade = 6 - rank() * 0.79;
    e.dodge = 0.28;
    state.repeat = 0;
    sound("dodge", e.p);
    e.wind = 0;
    e.attack = 0.39;
    pulse(e.p, 0x8bcdff, 1.3);
  }
  return false;
}
function bots(dt) {
  reinforcements(dt);
  state.attackGap = (state.attackGap || 0) - dt;
  for (let e of [...enemies]) {
    if (!enemies.includes(e) || state.mode !== "play") continue;
    if (e.embers > 0 && (e.burnTime -= dt) <= 0) {
      e.embers--;
      e.burnTime += 1;
      burst(e.p, accents[8], 5);
      damage(e, 14, 0, "burn");
      if (!enemies.includes(e) || state.mode !== "play") continue;
    }
    e.evade -= dt;
    e.dodge -= dt;
    e.exposed -= dt;
    e.bound -= dt;
    if (state.ops && ops.scout(e, dt)) continue;
    enemyMind(e, dt);
    e.age += dt;
    e.flash -= dt;
    e.stun -= dt;
    const { p, g, kind, boss, origin } = e,
      kilnlock = kind === "kilnlock";
    if (tacticsStep(e, dt)) continue;
    const aim = threat(e);
    if (!aim) continue;
    const dest = aim.p;
    let d = dist(dest, p),
      dir = dest.clone().sub(p);
    dir.y = 0;
    dir.normalize();
    let ranged = !["brawler", "raider", "brute", "scout"].includes(kind),
      canSee =
        d < (boss ? 24 : e.raid ? 32 : 15 + rank() * 2) &&
        Math.abs(p.y - dest.y) < 6 &&
        clear(p.clone().add(V(0, 1, 0)), dest.clone().add(V(0, 1, 0)));
    let moving = false;
    if (kind === "warden") wardenStep(e, dt);
    if (e.dodge > 0 && e.stun <= 0 && !e.locked) {
      move(p, -dir.z * dt * 10 * e.flank, dir.x * dt * 10 * e.flank);
      e.f.body.rotation.z = 0.56 * e.flank;
      continue;
    }
    if (
      !canSee &&
      !boss &&
      kind !== "turret" &&
      e.raid &&
      e.stun <= 0 &&
      e.bound <= 0
    ) {
      let before = p.clone(),
        speed = dt * 4.29;
      move(p, dir.x * speed, dir.z * speed);
      if (p.distanceTo(before) < 0.47 * speed)
        move(p, -dir.z * speed * e.flank, dir.x * speed * e.flank);
      pose(e.f, e.age, 0.65);
      continue;
    }
    if (
      e.bound <= 0 &&
      e.stun <= 0 &&
      (canSee || kind === "warden") &&
      !e.locked
    ) {
      g.rotation.y = Math.atan2(dir.x, dir.z);
      e.attack -= dt * (0.85 + rank() * 0.15);
      if (boss && e.stage < 2 && (e.magic -= dt) <= 0) {
        e.magic = 5.19 - e.stage * 0.51 - rank() * 0.29;
        if (kilnlock || kind === "warden") {
          telegraph(p, 9.5, 1.35, true);
          say("Shockwave  /  Jump as the rings close!", 1.27);
        } else {
          telegraph(P.p, 3.38, 1.28, false);
          for (let i = 0; i < e.stage * 2; i++)
            telegraph(
              P.p.clone().add(V(5 * cos(i * 1.57), 0, 5 * sin(i * 1.57))),
              2.6,
              1.43,
              false,
            );
          say("Sorcery  /  Leave the red circles!", 1.25);
        }
      }
      if (
        kind !== "turret" &&
        e.wind <= 0 &&
        (d > (ranged ? 7.5 : 1.71) ||
          (ranged && d < 5.4) ||
          e.retreat > 0 ||
          (boss && e.stage === 0))
      ) {
        let speed =
          (boss
            ? 3.46
            : kind === "raider"
              ? 5.28
              : kind === "brute"
                ? 2.46
                : ranged
                  ? 2.53
                  : 3.13) *
          dt *
          tuning.speed *
          (0.89 + 0.11 * rank()) *
          (boss ? 1 + 0.11 * e.stage : 1);
        if (!boss && d > 3.4 && d < 13) {
          const theta = e.flank * (kind === "raider" ? 1.02 : 0.23 * rank());
          dir.applyAxisAngle(V(0, 1, 0), theta);
        }
        if ((d < 5.4 && ranged) || e.retreat > 0) dir.negate();
        else if (boss && d <= 7.5)
          dir.applyAxisAngle(V(0, 1, 0), e.flank * 1.46);
        let before = p.clone();
        move(p, dir.x * speed, dir.z * speed);
        if (ch(p, before) < speed * 0.18) {
          let sign = e.origin.x > P.p.x ? 1 : -1;
          move(p, -dir.z * speed * sign, dir.x * speed * sign);
        }
        if (e.zone >= 0 && !zone) {
          p.x = clamp(p.x, origin.x - 4.6, origin.x + 4.6);
          p.z = clamp(p.z, origin.z - 7, origin.z + 7);
        }
        moving = true;
      }
      if (e.wind > 0) {
        e.wind -= dt;
        if (e.wind <= 0) {
          if (!ranged) {
            if (d < (kind === "brute" ? 3.14 : 2.68))
              injure(aim, kind === "brute" ? 22 : 12);
            sound("strike", p);
            pulse(p, 0xff465e, 2.13);
          } else {
            let a = p.clone().add(V(0, 1.42, 0)),
              b = dest.clone().add(V(0, 1.04, 0));
            if (rank() > 2 && aim === P)
              b.addScaledVector(P.v, Math.min(0.38, d * 0.039));
            sound("enemy", p);
            fire(a, b, true, boss ? 16 : 9, null, e.k);
            if (boss) {
              let axis = V(0, 1, 0);
              for (let j of [-1, 1])
                fire(
                  a,
                  b
                    .clone()
                    .sub(a)
                    .applyAxisAngle(axis, j * 0.34)
                    .add(a),
                  true,
                  13,
                  null,
                  e.k,
                );
              if (d < 4.5) {
                injure(aim, 18);
                pulse(p, 0xff3984, 4.5);
              }
            }
          }
          e.attack = boss ? 1.31 - e.stage * 0.19 : ranged ? 2.13 : 1.05;
        }
      } else if (e.attack <= 0 && d < (ranged ? 19 : 2.12)) {
        if (!boss && state.attackGap > 0) continue;
        state.attackGap = Math.max(
          0.26,
          0.59 - rank() * 0.05 - grade(state) * 0.033,
        );
        e.wind = boss ? 0.74 : kind === "brute" ? 0.73 : 0.54 - rank() * 0.047;
        pulse(p, 0xff2459, boss ? 4.5 : 1.6);
      }
    } else if (!canSee) {
      e.wind = 0;
      e.attack = Math.max(e.attack, 0.46);
    }
    g.scale.setScalar(e.size * (e.flash > 0 ? 1.066 : 1));
    pose(e.f, e.age, moving ? 0.54 : 0, false, e.wind > 0 ? 0.8 : 0, 0, 0);
    e.f.body.rotation.z = e.stun > 0 ? 0.28 : e.flash > 0 ? -0.21 : 0;
  }
}
function projectiles(dt) {
  for (let s of [...shots]) {
    if (state.mode !== "play") break;
    if (!shots.includes(s)) continue;
    s.life -= dt;
    let old = s.p.clone();
    if (s.target && s.target.hp > 0 && !(s.target.dodge > 0))
      s.v.lerp(
        s.target.p
          .clone()
          .add(V(0, 1, 0))
          .sub(s.p)
          .normalize()
          .multiplyScalar(26),
        0.54,
      );
    s.p.addScaledVector(s.v, dt);
    s.g.rotation.y += dt * 11;
    s.g.rotation.x += dt * 8;
    if (
      s.life <= 0 ||
      (zone?.blocks || buildings).some((b) => inside(s.p, b))
    ) {
      remove(shots, s);
      continue;
    }
    if (s.enemy) {
      let victim = [P, district.target || ops.protectedUnit].find(
        (u) =>
          u &&
          ch(s.p, u.p) < (u.objective ? 1.36 : 0.76) &&
          s.p.y > u.p.y - 0.08 &&
          s.p.y < u.p.y + 2.31,
      );
      if (victim) {
        injure(victim, s.n);
        remove(shots, s);
        continue;
      }
    } else {
      let e = [...enemies, ...(zone ? [] : crates)].find(
        (e) =>
          e.hp > 0 &&
          !e.hacked &&
          !e.plated &&
          !(e.dodge > 0) &&
          (e.kind === 3
            ? Math.abs(e.p.x - s.p.x) < 2.27 && Math.abs(e.p.z - s.p.z) < 0.74
            : ch(e.p, s.p) < (e.boss ? 1.1 : 0.91)) &&
          s.p.y >= e.p.y - 0.2 &&
          s.p.y <= e.p.y + (e.h || 2.6),
      );
      if (e) {
        remove(shots, s);
        damage(e, s.n, s.type === 0 ? 0.22 : 0.06, "shot");
        if (state.mode !== "play") return;
        continue;
      }
    }
    ray(old, s.p, s.col, s.enemy ? 0.119 : 0.067, 0.079);
  }
}
function collect(dt) {
  let p = P.p;
  if (!zone)
    for (let a of studs)
      if (a.g.visible) {
        let d = dist(a.p, p);
        if (d > 45) continue;
        a.g.rotation.set(1.16, state.time * 3.1 + a.id, 0.2, "YXZ");
        a.g.position.y = a.p.y + 0.108 * sin(state.time * 3.4 + a.id);
        if (d < 1.66) {
          a.g.visible = false;
          state.taken.push(a.id);
          state.score += a.rare ? 250 : 10;
          if (a.rare) {
            sound("reward");
            state.rare++;
            say(
              state.rare === 10
                ? "All blue studs found!  +1,000"
                : "Hidden blue stud  " + state.rare + " / 10",
            );
            if (state.rare === 10) state.score += 1000;
          }
          if (a.rare || state.phase === FREE) save();
          sound("stud");
        }
      }
  for (let a of [...drops]) {
    a.age += dt;
    let v = a.v,
      x = a.g.position;
    a.g.rotation.x += dt * 6;
    v.y -= dt * 17;
    x.addScaledVector(v, dt);
    if (x.y < a.base + 0.31) {
      x.y = a.base + 0.31;
      v.y = Math.abs(v.y) * 0.46;
      v.x *= 0.73;
      v.z *= 0.73;
    }
    if (a.age > 0.33 && dist(x, p) < 5) {
      x.lerp(p.clone().add(V(0, 1, 0)), 1 - Math.exp(-dt * 9));
      if (dist(x, p) < 1.54) {
        if (a.heal) {
          let before = P.hp;
          P.hp = Math.min(100, P.hp + Math.round(32 * (1.1 - 0.107 * rank())));
          sound("reward");
          say("+" + Math.ceil(P.hp - before) + " health", 1);
        } else state.score += 10;
        sound("stud");
        remove(drops, a);
        continue;
      }
    }
    if (a.age > 21) remove(drops, a);
  }
}
export function tick(dt) {
  state.time += dt;
  state.toastTime -= dt;
  updatePlayer(dt);
  if (state.mode !== "play") return;
  challengeTick(dt);
  if (state.mode !== "play") return;
  bots(dt);
  if (state.mode !== "play") return;
  spells(dt);
  if (state.mode !== "play") return;
  projectiles(dt);
  if (state.mode !== "play") return;
  collect(dt);
  if (district.active) {
    district.tick(dt);
    if (state.mode !== "play") return;
  } else if (state.ops) {
    ops.tick(dt);
    if (state.mode !== "play") return;
  } else if (zone) {
    missionStep(dt);
    if (state.mode !== "play") return;
  } else {
    pose(mentor, state.time);
    traffic(state.time, dt, P.p);
  }
  for (let a of [...effects]) {
    a.life -= dt;
    if (a.life <= 0 || a.tether?.hp <= 0) {
      remove(effects, a);
      continue;
    }
    if (a.v) {
      a.v.y -= dt * 16;
      a.g.position.addScaledVector(a.v, dt);
      a.g.rotation.x += dt * 8;
      a.g.rotation.z += dt * 6;
      a.g.scale.setScalar(Math.min(1, a.life * 3));
    } else if (a.expand) a.g.scale.setScalar(a.expand * (1 - a.life / 0.43));
  }
  for (let l of [...labels]) {
    l.t -= dt;
    l.p.y += dt * 1.66;
    if (l.t <= 0) labels.splice(labels.indexOf(l), 1);
  }
  state.prompt = actionText();
}
export function hidePlay() {
  clearChallenge();
  district.stop();
  ops.stop();
  setZone(0);
  clearTemp();
  for (let e of [...enemies]) remove(enemies, e);
  shadow.visible = barrier.visible = false;
  mentor.g.visible = false;
  for (let f of heroes) f.g.visible = false;
}
export function showPlay() {
  shadow.visible = mentor.g.visible = true;
}
// Extended campaign objectives. Only completed objectives enter a checkpoint.
const route = [36, 20, -2, -24, -39];
const lit = flat(0xffdc37),
  done = flat(0x2bffae),
  waiting = flat(0x4083aa);
const rescued = (a) => !!(state.progress & (1 << a.id));
const lockedPod = (a) => enemies.some((e) => e.zone === a.id);
const dockCount = () => zone.nodes.filter(rescued).length;
const warden = () => enemies.find((e) => e.kind === "warden");
function milestone(msg, bonus = 125) {
  state.score += bonus;
  save();
  sound("save");
  say(msg, 1.65);
}
function drawPods() {
  for (let a of zone.nodes) {
    a.cage.visible = !rescued(a);
    a.signal.material = rescued(a) ? done : lockedPod(a) ? flat(0xff4066) : lit;
  }
}
function drawGates() {
  for (let a of zone.nodes) {
    a.orb.visible = a.id === state.progress;
    a.signal.material =
      a.id < state.progress ? done : a.id === state.progress ? lit : waiting;
  }
}
function resetJump() {
  const [x, d, y] = gates[state.progress];
  P.p.set(zone.platforms[state.progress].x, y, d);
  P.v.set(0, 0, 0);
  P.ground = true;
  P.jumps = 0;
  P.pitch = 0.49;
  let dest = zone.nodes[state.progress].p;
  P.yaw = Math.atan2(dest.x - x, d - dest.z);
  P.angle = PI - P.yaw;
}
function prepareMission() {
  zone.timer = 0;
  zone.sweepClock = 0;
  switch (state.phase) {
    case 5:
      for (let a of zone.nodes) {
        if (rescued(a)) continue;
        for (let i of [-1, 1])
          spawn(
            a.p.x + i * 2.7,
            a.p.z + 1,
            0,
            i < 0 ? "drone" : a.id === 2 && rank() > 0 ? "brute" : "brawler",
            a.id,
          );
        if (a.id) spawn(a.p.x, a.p.z - 3, 0, "brawler", a.id);
      }
      drawPods();
      break;
    case 6:
      animateZone(0);
      resetJump();
      drawGates();
      break;
    case 7:
      zone.ambush = false;
      zone.locks = 0;
      zone.rover.p.z = route[state.progress];
      P.p.set(0, 0, zone.rover.p.z + 4);
      break;
    case 8:
      if (state.progress === 2) elite(0, -4);
      for (let a of zone.nodes) a.signal.material = a.color;
      for (let [x, d] of [
        [-7, 5],
        [7, 6],
        [-6, -12],
        [6, -12],
      ])
        spawn(x, d, 0, x > 0 ? "drone" : "brawler");
      break;
    case 9:
      for (let a of zone.nodes) a.signal.visible = a.light.visible = false;
      spawn(0, -6, 0, "warden");
      break;
  }
}
function missionGoal() {
  if (state.phase === 8 && hasElite()) return hasElite();
  if (state.mode === "arrival" || state.mode === "victory") return null;
  const nodes = zone.nodes;
  switch (state.phase) {
    case 5: {
      let pod = nearest(nodes.filter((a) => !rescued(a)));
      if (!pod) return null;
      if (dist(P.p, pod.p) < 10 && lockedPod(pod))
        return nearest(enemies.filter((e) => e.zone === pod.id));
      return pod;
    }
    case 6:
      return nodes[state.progress];
    case 7:
      return nearest(enemies) || zone.rover;
    case 8:
      return nodes.find((n) => n.label === relayOrder[state.progress]);
    case 9:
      return nearest(nodes.filter((a) => a.light.visible)) || warden();
  }
}
function nearbyNode() {
  return nearest(
    zone.nodes.filter(
      (a) =>
        dist(P.p, a.p) < 3.15 &&
        (state.phase === 5
          ? !rescued(a)
          : state.phase === 9
            ? a.light.visible
            : true),
    ),
  );
}
export function calibration() {
  if (district.active) return district.dial();
  if (
    !zone ||
    state.phase !== 7 ||
    state.ops ||
    state.progress !== 2 ||
    state.calibrated
  )
    return null;
  let n = zone.locks || 0,
    center = [0.27, 0.73, 0.48][n],
    w = 0.17 - 0.022 * n;
  let needle = 0.5 - 0.49 * cos(zone.timer * (2.36 + 0.19 * rank() + n * 0.53));
  return {
    needle,
    center,
    w,
    n,
    hit: Math.abs(needle - center) < w,
    near: ch(P.p, zone.rover.p) < 6.5,
  };
}
function missionPrompt() {
  const dial = calibration();
  if (dial) return dial.near ? "Sync rotor  " + (dial.n + 1) + "/3" : "";
  let a = nearbyNode();
  if (!a) return "";
  if (state.phase === 5 && !lockedPod(a)) return "Open rescue pod";
  if (state.phase === 8)
    return hasElite() ? "Defeat Driftblade" : "Tune " + a.label;
  if (state.phase === 9) return "Cut shield link";
  return "";
}
function missionAction() {
  const dial = calibration();
  if (dial) {
    if (!dial.near) return;
    if (!dial.hit) {
      say("Wait for the green band", 0.74);
      sound("invalid");
      return;
    }
    zone.locks++;
    pulse(zone.rover.p, 0x4fffc3, 4);
    sound("objective");
    if (zone.locks === 3) {
      state.calibrated = true;
      milestone("Drive synced  /  Convoy moving", 240);
    }
    return;
  }
  let a = nearbyNode();
  if (!a) return;
  if (state.phase === 5) {
    if (lockedPod(a)) {
      say("Clear this pod’s guards first");
      return;
    }
    state.progress |= 1 << a.id;
    drawPods();
    P.hp = Math.min(100, P.hp + 25);
    if (dockCount() === 3) {
      next();
      return;
    }
    if (state.ops) {
      state.score += 125;
      say("Dockworker safe  /  " + dockCount() + " of 3");
      sound("save");
    } else milestone("Dockworker safe  /  " + dockCount() + " of 3");
  } else if (state.phase === 8) {
    if (hasElite()) {
      say("Defeat Driftblade");
      sound("invalid");
      return;
    }
    if (a.label !== relayOrder[state.progress]) {
      sound("invalid");
      say("Next signal  /  " + relayOrder[state.progress]);
      sound("hit");
      return;
    }
    state.progress++;
    if (state.progress === relayOrder.length) {
      next();
      return;
    }
    pulse(a.p, 0x2dffbb, 3.8);
    a.signal.material = done;
    P.hp = Math.min(P.hp + 15, 100);
    if (state.progress === 2) elite(0, -4);
    milestone("Signal linked  /  Next  " + relayOrder[state.progress]);
  } else if (state.phase === 9) {
    let boss = warden();
    if (!boss?.locked) return;
    a.light.visible = a.signal.visible = false;
    burst(a.p, 0x54ffff, 12);
    sound("break");
    if (!zone.nodes.some((n) => n.light.visible)) {
      boss.locked = boss.shield.visible = false;
      boss.attack = 1.35;
      boss.magic = 2.75;
      P.hp = Math.min(P.hp + 30, 100);
      say("Shield down  /  Attack the Warden!");
    }
  }
}
function escort(dt) {
  let r = zone.rover;
  let inRange = ch(r.p, P.p) < 6.5;
  r.signal.material = zone.ambush ? flat(0xff4662) : inRange ? done : lit;
  if (calibration()) {
    r.signal.material = lit;
    return;
  }
  if (zone.ambush) {
    if (enemies.length) return;
    zone.ambush = false;
    state.progress++;
    P.hp = 100;
    milestone(
      calibration()
        ? "Drive offline  /  Sync the rotor"
        : "Route clear  /  Convoy moving",
    );
  } else if (inRange) {
    let to = route[state.progress + 1];
    r.p.z = Math.max(to, r.p.z - 4.7 * dt);
    if (r.p.z <= to) {
      if (state.progress === 3) {
        next();
        return;
      }
      zone.ambush = true;
      for (let s of [-1, 1]) {
        spawn(s * 6.4, to - 5);
        if (state.progress === 2 || s > 0) spawn(s * 8, to + 4, 0, "drone");
      }
      if (state.progress === 1) spawn(0, to - 11, 0, "drone");
      if (state.progress === 2) elite(0, to - 8);
      say("Ambush  /  Clear the pass");
    }
  }
}
function lockWarden(e) {
  e.stage++;
  e.locked = e.shield.visible = true;
  e.wind = 0;
  e.spin = 1.6;
  for (let a of zone.nodes) {
    a.signal.visible = a.light.visible = a.id % 2 === e.stage - 1;
  }
  for (let s of [-1, 1])
    spawn(s * 8, -1, 0, e.stage === 1 ? "brawler" : "drone");
  say("Shield up  /  Use E at both gold pylons", 2.4);
  sound("power");
}
function wardenStep(e, dt) {
  e.core.rotation.z = e.age * 3;
  if (e.locked) {
    e.shield.rotation.y += dt * 0.9;
    e.g.rotation.y = Math.atan2(P.p.x - e.p.x, P.p.z - e.p.z);
    if ((e.spin -= dt) < 0) {
      e.spin = 3.34 - e.stage * 0.36;
      telegraph(P.p, 3.3, 1.38, false);
    }
  }
}
function missionStep(dt) {
  let onDeck =
    state.phase === 6 && P.ground
      ? zone.platforms.find(
          (b) =>
            Math.abs(b.x - P.p.x) < b.w + 0.13 &&
            Math.abs(b.z - P.p.z) < b.d + 0.13,
        )
      : null;
  let x = onDeck?.x;
  zone.timer += dt;
  animateZone(zone.timer);
  if (onDeck) P.p.x += onDeck.x - x;
  if (state.phase === 5) drawPods();
  if (state.phase === 6) {
    let gate = zone.nodes[state.progress];
    if (P.p.y < -4.3) {
      resetJump();
      sound("invalid");
      say("Back at the last gate", 1);
    } else if (P.ground && dist(P.p, gate.p) < 2.26) {
      state.progress++;
      if (state.progress === zone.nodes.length) {
        next();
        return;
      }
      drawGates();
      pulse(gate.p, 0x66ffaa, 1.68);
      milestone("Gate " + state.progress + "  /  8", 75);
    }
  }
  if (state.phase === 7) return escort(dt);
  if (state.phase === 8) sweeps(dt);
}
function sweeps(dt) {
  if (P.ice <= 0) zone.sweepClock = (zone.sweepClock || 0) + dt;
  for (let [i, g] of zone.sweeps.entries()) {
    g.position.z =
      (((zone.sweepClock || 0) * (4.75 + rank() * 1.1) + i * 23 + 6) % 46) - 23;
    g.children[0].material = flat(P.ice > 0 ? 0x44efff : 0xff3760);
    if (
      P.ice <= 0 &&
      Math.abs(g.position.z - P.p.z) < 0.44 + 0.04 * rank() &&
      P.p.y < 0.89
    )
      hurt(12);
  }
}
export function missionInfo() {
  // Nightwatch supplies its own objectives through ops.info().
  if (!zone || state.ops || state.mode !== "play") return null;
  if (district.active) return district.info();
  if (state.phase === 5)
    return [
      dockCount() + "/3",
      missionGoal()?.f
        ? "Defeat the remaining guards, then open the pod."
        : "Free the dockworkers with E at each cleared pod.",
    ];
  if (state.phase === 6)
    return [
      state.progress + "/8",
      "Shift to sprint. Double jump and land in the gold ring.",
    ];
  if (calibration())
    return [
      "2/3",
      calibration().near
        ? "Press E as the white line crosses green. Sync all three rotors."
        : "Return to the rover to sync its drive.",
    ];
  if (state.phase === 7)
    return [
      state.progress + "/3",
      zone.ambush
        ? "Ambush! Defeat " +
          enemies.length +
          " attackers to restart the rover."
        : ch(P.p, zone.rover.p) > 6.5
          ? "Return to the rover’s circle."
          : state.progress === 3
            ? "Stay close to reach the outpost."
            : "Follow the rover. Stay within its green ring.",
    ];
  if (state.phase === 8)
    return [
      state.progress + "/4",
      "E at " + relayOrder[state.progress] + " • Jump the red bars.",
    ];
  if (state.phase === 9)
    return [
      "",
      warden()?.locked
        ? "Use E at the lit pylons. " +
          zone.nodes.filter((a) => a.light.visible).length +
          " remaining."
        : "Attack the Warden. Jump the shockwaves.",
    ];
}

// Solo combat and campaign encounters
export function dodge() {
  if (P.dodgeCd > 0 || P.flight || !P.hp) {
    sound("invalid");
    return;
  }
  let x = +keys.has("KeyD") - keys.has("KeyA"),
    z = +keys.has("KeyS") - keys.has("KeyW");
  if (!x && !z) x = 1;
  P.evade = V(
    x * cos(P.yaw) - z * sin(P.yaw),
    0,
    z * cos(P.yaw) + x * sin(P.yaw),
  ).normalize();
  P.dash = 0.23;
  P.evading = 0.43;
  P.inv = Math.max(0.43, P.inv);
  P.dodgeCd = 1.48;
  sound("dodge");
  pulse(P.p, accents[P.k], 1.3);
}
function heroPower(k) {
  const foes = targets([13, 16, 12, 9][k - 4]).filter((e) => e.f);
  if (k === 7) {
    barrier.material.color.setHex(accents[k]);
    P.veil = P.guard = 4.3;
    if (P.stealth) return;
  }
  if (k === 6) {
    P.hp = Math.min(100, P.hp + Math.round(29 * (1.1 - 0.107 * rank())));
    P.ice = 4.4;
  }
  if (!foes.length) return;
  const center = foes[0].p.clone();
  for (let e of foes) {
    if (!enemies.includes(e) || state.mode !== "play") return;
    if (k === 5 && dist(e.p, center) > 6) continue;
    if (k === 4 && !e.boss && e.kind !== "turret") {
      let v = center.clone().sub(e.p);
      for (let i = 0; i < 13; i++) move(e.p, v.x * 0.058, v.z * 0.058);
    }
    ray(
      P.p.clone().add(V(0, 1.25, 0)),
      e.p.clone().add(V(0, 1.2, 0)),
      accents[k],
      0.095,
      0.26,
    );
    if (k === 5) {
      burst(e.p, accents[k], 10);
      pulse(e.p, accents[k], 3);
    }
    if (k === 6 || k === 4)
      for (let j = 0; j < 3; j++) {
        let g = ring(
          scene,
          flat(k === 6 ? 0x76f6ff : accents[k]),
          0.76,
          0.047,
          e.p.x,
          e.p.y + 0.45 + j * 0.62,
          e.p.z,
        );
        effects.push({ g, life: e.boss ? 0.28 : 2.6, tether: e });
      }
    damage(e, [48, 86, 37, 24][k - 4], [3, 0.4, 4, 1][k - 4], "power");
  }
}
function elite(x, z) {
  let a = spawn(x, z, 0, "brute");
  a.elite = true;
  a.hp = a.max = 188;
  a.size = 1.5;
  a.rage = 2.24;
  ring(a.g, flat(0xff8b27), 0.67, 0.08, 0, 2.74, 0);
}
function hasElite() {
  return enemies.find((e) => e.elite);
}
function shiftBoss(e) {
  e.embers = 0;
  e.wind = 0;
  e.block = 0;
  e.attack = 1.4;
  e.nova = 3.15;
  e.ready = 0.6;
  sound("arrival", e.p);
  if (e.kind === "warden") {
    lockWarden(e);
    return;
  }
  e.stage++;
  const illusion = e.kind === "vesper";
  if (e.stage === 1) {
    const g = district.active
      ? group(scene, 0, 0.04, 12)
      : group(scene, illusion ? -16 : 48, 0.04, illusion ? -10 : -39);
    cyl(g, 0x132342, 0.83, 1, 0, 0.49, 0);
    cyl(g, 0xffba1d, 0.93, 0.21, 0, 1.04, 0);
    ring(g, flat(0xffd344), 1.94, 0.09, 0, 0.09, 0);
    state.anchor = { g, p: g.position };
    e.locked = true;
    for (let i of [-1, 1])
      spawn(
        e.origin.x + i * 4,
        e.origin.z + 1,
        0,
        illusion ? "copy" : i === 1 ? "drone" : "raider",
      );
    if (illusion) {
      e.p.copy(e.origin);
      burst(e.p, 0x17e9a1);
    }
    say("Shield raised  /  E at the gold seal", 2.5);
  } else {
    telegraph(e.p, 6, 1.5, true);
    say("Final phase  /  Evade the red zone", 2.2);
  }
}
function enemyMind(e, dt) {
  const d = dist(e.p, P.p);
  for (let k of ["react", "retreat", "block"])
    e[k] = Math.max(0, (e[k] || 0) - dt);
  if (e.elite && d < 14 && e.stun <= 0 && (e.rage -= dt) < 0) {
    e.rage = 5.3;
    telegraph(e.p, 6.8, 1.47, true);
    say("Driftblade stomp  /  Jump!");
  }
  if (!e.boss) {
    if (e.kind === "turret" || e.stun > 0 || e.hacked) return;
    if (!e.fallback && e.hp < e.max * 0.37 && d < 5) {
      e.retreat = 0.56;
      e.fallback = true;
      e.flank *= -1;
    }
    if (
      !e.scattered &&
      e.react > 0 &&
      [0, 2, 4, 5, 6, 8, 9].includes(P.k) &&
      d < 9
    ) {
      e.scattered = true;
      e.retreat = 0.6;
      e.flank *= -1;
    }
    if (P.guard > 0 && d < 3.7 && e.kind === "raider") {
      e.retreat = 0.36;
      e.attack = Math.max(0.33, e.attack);
    }
    return;
  }
  if (!e.intro && d < 25) {
    sound("arrival", e.p);
    e.intro = true;
  }
  e.mark.visible = e.stage === 2 && !e.locked;
  if (e.mark.visible) {
    e.mark.material = flat(e.exposed > 0 ? 0x32ffeb : 0xff7e38);
    e.mark.position.y = 1 + 0.38 * sin(e.age * 4);
  }
  if (e.locked || e.stage !== 2 || d > 23) return;
  e.ready -= dt;
  if (e.ready <= 0 && e.exposed <= 0) {
    e.wind = 0;
    e.attack = 1.94;
    e.nova = Math.max(e.nova, 2.4);
    e.ready = 5.73;
    const quake = e.kind === "kilnlock";
    telegraph(P.p, quake ? 6.3 : 3.66, 1.51, quake, e);
    say(
      quake
        ? "Jump as the ring closes!"
        : "Leave the red zone to expose the core",
      1.45,
    );
  }
}
const hidden = [];
function nearSecret() {
  return hidden.find((a) => a.g.visible && dist(P.p, a.p) < 2.5);
}
function clearChallenge() {
  if (state.anchor) scene.remove(state.anchor.g);
  for (let a of hidden) scene.remove(a.g);
  hidden.length = 0;
  state.anchor = null;
  state.salvo = null;
  state.remaining = 0;
  state.attackGap = 0;
}
function prepareChallenge() {
  if (district.active) return;
  clearChallenge();
  state.flankAt =
    12.1 - grade(state) * 1.32 - rank() * 0.92 + Math.random() * 1.75;
  state.hazardAt = 6;
  state.perfect = true;
  if (state.ops) return;
  let times = [0, 0, 117, 96, 0, 0, 0, 0, 94, 0];
  state.remaining = (times[state.phase] || 0) * (1.1 - 0.1 * rank());
  if (!zone || state.phase === 5) {
    const spots = zone
      ? [
          [-12, 19, 4],
          [9, -17, 8],
        ]
      : [
          [3, 42, 1],
          [-31, -3, 2],
        ];
    for (let [x, z, bit] of spots) {
      const g = group(scene, x, 0.09, z);
      cyl(g, 0x14294d, 0.54, 0.31, 0, 0.15, 0);
      cyl(g, flat(0xab6cff), 0.42, 0.14, 0, 0.36, 0);
      ring(g, flat(0x61ffff), 0.92, 0.045, 0, 0.06, 0);
      g.visible = !(state.switches & bit);
      hidden.push({ g, p: g.position, bit });
    }
  }
}
function challengeTick(dt) {
  state.fanfare = Math.max(0, state.fanfare - dt);
  for (let k of [
    "ice",
    "veil",
    "dash",
    "evading",
    "dodgeCd",
    "powerLock",
    "rest",
  ])
    P[k] = Math.max(0, P[k] - dt);
  let salvo = state.salvo;
  if (salvo && (salvo.time -= dt) <= 0) {
    let b = salvo.b;
    if (enemies.includes(b) && !b.locked) {
      const n = 6 + rank() * 2;
      for (let j = 0; j < n; j++) {
        let a = (TAU * j) / n + b.age;
        fire(
          b.p.clone().add(V(0, 1, 0)),
          b.p.clone().add(V(cos(a) * 5, 1, sin(a) * 5)),
          true,
          10,
          null,
          b.k,
        );
      }
    }
    state.salvo = null;
  }
  if (state.ops) return;
  if (state.remaining > 0 && (state.remaining -= dt) <= 0) {
    fail("The countdown expired. Retry from the last checkpoint.");
    return;
  }
  if ((state.phase === 4 || state.phase === 5) && (state.hazardAt -= dt) <= 0) {
    state.hazardAt = 10.51 - rank() * 0.62;
    if (enemies.some((e) => dist(P.p, e.p) < 16))
      telegraph(P.p, 2.8, 1.69, false);
  }
}
export function challengeHint() {
  let b = enemies.find((e) => e.boss);
  if (state.anchor)
    return "Reach the gold seal and press E to break the shield.";
  if (b?.stage === 2 && !b.locked)
    return b.exposed > 0
      ? "Core exposed! Strike for " + b.exposed.toFixed(1) + "s"
      : b.kind === "kilnlock"
        ? "Jump over the ring to expose the core."
        : "Move out of the red zone to expose the core.";
  if (hasElite()) return "Defeat Driftblade. Jump over its shockwaves.";
  return "";
}
