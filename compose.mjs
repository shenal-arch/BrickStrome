// Original music and foley for Brickstorm. Render a deterministic PCM sample library offline.
import fs from "node:fs";
const R = 24000,
  T = Math.PI * 2,
  { sin, cos, exp, pow } = Math;
let seed = 373051;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const hz = (n) => 440 * pow(2, (n - 69) / 12);
let L, B, len, beat, wrap;
const files = [];
fs.mkdirSync("assets", { recursive: true });
function canvas(seconds, loop = false) {
  len = Math.round(seconds * R);
  L = new Float32Array(len);
  B = new Float32Array(len);
  wrap = loop;
}
function write(id, vol = 0.13, stereo = true, room = 0) {
  if (room) {
    // Decorrelated space. Circular convolution keeps the loop tail in the next downbeat.
    let dry = L.slice(),
      other = B.slice();
    for (let [ms, v] of [
      [27, 0.52],
      [39, 0.49],
      [66, 0.38],
      [107, 0.36],
      [152, 0.28],
      [211, 0.25],
      [256, 0.23],
      [318, 0.15],
      [426, 0.13],
      [537, 0.09],
      [651, 0.06],
      [840, 0.04],
      [1110, 0.03],
    ]) {
      let offset = Math.round((R * ms) / 1000);
      if (offset >= len) continue;
      for (let i = 0, j = offset; i < len; i++, j++) {
        if (j === len) {
          if (!wrap) break;
          j = 0;
        }
        L[j] += other[i] * v * room;
        let q = j + 169;
        if (q < len || wrap) B[q % len] += dry[i] * v * room;
      }
    }
  }
  let mx = 0.0001,
    p = 0;
  for (let i = 0; i < len; i++) {
    if (!wrap) {
      let fade = Math.min(1, (len - i) / Math.min(2000, len * 0.14), i / 17);
      L[i] *= fade;
      B[i] *= fade;
    }
    p += L[i] ** 2 + B[i] ** 2;
    mx = Math.max(mx, Math.abs(L[i]), Math.abs(B[i]));
  }
  const amp = Math.min(1.47 / mx, vol / Math.sqrt(p / (2 * len))),
    ch = stereo ? 2 : 1;
  if (!Number.isFinite(amp) || mx <= 0.0001) throw Error("Empty cue " + id);
  const buf = Buffer.alloc(44 + len * ch * 2);
  buf.write("RIFF");
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(ch, 22);
  buf.writeUInt32LE(R, 24);
  buf.writeUInt32LE(R * 2 * ch, 28);
  buf.writeUInt16LE(2 * ch, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(buf.length - 44, 40);
  for (let j = 0; j < len; j++)
    for (let i = 0; i < ch; i++) {
      let y = stereo ? (i ? B[j] : L[j]) : (L[j] + B[j]) / 2;
      buf.writeInt16LE(
        Math.round(31600 * Math.tanh(y * amp)),
        44 + (j * ch + i) * 2,
      );
    }
  fs.writeFileSync("assets/" + id + ".wav", buf);
  files.push(id);
}
const tables = {};
for (let [name, h] of Object.entries({
  horn: [1, 0.77, 0.66, 0.39, 0.37, 0.25, 0.21, 0.13, 0.09, 0.06, 0.038, 0.022],
  arco: [
    0.93, 0.65, 0.45, 0.36, 0.28, 0.26, 0.18, 0.15, 0.14, 0.105, 0.08, 0.04,
    0.04, 0.035, 0.02, 0.015,
  ],
  bass: [1, 0.33, 0.25, 0.07, 0.065],
  glass: [1, 0.19, 0.04, 0.18, 0.016, 0.029],
  felt: [1, 0.5, 0.16, 0.19, 0.06, 0.035],
  reed: [1, 0.06, 0.5, 0.05, 0.11, 0.04, 0.066],
  pure: [1],
}))
  tables[name] = Float32Array.from({ length: 4096 }, (_, i) =>
    h.reduce(
      (a, v, j) => a + v * sin((i * T * (j + 1)) / 4096 + 0.19 * j * j),
      0,
    ),
  );
function play(t0, dur, fn, pan = 0) {
  const left = Math.sqrt(1 - pan),
    right = Math.sqrt(1 + pan);
  let j = Math.round(t0 * R);
  for (let i = 0; i < dur * R; i++, j++) {
    if (j >= len) {
      if (wrap) j = 0;
      else break;
    }
    const x = fn(i / R, i);
    L[j] += x * left;
    B[j] += x * right;
  }
}
function instrument(patch, time, n, d, g, pan = 0) {
  let bow = patch === "arco",
    brass = patch === "horn",
    plucked = ["felt", "glass"].includes(patch);
  let section = bow ? 5 : brass ? 3 : 1,
    table = tables[patch],
    fr = hz(n),
    atk = Math.min(
      d * 0.36,
      bow ? 0.11 : brass ? 0.055 : plucked ? 0.004 : 0.015,
    ),
    rel = plucked ? 0.2 : bow ? 0.18 : 0.079;
  for (let q = 0; q < section; q++) {
    let a = rand(),
      detune = 1 + (q - (section - 1) * 0.5) * (bow ? 0.0033 : 0.0027),
      freq = (fr * detune) / R,
      phase = rand() * T;
    play(
      time + q * 0.004,
      d + rel,
      (t) => {
        let vib =
          brass || bow
            ? 0.003 * sin(phase + t * T * (4.4 + q * 0.16)) * Math.min(1, 4 * t)
            : 0;
        a += freq * (1 + vib - (brass ? 0.023 * exp(-t * 39) : 0));
        let envelope = Math.min(1, t / atk, Math.max(0, (d + rel - t) / rel));
        if (plucked) envelope *= exp(-t * (patch === "glass" ? 2.3 : 4.6));
        if (brass) envelope *= 0.72 + 0.28 * exp(-t * 4);
        if (bow) envelope *= 0.92 + 0.08 * sin(phase + t * 7);
        return (
          ((g * envelope) / Math.sqrt(section)) *
          (0.66 * table[(a * 4096) & 4095] + 0.34 * sin(a * T))
        );
      },
      pan + (q - (section - 1) * 0.5) * 0.16,
    );
  }
}
function sweep(
  t,
  d,
  f,
  f2,
  g,
  pan = 0,
  decay = 5,
  patch = "pure",
  atk = 0.002,
) {
  let phi = 0,
    a = tables[patch],
    k = Math.log(f2 / f) / d;
  play(
    t,
    d,
    (s) => {
      phi += (f * exp(k * s)) / R;
      return (
        a[(phi * 4096) & 4095] *
        g *
        Math.min(1, s / atk, (d - s) * 80) *
        exp((-s * decay) / d)
      );
    },
    pan,
  );
}
function noise(
  t,
  d,
  low,
  high,
  g,
  pan = 0,
  decay = 4,
  atk = 0.002,
  flutter = 0,
) {
  let a = 0,
    b = 0,
    h = 1 - exp((-T * high) / R),
    l = 1 - exp((-T * low) / R);
  play(
    t,
    d,
    (s) => {
      a += (rand() * 2 - 1 - a) * h;
      b += (a - b) * l;
      return (
        (a - b) *
        g *
        Math.min(1, s / atk, (d - s) * 75) *
        exp((-s * decay) / d) *
        (0.78 + 0.22 * sin(flutter * s * T))
      );
    },
    pan,
  );
}
function drum(t, kind, g = 1, pan = 0) {
  if (kind === 0) {
    sweep(t, 0.54, 119, 39, g * 0.65, pan, 4);
    sweep(t, 0.17, 219, 49, g * 0.73, pan, 6);
    noise(t, 0.052, 350, 2700, 0.8 * g, pan);
  } else if (kind === 1) {
    sweep(t, 0.21, 221, 134, 0.51 * g, pan, 5, "felt");
    noise(t, 0.3, 770, 7800, 1.32 * g, pan, 6);
    noise(t + 0.023, 0.11, 440, 4000, 0.69 * g, -pan);
  } else if (kind === 2) {
    noise(t, 0.125, 5400, 10300, 0.84 * g, pan, 6);
  } else if (kind === 3) {
    for (let ratio of [1, 1.51, 1.99, 2.49, 3.09])
      sweep(
        t,
        0.73,
        99 * ratio,
        69 * ratio,
        g * (ratio === 1 ? 0.71 : 0.21),
        pan,
        5,
      );
    noise(t, 0.25, 40, 1710, g * 0.63, pan);
  } else {
    noise(t, 1.89, 2400, 9800, g, pan, 5);
    noise(t, 0.79, 4600, 10400, g * 0.72, -pan, 6);
  }
}
// Motif, answer and release in D minor. Each score has independent harmony and phrasing.
const chords = {
  D: [50, 53, 57, 62],
  A: [45, 49, 52, 57],
  B: [46, 50, 53, 57],
  C: [48, 52, 55, 60],
  F: [41, 45, 48, 53],
  G: [43, 46, 50, 55],
  E: [51, 55, 58, 62],
  S: [43, 47, 50, 55],
  H: [50, 54, 57, 62],
  M: [45, 48, 52, 57],
};
const settings = {
  menu: [
    112,
    "DBFCDBGADCFGBCAH",
    [
      62, 69, 74, 72, 70, 69, 65, 64, 65, 69, 72, 77, 76, 72, 67, 69, 74, 77,
      81, 79, 77, 74, 70, 69, 67, 70, 74, 79, 76, 73, 69, 61,
    ],
  ],
  city: [
    108,
    "FCDMFBCSFCDMGBCA",
    [
      65, 69, 72, 76, 79, 76, 72, 67, 69, 74, 77, 76, 72, 69, 67, 64, 65, 72,
      77, 72, 70, 74, 77, 81, 79, 76, 72, 67, 71, 74, 79, 74,
    ],
  ],
  fight: [
    142,
    "DDCBGABADBCFGABA",
    [
      62, 65, 69, 74, 74, 72, 69, 65, 64, 67, 72, 76, 74, 70, 69, 65, 67, 70,
      74, 77, 76, 73, 69, 64, 65, 70, 74, 77, 76, 73, 69, 61,
    ],
  ],
  boss: [
    128,
    "DEBDGEBADCEBGABA",
    [
      50, 57, 62, 65, 63, 67, 70, 75, 74, 70, 65, 62, 69, 65, 62, 57, 55, 62,
      67, 70, 75, 70, 67, 63, 62, 65, 70, 74, 73, 69, 64, 61,
    ],
  ],
  final: [
    148,
    "DBEGDABADCEGBCAH",
    [
      74, 69, 65, 62, 70, 74, 77, 81, 79, 75, 70, 67, 70, 74, 79, 82, 81, 77,
      74, 69, 73, 76, 81, 79, 77, 74, 70, 65, 64, 69, 73, 76,
    ],
  ],
  pause: [
    76,
    "DBFCGBMA",
    [
      69, 74, 77, 74, 70, 65, 62, 65, 69, 72, 77, 76, 72, 67, 64, 60, 67, 70,
      74, 70, 65, 69, 74, 77, 72, 76, 81, 76, 73, 69, 64, 61,
    ],
  ],
  victory: [
    123,
    "BCFH",
    [70, 74, 77, 74, 72, 76, 79, 81, 77, 81, 84, 81, 78, 81, 86, 86],
  ],
  failure: [70, "GAD", [67, 65, 62, 58, 57, 61, 64, 61, 62, 57, 53, 50]],
};
function arrange(id, layer = 0) {
  const [tempo, harmony, tune] = settings[id];
  let calm = id === "pause" || id === "failure",
    city = id === "city",
    loud = ["boss", "final", "fight"].includes(id),
    end = id === "failure" || id === "victory";
  beat = 60 / tempo;
  canvas(beat * 4 * harmony.length + (end ? 1.8 : 0), !end);
  const note = (p, t, n, d, g, b) => instrument(p, t * beat, n, d * beat, g, b);
  for (let bar = 0; bar < harmony.length; bar++) {
    const c = chords[harmony[bar]],
      t = bar * 4,
      last = end && bar === harmony.length - 1,
      second = bar >= 8;
    if (layer === 1) {
      for (let i = 0; i < 16; i++) {
        if (i % 3 === 0 || i === 14)
          drum((t + i / 4) * beat, 3, i % 4 ? 0.4 : 0.68, i % 2 ? 0.41 : -0.42);
        if (i % 2 === 1) drum((t + i / 4) * beat, 2, 0.64, 0.32);
      }
      if (bar % 4 === 0) drum(t * beat, 4, 0.9);
      continue;
    }
    if (layer === 2) {
      for (let i = 0; i < 8; i++)
        note(
          "arco",
          t + i / 2,
          c[[2, 3, 1, 2, 0, 2, 3, 1][i]] + 12,
          0.34,
          0.139,
          i % 2 ? 0.34 : -0.38,
        );
      note("horn", t, c[2] + 12, 1.3, 0.19, 0.23);
      note("horn", t + 2, c[3] + 12, 1.65, 0.17, -0.18);
      continue;
    }
    c.forEach((n, i) =>
      note(
        "arco",
        t + i * 0.015,
        n + (i === 0 ? -12 : 0),
        last ? 5 : 3.92,
        (city ? 0.042 : 0.08) * (i === 2 ? 0.79 : 1),
        -0.45 + 0.28 * i,
      ),
    );
    note("bass", t, c[0] - 12, calm ? 3.87 : 1.63, 0.19, -0.06);
    if (!last && !calm) {
      note("bass", t + 2, c[0] - 12, 1.31, 0.18, 0.07);
      note("bass", t + 3.5, c[2] - 12, 0.39, 0.13, 0.09);
      for (let j = 0; j < 8; j++) {
        let n = c[[0, 2, 1, 2, 3, 2, 1, 2][j]];
        note(
          city ? "felt" : loud ? "arco" : "reed",
          t + j * 0.5,
          n + (city ? 12 : 0),
          city ? 0.59 : 0.28,
          j % 2 ? 0.084 : 0.113,
          j % 2 ? -0.36 : 0.32,
        );
      }
      if (!city || bar % 2 === 0) drum(t * beat, 0, city ? 0.32 : 0.88);
      for (let j of loud ? [1.5, 2, 2.75, 3.5] : [2.5])
        drum((t + j) * beat, 0, loud ? 0.61 : 0.38);
      for (let j of [1, 3])
        drum((t + j) * beat, 1, loud ? 0.62 : city ? 0.22 : 0.44, 0.15);
      for (let j = 0; j < 8; j++)
        drum((t + j * 0.5) * beat, 2, j % 2 ? 0.63 : 0.29, -0.32);
      if (bar % 4 === 3 && !city)
        for (let j = 0; j < 4; j++)
          drum((t + 3 + j / 4) * beat, 3, 0.32 + j * 0.09, (j - 2) * 0.26);
      if (bar % 4 === 0 && !city) drum(t * beat, 4, 0.93);
      if (loud || id === "menu")
        for (let j of [0, 1.5, 3])
          note("horn", t + j, c[j === 0 ? 0 : 2] - 12, 0.53, 0.14, 0.1);
    } else if (calm) {
      for (let j = 0; j < 4; j++)
        note("glass", t + j, c[j] + 12, 1.67, 0.065, j % 2 ? 0.48 : -0.31);
    }
    let phrase = tune.slice((bar % 8) * 4, (bar % 8) * 4 + 4);
    if (last) {
      c.forEach((n, i) =>
        note("horn", t, n + (i > 1 ? 12 : 0), 4.4, 0.169, i * 0.21 - 0.35),
      );
      if (!calm) {
        drum(t * beat, 4);
        drum(t * beat, 3);
      }
    } else if (calm || (id === "boss" && bar % 2 === 0)) {
      note("reed", t, phrase[0], 1.77, 0.15, -0.12);
      note("arco", t + 2, phrase[2], 1.86, 0.13, 0.18);
    } else {
      const rhythm = city
        ? [0, 0.75, 1.5, 3]
        : loud
          ? [0, 0.5, 1.5, 2.5]
          : [0, 0.75, 1, 2.5];
      for (let j = 0; j < 4; j++) {
        let d = (rhythm[j + 1] ?? 4) - rhythm[j] - 0.08;
        let n = second && j !== 1 ? c[[1, 0, 3, 2][j]] + 12 : phrase[j];
        note(
          city ? "reed" : "horn",
          t + rhythm[j],
          n,
          d,
          city ? 0.17 : 0.205,
          -0.08,
        );
        if (second || id === "victory" || id === "final")
          note(
            "arco",
            t + rhythm[j] + 0.012,
            n + (n < 72 ? 12 : -12),
            d,
            0.097,
            0.31,
          );
        if (city || bar % 4 === 0)
          note("glass", t + rhythm[j], n + 12, 0.48, 0.046, 0.32);
      }
    }
  }
  write(
    id + ["", "Drums", "Strings"][layer],
    layer ? 0.094 : calm ? 0.102 : 0.135,
    true,
    layer ? 0.23 : 0.43,
  );
}
for (let id of Object.keys(settings)) {
  arrange(id);
  if (["fight", "boss", "final"].includes(id)) arrange(id, 1);
  if (["boss", "final"].includes(id)) arrange(id, 2);
}
console.log("Music rendered", files.length);

const fx = (id, seconds, fn, g = 0.117, reverb = 0.21) => {
  canvas(seconds);
  fn();
  write(id, g, false, reverb);
};
function rattle(t, qty, range, strength) {
  for (let i = 0; i < qty; i++) {
    let p = t + rand() ** 1.6 * range,
      f = 600 + rand() * 1350;
    for (let j of [1, 1.51, 2.28])
      sweep(p, 0.076, f * j, f * j * 0.98, (0.23 * strength) / j, 0, 8);
    noise(p, 0.031, 470, 7700, 0.58 * strength);
  }
}
const chime = (id, notes, pace = 0.072, d = 0.42) =>
  fx(
    id,
    notes.length * pace + d,
    () => {
      rattle(0, 2, 0.01, 0.4);
      notes.forEach((n, i) => {
        instrument("glass", i * pace, n, d * 0.65, 0.17 / (1 + i * 0.08));
        sweep(i * pace, 0.19, hz(n) / 2, hz(n) / 2, 0.12);
      });
    },
    0.072,
    0.45,
  );
for (let [name, notes] of Object.entries({
  hover: [74],
  click: [62, 69],
  cancel: [69, 62],
  open: [57, 62, 69],
  close: [69, 65, 57],
  switch: [62, 69, 77],
  unlock: [62, 65, 69, 74, 81],
  save: [65, 69, 72, 77],
  objective: [62, 69, 74, 78],
  stud: [88, 95],
  reward: [74, 81, 86, 90],
  invalid: [50, 49],
  tick: [83],
  alert: [62, 61, 55],
  confirm: [69, 74, 81],
}))
  chime(
    name,
    notes,
    name === "hover" ? 0.01 : 0.058,
    ["hover", "click", "tick"].includes(name) ? 0.143 : 0.38,
  );
for (let [id, f] of Object.entries({
  street: 146,
  metal: 307,
  ice: 422,
  deck: 187,
})) {
  fx(
    id,
    0.28,
    () => {
      sweep(0, 0.16, f, f * 0.47, 0.55);
      noise(0, 0.091, 260, 2170, 0.6);
      noise(0.045, 0.128, 700, 5710, 0.29);
      rattle(0.045, 2, 0.022, 0.22);
      if (id === "metal")
        for (let h of [1, 1.41, 2.4])
          sweep(0.01, 0.25, 580 * h, 581 * h, 0.12 / h);
      if (id === "ice") noise(0.028, 0.19, 2400, 9300, 0.66);
      if (id === "deck") sweep(0.02, 0.18, 161, 133, 0.26, 0, 6, "felt");
    },
    0.106,
  );
}
fx(
  "brick",
  0.74,
  () => {
    drum(0, 3, 0.36);
    noise(0, 0.17, 120, 3000, 0.87);
    rattle(0, 31, 0.38, 1);
    rattle(0.36, 7, 0.27, 0.49);
  },
  0.135,
);
for (let [id, b] of Object.entries({
  jump: 1,
  double: 1.5,
  dodge: 0.64,
  fly: 1.26,
  charge: 2,
})) {
  fx(id, 0.57, () => {
    noise(0, 0.45, 370, 4210, 0.79, 0, 3, 0.076);
    sweep(0.02, 0.4, 90 * b, 440 * b, 0.21, 0, 2, "bass", 0.09);
    noise(0.078, 0.34, 1200, 8100, 0.42, 0, 5, 0.06);
    if (id === "double") rattle(0.105, 5, 0.078, 0.39);
  });
}
for (let [id, lo] of Object.entries({
  landing: 1,
  slam: 0.61,
  strike: 1.21,
  kick: 0.83,
  impact: 1.13,
  hit: 0.68,
  defeat: 0.85,
  block: 1.73,
  enemy: 1.46,
  warning: 1.7,
  blast: 0.58,
  arrival: 0.76,
})) {
  const big = ["slam", "blast", "arrival", "defeat"].includes(id);
  fx(
    id,
    big ? 1.48 : 0.48,
    () => {
      noise(0, 0.17, 380, 4000, 0.87, 0, 4, 0.033);
      sweep(0.046, 0.28, 237 * lo, 42 * lo, 0.7, 0, 6, "bass");
      noise(0.046, 0.29, 70, 2350, 1.25);
      if (big) {
        drum(0.062, 3, 0.8);
        noise(0.09, 1.24, 12, 739, 1.3);
        rattle(0.18, 18, 0.59, 0.63);
      }
      if (["warning", "arrival", "block"].includes(id))
        for (let ratio of [1, 1.55, 2.42])
          sweep(
            0.04,
            big ? 1.29 : 0.41,
            lo * 285 * ratio,
            lo * 261 * ratio,
            0.32 / ratio,
            0,
            3,
            "felt",
          );
      if (id === "enemy") sweep(0.05, 0.27, 730, 81, 0.42, 0, 4, "reed");
      if (id === "hit" || id === "defeat")
        sweep(0.066, 0.38, 181, 44, 0.47, 0, 2, "horn");
      if (id === "impact" || id === "landing") rattle(0.04, 6, 0.16, 0.74);
    },
    big ? 0.14 : 0.117,
    big ? 0.52 : 0.25,
  );
}
fx("heart", 0.79, () => {
  for (let t of [0, 0.208]) {
    sweep(t, 0.29, 91, 46, 0.7);
    noise(t, 0.12, 40, 270, 0.75);
  }
});
const restoreAmbience = { seed: 0 };
for (let k = 0; k < 10; k++) {
  if (k === 8) restoreAmbience.seed = seed;
  for (let full of [0, 1]) {
    fx(
      (full ? "power" : "shot") + k,
      full ? 1.43 : 0.46,
      () => {
        let f = [480, 354, 90, 142, 133, 960, 392, 584, 205, 523][k],
          d = full ? 1.14 : 0.34;
        noise(0, d, 110, 4300, 0.74, 0, 5, 0.026);
        if (k === 0) {
          sweep(0, d * 0.77, f, 1400, 0.39, 0, 5, "reed");
          sweep(0.063, d * 0.49, 1630, 180, 0.25);
          rattle(0.018, 4, 0.15, 0.4);
        }
        if (k === 1)
          for (let h of [1, 1.45, 2.52, 3.8])
            sweep(0.019, d, f * h, f * h * 0.96, 0.47 / h, 0, 4, "felt");
        if (k === 2) {
          noise(0.028, d, 1800, 9400, 1.1);
          drum(0, 3);
          for (let i = 0; i < 7; i++)
            noise(rand() * d * 0.74, 0.14, 80, 5600, 0.98);
        }
        if (k === 3) {
          sweep(0.014, d, 1400, 79, 0.38, 0, 7, "bass");
          drum(0.037, 1, 0.57);
          rattle(0.09, 3, 0.12, 0.48);
        }
        if (k === 4)
          for (let j of [0.982, 1, 1.513, 2])
            sweep(0.014, d, f * j, f * j * 2.37, 0.25, 0, 2, "horn", 0.06);
        if (k === 5) {
          rattle(0, 7, 0.07, 0.63);
          for (let j = 0; j < 3; j++)
            sweep(
              0.064 * j,
              d * 0.5,
              f * (1 + j * 0.28),
              73,
              0.39,
              0,
              4,
              "glass",
            );
        }
        if (k === 6) {
          for (let j = 0; j < 9; j++)
            sweep(
              rand() * d * 0.36,
              d * 0.64,
              f * [1, 1.5, 2, 3, 4, 6][j % 6],
              f * [1, 1.5, 2, 3, 4, 6][j % 6],
              0.16,
              0,
              3,
              "glass",
            );
          noise(0.06, d, 4200, 10200, 0.7);
        }
        if (k === 7)
          for (let j of [1, 1.49, 1.99])
            sweep(0, d, f * j * 0.72, f * j, 0.31, 0, 2.5, "pure", 0.04);
        if (k === 8) {
          sweep(0.018, d, 225, 54, 0.61, 0, 3, "horn");
          noise(0.021, d, 124, 1634, 1.3, 0, 2, 0.09);
          for (let j = 0; j < 15; j++)
            noise(d * rand() * 0.78, 0.065, 1300, 8000, 0.67);
        }
        if (k === 9) {
          for (const h of [1, 1.5, 2, 3]) {
            sweep(
              0.032 * h,
              d * 0.76,
              f * h * 1.32,
              f * h,
              0.38 / h,
              0,
              3,
              "glass",
            );
          }
          sweep(0.028, d, 880, 92, 0.37, 0, 6, "bass");
        }
        if (full) {
          sweep(0, 0.84, 152, 40, 0.67);
          noise(0.14, 0.96, 19, 1240, 0.8);
          sweep(0.17, 0.68, f / 2, f * 0.25, 0.36, 0, 4, "bass");
        }
      },
      full ? 0.145 : 0.11,
      full ? 0.53 : 0.17,
    );
  }
}
seed = restoreAmbience.seed;
for (let name of [
  "wind",
  "traffic",
  "surf",
  "snow",
  "machine",
  "reactor",
  "crowd",
  "motor",
  "air",
]) {
  canvas(6.1, true);
  for (let i = 0; i < 18; i++) {
    let t = i * 0.337;
    if (name === "wind" || name === "snow" || name === "air") {
      noise(t, 2.25, 42, 210 + rand() * 500, 0.74, 0, 2, 0.68);
      noise(t, 1.29, 2180, 5130, name === "wind" ? 0.035 : 0.11, 0, 2, 0.49);
      if (name === "air") sweep(t, 1, 131, 174, 0.06, 0, 3, "bass", 0.33);
    } else if (name === "traffic" || name === "motor") {
      noise(t, 1.95, 20, 970, 0.51, 0, 2, 0.68);
      sweep(
        t,
        1.8,
        60 + rand() * 33,
        84 + rand() * 21,
        name === "motor" ? 0.11 : 0.041,
        0,
        3,
        "bass",
        0.56,
      );
      if (name === "traffic" && i === 4)
        for (let h of [351, 428])
          sweep(t, 0.48, h, h * 0.956, 0.044, 0, 2, "reed", 0.048);
    } else if (name === "crowd") {
      let n = 144 + rand() * 218;
      sweep(t, 0.69, n, n * (0.77 + rand() * 0.46), 0.084, 0, 3, "reed", 0.2);
      noise(t, 0.84, 319, 1903, 0.36, 0, 2, 0.22);
    } else if (name === "surf") {
      noise(t, 2.92, 56, 1581, 0.94, 0, 2, 0.7);
      noise(t + 0.45, 1.68, 1104, 6105, 0.21, 0, 2, 0.31);
      for (let j = 0; j < 4; j++)
        sweep(
          t + rand() * 0.33,
          0.14,
          270 + rand() * 274,
          680 + rand() * 660,
          0.022,
        );
    } else {
      sweep(
        t,
        1.92,
        name === "machine" ? 63 : 97,
        name === "machine" ? 64 : 98,
        0.096,
        0,
        2,
        "bass",
        0.42,
      );
      noise(t, 1, 60, 1390, 0.45, 0, 2, 0.26, 29);
      if (i % 3 === 0) rattle(t, 4, 0.13, 0.28);
      if (name === "reactor")
        sweep(t, 1.3, 490, 520, 0.018, 0, 1, "pure", 0.44);
    }
  }
  write(name, 0.108, false);
}
fs.writeFileSync(
  "bank.js",
  files
    .map((name, i) => "import wav" + i + " from './assets/" + name + ".wav'")
    .join("\n") +
    "\nexport const bank={" +
    files.map((n, i) => n + ":wav" + i).join(",") +
    "}\n",
);
console.log(files.length, "PCM assets");
