import { bank } from "./bank.js";
export const defaults = {
  master: 80,
  music: 45,
  combat: 85,
  character: 80,
  environment: 40,
  interface: 65,
};
export const volumes = { ...defaults };
export let muted = false;
const storage = "brickstorm.audio.v3";
try {
  const p = JSON.parse(localStorage.getItem(storage));
  if (p) {
    for (let k in volumes)
      if (Number.isFinite(p[k])) volumes[k] = Math.min(100, Math.max(0, p[k]));
    muted = p.muted === true;
  }
} catch {}
let ctx,
  limiter,
  sceneTrack,
  oldTrack,
  wanted = "menu",
  intensity = 0,
  phase = 0,
  area = "",
  flying = false,
  echo,
  ambientToken = 0;
const buses = {},
  samples = new Map(),
  voices = new Set(),
  beds = [],
  recent = {},
  events = [];
let lastBeat = -8,
  lastCombat = -8,
  lastTimer = 0,
  listenerPos = { x: 0, y: 0, z: 0 },
  heading = 0;
function gain(output, v) {
  let g = ctx.createGain();
  g.gain.value = v;
  g.connect(output);
  return g;
}
function ease(g, v, d = 0.035) {
  let p = g.gain,
    t = ctx.currentTime;
  p.cancelScheduledValues(t);
  p.setValueAtTime(p.value, t);
  p.linearRampToValueAtTime(v, t + d);
}
function apply() {
  try {
    localStorage.setItem(storage, JSON.stringify({ ...volumes, muted }));
  } catch {}
  if (ctx)
    for (let k in volumes)
      ease(buses[k], k === "master" && muted ? 0 : volumes[k] / 100);
}
export function mute() {
  muted = !muted;
  apply();
}
export function volume(k, v) {
  if (k in defaults && Number.isFinite(v)) {
    volumes[k] = Math.min(100, Math.max(0, v));
    apply();
  }
}
export function resetAudio() {
  Object.assign(volumes, defaults);
  muted = false;
  apply();
}
function buffer(id) {
  if (samples.has(id)) return samples.get(id);
  const p = (async () => {
    let url = bank[id],
      raw;
    if (!url) throw Error("Audio cue missing " + id);
    if (url.startsWith("data:")) {
      const s = url.slice(url.indexOf(",") + 1);
      if (Uint8Array.fromBase64) raw = Uint8Array.fromBase64(s);
      else {
        let a = atob(s);
        raw = new Uint8Array(a.length);
        for (let i = 0; i < a.length; i++) raw[i] = a.charCodeAt(i);
      }
    } else raw = new Uint8Array(await (await fetch(url)).arrayBuffer());
    // All generated WAV files share a 44-byte PCM header.
    const data = new Int16Array(
        raw.buffer,
        raw.byteOffset + 44,
        (raw.length - 44) / 2,
      ),
      ch = raw[22];
    const b = ctx.createBuffer(ch, data.length / ch, 24000);
    for (let i = 0; i < ch; i++) {
      let x = b.getChannelData(i);
      for (let j = 0; j < x.length; j++) x[j] = data[j * ch + i] / 32768;
    }
    return b;
  })();
  samples.set(id, p);
  return p;
}
function record(id) {
  events.push(id);
  if (events.length > 250) events.splice(0, 50);
}
function voice(buf, out, loop = false) {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = loop;
  src.connect(out);
  return src;
}
function retire(tr, d) {
  if (!tr) return;
  ease(tr.fader, 0, d);
  for (let src of tr.nodes) {
    try {
      src.stop(ctx.currentTime + d + 0.035);
    } catch {}
  }
}
let request = 0;
async function score(id) {
  const ticket = ++request;
  const cue = [
    id,
    ...["Drums", "Strings"].map((s) => id + s).filter((n) => bank[n]),
  ];
  const decoded = await Promise.all(cue.map(buffer));
  if (ticket !== request) return;
  let stinger = ["victory", "failure"].includes(id);
  const t = ctx.currentTime + 0.02;
  if (oldTrack) retire(oldTrack, 0.025);
  oldTrack = sceneTrack;
  const fade = stinger ? 0.34 : 1.04;
  retire(oldTrack, fade);
  let fader = gain(buses.music, 0),
    layers = [],
    nodes = [];
  for (let [i, b] of decoded.entries()) {
    let g = gain(fader, i ? 0 : 1),
      src = voice(b, g, !stinger);
    layers.push(g);
    nodes.push(src);
    src.start(t);
  }
  sceneTrack = { id, fader, nodes, layers };
  ease(
    fader,
    stinger ? 0.93 : id === "pause" ? 0.65 : 0.83,
    oldTrack ? fade : 0.36,
  );
  record(id);
  updateLayers(true);
}
function updateLayers(force = false) {
  if (sceneTrack?.id !== wanted) return;
  let { layers } = sceneTrack,
    levels = [
      1,
      wanted === "fight"
        ? intensity * 0.69
        : phase > 0
          ? 0.77
          : 0.22 * intensity,
      phase === 2 ? 0.8 : 0,
    ];
  for (let i = 1; i < layers.length; i++) {
    if (force || Math.abs((layers[i].target || 0) - levels[i]) > 0.045) {
      layers[i].target = levels[i];
      ease(layers[i], levels[i], 0.78);
    }
  }
}
function place(position, out) {
  const pan = ctx.createPanner();
  pan.distanceModel = "inverse";
  pan.refDistance = 4;
  pan.maxDistance = 80;
  pan.rolloffFactor = 0.92;
  pan.panningModel = "equalpower";
  pan.setPosition(position.x, position.y, position.z);
  pan.connect(out);
  return pan;
}
function ambience(next) {
  if (area === next) return;
  const token = ++ambientToken;
  area = next;
  for (let tr of beds.splice(0)) retire(tr, 0.48);
  if (!next) return;
  const sounds = {
    city: [
      ["traffic", 0.37],
      ["crowd", 0.18, { x: 0, y: 0, z: 30 }],
      ["surf", 0.36, { x: 48, y: 0, z: -48 }],
      ["machine", 0.29, { x: 16, y: 0, z: 7 }],
    ],
    roof: [
      ["wind", 0.45],
      ["traffic", 0.14],
    ],
    port: [
      ["surf", 0.45],
      ["wind", 0.16],
      ["machine", 0.51, { x: 8, y: 1, z: -22 }],
    ],
    sky: [["wind", 0.53]],
    pass: [
      ["snow", 0.36],
      ["wind", 0.19],
    ],
    forge: [
      ["machine", 0.37],
      ["reactor", 0.66, { x: 0, y: 1, z: -4 }],
    ],
    orbit: [
      ["reactor", 0.38],
      ["wind", 0.11],
    ],
  };
  const add = async (id, v, p, follow) => {
    const b = await buffer(id);
    if (token !== ambientToken) return;
    let fader = gain(buses.environment, 0),
      sp = p ? place(p, fader) : null,
      src = voice(b, sp || fader, true);
    beds.push({ nodes: [src], fader, sp, follow, id });
    src.start(ctx.currentTime, Math.random() * b.duration);
    ease(fader, v, 0.6);
    record(id);
  };
  for (let args of sounds[next]) add(...args);
  if (next === "city" || next === "pass")
    add("motor", 0.43, listenerPos, "vehicle");
  add("air", 0, null, "air");
}
const ui = new Set(
  "hover click cancel open close switch unlock save objective stud reward invalid tick alert confirm win lost".split(
    " ",
  ),
);
const body = new Set(
  "jump double dodge fly charge landing slam metal street deck ice heart".split(
    " ",
  ),
);
export function sound(id, position = null, amount = 1) {
  if (!ctx || muted || document.hidden) return;
  if (id === "win") id = "objective";
  if (id === "lost") id = "alert";
  if (id === "break") id = "brick";
  if (id === "power") id = "charge";
  let time = ctx.currentTime;
  const gap =
    id === "hover"
      ? 0.072
      : id === "stud"
        ? 0.043
        : id === "tick"
          ? 0.65
          : id === "alert"
            ? 0.63
            : id === "invalid"
              ? 0.33
              : id === "impact"
                ? 0.085
                : id === "enemy"
                  ? 0.1
                  : 0.047;
  const priority =
    ui.has(id) || id.startsWith("power") || id === "warning" || id === "hit";
  if (time - (recent[id] ?? -1) < gap || (voices.size > 24 && !priority))
    return;
  recent[id] = time;
  let group = ui.has(id)
    ? "interface"
    : body.has(id) || id.startsWith("power")
      ? "character"
      : "combat";
  buffer(id).then((buf) => {
    if (ctx.currentTime - time > 0.45 || document.hidden || voices.size >= 32)
      return;
    let g = gain(
      buses[group],
      amount *
        (id === "hover"
          ? 0.34
          : id === "heart"
            ? 0.63
            : body.has(id) && ["metal", "deck", "street", "ice"].includes(id)
              ? 0.43
              : group === "combat"
                ? 0.68
                : 0.83),
    );
    if (echo && ["forge", "orbit"].includes(area) && body.has(id))
      g.connect(echo);
    let src = voice(buf, position ? place(position, g) : g);
    src.playbackRate.value =
      1 + (Math.random() - 0.5) * (ui.has(id) ? 0.038 : 0.145);
    voices.add(src);
    src.onended = () => {
      voices.delete(src);
      src.disconnect();
      g.disconnect();
    };
    src.start();
    record(id);
  });
}
export function unlock() {
  if (document.hidden) return;
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "interactive" });
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 9;
    limiter.ratio.value = 10;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.21;
    limiter.connect(ctx.destination);
    buses.master = gain(limiter, muted ? 0 : volumes.master / 100);
    for (let k in volumes)
      if (k !== "master") buses[k] = gain(buses.master, volumes[k] / 100);
    echo = ctx.createDelay();
    echo.delayTime.value = 0.124;
    echo.connect(gain(buses.character, 0.21));
    score(wanted);
    const warm = Object.keys(bank).filter((id) => bank[id].length < 300000);
    function load() {
      if (!warm.length) return;
      buffer(warm.shift());
      setTimeout(load, 37);
    }
    setTimeout(load, 75);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}
document.addEventListener("visibilitychange", () => {
  if (ctx) {
    if (document.hidden) ctx.suspend();
    else unlock();
  }
});
window.addEventListener("pagehide", () => ctx?.suspend());
window.addEventListener("pageshow", () => {
  if (ctx) unlock();
});
for (let type of ["keydown", "pointerdown"])
  window.addEventListener(type, unlock, { capture: true });
document.addEventListener("pointerover", (e) => {
  const b = e.target.closest("button");
  if (b && !b.contains(e.relatedTarget)) sound("hover");
});
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest("button");
    if (b)
      sound(
        /back|cancel|title screen/i.test(b.textContent)
          ? "cancel"
          : b.classList.contains("primary")
            ? "confirm"
            : "click",
      );
  },
  true,
);
export function soundtrack(s, p, enemies, cars, z, remaining, menu) {
  if (!ctx || document.hidden) return;
  let mode = s.mode,
    playing = mode === "play",
    next = menu ? "menu" : "pause",
    environment = "";
  if (playing) {
    let closest = 60,
      boss = null;
    for (let e of enemies)
      if (e.hp > 0 && !e.hacked) {
        const d = p.p.distanceTo(e.p);
        if (e.boss && d < 32) boss = e;
        if (d < closest) closest = d;
      }
    if (closest < 17 && !p.stealth) lastCombat = ctx.currentTime;
    intensity = Math.max(0, Math.min(1, (21 - closest) / 17));
    phase = boss?.stage || 0;
    next =
      s.fanfare > 0
        ? "victory"
        : boss
          ? z?.phase === 9
            ? "final"
            : "boss"
          : !p.stealth && ctx.currentTime - lastCombat < 2.1
            ? "fight"
            : "city";
    environment = z
      ? ["port", "sky", "pass", "forge", "orbit", "sky", "city", "port"][
          z.phase - 5
        ]
      : p.p.y > 6
        ? "roof"
        : "city";
    listenerPos = p.p;
    heading = p.yaw;
    ctx.listener.setPosition(p.p.x, p.p.y + 1.12, p.p.z);
    ctx.listener.setOrientation(
      Math.sin(heading),
      0,
      -Math.cos(heading),
      0,
      1,
      0,
    );
    let onAir = p.fly > 0 && !p.ground;
    if (onAir !== flying) {
      flying = onAir;
      if (onAir) sound("fly");
    }
    for (let tr of beds) {
      if (tr.follow === "vehicle") {
        const v = z?.rover?.g.visible
          ? z.rover.p
          : !z
            ? cars.reduce(
                (a, b) =>
                  !a ||
                  p.p.distanceTo(b.g.position) < p.p.distanceTo(a.g.position)
                    ? b
                    : a,
                null,
              )?.g.position
            : null;
        if (v) tr.sp.setPosition(v.x, v.y + 0.7, v.z);
        else tr.sp.setPosition(0, -100, 0);
      }
      if (tr.follow === "air" && tr.on !== onAir) {
        tr.on = onAir;
        ease(tr.fader, onAir ? 0.42 : 0, 0.18);
      }
    }
    let n = Math.ceil(remaining);
    if (n > 0 && n <= 10 && n !== lastTimer) sound("tick");
    lastTimer = n;
    if (p.hp > 0 && p.hp <= 25 && ctx.currentTime - lastBeat > 1.68) {
      lastBeat = ctx.currentTime;
      sound("heart");
    }
  } else if (mode === "lost") next = "failure";
  else if (
    [
      "victory",
      "arrival",
      "brief",
      "story",
      "sideWon",
      "opsWon",
      "opsNext",
    ].includes(mode)
  )
    next = "victory";
  if (next !== wanted) {
    wanted = next;
    score(next);
  } else updateLayers();
  ambience(environment);
}
export function diagnostics() {
  return {
    ctx,
    buses,
    limiter,
    sceneTrack,
    events,
    voices,
    beds,
    buffer,
    bank,
  };
}

export function preview(bus) {
  if (bus === "environment" && !muted && ctx) {
    buffer("surf").then((buf) => {
      const g = gain(buses.environment, 0.46),
        src = voice(buf, g);
      src.start();
      ease(g, 0, 1.1);
      src.stop(ctx.currentTime + 1.14);
    });
  } else if (bus !== "music")
    sound(
      bus === "combat" ? "impact" : bus === "character" ? "jump" : "confirm",
    );
}
