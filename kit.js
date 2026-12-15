import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { T };
export const PI = Math.PI,
  TAU = 2 * PI,
  sin = Math.sin,
  cos = Math.cos,
  clamp = T.MathUtils.clamp,
  V = (...a) => new T.Vector3(...a);
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(56, 1, 0.08, 260);
export const renderer = new T.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
export const mats = new Map(),
  geos = new Map();
export function mat(color, shine = 0) {
  if (color?.isMaterial) return color;
  const id = color + "_" + shine;
  if (!mats.has(id))
    mats.set(
      id,
      shine === -1
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({
            color,
            roughness: shine ? 0.32 : 0.49,
            metalness: shine * 0.52,
          }),
    );
  return mats.get(id);
}
export const flat = (c) => mat(c, -1),
  metal = (c) => mat(c, 1);
export function put(g, m, x = 0, y = 0, z = 0) {
  g.add(m);
  m.position.set(x, y, z);
  return m;
}
export const group = (g, x, y, z) => put(g, new T.Group(), x, y, z);
export function mesh(g, geo, c, x, y, z) {
  let m = put(g, new T.Mesh(geo, mat(c)), x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function geo(key, make) {
  if (!geos.has(key)) geos.set(key, make());
  return geos.get(key);
}
export function box(g, c, w, h, d, x = 0, y = 0, z = 0, r = 0) {
  const m = mesh(
    g,
    r
      ? geo([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r))
      : geo("box", () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
  );
  if (!r) m.scale.set(w, h, d);
  return m;
}
export function cyl(g, c, r, h, x, y, z, rt = r, n = 24) {
  return mesh(
    g,
    geo("c" + [r, h, rt, n], () => new T.CylinderGeometry(rt, r, h, n)),
    c,
    x,
    y,
    z,
  );
}
export function ball(g, c, w, h, d, x, y, z) {
  let m = mesh(
    g,
    geo("sphere", () => new T.SphereGeometry(1, 24, 16)),
    c,
    x,
    y,
    z,
  );
  m.scale.set(w, h, d);
  return m;
}
export function tube(g, c, pts, r) {
  let curve = new T.CatmullRomCurve3(pts.map((p) => V(...p)));
  return mesh(
    g,
    geo(
      "tube" + [...pts, r],
      () => new T.TubeGeometry(curve, 18, r, 12, false),
    ),
    c,
  );
}
export function paint(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  let tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function decal(g, tex, w, h, x, y, z, lit = true) {
  let m = mesh(
    g,
    geo("plane", () => new T.PlaneGeometry()),
    lit
      ? new T.MeshStandardMaterial({
          map: tex,
          transparent: true,
          roughness: 0.44,
        })
      : new T.MeshBasicMaterial({ map: tex, transparent: true }),
    x,
    y,
    z,
  );
  m.scale.set(w, h, 1);
  m.castShadow = false;
  return m;
}
const shadeTex = paint(128, 128, (c) => {
  let gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(9,13,46,.72)");
  gr.addColorStop(0.45, "rgba(11,17,42,.4)");
  gr.addColorStop(1, "rgba(9,13,46,0)");
  c.fillStyle = gr;
  c.fillRect(0, 0, 128, 128);
});
export function shade(g, w, d, x = 0, y = 0.025, z = 0) {
  let m = decal(g, shadeTex, w, d, x, y, z, false);
  m.rotation.x = -PI / 2;
  m.material.depthWrite = false;
  return m;
}
export function ring(g, c, r, t, x, y, z) {
  let m = mesh(
    g,
    geo("ring" + [r, t], () => new T.TorusGeometry(r, t, 8, 48)),
    c,
    x,
    y,
    z,
  );
  m.rotation.x = PI / 2;
  m.castShadow = false;
  return m;
}
// Collapse rigid pieces into a single vertex-coloured mesh per joint.
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export function fuse(g) {
  const lists = [[], []];
  for (const m of [...g.children]) {
    if (
      !m.isMesh ||
      m.material.map ||
      m.material.transparent ||
      m.material.isMeshBasicMaterial
    )
      continue;
    m.updateMatrix();
    const geom = m.geometry.index
      ? m.geometry.toNonIndexed()
      : m.geometry.clone();
    geom.clearGroups();
    geom.applyMatrix4(m.matrix);
    const a = new Float32Array(geom.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) m.material.color.toArray(a, i);
    geom.setAttribute("color", new T.BufferAttribute(a, 3));
    lists[+(m.material.metalness > 0)].push(geom);
    g.remove(m);
  }
  lists.forEach((list, i) => {
    if (list.length) mesh(g, mergeGeometries(list), i ? gloss : plastic);
  });
}
const plastic = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
  }),
  gloss = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.52,
  });
