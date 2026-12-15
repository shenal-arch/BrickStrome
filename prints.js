import { paint, TAU, PI, sin, cos } from "./kit.js";
import {
  palettes,
  GUIDE,
  MIRROR,
  FOUNDRY,
  WARDEN,
  GHOST,
  BOT,
  CIVILIAN,
} from "./cast.js";
export const skin = 0xffc08b;
const css = (x) => "#" + x.toString(16).padStart(6, "0"),
  white = "#fffdf6",
  ink = "#100f22";
const library = new Map();
export function print(k, area, variant = 0) {
  const id = [k, area, variant].join(":");
  if (!library.has(id))
    library.set(
      id,
      paint(512, 512, (c) => draw(c, k, area, variant)),
    );
  return library.get(id);
}
function draw(c, k, part, v) {
  const [base, dark, gold, glow, legs, hair, cape] = palettes[k].map(css);
  c.scale(2, 2);
  c.lineCap = c.lineJoin = "round";
  function finish(fill, line = ink, w = 4) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = w;
      c.stroke();
    }
  }
  const path = (s, fill, line = ink, w = 4) => {
    const p = new Path2D(s);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = w;
      c.stroke(p);
    }
  };
  function oval(x, y, r, fill, line = ink, w = 4, ry = r) {
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, TAU);
    finish(fill, line, w);
  }
  function both(fn) {
    c.save();
    fn();
    c.translate(256, 0);
    c.scale(-1, 1);
    fn();
    c.restore();
  }
  function ground(color) {
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 256);
  }
  function sun(n, r, s, color) {
    c.beginPath();
    for (let i = 0; i < 2 * n; i++) {
      let a = (PI * i) / n,
        b = i % 2 ? s : r;
      c.lineTo(b * sin(a), b * cos(a));
    }
    c.closePath();
    finish(color, ink, 3);
  }
  function stars() {
    let seed = 672;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (let i = 0; i < 112; i++) {
      const x = random() * 256,
        y = random() * 256;
      oval(x, y, random() * 2, white, null);
      if (i % 15 === 0) {
        c.save();
        c.translate(x, y);
        sun(4, 10, 2, glow);
        c.restore();
      }
    }
  }
  function crest(y, scale = 1) {
    c.save();
    c.translate(128, y);
    c.scale(scale, scale);
    switch (k) {
      case 0:
        path(
          "M0 49 Q-53 23 -43 -12 L-23 -6 Q-24 -29 0 -52 Q24 -29 23 -6 L43 -12 Q53 23 0 49Z",
          gold,
        );
        path(
          "M0 36 Q-31 16 -33 0 L-11 12 Q-21 -7 0 -39 Q20 -7 11 12 L33 0 Q31 16 0 36Z",
          glow,
          dark,
        );
        path("M0 34V-20M0 23L20 11M0 17L-18 7", null, base, 4);
        break;
      case 1:
      case GHOST:
        path(
          "M0 44 L-9 32 -12 40 -21 18 -40 6 -33 -13 -39 -40 -12 -30 0 -39 12 -30 39 -40 33 -13 40 6 21 18 12 40 9 32Z",
          gold,
        );
        path(
          "M-27 -20 L-4 -7 -9 1 -22 -5Z M27 -20 L4 -7 9 1 22 -5Z M-9 9 L9 9 0 23Z",
          dark,
          dark,
        );
        break;
      case 2:
        oval(0, 0, 34, gold, dark);
        oval(0, 0, 27, white, dark, 2);
        path("M-28 55 L-7 9 -31 9 21 -55 9 -12 32 -12Z", glow, dark);
        break;
      case 3:
        oval(0, 0, 44, dark);
        oval(0, 0, 33, "#12698d", white, 2);
        for (let i = 0; i < 12; i++) {
          c.rotate(TAU / 12);
          path("M0 -13 Q14 -20 3 -30 L-5 -28 Q5 -23 0 -13", glow, null);
        }
        oval(0, 0, 12, white, glow);
        break;
      case 4:
        oval(0, 0, 44, gold);
        oval(0, 0, 34, dark, glow, 2);
        path("M0 30 V-19 M-19 -8 Q-16 9 0 9 Q16 9 19 -8", null, gold, 7);
        path(
          "M-9 -10 L0 -31 9 -10 M-25 -6 L-18 -22 -12 -6 M25 -6 L18 -22 12 -6",
          glow,
          null,
        );
        break;
      case 5:
        for (let i = -4; i <= 4; i++)
          for (let j = 0; j < [2, 4, 6, 3, 5, 8, 4, 2, 5][i + 4]; j++) {
            c.fillStyle = j < 3 ? gold : glow;
            c.fillRect(i * 11 - 4, 19 - j * 9, 8, 6);
          }
        path("M-36 37 Q0 53 36 37 M-23 50 Q0 62 23 50", null, gold);
        break;
      case 6:
        for (let i = 0; i < 6; i++) {
          c.rotate(PI / 3);
          path("M0 -60 L10 -42 0 -23 -10 -42Z", glow, white, 3);
        }
        sun(6, 35, 30, white);
        sun(6, 23, 20, gold);
        path("M0 0L19 -11V10L0 23Z", glow, null);
        break;
      case 7:
        path("M-51 -16 L-29 -40 H29 L51 -16 0 43Z", gold, dark);
        path("M-36 -16 L-23 -28 H23 L36 -16 0 28Z", glow, dark);
        path("M-36 -16H36 M-20 -14 L0 -28 20 -14 0 28Z", null, white, 3);
        break;
      case 8:
      case 9:
        sun(k === 8 ? 8 : 12, 57, 31, gold);
        oval(0, 0, 27, glow, dark, 3);
        sun(12, 23, 14, white);
        break;
      case GUIDE:
        sun(10, 52, 40, gold);
        oval(0, 0, 34, dark);
        oval(0, 0, 28, glow);
        path(
          "M-18 -22 L-16 -15 0 0 -16 15 -18 22 H18 L16 15 0 0 16 -15 18 -22 Z",
          white,
        );
        break;
      case MIRROR:
        for (const s of [-1, 1]) {
          c.save();
          c.translate(33 * s, 0);
          c.scale(s, 1);
          oval(0, 0, 35, base);
          path(
            "M2 -1 C-9 9 -13 -11 2 -12 C24 -14 27 25 -2 25 C-32 24 -35 -21 -11 -28",
            null,
            glow,
            6,
          );
          c.restore();
        }
        path("M-16 -9H16L0 19Z", glow);
        break;
      case FOUNDRY:
        sun(8, 49, 41, gold);
        oval(0, 0, 38, dark);
        oval(0, 0, 31, glow, gold);
        oval(0, 0, 15, white, null);
        break;
      case WARDEN:
        oval(0, 0, 39, ink, glow, 6);
        c.rotate(-0.38);
        oval(0, 0, 64, null, white, 5, 11);
        path("M-28 -9 Q0 -13 28 -9", null, ink, 8);
        break;
      default:
        path("M0 -35L42 0 0 35 -42 0Z", glow);
        oval(0, 0, 15, dark);
    }
    c.restore();
  }
  if (part === "cape") {
    ground(cape);
    if (k === WARDEN) stars();
    both(() => {
      path("M0 0L44 133 24 154 57 243H42L9 157 24 129Z", dark, gold, 3);
      path("M44 0L67 51 54 70 81 136 68 157 90 208", null, glow, 2);
      oval(90, 208, 5, gold, dark, 2);
      if (k === 2)
        path("M104 10L47 123H81L48 219 120 101H87Z", glow, white, 1.5);
      if (k === 0)
        path(
          "M0 230 Q48 210 59 173 Q69 219 0 230 M50 190 Q68 152 28 129Q27 157 50 190",
          gold,
          glow,
          2,
        );
    });
    if (k === 7) {
      const g = c.createLinearGradient(0, 0, 255, 255);
      g.addColorStop(0, "#ff65c6");
      g.addColorStop(0.45, "#81f5ff");
      g.addColorStop(0.75, "#ffffe2");
      g.addColorStop(1, "#e680ff");
      c.globalAlpha = 0.7;
      ground(g);
      c.globalAlpha = 1;
    }
    crest(89, 0.84);
    return;
  }
  if (part === "chest" || part === "back") {
    ground(base);
    if (k === CIVILIAN) {
      ground(["#f68333", "#18c9b5", "#e85478", "#3381d6"][v % 4]);
      path("M102 0 Q128 49 154 0", css(skin));
      path("M30 94H88V125L60 140 30 125Z", null, white);
      return;
    }
    if (k === WARDEN) stars();
    both(() => {
      path("M-5 -4 H40 L75 36 128 63 128 109 38 83 4 57Z", gold);
      path("M-5 30L42 62 88 74 74 96 36 84 -4 58Z", dark);
      oval(24, 23, 11, dark, ink, 3);
      oval(24, 23, 6, glow, null);
      path("M0 126 L27 94 82 117 128 109 V262H0Z", dark);
      path("M0 201 L27 168 15 143 46 120 68 132 43 145 61 182 5 226Z", gold);
      path(
        "M128 142 L60 121 76 159 128 176M128 180L77 166 92 199 128 211M128 216L86 208 102 241H128",
        k === 3 || k === 9 ? legs : base,
        ink,
        3,
      );
      path(
        "M5 111L31 99 61 113M6 176L13 166M45 207L69 193 82 220",
        null,
        glow,
        4,
      );
      path("M0 258V234L83 221 119 244 128 241V260Z", gold);
      if (k === 0)
        path(
          "M2 144 Q3 100 42 104C76 105 65 132 50 122 Q41 116 50 112 M60 113Q83 120 77 91",
          null,
          glow,
          4,
        );
      if (k === GHOST)
        for (let i = 0; i < 4; i++) {
          c.save();
          c.translate(7 + i * 22, 164 - i * 14);
          c.rotate(-0.57);
          oval(0, 0, 16, null, glow, 5, 7);
          c.restore();
        }
    });
    path(
      "M61 -8L128 32 195 -8 M26 255 L68 231 99 255 M230 255L188 231 157 255",
      null,
      dark,
      9,
    );
    if (k === 0)
      both(() => {
        path("M71 126 Q101 164 84 218 L110 245 Q95 192 113 165Z", gold);
        path("M80 203 Q53 173 76 153 Q105 178 80 203Z", glow);
        path("M80 203 L76 171 M92 171Q91 140 68 130", null, dark, 4);
      });
    if (k === 5) {
      for (let i = 0; i < 4; i++)
        path(
          "M" +
            (86 + i * 9) +
            " 144 Q128 " +
            (200 - i * 9) +
            " " +
            (170 - i * 9) +
            " 144",
          null,
          gold,
          3,
        );
    }
    if (k === 8)
      both(() =>
        path(
          "M-2 210Q49 189 23 146Q49 161 51 183Q66 167 55 138Q102 177 68 200L45 217 0 233Z",
          glow,
          dark,
          3,
        ),
      );
    if (k === 3 || k === FOUNDRY)
      both(() => {
        path("M30 119L58 106 71 126 42 144Z", dark);
        path("M39 121L45 132 M46 118L52 129 M53 115L59 126", null, gold, 4);
      });
    crest(75, part === "back" ? 1.08 : 1);
    return;
  }
  if (part === "face") {
    ground(css(skin));
    if (k === 5 || k === GUIDE) {
      path(
        "M0 48 L83 56 128 67 173 56 256 48 V134 L165 157 128 141 91 157 0 134Z",
        k === 5 ? "#d5f638" : "#53bcc3",
        ink,
        6,
      );
    }
    both(() => {
      if (k === 0)
        path(
          "M0 80 Q51 88 27 176 Q72 150 73 184 L47 190 55 225 12 192Z M54 40Q56 23 39 0Q79 7 65 38L92 57Z",
          "#488039",
          null,
        );
      if ([6, 7, MIRROR].includes(k))
        path("M8 76 L71 122 24 122 77 178 37 159 50 195 7 144Z", gold, dark, 2);
      if (k === 5)
        path(
          "M20 191V172 M28 168V196 M36 179V194 M44 172V193",
          null,
          "#71851d",
          4,
        );
      if (k === 8) path("M31 73L78 86 49 132 23 111Z", glow, null);
      path("M45 65Q60 24 109 59L115 78Q72 54 45 65", ink, null);
      if (k !== GUIDE && k !== CIVILIAN)
        path("M106 106Q77 79 36 75L46 89 32 88 Q47 105 75 112Z", ink, null);
      oval(81, 112, 20, ink, null, 1, 27);
      oval(83, 116, 12, k === 8 ? glow : dark, null, 1, 17);
      oval(88, 100, 6, white, null, 1, 8);
    });
    if (k === 6 || k === 7 || k === MIRROR)
      path("M93 0L128 48 163 0Z", gold, dark);
    if (k === GUIDE || k === MIRROR || k === 6)
      path("M100 195Q128 174 156 195Q129 188 100 195", "#622a22", ink, 3);
    else path("M95 182Q125 196 165 178Q128 215 95 182", "#a94726", ink, 3);
    return;
  }
  // Curved visor prints sit under the dimensional helmet plates.
  ground(k === 1 ? "#9e5222" : k === WARDEN ? "#231446" : dark);
  if (k === WARDEN) {
    const cloud = c.createRadialGradient(156, 109, 0, 128, 128, 122);
    cloud.addColorStop(0, "#a04dca");
    cloud.addColorStop(1, "#180e32");
    ground(cloud);
    stars();
    both(() =>
      path(
        "M62 60 Q63 108 40 109 Q63 114 62 157 Q66 114 85 109 Q66 108 62 60",
        white,
        glow,
        2,
      ),
    );
  } else if (k === 4) {
    for (const [x, y, r] of [
      [128, 119, 37],
      [63, 81, 20],
      [193, 81, 20],
      [67, 151, 15],
      [189, 151, 15],
    ]) {
      oval(x, y, r, white, "#ffce19", 8);
      oval(x, y, r * 0.65, "#fff68a", null);
    }
  } else if (k === 1) {
    both(() => {
      oval(76, 105, 28, ink, null, 0, 39);
      oval(81, 102, 12, "#ffac1a", null, 0, 23);
      oval(83, 95, 5, white, null);
      path("M30 56L107 81 125 55 43 13Z", gold, ink, 5);
    });
  } else if (k === BOT) {
    path("M9 72L128 89 247 72 224 129 128 154 32 129Z", glow);
    path("M38 94L128 106 218 94", null, white, 9);
    path("M86 202H170", null, gold, 7);
  } else
    both(() => {
      path("M12 51L92 85 111 143 38 122Z", glow, ink, 6);
      path("M29 70L85 96 96 123 47 106Z", white, null);
      if (k === 2)
        path(
          "M75 95L51 34 66 32 53 0 M55 111L17 129 24 161 0 163",
          null,
          glow,
          8,
        );
      if (k === 3 || k === FOUNDRY)
        path("M63 128L88 139 99 212", null, glow, 5);
    });
}
