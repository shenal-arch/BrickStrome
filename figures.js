import {
  T,
  PI,
  TAU,
  sin,
  cos,
  group,
  box,
  cyl,
  ball,
  tube,
  flat,
  metal,
  mesh,
  geo,
  fuse,
  ring,
} from "./kit.js";
import { skin, print } from "./prints.js";
import {
  palettes,
  castNames,
  GUIDE,
  MIRROR,
  FOUNDRY,
  WARDEN,
  GHOST,
  BOT,
  CIVILIAN,
} from "./cast.js";
export {
  names,
  roles,
  skills,
  accents,
  cooldowns,
  powers,
  castNames,
} from "./cast.js";

const sides = [-1, 1],
  white = 0xf7fcff,
  ink = 0x111728;
const jewel = (g, c, w, h, d, x, y, z) => {
  const m = mesh(
    g,
    geo("crystal", () => new T.OctahedronGeometry()),
    c,
    x,
    y,
    z,
  );
  m.scale.set(w, h, d);
  return m;
};
function loop(g, c, r, t, x, y, z) {
  const m = ring(g, c, r, t, x, y, z);
  m.rotation.x = 0;
  return m;
}
function panel(g, c, pts, z, d = 0.04) {
  const shape = geo("plate" + [...pts, d], () => {
    let s = new T.Shape(pts.map((p) => new T.Vector2(...p)));
    s.closePath();
    return new T.ExtrudeGeometry(s, {
      depth: d,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.011,
      bevelThickness: 0.009,
    });
  });
  return mesh(g, shape, c, 0, 0, z);
}
function decal(g, k, part, y, z, variant = 0) {
  const face = part === "face" || part === "visor",
    curved = part !== "cape" && face;
  const plane = geo("art-" + part, () => {
    let pl = new T.PlaneGeometry(
        1,
        1,
        curved ? 36 : part === "cape" ? 28 : 2,
        part === "cape" ? 16 : 1,
      ),
      a = pl.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i),
        v = a.getY(i);
      if (curved) {
        const r = part === "face" ? 0.344 : 0.389,
          angle = u * (part === "face" ? 2.62 : 2.16);
        a.setXYZ(
          i,
          sin(angle) * r,
          v * (part === "face" ? 0.485 : 0.51),
          cos(angle) * r,
        );
      } else if (part === "cape") {
        let h = 0.5 - v,
          edge = Math.abs(u * 2);
        a.setXYZ(
          i,
          u * (0.88 + h * 0.6),
          -h * (1.32 - 0.18 * edge ** 3 + 0.06 * cos(6 * PI * u)),
          -0.32 * h + 0.18 * u * u + 0.036 * cos(18 * u),
        );
      } else a.setXYZ(i, u * 0.876 * (v > 0 ? 0.78 : 1), v * 0.753, 0);
    }
    pl.computeVertexNormals();
    return pl;
  });
  const mat = new T.MeshStandardMaterial({
    map: print(k, part, variant),
    roughness: part === "cape" ? 0.8 : 0.4,
    side: part === "cape" ? T.DoubleSide : T.FrontSide,
  });
  const m = mesh(g, plane, mat, 0, y, z);
  if (part === "back") m.rotation.y = PI;
  return m;
}
function cog(g, x, y, z, r) {
  const h = group(g, x, y, z);
  const brass = metal(0xe4a340);
  loop(h, brass, r, 0.036, 0, 0, 0);
  for (let j = 0; j < 12; j++) {
    let a = (j * TAU) / 12;
    box(h, brass, 0.06, 0.085, 0.066, sin(a) * r, cos(a) * r, 0).rotation.z =
      -a;
    if (j % 3 === 0)
      box(
        h,
        brass,
        0.038,
        r,
        0.038,
        (sin(a) * r) / 2,
        (cos(a) * r) / 2,
        0,
      ).rotation.z = -a;
  }
  cyl(h, 0x714332, 0.081, 0.1, 0, 0, 0).rotation.x = PI / 2;
  ball(h, 0x6befff, 0.045, 0.045, 0.061, 0, 0, 0);
  fuse(h);
  return h;
}
function crestFlame(g, c, x, y, z, h, tilt) {
  const plume = mesh(
    g,
    geo("plume", () => {
      const b = new T.CylinderGeometry(0.01, 0.098, 0.36, 8, 5),
        a = b.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const t = a.getY(i) / 0.36 + 0.5;
        a.setX(i, a.getX(i) + 0.048 * sin(TAU * t));
        a.setZ(i, a.getZ(i) - 0.117 * t * t);
      }
      b.computeVertexNormals();
      return b;
    }),
    c,
    x,
    y,
    z,
  );
  plume.rotation.z = tilt;
  plume.scale.y = h;
  return plume;
}
function helmet(k, h) {
  const [base, dark, trim, power, , shell] = palettes[k],
    m = metal(trim);
  cyl(h, shell, 0.384, 0.516, 0, 0, 0, undefined, 40);
  ball(h, shell, 0.384, 0.225, 0.384, 0, 0.173, 0);
  ball(h, dark, 0.367, 0.13, 0.368, 0, -0.206, 0);
  decal(h, k, "visor", 0, 0);
  if (k === BOT) {
    box(h, dark, 0.54, 0.11, 0.39, 0, 0.258, -0.015, 0.04);
    box(h, flat(power), 0.23, 0.045, 0.05, 0, 0.308, -0.15);
    return;
  }
  // A ridge, side vents and jaw plates wrap the curved face display.
  for (const s of sides) {
    const cheek = group(h);
    cheek.scale.x = s;
    panel(
      cheek,
      k === 1 ? m : shell,
      [
        [0.277, -0.009],
        [0.31, 0.083],
        [0.351, 0.1],
        [0.34, -0.235],
        [0.199, -0.31],
        [0.17, -0.26],
        [0.218, -0.097],
      ],
      0.217,
      0.076,
    );
    box(cheek, m, 0.103, 0.294, 0.226, 0.362, -0.022, -0.011, 0.04);
    cyl(cheek, dark, 0.111, 0.064, 0.41, -0.012, 0).rotation.z = PI / 2;
    cyl(cheek, power, 0.063, 0.069, 0.417, -0.012, 0).rotation.z = PI / 2;
    if ([2, 3, WARDEN].includes(k))
      panel(
        cheek,
        k === 2 ? 0x46cefc : dark,
        [
          [0.33, -0.06],
          [0.38, 0.365],
          [0.418, 0.37],
          [0.422, 0.034],
        ],
        -0.08,
        0.13,
      );
    if (k === 1) {
      ball(h, trim, 0.112, 0.125, 0.088, 0.303 * s, 0.261, 0.026);
      ball(h, 0x6c391f, 0.07, 0.081, 0.06, 0.316 * s, 0.265, 0.076);
      for (let i = 0; i < 4; i++) {
        const a = 0.44 + i * 0.63;
        jewel(
          h,
          dark,
          0.154,
          0.237,
          0.177,
          s * 0.369 * sin(a),
          0.359 * cos(a),
          0.033,
        ).rotation.z = -s * a;
      }
      ball(h, 0xe19132, 0.128, 0.094, 0.102, s * 0.09, -0.13, 0.344);
      jewel(h, white, 0.026, 0.064, 0.035, s * 0.126, -0.213, 0.371);
    }
    if (k === 4) {
      for (let j = 0; j < 3; j++)
        box(
          h,
          trim,
          0.092,
          0.021,
          0.038,
          s * 0.071,
          -0.165 - j * 0.045,
          0.386 - j * 0.006,
        ).rotation.z = s * 0.3;
    }
    if (k === GHOST) {
      panel(
        cheek,
        0xa4f6fa,
        [
          [0.21, 0.17],
          [0.345, 0.26],
          [0.34, -0.185],
          [0.118, -0.317],
          [0.127, -0.099],
          [0.282, -0.02],
        ],
        0.283,
        0.053,
      );
    }
  }
  const ridge =
    k === 1 || k === 9 || k === 4 || k === FOUNDRY
      ? m
      : k === GHOST
        ? 0xdbffff
        : k === 3
          ? metal(0xd5e4f7)
          : shell;
  panel(
    h,
    ridge,
    [
      [-0.307, 0.205],
      [-0.19, 0.297],
      [0, 0.352],
      [0.19, 0.297],
      [0.307, 0.205],
      [0.27, 0.167],
      [0, 0.086],
      [-0.27, 0.167],
    ],
    0.289,
    0.073,
  );
  panel(
    h,
    k === WARDEN ? trim : shell,
    [
      [-0.136, 0.325],
      [0, 0.393],
      [0.136, 0.325],
      [0.096, 0.209],
      [0, 0.142],
      [-0.096, 0.209],
    ],
    0.369,
  );
  box(
    h,
    k === 1 ? 0xb86b25 : k === 2 ? white : ridge,
    0.303,
    0.099,
    0.156,
    0,
    -0.258,
    0.303,
    0.039,
  );
  if (k === 1) {
    ball(h, ink, 0.078, 0.055, 0.043, 0, -0.086, 0.436);
    jewel(h, trim, 0.107, 0.161, 0.063, 0, -0.278, 0.322);
  }
  if (k === 3 || k === FOUNDRY) {
    box(h, trim, 0.185, 0.06, 0.328, 0, 0.382, 0.014, 0.024);
    for (const s of sides)
      box(h, metal(dark), 0.095, 0.057, 0.14, 0.195 * s, 0.218, -0.298, 0.02);
  }
  if (k === 9) {
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.317;
      jewel(
        h,
        i % 2 ? 0xff7704 : 0xffb51b,
        0.133,
        i % 2 ? 0.173 : 0.239,
        0.082,
        sin(a) * 0.412,
        cos(a) * 0.411 + 0.019,
        -0.193,
      ).rotation.z = -a;
    }
    jewel(h, 0xffcf26, 0.09, 0.128, 0.045, 0, 0.29, 0.422);
  }
  if (k === GHOST)
    for (let i = -2; i <= 2; i++)
      crestFlame(
        h,
        i % 2 ? 0x4feadf : 0xbdfdfa,
        0.119 * i,
        0.34 - 0.019 * i * i,
        0.13,
        1.12 - Math.abs(i) * 0.18,
        -0.16 * i,
      );
}
function portraitHead(k, h, v) {
  const [base, dark, trim, power, , hair] = palettes[k];
  cyl(h, skin, 0.342, 0.497, 0, 0, 0, undefined, 42);
  ball(h, skin, 0.342, 0.084, 0.342, 0, -0.188, 0);
  decal(h, k, "face", 0, 0, v);
  ball(h, hair, 0.398, 0.193, 0.396, 0, 0.226, -0.035);
  ball(
    h,
    hair,
    0.371,
    k === 0 ? 0.41 : 0.278,
    0.226,
    0,
    k === 0 ? -0.034 : 0.004,
    -0.21,
  );
  if (k === CIVILIAN) return;
  if (k === 0) {
    for (let i = 0; i < 13; i++) {
      const a = (TAU * i) / 13;
      ball(
        h,
        i % 2 ? 0x236539 : 0x43823c,
        0.124,
        0.127,
        0.116,
        0.301 * sin(a),
        0.251 + 0.035 * sin(4 * a),
        0.294 * cos(a),
      );
      jewel(
        h,
        0x68c844,
        0.051,
        0.094,
        0.037,
        0.333 * sin(a),
        0.31,
        0.345 * cos(a),
      ).rotation.z = sin(a * 4);
    }
  }
  if (k === 6 || k === 8) {
    for (let j = 0; j < 2; j++)
      for (let i = -3; i <= 3; i++) {
        let x = 0.108 * i,
          y = 0.387 - 0.018 * i * i,
          z = 0.18 - j * 0.3;
        if (k === 8)
          crestFlame(
            h,
            (i + j) % 2 ? 0xff590a : 0xff9921,
            x,
            y,
            z,
            1.13 - 0.112 * Math.abs(i) + 0.1 * j,
            -0.19 * i,
          );
        else
          jewel(
            h,
            (i + j) % 2 ? 0x8cd6fc : 0xcefcff,
            0.113,
            0.26 - 0.023 * Math.abs(i),
            0.132,
            x,
            y,
            z,
          ).rotation.z = -0.212 * i;
      }
    panel(
      h,
      k === 6 ? metal(0xc0ddff) : metal(trim),
      [
        [-0.32, 0.178],
        [-0.21, 0.267],
        [0, 0.187],
        [0.21, 0.267],
        [0.32, 0.178],
        [0.23, 0.181],
        [0, 0.087],
        [-0.23, 0.181],
      ],
      0.287,
      0.059,
    );
  }
  if (k === GUIDE) {
    for (let s of sides) {
      const x = s * 0.131;
      cyl(h, metal(trim), 0.128, 0.087, x, 0.214, 0.295).rotation.x = PI / 2;
      cyl(h, dark, 0.094, 0.089, x, 0.214, 0.31).rotation.x = PI / 2;
      box(h, power, 0.027, 0.156, 0.016, x, 0.214, 0.357).rotation.z = -0.65;
    }
  }
  if (k === MIRROR || k === 5 || k === 7) {
    const accent = k === MIRROR ? 0xcad3e8 : k === 7 ? power : trim;
    for (const s of sides) {
      const tone = s === 1 ? accent : hair;
      tube(
        h,
        tone,
        [
          [0, 0.324, 0.241],
          [s * 0.172, 0.323, 0.254],
          [s * 0.312, 0.187, 0.206],
          [s * 0.35, -0.133, 0.172],
        ],
        0.086,
      );
      tube(
        h,
        k === MIRROR ? accent : hair,
        [
          [s * 0.23, 0.237, 0.166],
          [s * 0.193, 0.358, 0.034],
          [s * 0.199, 0.298, -0.225],
          [s * 0.28, 0.051, -0.24],
        ],
        0.123,
      );
      if (k === 5) {
        cyl(h, ink, 0.166, 0.11, 0.392 * s, 0.025, 0).rotation.z = PI / 2;
        cyl(h, power, 0.121, 0.052, 0.447 * s, 0.025, 0).rotation.z = PI / 2;
      }
    }
    if (k !== MIRROR) {
      ball(h, accent, 0.164, 0.128, 0.17, 0, 0.401, -0.17);
      for (let i = 0; i < 3; i++)
        tube(
          h,
          i === 1 ? accent : hair,
          [
            [0, 0.415, -0.196],
            [0.18, 0.512, -0.303 - i * 0.076],
            [0.39, 0.39, -0.414 - i * 0.065],
            [0.474, 0.14, -0.41 - i * 0.052],
            [0.56, 0.075, -0.381],
          ],
          0.095,
        );
    }
    if (k === 7) jewel(h, trim, 0.189, 0.089, 0.029, 0, 0.216, 0.366);
  }
  for (const s of sides) ball(h, hair, 0.067, 0.19, 0.191, 0.329 * s, 0.091, 0);
}
function equipment(k, body, a, s, held, movers) {
  const [base, dark, trim, power] = palettes[k],
    bright = flat(power),
    m = metal(trim);
  const grip = group(a, s * 0.151, -0.619, 0.236);
  function staff(length, clr = trim) {
    cyl(grip, clr, 0.044, length, 0, 0.187, 0);
    held.push(grip);
  }
  if (k === 0) {
    const branch = group(body, s * 0.23, 1.355, -0.338);
    for (const d of sides) {
      tube(
        branch,
        0x15813f,
        [
          [0, 0, 0],
          [s * 0.31, 0.155 * d, 0],
          [s * 0.674, 0.47 * d, 0],
        ],
        0.033,
      );
      for (let i = 0; i < 3; i++) {
        const x = s * (0.31 + i * 0.166),
          y = d * (0.164 + i * 0.143);
        tube(
          branch,
          0x237441,
          [
            [x, y, 0],
            [x - 0.024 * s, y + 0.157 * d, 0],
          ],
          0.025,
        );
        loop(branch, 0x1a753e, 0.059, 0.018, x - 0.024 * s, y + 0.18 * d, 0);
      }
      for (let i = -1; i < 2; i++)
        ball(
          branch,
          i ? 0x31ac4c : 0x87db47,
          0.068,
          0.144,
          0.04,
          0.733 * s + i * 0.091,
          d * 0.511,
          0.012,
        ).rotation.z = -i * 0.74;
    }
    fuse(branch);
    tube(
      grip,
      0x35ba39,
      [
        [0, 0, 0],
        [s * 0.107, -0.157, 0.1],
        [s * 0.049, -0.37, 0.199],
        [-s * 0.084, -0.318, 0.232],
      ],
      0.041,
    );
    jewel(
      grip,
      0xb3fa45,
      0.06,
      0.127,
      0.048,
      s * 0.124,
      -0.188,
      0.135,
    ).rotation.z = -s * 0.65;
  } else if (k === 1) {
    for (let i = -1; i <= 1; i++)
      cyl(grip, m, 0.016, 0.36, i * 0.073, -0.196, 0.081, 0.053, 8).rotation.z =
        0.22 * i;
  } else if (k === 2) {
    for (let i = 0; i < 2; i++) {
      let arc = group(grip, 0.105 * s * i, 0.018 * i, 0);
      arc.rotation.z = -s * (i ? 0.99 : 0.4);
      panel(
        arc,
        i ? 0x43e0ff : 0xffda00,
        [
          [-0.023, -0.157],
          [0.032, -0.141],
          [0.08, 0.244],
          [-0.012, 0.221],
          [0.034, 0.658],
          [-0.11, 0.114],
          [-0.031, 0.139],
        ],
        0.015,
        0.033,
      );
      fuse(arc);
    }
    held.push(grip);
  } else if (k === 3) {
    const wing = group(body, s * 0.36, 1.529, -0.238);
    wing.rotation.z = 0.345 * s;
    box(wing, trim, 0.278, 0.492, 0.279, s * 0.32, -0.073, 0, 0.037);
    box(wing, 0x0c9fda, 0.493, 0.13, 0.303, s * 0.404, 0.188, 0, 0.03);
    cyl(wing, metal(0xd2e4f2), 0.114, 0.17, s * 0.32, -0.354, 0);
    cyl(wing, bright, 0.081, 0.068, s * 0.32, -0.449, 0);
    for (let j = 0; j < 2; j++)
      cyl(wing, 0x38bce6, 0.051, 0.08, s * (0.257 + j * 0.276), 0.277, 0);
    panel(
      wing,
      0x148ec3,
      [
        [s * 0.408, 0.104],
        [s * 0.663, 0.133],
        [s * 0.817, -0.535],
        [s * 0.474, -0.236],
      ],
      -0.078,
      0.128,
    );
    fuse(wing);
    movers.push({ m: wing, s });
    jewel(grip, 0x19bff7, 0.071, 0.265, 0.066, 0, -0.211, 0.04);
    box(grip, bright, 0.032, 0.342, 0.03, 0, -0.2, 0.108);
  } else if (k === 4) {
    cyl(body, 0x37cabb, 0.112, 0.626, s * 0.34, 1.373, -0.338).rotation.z =
      -0.455 * s;
    if (s < 0) {
      staff(1.49, m);
      loop(grip, 0x2cdddc, 0.111, 0.029, 0, 0.724, 0);
      for (let i = -1; i <= 1; i++) {
        tube(
          grip,
          0x22c4da,
          [
            [0, 0.699, 0],
            [i * 0.174, 0.797, 0],
            [i * 0.177, 1.153 - 0.066 * Math.abs(i), 0],
          ],
          0.032,
        );
        jewel(
          grip,
          power,
          0.056,
          0.166,
          0.046,
          i * 0.177,
          1.195 - 0.084 * Math.abs(i),
          0,
        );
      }
      grip.rotation.z = 0.24;
    }
  } else if (k === 5) {
    box(body, dark, 0.316, 0.643, 0.31, 0.215 * s, 1.223, -0.347, 0.044);
    for (const y of [0.99, 1.35]) {
      loop(body, trim, 0.102, 0.017, 0.215 * s, y, -0.511);
      ball(body, ink, 0.085, 0.085, 0.061, 0.215 * s, y, -0.493);
    }
    cyl(grip, trim, 0.046, 0.429, 0, -0.183, 0);
    for (let j = 0; j < 3; j++)
      cyl(grip, bright, 0.141 - 0.026 * j, 0.029, 0, -0.125 - 0.086 * j, 0);
    cyl(a, dark, 0.131, 0.149, 0.22 * s, -0.413, 0.118).rotation.z = PI / 2;
    loop(a, trim, 0.081, 0.016, 0.296 * s, -0.413, 0.118).rotation.y = PI / 2;
  } else if (k === 6) {
    if (s > 0) {
      staff(1.129, 0x49b6e0);
      for (let i = -1; i <= 1; i++)
        jewel(
          grip,
          i ? 0x81eaff : 0xddffff,
          0.071,
          0.195,
          0.073,
          i * 0.092,
          0.86 - 0.098 * Math.abs(i),
          0,
        ).rotation.z = -0.54 * i;
      grip.rotation.z = -0.41;
    } else jewel(grip, 0x86e8ff, 0.093, 0.229, 0.057, 0, -0.18, 0);
  } else if (k === 7) {
    for (let i = 0; i < 4; i++)
      box(
        grip,
        [0x60f6fc, 0xffefa5, 0xfe8baa, 0xff41d6][i],
        0.084,
        0.111,
        0.074,
        0,
        -0.092 - i * 0.108,
        0,
        0.012,
      );
    loop(grip, power, 0.124, 0.022, 0, 0.01, 0.022);
  } else if (k === 8) {
    for (let j = 0; j < 3; j++)
      crestFlame(
        grip,
        j % 2 ? 0xffcd22 : power,
        0.076 * s * j,
        0.124 - j * 0.034,
        0.124,
        0.89 - j * 0.127,
        -s * 0.49,
      );
    loop(grip, 0xffab11, 0.151, 0.029, 0, 0, 0.051);
  } else if (k === 9 && s < 0) {
    staff(0.765, 0xff8f06);
    loop(grip, bright, 0.116, 0.028, 0, 0.507, 0);
    for (let i = -1; i <= 1; i++)
      jewel(
        grip,
        i ? 0xff9811 : 0xffec48,
        0.072,
        i ? 0.239 : 0.391,
        0.063,
        0.081 * i,
        0.786,
        0,
      ).rotation.z = -0.19 * i;
    grip.rotation.z = 0.37;
  } else if (k === GUIDE) {
    const gear = cog(body, 0.53 * s, 1.58, -0.323, 0.265);
    movers.push({ m: gear, s });
    if (s < 0) {
      staff(1.934, 0x42dae2);
      cog(grip, 0, 0.266, 0.012, 0.151);
      cyl(grip, m, 0.227, 0.036, 0, 0.482, 0);
      grip.rotation.z = 0.115;
    } else {
      loop(grip, m, 0.156, 0.033, 0, 0, 0.131);
      cyl(grip, bright, 0.148, 0.041, 0, 0, 0.124).rotation.x = PI / 2;
      box(grip, dark, 0.02, 0.127, 0.021, 0, 0.046, 0.157);
      box(grip, dark, 0.081, 0.02, 0.022, 0.038, 0, 0.157);
    }
  } else if (k === MIRROR) {
    for (let j = 0; j < 3; j++)
      loop(
        grip,
        j === 0 ? power : 0xa068fd,
        0.137 + j * 0.028,
        0.026,
        0,
        0,
        0.157 - j * 0.054,
      );
    for (let i = 0; i < 4; i++)
      jewel(
        grip,
        power,
        0.039,
        0.066,
        0.04,
        0.223 * sin((PI * i) / 2),
        0.223 * cos((PI * i) / 2),
        0.105,
      );
  } else if (k === FOUNDRY) {
    box(grip, m, 0.347, 0.343, 0.342, 0, 0.031, 0, 0.067);
    for (let i = 0; i < 3; i++)
      box(
        grip,
        dark,
        0.081,
        0.269,
        0.138,
        (i - 1) * 0.102,
        -0.04,
        0.133,
        0.036,
      );
    jewel(grip, bright, 0.073, 0.084, 0.086, 0, 0.086, 0.206);
  } else if (k === WARDEN) {
    ball(grip, 0x5a188d, 0.197, 0.197, 0.197, 0, 0, 0.127);
    loop(grip, power, 0.206, 0.023, 0, 0, 0.139).rotation.x = 0.75;
    loop(grip, 0xcd60ff, 0.211, 0.016, 0, 0, 0.14).rotation.y = -0.81;
    ball(grip, 0xffbeff, 0.046, 0.035, 0.04, -0.071, 0.085, 0.285);
  } else if (k === GHOST && s < 0) {
    staff(0.345, 0x0f687b);
    box(grip, 0x6fefff, 0.41, 0.071, 0.127, 0, 0.245, 0, 0.021);
    panel(
      grip,
      0x47dbea,
      [
        [-0.103, 0.267],
        [0.103, 0.267],
        [0.069, 0.926],
        [0, 1.16],
        [-0.08, 0.968],
      ],
      -0.036,
      0.075,
    );
    jewel(grip, bright, 0.025, 0.401, 0.035, 0, 0.657, 0.041);
    grip.rotation.z = -1.87;
  }
  if (grip.children.length) fuse(grip);
  else a.remove(grip);
}
export function figure(k, variant = 0) {
  const g = new T.Group(),
    body = group(g),
    head = group(body, 0, 1.908, 0),
    arms = [],
    legs = [],
    held = [],
    movers = [];
  g.name = castNames[k];
  const citizen = k === CIVILIAN,
    [base, dark, trim, power, pants, , capeColor] = palettes[k],
    suit = citizen
      ? [0xf68333, 0x18c9b5, 0xe85478, 0x3381d6][variant % 4]
      : base;
  const m = metal(trim);
  mesh(
    body,
    geo("torso", () => {
      const b = new T.BoxGeometry(0.88, 0.76, 0.49),
        a = b.attributes.position;
      for (let i = 0; i < a.count; i++)
        if (a.getY(i) > 0) a.setX(i, a.getX(i) * 0.78);
      b.computeVertexNormals();
      return b;
    }),
    suit,
    0,
    1.152,
    0,
  );
  decal(body, k, "chest", 1.152, 0.247, variant);
  if (!capeColor && !citizen) decal(body, k, "back", 1.152, -0.247);
  box(body, dark, 0.821, 0.134, 0.462, 0, 0.719, 0, 0.025);
  if (!citizen) {
    box(body, trim, 0.808, 0.035, 0.469, 0, 0.72, 0);
    box(body, m, 0.226, 0.114, 0.063, 0, 0.72, 0.233, 0.021);
    box(body, dark, 0.14, 0.058, 0.036, 0, 0.72, 0.265);
  }
  cyl(body, citizen ? skin : dark, 0.208, 0.179, 0, 1.569, 0);
  if ([0, 5, 6, 7, 8, GUIDE, MIRROR, CIVILIAN].includes(k))
    portraitHead(k, head, variant);
  else helmet(k, head);
  for (const s of sides) {
    const leg = group(body, s * 0.206, 0.61, 0),
      a = group(body, s * 0.441, 1.39, 0);
    arms.push(a);
    legs.push(leg);
    cyl(leg, pants, 0.217, 0.391, 0, -0.022, 0).rotation.z = PI / 2;
    box(leg, pants, 0.387, 0.39, 0.367, 0, -0.241, -0.02, 0.024);
    box(
      leg,
      citizen ? dark : pants,
      0.389,
      0.219,
      0.489,
      0,
      -0.5,
      0.048,
      0.036,
    );
    let ac = citizen ? suit : k === 6 ? 0xa3cbea : k === 3 ? 0x787f93 : base;
    ball(a, ac, 0.15, 0.152, 0.155, 0, 0, 0);
    tube(
      a,
      ac,
      [
        [0, 0, 0],
        [s * 0.089, -0.23, 0.029],
        [s * 0.151, -0.466, 0.143],
      ],
      0.135,
    );
    const glove = citizen
      ? skin
      : [1, 8, 9].includes(k)
        ? trim
        : [2, 6, 7].includes(k)
          ? base
          : dark;
    box(
      a,
      glove,
      0.229,
      0.247,
      0.231,
      s * 0.15,
      -0.566,
      0.21,
      0.073,
    ).rotation.x = -0.29;
    box(a, glove, 0.102, 0.129, 0.192, s * 0.041, -0.569, 0.248, 0.043);
    if (citizen) continue;
    box(leg, dark, 0.285, 0.173, 0.061, 0, -0.236, 0.16, 0.033);
    if (k === 0 || k === 1 || k === 6 || k === 7 || k === WARDEN) {
      const insert = k === 0 ? power : trim;
      jewel(leg, insert, 0.118, 0.11, 0.038, 0, -0.236, 0.193);
      jewel(leg, k === 0 ? dark : power, 0.053, 0.065, 0.022, 0, -0.236, 0.22);
    } else {
      box(leg, m, 0.209, 0.109, 0.062, 0, -0.236, 0.18, 0.028);
      if (k === 8 || k === 9 || k === GUIDE) {
        cyl(leg, dark, 0.077, 0.029, 0, -0.236, 0.213).rotation.x = PI / 2;
        cyl(leg, power, 0.055, 0.033, 0, -0.236, 0.216).rotation.x = PI / 2;
      } else {
        for (const side of sides)
          box(
            leg,
            dark,
            0.022,
            0.096,
            0.015,
            0.046 * side,
            -0.236,
            0.21,
          ).rotation.z = -s * 0.39;
      }
    }
    box(leg, trim, 0.077, 0.34, 0.378, 0.136 * s, -0.159, 0, 0.013);
    box(leg, dark, 0.319, 0.045, 0.034, 0, -0.501, 0.29, 0.009);
    box(leg, trim, 0.186, 0.039, 0.026, 0, -0.49, 0.307, 0.008);
    box(leg, dark, 0.266, 0.055, 0.04, 0, -0.332, -0.194);
    cyl(a, m, 0.153, 0.173, s * 0.132, -0.401, 0.113).rotation.x = -0.49;
    cyl(a, dark, 0.155, 0.043, s * 0.138, -0.444, 0.133).rotation.x = -0.49;
    if (k !== 5 && k !== 3 && k !== BOT) {
      const bulky = [1, 9, FOUNDRY, WARDEN, GHOST].includes(k);
      const shoulder = k === 0 ? 0x299347 : k === WARDEN ? dark : m;
      for (let j = 0; j < (bulky ? 2 : 1); j++)
        box(
          body,
          shoulder,
          bulky ? 0.406 : 0.305,
          0.105,
          0.52,
          s * (0.45 + j * 0.036),
          1.522 - j * 0.08,
          0,
          0.043,
        ).rotation.z = -0.22 * s;
      if (k === 6 || k === 1 || k === 0)
        for (let j = 0; j < 3; j++)
          jewel(
            body,
            k === 6 ? 0x82eaff : shoulder,
            0.081,
            0.153,
            0.078,
            s * (0.391 + 0.068 * j),
            1.518 - j * 0.04,
            0.155,
          ).rotation.z = -s * (0.55 + j * 0.19);
    }
    if (k !== BOT) equipment(k, body, a, s, held, movers);
  }
  let cape;
  if (capeColor) {
    cape = group(body, 0, 1.544, -0.267);
    decal(cape, k, "cape", 0, 0);
  }
  for (const joint of [...arms, ...legs, body, head]) fuse(joint);
  return { g, body, head, arms, legs, cape, k, held, movers };
}
export function pose(
  f,
  t,
  speed = 0,
  air = false,
  hit = 0,
  shoot = 0,
  combo = 0,
) {
  const { body, head, arms, legs, cape, k, held, movers } = f;
  const swing = sin(t * 12) * speed;
  body.position.y = Math.abs(swing) * 0.075 + 0.013 * sin(t * 3);
  body.rotation.x = speed * 0.136 + hit * 0.184;
  body.rotation.y = hit * (combo % 2 ? -0.6 : 0.6);
  head.rotation.y = sin(t * 1.55) * 0.08 - body.rotation.y * 0.6;
  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1,
      action = combo % 2 === i ? hit : 0;
    legs[i].rotation.x = air ? s * 0.72 : s * swing * 0.87;
    arms[i].rotation.x =
      (air ? -0.79 : -s * swing * 0.86) -
      action * 1.83 -
      (i === 0 ? shoot * 1.5 : 0) -
      (k === GUIDE || k === WARDEN || k === MIRROR ? 0.32 : 0);
    arms[i].rotation.z =
      s * ((air ? 0.59 : 0.058) + 0.04 * cos(t * 3) + action * 0.35);
  }
  if (cape)
    cape.rotation.x =
      0.093 + speed * 0.67 + sin(t * 6) * 0.067 + (air ? 0.49 : 0);
  for (let h of held || []) h.rotation.x = -h.parent.rotation.x * 0.72;
  for (let { m, s } of movers || [])
    m.rotation.z =
      k === GUIDE ? s * t * 0.85 : s * (air ? 0.81 : 0.345 + 0.05 * sin(3 * t));
}
