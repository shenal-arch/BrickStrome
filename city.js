import {CIVILIAN} from "./cast.js";
import {
  T,
  scene,
  renderer,
  camera,
  PI,
  TAU,
  sin,
  cos,
  group,
  mesh,
  box,
  cyl,
  paint,
  decal,
  mat,
  flat,
  shade,
  ring,
  fuse,
  V,
  geo,
} from "./kit.js";
import { figure, pose } from "./figures.js";
const white = 0xfff1cb,
  yellow = 0xffb30b,
  steel = 0x264260,
  night = 0x102340,
  cyan = 0x14eaff;
let seed = 833;
export const rand = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const pick = (a) => a[Math.floor(rand() * a.length)];
export const obstacles = [],
  buildings = [],
  pads = [],
  cars = [],
  people = [],
  crates = [],
  studs = [],
  secrets = [],
  stations = [],
  generators = [],
  plazas = [],
  lamps = [];
scene.fog = new T.FogExp2(0xade5ff, 0.0125);
const sky = mesh(
  scene,
  new T.SphereGeometry(198, 32, 28),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;
 void main(){
 vec3 n=normalize(v);
 vec3 c=mix(vec3(.76,.94,1.),vec3(.033,.4,.95),smoothstep(-.1,.52,n.y));
 c=mix(c,vec3(.028,.16,.63),smoothstep(.5,1.,n.y));
 c+=vec3(.8,.54,.28)*pow(max(dot(n,normalize(vec3(-.5,.53,-.55))),0.),12.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  }),
);
sky.castShadow = false;
sky.frustumCulled = false;
const hemi = new T.HemisphereLight(0xe3f4ff, 0xc4cef5, 1.75);
scene.add(hemi);
const sun = new T.DirectionalLight(0xffebc9, 2.43);
sun.castShadow = true;
scene.add(sun, sun.target);
Object.assign(sun.shadow.camera, {
  left: -26,
  right: 26,
  bottom: -26,
  top: 26,
  near: 1,
  far: 125,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.00031;
sun.shadow.normalBias = 0.025;
const rim = new T.DirectionalLight(0xbadfff, 1.14);
rim.position.set(1, 2, -4);
scene.add(rim);
export function lightAt(p) {
  sky.position.copy(camera.position);
  sun.position.copy(p).add(V(-32, 57, 23));
  sun.target.position.copy(p);
  sun.target.updateMatrixWorld();
}
const batches = new Map(),
  dummy = new T.Object3D();
export function part(c, w, h, d, x, y, z, stud = false) {
  const key = [
    Math.floor(x / 36),
    Math.floor(z / 36),
    stud,
    +!!c.isMaterial,
  ].join();
  if (!batches.has(key))
    batches.set(key, { stud, flat: !!c.isMaterial, items: [] });
  batches.get(key).items.push([c, w, h, d, x, y, z]);
}
export const nub = (c, x, y, z, r = 0.213) =>
  part(c, r, 0.103, r, x, y + 0.051, z, true);
export function bake(parent = scene) {
  for (const { items, stud, flat } of batches.values()) {
    let m = new T.InstancedMesh(
      stud
        ? geo("stud", () => new T.CylinderGeometry(1, 1, 1, 10))
        : geo("box", () => new T.BoxGeometry()),
      flat
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({ roughness: 0.61 }),
      items.length,
    );
    items.forEach(([c, w, h, d, x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, c.color || new T.Color(c));
    });
    m.castShadow = !flat && !stud;
    m.receiveShadow = true;
    parent.add(m);
  }
  batches.clear();
}
function sign(text, col, w, h, x, y, z, rot = 0) {
  let tex = paint(1024, 176, (c, W, H) => {
    c.fillStyle = col;
    c.fillRect(0, 0, W, H);
    c.font = "900 126px Arial";
    c.fillStyle = "#fff9da";
    c.textAlign = "center";
    c.fillText(text, W / 2, 136, 966);
    c.fillRect(14, 14, 10, 148);
    c.fillRect(1000, 14, 10, 148);
  });
  const m = decal(scene, tex, w, h, x, y, z);
  m.rotation.y = rot;
  m.material.transparent = false;
}
function tree(x, z) {
  obstacles.push({ x, z, w: 0.55, d: 0.55, h: 4.3 });
  part(0x875036, 0.51, 2.56, 0.51, x, 1.28, z);
  part(0xed9253, 1.68, 0.45, 1.68, x, 0.225, z);
  part(0x684237, 1.51, 0.11, 1.51, x, 0.48, z);
  let h = 2.4 + rand() * 0.68;
  for (let i = -1; i <= 1; i++) {
    let c = i === 0 ? 0x7acb23 : 0x24aa56;
    part(
      c,
      1.56,
      1.59,
      1.78,
      x + i * 0.62,
      h - Math.abs(i) * 0.54,
      z + i * 0.24,
    );
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        nub(
          c,
          x + i * 0.62 + a * 0.36,
          h + 0.795 - Math.abs(i) * 0.54,
          z + i * 0.24 + b * 0.4,
        );
  }
  part(0x9ed931, 1.27, 0.65, 1.32, x, h + 1, z);
  for (let a of [-1, 1])
    for (let b of [-1, 1]) nub(0x9ed931, x + a * 0.32, h + 1.327, z + b * 0.32);
}
function lamp(x, z, s) {
  obstacles.push({ x, z, w: 0.13, d: 0.13, h: 4.3 });
  part(steel, 0.39, 0.55, 0.39, x, 0.28, z);
  part(steel, 0.16, 4.66, 0.16, x, 2.4, z);
  part(steel, 1.76, 0.16, 0.23, x + s * 0.8, 4.77, z);
  part(yellow, 0.91, 0.17, 0.48, x + s * 1.33, 4.74, z);
  part(flat(0xfff8cd), 0.8, 0.11, 0.44, x + s * 1.33, 4.61, z);
  if (rand() < 0.67) {
    part(steel, 0.58, 1.32, 0.38, x, 3, z);
    for (let i = 0; i < 3; i++)
      part(
        flat([0xff3838, 0xffb60b, 0x22ffaa][i]),
        0.28,
        0.26,
        0.41,
        x,
        3.4 - i * 0.38,
        z,
      );
  }
}
function wall(x, z) {
  const g = group(scene, x, 0, z);
  for (let i = 0; i < 4; i++) {
    let n = i % 2 ? 4 : 3;
    for (let j = 0; j < n; j++) {
      let w = 4.32 / n,
        u = (j - (n - 1) / 2) * w,
        c = i === 3 ? 0xffca12 : i % 2 ? 0xd84434 : 0xf78037;
      box(g, c, w - 0.027, 0.405, 1.17, u, i * 0.43 + 0.215, 0);
      if (i === 3)
        for (let s of [-1, 1])
          for (let b of [-1, 1])
            cyl(
              g,
              c,
              0.162,
              0.105,
              u + s * 0.26,
              1.77,
              b * 0.262,
              undefined,
              10,
            );
    }
  }
  for (let i = -1; i <= 1; i++)
    for (let s of [-1, 1])
      for (let a of [-1, 1]) {
        box(
          g,
          0xfff8df,
          0.483,
          0.185,
          0.048,
          i * 1.3 + a * 0.159,
          0.858,
          s * 0.597,
        ).rotation.z = a * 0.84;
      }
  fuse(g);
  shade(g, 6, 2.34);
  crates.push({
    g,
    p: g.position,
    h: 1.74,
    hp: 53,
    kind: 3,
    id: crates.length,
    w: 2.16,
    d: 0.6,
  });
}
function crate(x, z, y = 0, kind = 0) {
  let g = group(scene, x, y, z),
    c = [0xdf6735, 0x4594ba, 0xbd3a89][kind],
    h = kind === 2 ? 2.36 : 1.29;
  box(g, night, 1.31, h - 0.1, 1.31, 0, h / 2, 0);
  for (let i of [-1, 1]) {
    box(g, c, 1.47, 0.224, 1.47, 0, h / 2 + i * (h / 2 - 0.112), 0);
    for (let j of [-1, 1]) {
      box(g, c, 0.221, h, 0.221, i * 0.586, h / 2, j * 0.586);
      cyl(g, c, 0.18, 0.121, i * 0.362, h + 0.06, j * 0.362, undefined, 10);
      if (!kind)
        box(g, 0xffb133, 1.44, 0.16, 0.113, 0, h / 2, j * 0.673).rotation.z =
          i * 0.61;
    }
  }
  if (kind)
    for (let i = 0; i < 3; i++)
      box(
        g,
        kind === 2 ? flat(0xff66f2) : 0x5efcb3,
        1.348,
        0.13,
        1.348,
        0,
        h / 2 + (i - 1) * h * 0.188,
        0,
      );
  fuse(g);
  shade(g, 2.88, 2.88);
  let cobj = {
    g,
    p: g.position,
    h,
    hp: kind === 2 ? 105 : kind === 1 ? 20 : 28,
    kind,
    id: crates.length,
  };
  crates.push(cobj);
  if (kind === 2) generators.push(cobj);
}
const studGeo = new T.CylinderGeometry(0.222, 0.222, 0.126, 16);
function coin(x, y, z, rare = false) {
  let g = group(scene, x, y, z),
    c = rare ? 0x00d2ff : 0xffc006;
  mesh(g, studGeo, c);
  cyl(g, rare ? 0x3985ff : 0xffe762, 0.149, 0.065, 0, 0.079, 0, 0.149, 16);
  fuse(g);
  let obj = { g, p: g.position.clone(), id: studs.length, rare };
  studs.push(obj);
  if (rare) secrets.push(obj);
}
const facades = [
  0xdc5134, 0x1b8fbc, 0xffc464, 0xdd6952, 0x219f9c, 0x7c8bd1, 0xdb5942,
  0xff9c32, 0x278cbb, 0xd5544c, 0x00a1c8, 0xffc54d,
];
const shops = [
  "ARCADE",
  "METRO",
  "PIZZA",
  "RECORDS",
  "BANK",
  "ROBOTECH",
  "CAFE",
  "BOOKS",
  "HOTEL",
  "CINEMA",
  "MARKET",
  "TAXI",
];
const signs = [
  "#e83436",
  "#08729a",
  "#d53323",
  "#822b93",
  "#004ba1",
  "#e8305e",
  "#d52a20",
  "#197473",
];
function building(x, z, index) {
  const c = facades[index],
    floors = [4, 6, 5, 3, 4, 2, 5, 3, 3, 2, 5, 4][index],
    h = 4 + floors * 2.85;
  buildings.push({ x, z, h, w: 8.41, d: 8.41 });
  part(c, 16.35, h, 16.35, x, h / 2 - 0.1, z);
  part(steel, 16.61, 3.85, 16.61, x, 1.92, z);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      part(white, 0.66, h, 0.66, x + i * 7.91, h / 2 - 0.13, z + j * 7.91);
  for (let y of [3.85, h - 0.22]) part(white, 16.86, 0.42, 16.86, x, y, z);
  for (let side = 0; side < 4; side++) {
    let dx = [0, 1, 0, -1][side],
      dz = [1, 0, -1, 0][side];
    const face = (co, w, ht, d, u, y, f) =>
      part(
        co,
        dx ? d : w,
        ht,
        dx ? w : d,
        x + u * dz + dx * f,
        y,
        z - u * dx + dz * f,
      );
    for (let i = -3; i <= 3; i++) {
      face(0x3784a3, 1.81, 2.83, 0.07, i * 2.17, 1.58, 8.331);
      face(0x72daff, 1.81, 0.27, 0.07, i * 2.17, 2.189, 8.38);
      face(white, 0.182, 3.29, 0.28, i * 2.17 - 1.055, 1.68, 8.372);
      face(
        i % 2 === 0 ? white : 0xef3835,
        2.16,
        0.26,
        1.31,
        i * 2.16,
        3.12,
        8.865,
      );
    }
    for (let y = 0; y < floors; y++) {
      const cy = 5.48 + y * 2.85;
      if (index % 2) face(0x206297, 15.37, 2.17, 0.118, 0, cy, 8.19);
      for (let i = -2; i <= 2; i++) {
        const u = i * 3.05;
        face(steel, 2.27, 1.97, 0.14, u, cy, 8.23);
        const lit = rand() < 0.115;
        face(
          lit ? 0xffce68 : pick([0x2675ab, 0x58b7d5, 0x379ed1]),
          1.987,
          1.7,
          0.087,
          u,
          cy,
          8.326,
        );
        face(lit ? 0xffed9b : 0x90e5fc, 1.98, 0.256, 0.05, u, cy + 0.51, 8.39);
        face(steel, 0.106, 1.81, 0.094, u, cy, 8.391);
        face(
          index % 2 ? skyTrim : white,
          2.47,
          0.168,
          0.326,
          u,
          cy - 1.021,
          8.318,
        );
      }
    }
    sign(
      shops[index],
      signs[index % 8],
      7,
      1.19,
      x + dx * 8.543,
      3.94,
      z + dz * 8.543,
      (side * PI) / 2,
    );
    for (let i = -10; i <= 10; i++)
      nub(white, x + i * 0.75 * dz + dx * 8, h, z - i * 0.75 * dx + dz * 8);
  }
  part(0x7c9db6, 15.42, 0.05, 15.42, x, h, z);
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++)
      if ((i + j) % 2 === 0) nub(0x81a4ba, x + i * 1.32, h, z + j * 1.32);
  for (let s of [-1, 1]) {
    part(steel, 2.31, 0.62, 1.54, x + s * 5.4, h + 0.31, z - 5.9);
    for (let j = -2; j <= 2; j++)
      part(
        0x99b5c3,
        0.226,
        0.71,
        1.35,
        x + s * 5.4 + j * 0.38,
        h + 0.355,
        z - 5.9,
      );
  }
  const side = z > 0 ? 1 : -1;
  const pad = group(scene, x, 0.08, z + 10.3 * side);
  cyl(pad, steel, 1.42, 0.119, 0, 0, 0);
  ring(pad, flat(cyan), 1.21, 0.083, 0, 0.099, 0);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      box(
        pad,
        flat(0xfffbad),
        0.86,
        0.063,
        0.182,
        i * 0.32,
        0.111,
        j * 0.32,
      ).rotation.y = -i * side * 0.68;
  pads.push({ p: pad.position, x, z: z + side * 5, h });
  for (let s of [-1, 1])
    for (let k = 1; k <= 3; k++)
      coin(x + s * (1 + k), h + 0.68, z + side * 4.81);
  if ((x === -16 && z === 16) || (x === 16 && z === -16)) {
    let g = group(scene, x, h, z);
    cyl(g, night, 1.22, 0.36, 0, 0.18, 0);
    cyl(g, steel, 0.699, 1.37, 0, 0.93, 0);
    cyl(g, white, 0.226, 2.68, 0, 2.37, 0);
    let lights = [];
    for (let i = 0; i < 3; i++)
      lights.push(
        ring(
          g,
          flat(0xff518f),
          0.916 - i * 0.179,
          0.092,
          0,
          1.55 + i * 0.351,
          0,
        ),
      );
    mesh(g, new T.OctahedronGeometry(0.514), flat(cyan), 0, 3.68, 0);
    stations.push({
      g,
      p: g.position,
      lights,
      pad: pads.at(-1),
      id: stations.length,
    });
  }
  if (index % 2 === 0) coin(x + 6.65, h + 0.77, z - 6.52, true);
}
const skyTrim = 0x8cd6e4;
function car(i) {
  let g = group(scene),
    c = [yellow, 0xf13e39, 0x22c4bf, 0x5943cf, 0xf3f1cc][i % 5];
  box(g, night, 1.85, 0.33, 3.591, 0, 0.387, 0);
  box(g, c, 1.96, 0.55, 3.73, 0, 0.712, 0, 0.074);
  box(g, 0x173756, 1.68, 0.731, 2.017, 0, 1.204, -0.177);
  box(g, 0x56b4db, 1.622, 0.54, 2.083, 0, 1.221, -0.177);
  box(g, c, 1.804, 0.17, 2.14, 0, 1.612, -0.177);
  if (i % 5 === 0) box(g, white, 0.737, 0.23, 0.398, 0, 1.796, -0.117);
  for (let s of [-1, 1]) {
    for (let j of [-1, 1]) {
      cyl(
        g,
        0x131928,
        0.394,
        0.268,
        s * 0.911,
        0.391,
        j * 1.182,
        undefined,
        12,
      ).rotation.z = PI / 2;
      cyl(
        g,
        0xbbcccd,
        0.199,
        0.28,
        s * 0.928,
        0.391,
        j * 1.182,
        undefined,
        12,
      ).rotation.z = PI / 2;
      cyl(
        g,
        c,
        0.152,
        0.111,
        s * 0.526,
        1.724,
        j * 0.594 - 0.177,
        undefined,
        10,
      );
      box(
        g,
        j === 1 ? 0xfffbd4 : 0xcd1931,
        0.427,
        0.23,
        0.108,
        s * 0.651,
        0.728,
        j * 1.863,
      );
    }
    box(g, c, 0.142, 0.737, 0.16, s * 0.851, 1.217, -0.309);
  }
  fuse(g);
  shade(g, 3.9, 6);
  let axis = i % 2 ? "x" : "z",
    dir = i % 4 < 2 ? 1 : -1;
  g.position[axis] = rand() * 124 - 62;
  g.position[axis === "x" ? "z" : "x"] =
    (i % 4 < 2 ? -32 : 32) + dir * (axis === "x" ? -2.95 : 2.95);
  g.rotation.y = (axis === "x" ? PI / 2 : 0) + (dir < 0 ? PI : 0);
  cars.push({ g, dir, axis, speed: 5 + rand() * 2 });
}
const cityRoot = group(scene);
export function cityLighting(
  active,
  tint = 0xffebc9,
  light = 2.43,
  ambient = 0xe3f4ff,
) {
  cityRoot.visible = sky.visible = active;
  sun.color.set(tint);
  sun.intensity = light;
  hemi.color.set(ambient);
  if (active) scene.fog = new T.FogExp2(0xade5ff, 0.0125);
}
export function buildCity() {
  const first = scene.children.length;
  part(0x247caf, 360, 1, 360, 0, -1.25, 0);
  part(0x465573, 129, 0.82, 129, 0, -0.45, 0);
  for (let x of [-32, 0, 32])
    for (let i = -63; i < 64; i += 3) {
      const a = Math.abs(i % 32);
      if (a > 6 && a < 26) {
        for (let s of [-1, 1]) {
          part(yellow, 0.093, 0.021, 1.9, x + s * 0.132, -0.026, i);
          part(yellow, 1.9, 0.021, 0.093, i, -0.026, x + s * 0.132);
        }
      }
    }
  for (let x of [-32, 0, 32])
    for (let z of [-32, 0, 32])
      for (let s of [-1, 1])
        for (let k = -5; k <= 5; k++) {
          part(white, 0.477, 0.02, 1.711, x + k * 0.862, -0.024, z + s * 5.62);
          part(white, 1.711, 0.02, 0.477, x + s * 5.62, -0.024, z + k * 0.862);
        }
  let index = 0;
  for (let z of [-48, -16, 16, 48])
    for (let x of [-48, -16, 16, 48]) {
      const park =
        (Math.abs(x) === 16 && x === z) || (Math.abs(x) === 48 && x === -z);
      part(0xc7cdd6, 22, 0.24, 22, x, -0.123, z);
      for (let s of [-1, 1]) {
        lamp(x + s * 10.32, z + s * 8.67, s);
        tree(x + s * 10.06, z - s * 7.78);
        crate(x + 9.66 * s, z + s * 4.11, 0, +(s === 1 && index % 2 === 0));
        for (let j = -10; j <= 10; j++) {
          part(0xe3d8c8, 0.938, 0.152, 0.39, x + j, 0.047, z + s * 10.791);
          part(0xe3d8c8, 0.39, 0.152, 0.938, x + s * 10.791, 0.047, z + j);
          if (Math.abs(j) > 2) {
            nub(0xb6c3ce, x + j, 0, z + s * 9.725, 0.178);
            nub(0xb6c3ce, x + s * 9.725, 0, z + j, 0.178);
          }
        }
        for (let j = -2; j <= 2; j++) coin(x + s * 9.724, 0.681, z + j * 1.42);
      }
      if (park) {
        plazas.push({ x, z });
        part(0xe6d4b1, 17, 0.05, 17, x, 0.009, z);
        for (let s of [-1, 1])
          for (let j of [-1, 1]) {
            part(0x79c74a, 3.91, 0.115, 3.91, x + s * 6.91, 0.07, z + j * 6.91);
            tree(x + s * 6.91, z + j * 6.91);
            crate(x + s * 5.41, z + j * 4.24);
          }
        coin(x - 7, 0.81, z - 8.54, true);
        for (let i = 0; i < 12; i++)
          coin(x + cos((i * PI) / 6) * 4, 0.67, z + sin((i * PI) / 6) * 4);
      } else building(x, z, index++);
    }
  for (let x of [-32, 0, 32])
    for (let i = -59; i <= 59; i += 2.4)
      if (Math.abs(i % 32) > 6 && Math.abs(i % 32) < 26) coin(x, 0.65, i);
  for (let [x, z] of [
    [-4, 18],
    [3, -9],
    [-31, 29],
    [32, -9],
    [48, -37],
    [-16, -7],
    [-48, 37],
    [2, -37],
    [16, 9],
  ])
    wall(x, z);
  for (let i = 0; i < 11; i++) car(i);
  for (let i = 0; i < 14; i++) {
    let f = figure(CIVILIAN, i % 4);
    scene.add(f.g);
    f.g.scale.setScalar(0.82);
    shade(f.g, 2, 1.51);
    let x = pick([-48, -16, 16, 48]) + pick([-1, 1]) * 9.31,
      z = pick([-48, -16, 16, 48]);
    people.push({ f, x, z, i });
  }
  crate(-2.46, 42);
  crate(2.5, 46);
  crate(3.96, 33, 0, 1);
  crate(16, 5.83, 0, 2);
  crate(32, -17, 0, 2);
  crate(45, -31, 0, 2);
  for (let i = -8; i <= 8; i++)
    for (let s of [-1, 1]) {
      const a = i * 8;
      for (let j = 0; j < 2; j++) {
        part(
          steel,
          j ? 1 : 7.9,
          0.37,
          j ? 7.9 : 1,
          j ? s * 64 : a,
          0.055,
          j ? a : s * 64,
        );
        part(
          yellow,
          j ? 0.5 : 1,
          0.81,
          j ? 1 : 0.5,
          j ? s * 64 : a,
          0.39,
          j ? a : s * 64,
        );
      }
    }
  // Waterfront skyline and stepped clouds
  for (let k = 0; k < 4; k++)
    for (let i = -8; i <= 8; i++) {
      let u = i * 13,
        v = (k < 2 ? 1 : -1) * (81 + rand() * 24),
        h = 13 + rand() * 41,
        x = k % 2 ? u : v,
        z = k % 2 ? v : u;
      let c = pick([0x3085ae, 0x607499, 0x3163a1, 0x809fb7]);
      part(c, 11, h, 11, x, h / 2, z);
      part(c, 7, 5, 7, x, h + 2, z);
      part(steel, 0.29, 10, 0.29, x, h + 6, z);
      for (let j = 2; j < h; j += 2.46)
        part(0x9ad6ff, 11.23, 0.93, 11.23, x, j, z);
      if (i % 2 === 0) {
        part(flat(0xeafaff), 24, 4, 15, x, 51 + u * 0.12, z);
        part(flat(0xffffff), 16, 6, 11, x + 2, 54 + u * 0.12, z + 1);
      }
    }
  bake();
  cityRoot.add(...scene.children.slice(first));
}
export function traffic(t, dt, player) {
  for (let { g, dir, speed, axis } of cars) {
    let other = axis === "x" ? "z" : "x",
      ahead = (player[axis] - g.position[axis]) * dir;
    if (
      player.y > 1.91 ||
      Math.abs(g.position[other] - player[other]) > 1.64 ||
      ahead < -1.87 ||
      ahead > 4.05
    )
      g.position[axis] += dt * dir * speed;
    if (g.position[axis] * dir > 64) g.position[axis] = -64 * dir;
  }
  for (let { f, x, z, i } of people) {
    let a = i * 1.8 + t * 0.41;
    f.g.position.set(x, 0, z + sin(a) * 6.36);
    f.g.rotation.y = cos(a) > 0 ? 0 : PI;
    pose(f, t * 0.67 + i, 0.54);
  }
}
