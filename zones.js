import { CIVILIAN } from "./cast.js";
import {
  T,
  scene,
  PI,
  TAU,
  cos,
  sin,
  V,
  group,
  mesh,
  box,
  cyl,
  ring,
  flat,
  metal,
  paint,
  decal,
  geo,
  shade,
  fuse,
} from "./kit.js";
import { figure, pose } from "./figures.js";
import { part, nub, bake, cityLighting } from "./city.js";

// Each environment is built on first visit. Only its root is visible while playing it.
const zones = new Map();
export let zone = null;
const navy = 0x132342,
  trim = 0x30486d,
  sand = 0xffcc45,
  white = 0xf4f6eb,
  red = 0xe34534;
const ice = flat(0x51efff),
  gold = flat(0xffdd47),
  rose = flat(0xff3760),
  mint = flat(0x38ffae);
export const gates = [
  [0, 40, 0],
  [0, 30, 0],
  [4, 20, 1],
  [9, 10, 2.4],
  [5, -1, 2.4],
  [-2, -11, 3.9],
  [-6, -22, 5],
  [-2, -33, 5],
  [0, -45, 6.3],
];
export const relayOrder = ["Moon", "Sun", "Star", "Sun"];
export const sites = [
  {
    name: "Pier 17",
    w: 23,
    d: 32,
    sky: [0xffb577, 0x833573, 0x222155],
    light: [0xffba82, 2.15, 0xebdbff],
    build: port,
  },
  {
    name: "Cloudline",
    w: 32,
    d: 54,
    sky: [0x8dd1ff, 0x45b1ef, 0x2253b7],
    light: [0xfff4d2, 2.4, 0xf3f6ff],
    build: skyway,
  },
  {
    name: "Boreal Pass",
    w: 16,
    d: 45,
    sky: [0xeefaff, 0x6aa6cf, 0x355791],
    light: [0xfffcf3, 1.85, 0xc2ebff],
    build: frost,
  },
  {
    name: "Caldera",
    w: 17,
    d: 24,
    sky: [0xf45735, 0x521f4e, 0x1e1735],
    light: [0xff9b63, 1.92, 0xebc8ff],
    build: forge,
  },
  {
    name: "Orbit",
    w: 19,
    d: 19,
    sky: [0x372064, 0x141536, 0x07092b],
    light: [0xc6f6ff, 1.95, 0xc3bbff],
    build: orbit,
  },
  {
    name: "Signal Heights",
    w: 23,
    d: 26,
    sky: [0xfa7c98, 0x5744a5, 0x111536],
    light: [0xffe0ae, 2.3, 0xd6cbff],
    build: heights,
  },
  {
    name: "Bell Garden",
    w: 23,
    d: 26,
    sky: [0xffe7af, 0x54dfe6, 0x347ac4],
    light: [0xffefbf, 2.45, 0xd1ffe6],
    build: garden,
  },
  {
    name: "Tide Vault",
    w: 23,
    d: 26,
    sky: [0x15bca6, 0x14557e, 0x0b1736],
    light: [0x9ff4ff, 2.65, 0xaec6fe],
    build: vault,
  },
];
export function setZone(phase) {
  if (zone) zone.root.visible = false;
  let site = sites[phase - 5];
  if (!site) {
    zone = null;
    cityLighting(true);
    return;
  }
  if (!zones.has(phase)) {
    let z = {
      ...site,
      phase,
      root: group(scene),
      blocks: [],
      nodes: [],
      motions: [],
      platforms: [],
    };
    background(z);
    site.build(z);
    bake(z.root);
    zones.set(phase, z);
  }
  zone = zones.get(phase);
  zone.root.visible = true;
  cityLighting(false, ...site.light);
  scene.fog = new T.FogExp2(site.sky[0], phase === 9 ? 0.004 : 0.012);
}
export function animateZone(t) {
  for (let fn of zone.motions) fn(t);
}
function background(z) {
  let [a, b, c] = z.sky.map((x) => new T.Color(x));
  let m = mesh(
    z.root,
    geo("horizon", () => new T.SphereGeometry(180, 40, 40)),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { a: { value: a }, b: { value: b }, c: { value: c } },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform vec3 a,b,c;
   void main(){float h=normalize(v).y;gl_FragColor=vec4(mix(mix(a,b,smoothstep(-.04,.45,h)),c,smoothstep(.38,.85,h)),1.);
   #include <colorspace_fragment>
   }`,
    }),
  );
  m.castShadow = m.receiveShadow = false;
}
function text(g, word, c, x, y, z, w = 5, h = 1.2) {
  let tex = paint(512, 144, (ctx, W, H) => {
    ctx.fillStyle = "#0b1838";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = c;
    ctx.fillRect(0, H - 9, W, 9);
    ctx.font = "900 98px Arial";
    ctx.textAlign = "center";
    ctx.fillText(word, W / 2, 105, W - 32);
  });
  return decal(g, tex, w, h, x, y, z, false);
}
function floor(z, c) {
  part(c, z.w * 2 + 1, 1, z.d * 2 + 1, 0, -0.505, 0);
  for (let j = -z.d; j <= z.d; j += 3) {
    part(trim, z.w * 2, 0.014, 0.037, 0, 0, j);
    for (let i = -z.w + 1; i < z.w; i += 3) nub(c, i, 0.001, j + 0.5, 0.153);
  }
  for (let s of [-1, 1]) {
    part(navy, 0.6, 0.55, z.d * 2 + 1, s * (z.w + 0.35), 0.1, 0);
    part(navy, z.w * 2 + 1, 0.55, 0.6, 0, 0.1, s * (z.d + 0.35));
    for (let j = -z.d; j < z.d; j += 2)
      part(
        j % 4 === 0 ? white : sand,
        0.57,
        0.13,
        1.87,
        s * (z.w + 0.35),
        0.395,
        j + 0.5,
      );
  }
}
function block(z, x, d, w, l, h, c) {
  part(c, w, h, l, x, h / 2, d);
  z.blocks.push({ x, z: d, w: w / 2, d: l / 2, h });
}
function node(z, x, d, y = 0) {
  let g = group(z.root, x, y, d);
  let a = { p: g.position, g, id: z.nodes.length };
  z.nodes.push(a);
  return a;
}
function crane(x, d, s) {
  for (let j of [-1, 1]) {
    part(0xfb9324, 1.25, 18, 1.29, x, 7, d + j * 4);
    for (let i = 0; i < 8; i++)
      part(0xffca22, 1.65, 0.37, 1.67, x, 2 * i, d + j * 4);
  }
  part(navy, 5, 2, 10, x, 16, d);
  part(0xff8f28, 26, 0.61, 2.42, x + 5 * s, 17.18, d);
  part(sand, 26, 0.53, 2.46, x + 5 * s, 19, d);
  for (let i = -7; i < 18; i += 2)
    part(sand, 0.41, 1.8, 2.42, x + i * s, 18, d);
  for (let j of [-1, 1]) part(navy, 0.1, 9, 0.1, x + 15 * s, 13, d + j * 0.7);
  part(red, 3, 1.36, 2, x + 15 * s, 8.56, d);
}
function port(z) {
  floor(z, 0x697c9d);
  part(0x245888, 250, 0.2, 250, 0, -1.15, 0);
  let sun = mesh(
    z.root,
    new T.SphereGeometry(9, 40, 24),
    new T.MeshBasicMaterial({ color: 0xffef99, fog: false }),
    12,
    11,
    -86,
  );
  sun.castShadow = false;
  for (let i = 0; i < 90; i++)
    part(
      flat(0xffb37e),
      1 + (i % 7),
      0.051,
      0.19,
      12 + sin(i * 4) * 13,
      -1,
      -34 - i * 0.63,
    );
  for (let s of [-1, 1]) {
    crane(29 * s, -21, s * -1);
    crane(32 * s, 28, s * -1);
    for (let j = -6; j <= 6; j++) {
      let h = 9 + 7 * cos(j * 7 + s);
      part(0x41496d, 8, h, 7, s * (54 + (j % 3)), h * 0.5 - 1, j * 9);
      for (let y = 1; y < h; y += 3)
        part(0xffc674, 8.3, 0.32, 6, s * (54 + (j % 3)), y, j * 9);
    }
    part(white, 0.14, 0.04, 64, 4.2 * s, 0.005, 0);
    for (let i = -30; i < 32; i += 4)
      part(sand, 0.3, 0.06, 2, s * 1.4, 0.035, i);
  }
  for (let [x, d, h, c] of [
    [-9, 19, 3.5, 0x16789e],
    [16, 18, 6.5, red],
    [8, 9, 3.5, 0x14afa3],
    [-18, 1, 6.5, 0xe7742a],
    [-7, -6, 3.5, red],
    [8, -13, 6.5, 0x16789e],
    [-18, -20, 3.5, 0x14afa3],
    [20, -19, 3.5, red],
  ]) {
    block(z, x, d, 6.5, 4, h, c);
    for (let s of [-1, 1]) {
      for (let i = -3; i <= 3; i += 0.52)
        part(c, 0.26, h, 0.19, x + i, h / 2, d + s * 2);
      for (let j = 0; j <= h; j += 3.25)
        part(navy, 6.7, 0.18, 4.25, x, j + 0.14, d);
    }
    text(z.root, "NH • 17", "#ffe895", x, 2, d + 2.13, 3.1, 0.82);
  }
  for (let [x, d] of [
    [-15, 12],
    [15, -2],
    [-5, -24],
  ]) {
    let a = node(z, x, d);
    a.signal = ring(a.g, rose, 2.1, 0.094, 0, 0.12, 0);
    cyl(a.g, navy, 1.46, 0.22, 0, 0.11, 0);
    let cage = (a.cage = group(a.g));
    for (let j = 0; j < 10; j++)
      cyl(
        cage,
        rose,
        0.043,
        2.83,
        cos((j * PI) / 5) * 1.34,
        1.63,
        sin((j * PI) / 5) * 1.34,
      );
    cyl(cage, trim, 1.5, 0.23, 0, 3.13, 0);
    ring(cage, gold, 1.5, 0.053, 0, 3.14, 0);
    let f = figure(CIVILIAN, a.id);
    a.g.add(f.g);
    f.g.position.y = 0.23;
    z.motions.push((t) => pose(f, t + a.id));
  }
  text(z.root, "PIER   17", "#ffe774", 0, 5, -31, 10, 2);
  for (let s of [-1, 1]) part(navy, 0.38, 6, 0.38, s * 4.8, 3, -31.2);
}
function skyway(z) {
  for (let i = 0; i < gates.length; i++) {
    let [x, d, y] = gates[i],
      w = i === 0 || i === 8 ? 10 : 8,
      l = i === 0 ? 10 : 7.6;
    const moving = [2, 4, 6, 7].includes(i);
    if (moving) bake(z.root);
    const pad = { x, z: d, h: y, w: w / 2, d: l / 2 };
    z.platforms.push(pad);
    const body = moving ? group(z.root) : z.root;
    part(navy, w, 1.93, l, x, y - 1.27, d);
    part(0x84aecb, w, 0.32, l, x, y - 0.16, d);
    part(ice, w + 0.03, 0.113, l + 0.03, x, y - 0.52, d);
    for (let s of [-1, 1]) {
      part(white, 0.49, 0.1, l, x + s * (w / 2 - 0.25), y + 0.05, d);
      part(sand, w - 0.9, 0.086, 0.36, x, y + 0.03, d + s * (l / 2 - 0.21));
      for (let j = -3; j <= 3; j++)
        nub(white, x + s * (w / 2 - 0.26), y + 0.091, d + j, 0.166);
      for (let j of [-1, 1]) {
        part(
          trim,
          1.51,
          2.2,
          1.55,
          x + s * (w / 2 - 0.02),
          y - 1.44,
          d + j * 2,
        );
        part(
          ice,
          1.35,
          0.33,
          1.41,
          x + s * (w / 2 - 0.02),
          y - 2.64,
          d + j * 2,
        );
      }
    }
    if (i < gates.length - 1) {
      const [nx, nd] = gates[i + 1],
        angle = Math.atan2(nx - x, d - nd);
      for (let j = 0; j < 2; j++)
        for (let s of [-1, 1]) {
          let u = s * 0.42,
            v = -1.66 - j * 0.72;
          box(
            body,
            flat(0xfff3b2),
            1.08,
            0.063,
            0.25,
            x + u * cos(angle) - v * sin(angle),
            y + 0.036,
            d + u * sin(angle) + v * cos(angle),
          ).rotation.y = -angle - s * 0.58;
        }
    }
    if (i) {
      let a = node(z, x, d, y);
      if (moving) {
        bake(body);
        z.motions.push((t) => {
          body.position.x =
            (i === 2 ? 0.86 : 1.45) * sin(t * (0.91 + i * 0.057));
          pad.x = a.p.x = x + body.position.x;
        });
      }
      a.signal = ring(a.g, gold, 1.9, 0.146, 0, 2, 0);
      a.signal.rotation.x = 0;
      text(a.g, String(i).padStart(2, "0"), "#ffe571", 0, 4.49, 0, 1.43, 0.85);
      let orb = mesh(
        a.g,
        geo("diamond", () => new T.OctahedronGeometry(0.455)),
        gold,
        0,
        1.5,
        0,
      );
      a.orb = orb;
      z.motions.push((t) => {
        orb.rotation.y = t * 2;
        orb.position.y = 1.52 + 0.22 * sin(t * 3);
      });
    }
  }
  for (let j = 0; j < 44; j++) {
    let x = sin(j * 16) * (45 + j),
      d = cos(j * 16) * 88,
      y = -15 - 7 * cos(j);
    part(flat(0xecfaff), 22, 6, 14, x, y, d);
    part(flat(0xffffff), 13, 4, 12, x, y + 4, d);
  }
  for (let j = 0; j < 13; j++) {
    let x = (j % 2 ? 1 : -1) * (14 + (j % 4) * 2),
      d = 32 - 7 * j;
    part(flat(0xedf7ff), 15, 3, 9, x, -8, d);
    part(flat(0xffffff), 7, 2, 6, x, -6, d);
  }
  for (let i = 0; i < 9; i++) {
    let s = i % 2 ? 1 : -1,
      x = s * (24 + (i % 3) * 8),
      d = 41 - 13 * i,
      y = 3 + sin(i) * 6;
    part(white, 1.15, 36, 1.2, x, y - 18, d);
    part(0x39bade, 2.43, 2.31, 2.1, x, y, d);
    let rotor = group(z.root, x, y, d + 1.56);
    for (let j = 0; j < 3; j++) {
      let arm = group(rotor);
      arm.rotation.z = (j * TAU) / 3;
      box(arm, white, 0.83, 9, 0.42, 0, 4.5, 0);
      box(arm, red, 0.86, 1.31, 0.45, 0, 8.4, 0);
    }
    cyl(rotor, navy, 0.87, 1, 0, 0, 0).rotation.x = PI / 2;
    z.motions.push((t) => (rotor.rotation.z = t * 0.74 + i));
  }
}
function frost(z) {
  floor(z, 0xc4e1ef);
  part(0x507198, 10, 0.047, 90, 0, 0, 0);
  for (let j = -43; j <= 43; j += 4) {
    for (let s of [-1, 1]) {
      part(white, 0.16, 0.035, 3, s * 4.54, 0.027, j);
      part(0x223c6a, 0.26, 0.043, 3.94, s * 1.56, 0.027, j);
      let x = s * (19 + Math.abs(sin(j)) * 4),
        h = 5 + cos(j) * 2;
      part(0x557cab, 6, h + 3, 5, x + s * 1.6, h / 2, j);
      part(white, 6, 0.54, 5, x + s * 1.6, h + 1.73, j);
      for (let i = 0; i < 4; i++) {
        part(
          i === 3 ? white : 0x186370,
          4 - i,
          1.8,
          4 - i,
          x,
          h + 1.63 + i * 1.48,
          j,
        );
        part(white, 4.19 - i, 0.45, 4.19 - i, x, h + 2.45 + i * 1.48, j);
      }
      if (j % 3 === 0) {
        part(navy, 0.3, 2, 0.3, s * 6, 1, j);
        part(gold, 0.54, 0.57, 0.54, s * 6, 2.24, j);
      }
    }
  }
  for (let j = 0; j < 21; j++) {
    let x = 63 * sin(j),
      d = 78 * cos(j),
      h = 18 + 18 * Math.abs(sin(j * 2.3));
    cyl(z.root, 0x7f99bd, 19, h, x, h / 2 - 1, d, 2, 6);
    cyl(z.root, white, 8, h * 0.42, x, h * 0.83 - 1, d, 1, 6);
  }
  for (let [i, d] of [20, -2, -24].entries()) {
    for (let s of [-1, 1]) part(0x2c4b78, 0.66, 6, 0.86, s * 7, 3, d);
    part(0xf78f25, 14.68, 0.62, 0.93, 0, 6, d);
    text(z.root, "PASS  0" + (i + 1), "#9affff", 0, 6.2, d + 0.55, 6.5, 1.4);
  }
  text(z.root, "OUTPOST", "#ffce48", 0, 4.3, -43, 9, 2);
  part(0x234679, 20, 6, 3, 0, 3, -45);
  part(white, 20.33, 0.48, 3.31, 0, 6, -45);
  let rover = node(z, 0, 36);
  z.rover = rover;
  let g = group(rover.g);
  box(g, 0xff8716, 2.56, 1.1, 3.19, 0, 1, 0, 0.19);
  box(g, navy, 2.32, 0.59, 2.7, 0, 1.72, 0, 0.13);
  box(g, ice, 2.4, 0.19, 2.74, 0, 1.77, 0);
  box(g, sand, 2.55, 0.17, 2.89, 0, 2.07, 0);
  for (let s of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      cyl(
        g,
        navy,
        0.535,
        0.41,
        s * 1.22,
        0.54,
        j * 1.09,
        undefined,
        14,
      ).rotation.z = PI / 2;
      cyl(
        g,
        sand,
        0.319,
        0.47,
        s * 1.23,
        0.54,
        j * 1.09,
        undefined,
        14,
      ).rotation.z = PI / 2;
      cyl(g, sand, 0.204, 0.127, s * 0.82, 2.2, j);
    }
    box(g, rose, 0.57, 0.24, 0.169, s * 0.67, 1.24, 1.61);
  }
  fuse(g);
  shade(g, 4.7, 5.38);
  rover.signal = ring(rover.g, mint, 6.5, 0.064, 0, 0.115, 0);
  let snow = new Float32Array(3000);
  for (let j = 0; j < snow.length; j++)
    snow[j] = (Math.random() - 0.5) * [44, 26, 110][j % 3];
  let geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.BufferAttribute(snow, 3));
  let flakes = new T.Points(
    geom,
    new T.PointsMaterial({ size: 0.145, color: 0xffffff }),
  );
  z.root.add(flakes);
  z.motions.push((t) => {
    for (let i = 1; i < snow.length; i += 3)
      snow[i] = 21 - ((t * 3.55 + i * 7.13) % 24);
    geom.attributes.position.needsUpdate = true;
    flakes.position.x = sin(t) * 2;
  });
}
function forge(z) {
  floor(z, 0x474464);
  part(flat(0xf65415), 200, 0.3, 200, 0, -1.68, 0);
  for (let i = 0; i < 98; i++)
    part(
      flat(0xffae1d),
      12,
      0.21,
      2,
      sin(i * 23) * 58,
      -1.47,
      cos(i * 13) * 58,
    );
  for (let j = -4; j <= 4; j++)
    for (let s of [-1, 1]) {
      let h = 14 + 7 * cos(j * 2.4);
      part(navy, 5, h, 6, 24 * s, h / 2 - 1, j * 9);
      for (let i = 0; i < 5; i++)
        part(
          i % 2 ? trim : flat(0xff9327),
          5.2,
          0.58,
          6.3,
          24 * s,
          h * 0.18 * i,
          j * 9,
        );
      part(0xe64b23, 6, 1, 7, s * 24, h - 1, j * 9);
    }
  for (let s of [-1, 1]) {
    part(trim, 2, 16, 2, s * 12, 7, -26);
    for (let i = 0; i < 3; i++)
      part(sand, 2.23, 0.43, 2.23, s * 12, 3 + 5 * i, -26);
    part(0xff7744, 0.53, 0.065, 46, s * 15, 0.013, 0);
  }
  part(navy, 26, 1, 2, 0, 14, -26);
  text(z.root, "C A L D E R A", "#ffbc59", 0, 13.38, -24.9, 16, 2.45);
  for (let [i, [word, x, d, c]] of [
    ["Sun", 0, -17, 0xffac23],
    ["Moon", -11, 3, 0x58eaff],
    ["Star", 11, 3, 0xeb80ff],
  ].entries()) {
    let a = node(z, x, d);
    a.label = word;
    a.color = flat(c);
    cyl(a.g, navy, 2.31, 0.21, 0, 0.11, 0);
    a.signal = ring(a.g, a.color, 2.24, 0.12, 0, 0.21, 0);
    let crystal = mesh(
      a.g,
      geo("jewel", () => new T.OctahedronGeometry(1.18)),
      a.color,
      0,
      1.74,
      0,
    );
    text(a.g, word.toUpperCase(), "#" + c.toString(16), 0, 3.88, 0, 3.51, 1.04);
    z.motions.push((t) => {
      crystal.rotation.y = t * 1.68;
      crystal.position.y = 1.77 + 0.18 * sin(t * 2 + i);
    });
  }
  z.sweeps = [0, 1].map((i) => {
    let g = group(z.root, 0, 0, 0);
    box(g, rose, 33, 0.24, 0.28, 0, 0.62, 0);
    box(g, flat(0xffedd1), 33, 0.082, 0.301, 0, 0.625, 0);
    for (let s of [-1, 1]) box(g, trim, 1.24, 1.52, 1.28, s * 16.51, 0.77, 0);
    return g;
  });
}
function orbit(z) {
  floor(z, 0x263057);
  for (let r of [4, 9, 16])
    ring(z.root, r === 9 ? ice : flat(0xbd82ff), r, 0.078, 0, 0.079, 0);
  for (let j = 0; j < 16; j++) {
    let a = (TAU * j) / 16,
      x = cos(a) * 30,
      d = sin(a) * 30;
    part(navy, 4, 19, 4, x, 2, d);
    part(trim, 4.6, 1.2, 4.6, x, 10, d);
    part(flat(0xaf7bff), 4.62, 0.32, 4.62, x, 9, d);
    part(ice, 0.42, 8, 0.42, x, 13, d);
  }
  let planet = mesh(
    z.root,
    new T.SphereGeometry(15, 48, 36),
    0x8951ce,
    -24,
    18,
    -67,
  );
  planet.castShadow = false;
  let halo = ring(z.root, flat(0xffbfa3), 20, 0.89, -24, 18, -67);
  halo.rotation.z = 0.4;
  halo.rotation.x = 1.31;
  let stars = [];
  for (let i = 0; i < 1500; i++)
    stars.push(
      ...V(Math.random() - 0.5, Math.random() - 0.18, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(99)
        .toArray(),
    );
  let geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
  z.root.add(
    new T.Points(geom, new T.PointsMaterial({ color: 0xffeaff, size: 0.26 })),
  );
  let gate = group(z.root, 0, 8, -24);
  for (let i = 0; i < 4; i++)
    ring(
      gate,
      i % 2 ? ice : flat(0xb463ff),
      5.4 + i * 0.71,
      0.12,
      0,
      0,
      0,
    ).rotation.x = 0;
  for (let j = 0; j < 12; j++) {
    let a = (j * TAU) / 12;
    box(
      gate,
      metal(0xbad6ff),
      2,
      1.19,
      1.15,
      cos(a) * 6.66,
      sin(a) * 6.66,
      0,
    ).rotation.z = a;
  }
  z.motions.push((t) => (gate.rotation.z = t * 0.23));
  for (let [x, d] of [
    [-13, -11],
    [13, -11],
    [13, 10],
    [-13, 10],
  ]) {
    let a = node(z, x, d);
    cyl(a.g, navy, 1.49, 0.35, 0, 0.18, 0);
    a.light = group(a.g);
    for (let i = 0; i < 4; i++)
      ring(a.light, i % 2 ? ice : gold, 0.735, 0.113, 0, 0.62 + i * 0.76, 0);
    cyl(a.light, gold, 0.428, 3, 0, 1.83, 0);
    a.signal = ring(a.g, gold, 2.03, 0.09, 0, 0.128, 0);
    let beam = cyl(a.light, ice, 0.049, 16, 0, 8, 0);
    z.motions.push(
      (t) => (beam.scale.x = beam.scale.z = 1.18 + 0.56 * sin(6 * t)),
    );
  }
}
export function armor(f) {
  const core = mesh(
    f.body,
    geo("orbit", () => new T.TorusGeometry(0.23, 0.015, 6, 30, 5.2)),
    flat(0xffca72),
    0,
    1.24,
    0.321,
  );
  let shield = mesh(
    f.g,
    new T.SphereGeometry(1.56, 22, 16),
    new T.MeshBasicMaterial({
      color: 0x37eaff,
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
      wireframe: true,
    }),
    0,
    1.32,
    0,
  );
  shield.visible = false;
  return { core, shield };
}
// The Lost Minute districts share the city's batched plastic brick geometry.
function heights(z) {
  floor(z, 0x374275);
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48,
      r = 42 + 13 * sin(i * 8) ** 2,
      x = r * cos(a),
      d = r * sin(a),
      y = 9 + 17 * cos(i * 23);
    part([0x372a61, 0x212547, 0x25255a][i % 3], 7, 60, 7, x, y - 30, d);
    part(i % 3 ? ice : rose, 7.2, 0.25, 7.2, x, y, d);
    for (let j = 0; j < 9; j++) {
      if ((j + i) % 5 === 0) continue;
      part(
        (i + j) % 3 ? flat(0x8da2ed) : gold,
        7.05,
        0.36,
        7.05,
        x,
        y - 2 - j * 2,
        d,
      );
    }
  }
  for (const s of [-1, 1]) {
    for (const b of [-1, 1]) {
      let x = 20 * s,
        d = 22 * b;
      part(navy, 3, 13, 3, x, 6.5, d);
      for (let i = 0; i < 6; i++)
        part(i % 2 ? rose : ice, 3.15, 0.18, 3.15, x, 1 + i * 2, d);
      const antenna = group(z.root, x, 13, d);
      for (let j = 0; j < 2; j++)
        box(antenna, white, 7, 0.25, 0.3, 0, j * 0.66, 0);
      cyl(antenna, trim, 0.24, 3, 0, 0.75, 0);
      cyl(antenna, rose, 0.18, 0.53, 0, 2.45, 0);
      z.motions.push((t) => (antenna.rotation.y = t * s * 0.73));
    }
    for (const b of [-1, 1]) block(z, s * 7, b * 7, 4.2, 3, 1.65, 0x516492);
    for (let j = -23; j < 24; j += 4)
      part(s < 0 ? rose : ice, 0.21, 0.055, 2.74, s * 17.2, 0.034, j);
  }
  for (const r of [3.9, 4.34, 5.1]) ring(z.root, ice, r, 0.046, 0, 0.035, 0);
  const clock = group(z.root, 0, 9, -29);
  cyl(clock, navy, 5.4, 0.5, 0, 0, 0).rotation.x = PI / 2;
  for (let j = 0; j < 12; j++) {
    let a = (j * PI) / 6;
    box(
      clock,
      j % 3 ? ice : gold,
      0.29,
      0.86,
      0.1,
      4.62 * sin(a),
      4.62 * cos(a),
      0.34,
    ).rotation.z = -a;
  }
  for (let [length, angle] of [
    [2.6, (6.28 * PI) / 6],
    [3.82, (17 * PI) / 30],
  ]) {
    box(
      clock,
      white,
      0.24,
      length,
      0.14,
      (sin(angle) * length) / 2,
      (cos(angle) * length) / 2,
      0.42,
    ).rotation.z = -angle;
  }
  text(z.root, "HARBOR FM", "#65efff", 0, 2, -28.3, 9, 1.82);
}
function garden(z) {
  floor(z, 0x80ad86);
  for (let s of [-1, 1]) {
    for (let d = -30; d <= 30; d += 6) {
      let h = 6 + 2 * sin(d * 7);
      part(0x714133, 1.6, h, 1.6, s * 25, h / 2, d);
      for (let j = 0; j < 3; j++)
        part(
          [0x146654, 0x22a464, 0x79ca4a][j],
          8 - 1.92 * j,
          2.8,
          7 - 1.23 * j,
          s * 25,
          h + 2 * j,
          d,
        );
      for (let j = 0; j < 7; j++)
        part(
          [rose, white, gold][j % 3],
          0.49,
          0.53,
          0.51,
          s * (21.75 + sin(j) * 0.58),
          0.32,
          d + cos(j) * 2,
        );
    }
    for (let j of [-1, 1]) {
      const x = s * 8,
        d = j * 8;
      block(z, x, d, 5, 4, 1.15, 0xe1c58c);
      for (let i = 0; i < 5; i++) {
        let px = x + i - 2;
        part(0x298e59, 0.88, 0.56, 3.55, px, 1.28, d);
        for (let b of [-1, 1])
          nub(i % 2 ? 0xff5982 : 0xffcc45, px, 1.56, d + b * 0.99, 0.34);
      }
    }
    part(0xeddcb1, 0.19, 0.028, 51, s * 3, 0.022, 0);
    for (let i = 0; i < 7; i++)
      part(0x39a783, 2.6, 1.33, 3.7, s * 20, 0.6, -23 + i * 7.5);
  }
  for (let j = -24; j <= 24; j += 12) {
    const arch = ring(z.root, 0xe9eee0, 25, 0.27, 0, 0, j);
    arch.rotation.x = 0;
    cyl(z.root, 0x115053, 0.3, 56, 0, 24.9, 0).rotation.x = PI / 2;
    const bell = group(z.root, 0, 22, j);
    cyl(bell, 0xffae23, 1.34, 2.5, 0, -1, 0, 0.65);
    cyl(bell, gold, 1.5, 0.31, 0, -2.26, 0);
    z.motions.push((t) => (bell.rotation.z = sin(t * 1.8 + j) * 0.3));
  }
  for (let i = -7; i <= 7; i++)
    part(0x218250, 3.35, 5 + 2 * cos(i * 3), 3, i * 3.3, 1, -29);
  text(z.root, "BELL GARDEN", "#fcde65", 0, 5, -27, 13, 2.45);
}
function vault(z) {
  floor(z, 0x1e425b);
  for (let s of [-1, 1]) {
    for (let j = -24; j <= 24; j += 6) {
      part(0x0f2139, 2, 13, 3, s * 24, 5, j);
      part(ice, 0.16, 9, 0.34, s * 22.94, 5, j);
      part(0x2d6d79, 3, 1.42, 5.95, s * 24, 12, j);
    }
    for (let i = 0; i < 3; i++)
      cyl(
        z.root,
        i === 1 ? 0xf29929 : 0x268990,
        0.62,
        60,
        s * 23,
        2.5 + i * 2,
        0,
      ).rotation.x = PI / 2;
    for (const b of [-1, 1]) {
      block(z, s * 8, b * 8, 5, 5, 1.76, 0x2b6983);
      part(mint, 5.02, 0.125, 5.02, s * 8, 1.59, b * 8);
    }
    for (let i = 0; i < 8; i++)
      part(s > 0 ? mint : gold, 0.27, 0.039, 3.38, s * 3, 0.02, i * 6 - 21);
  }
  for (const d of [-29, 29]) {
    part(navy, 56, 22, 1, 0, 8, d);
    const wheel = group(z.root, 0, 8, d - Math.sign(d));
    for (let i = 0; i < 12; i++) {
      let a = (i * PI) / 6;
      box(
        wheel,
        0x377e93,
        1.8,
        4.85,
        0.64,
        sin(a) * 4,
        cos(a) * 4,
        0,
      ).rotation.z = 0.3 - a;
    }
    for (const r of [1.9, 6.9, 7.3])
      ring(wheel, mint, r, 0.136, 0, 0, 0).rotation.x = 0;
    z.motions.push((t) => (wheel.rotation.z = t * 0.42));
  }
  text(z.root, "TIDE VAULT", "#65ffee", 0, 2, -26.9, 10, 2.2);
}
