import { linesFor, remember, logbook, unlocked } from "./story.js";
import { sides, sideStart } from "./lostminute.js";
import { keyFor, accents, palettes } from "./cast.js";
import {
  T,
  scene,
  camera,
  renderer,
  PI,
  TAU,
  sin,
  cos,
  V,
  clamp,
  shade,
  group,
} from "./kit.js";
import {
  levels,
  settings,
  tactics,
  setDifficulty,
  grades,
  grade,
} from "./balance.js";
import { stages, arcs, arcIndex } from "./operations.js";
import {
  figure,
  names,
  castNames,
  skills,
  powers,
  pose,
  roles,
  cooldowns,
} from "./figures.js";
import {
  buildCity,
  cars,
  buildings,
  stations,
  pads,
  crates,
  studs,
  generators,
  traffic,
  lightAt,
} from "./city.js";
import {
  P,
  state as S,
  dodge,
  challengeHint,
  calibration,
  ops,
  zone,
  FREE,
  number,
  missionInfo,
  heroes,
  mentor,
  chapters,
  keys,
  queueAttack,
  labels,
  enemies,
  goal,
  start,
  showPlay,
  hidePlay,
  switchTo,
  jump,
  interact,
  power,
  saved,
  tick,
  say,
  inside,
} from "./game.js";
import {
  sound,
  unlock,
  mute,
  muted,
  volumes,
  volume,
  resetAudio,
  preview,
  soundtrack,
} from "./audio.js";
const $ = (id) => document.getElementById(id);
const el = (id, v) => ($(id).textContent = v);
const visible = (id, v) => ($(id).hidden = !v);
const supportsFullscreen = !!document.fullscreenEnabled;
buildCity();
let clock = 0,
  last = 0,
  quality = 1,
  drag = false,
  lock = false;
// Older linear saves predate the story log. A Mission Select save alone
// cannot establish which earlier chapters were cleared.
for (const [slot, prefix] of [
  ["main", "m"],
  ["ops", "n"],
]) {
  const cp = saved(slot);
  if (!cp || cp.edition) continue;
  const count =
    slot === "ops"
      ? Math.min(stages.length - 1, cp.stage)
      : Math.min(10, cp.phase);
  for (let i = 0; i < count; i++)
    if (!unlocked(prefix + i)) remember(prefix + i, names[cp.k] ? cp.k : 0);
}
let selection = saved()?.k || 0;
if (!names[selection]) selection = 0;
P.k = selection;
let photos = [];
function portraits() {
  const cam = new T.PerspectiveCamera(33, 1, 0.05, 12);
  cam.position.set(0.24, 2.03, 2.46);
  cam.lookAt(0, 1.85, 0);
  const stage = new T.Scene(),
    l = new T.DirectionalLight(0xffeddb, 2.14);
  l.position.set(-2, 4, 4);
  stage.add(l, new T.HemisphereLight(0xffffff, 0xc4ddff, 1.98));
  renderer.setSize(210, 210, false);
  renderer.setClearColor(0x000000, 0);
  heroes.forEach((f, i) => {
    stage.add(f.g);
    renderer.render(stage, cam);
    let src = renderer.domElement.toDataURL();
    photos.push(src);
    let button = document.createElement("button");
    button.innerHTML = '<img alt="' + names[i] + '" src="' + src + '">';
    button.dataset.key = keyFor(i);
    button.title =
      keyFor(i) + " · " + names[i] + " / " + skills[i] + " — " + powers[i];
    button.onclick = () => {
      unlock();
      select(i);
      sound("switch");
    };
    $("portraits").append(button);
    scene.add(f.g);
  });
  for (let i = heroes.length; i <= 14; i++) {
    const f = figure(i);
    stage.add(f.g);
    renderer.render(stage, cam);
    photos.push(renderer.domElement.toDataURL());
    stage.remove(f.g);
  }
}
portraits();
const lineup = [0, 1, 2].map((i) => shade(scene, 2.51, 1.55));
function select(k) {
  P.k = selection = k;
  Array.from($("portraits").children).forEach((b, i) => {
    b.classList.toggle("selected", i === k);
    b.setAttribute("aria-pressed", String(i === k));
  });
  el("heroLabel", names[k] + "  ·  " + roles[k] + "  /  F  " + skills[k]);
  el("difficulty", levels[settings.difficulty].toUpperCase());
  el(
    "pickTitle",
    "CHOOSE YOUR HERO  /  " + (selection + 1) + " OF " + names.length,
  );
}
function title() {
  S.mode = "menu";
  keys.clear();
  hidePlay();
  select(P.k);
  for (let s of studs) s.g.visible = false;
  visible("loading", false);
  visible("menu", true);
  visible("hud", false);
  visible("modal", false);
  const campaign = saved("main");
  visible("fresh", !!campaign);
  el(
    "play",
    campaign
      ? campaign.phase === FREE
        ? "FREE ROAM"
        : "CONTINUE"
      : "START CAMPAIGN",
  );
  camera.fov = 36;
  resize();
  lineup.forEach((g) => (g.visible = true));
  soundButton();
}
function titleFrame() {
  let ar = camera.aspect,
    d = 6.19 * Math.max(1, 1.54 / ar),
    cx = d * 0.65 * ar * 0.19;
  camera.position.set(0, 1.14, 56);
  camera.lookAt(0, 1.04, 46);
  let center = V(cx, 0, 56 - d),
    cast = [selection];
  for (let f of heroes) {
    f.g.visible = false;
    f.g.rotation.z = 0;
    f.body.rotation.z = 0;
  }
  lineup.forEach((g, i) => (g.visible = i < cast.length));
  cast.forEach((k, i) => {
    let f = heroes[k],
      s = i === 1 ? -1 : i === 2 ? 1 : 0;
    f.g.visible = true;
    f.g.position.copy(center);
    f.g.position.x += s * 1.482 + (i ? 0.214 : 0);
    f.g.position.z -= i ? 0.94 : 0;
    f.g.rotation.y = -0.315 - s * 0.244 + sin(clock * 0.86) * 0.051;
    pose(f, clock + i);
    f.body.rotation.y = -0.103;
    f.head.rotation.y = 0.11 + s * 0.2 + sin(clock * 0.93) * 0.074;
    f.arms[0].rotation.x = k === 0 ? -0.677 : k === 2 ? -0.69 : -0.524;
    f.arms[1].rotation.x = k === 1 ? -0.13 : 0.362;
    f.arms[0].rotation.z = -0.23;
    f.arms[1].rotation.z = 0.13;
    for (const h of f.held) h.rotation.x = -h.parent.rotation.x * 0.72;
    f.legs[0].rotation.x = 0.268;
    f.legs[1].rotation.x = -0.269;
    lineup[i].position.copy(f.g.position);
    lineup[i].position.y = 0.012;
  });
  traffic(clock, 0.011, V(0, 0, 50));
  lightAt(center);
}
function resize() {
  let w = innerWidth,
    h = innerHeight,
    ratio = Math.min(devicePixelRatio, Math.sqrt(2000000 / (w * h))) * quality;
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
function soundButton() {
  const b = document.createElement("button");
  b.innerHTML = muted ? "× &nbsp; SOUND OFF" : "♫ &nbsp; SOUND ON";
  b.onclick = toggleSound;
  const a = document.createElement("button");
  a.textContent = "AUDIO SETTINGS";
  a.id = "audioSettings";
  a.onclick = () => audioMenu(true);
  $("sound").replaceChildren(a, b);
  if (S.mode === "audio")
    $("buttons").children[1].textContent = muted ? "Unmute" : "Mute";
}
function toggleSound() {
  unlock();
  mute();
  soundButton();
  sound("confirm");
}
function release() {
  keys.clear();
  drag = false;
  if (document.pointerLockElement) document.exitPointerLock();
}
function modal(mode, label, title, body, buttons) {
  if (
    mode === "pause" ||
    mode === "audio" ||
    mode === "missions" ||
    mode === "ops" ||
    mode === "help"
  )
    sound("open");
  S.mode = mode;
  $("modal").dataset.mode = mode;
  release();
  visible("modal", true);
  el("eyebrow", label);
  el("heading", title);
  $("copy").innerHTML = body;
  $("modal").querySelector("section").scrollTop = 0;
  $("buttons").replaceChildren();
  buttons.forEach(([name, fn], i) => {
    let b = document.createElement("button");
    b.textContent = name;
    b.onclick = fn;
    if (!i) b.className = "primary";
    $("buttons").append(b);
  });
}
function resume() {
  sound("close");
  visible("modal", false);
  S.mode = "play";
  last = performance.now();
  unlock();
}
function begin(data) {
  unlock();
  lineup.forEach((g) => (g.visible = false));
  visible("menu", false);
  visible("modal", false);
  visible("hud", true);
  camera.fov = 57;
  resize();
  showPlay();
  start(data);
  chase(0);
  hud();
  sound("save");
  last = performance.now();
}
function guide(fromMenu = false) {
  let rows = [
    ["Move · Sprint · Double jump", "WASD · Shift · Space ×2"],
    ["Orbit · Zoom", "Middle drag or arrows · Wheel"],
    ["Strike · Auto-aim shot", "J / Click · K / Right click"],
    ["Superpower · Interact", "F · E"],
    ["Change hero", "Q or 1–9, 0"],
    ["Dodge · Sneak", "R · Hold V"],
    ["Flight · 4, 5 or 7", "Hold Space on jump 2"],
    ["Pause · Sound · Mouse lock", "Esc · M · L"],
  ];
  let html = rows
    .map(([a, b]) => '<div class="row">' + a + "<b>" + b + "</b></div>")
    .join("");
  html +=
    "<p>Hold an attack to repeat it. Shots favor nearby enemies in front of the camera. Red rings warn of attacks. Jump or move away. Break mint crates to heal.</p>";
  html += skills
    .map(
      (s, i) =>
        "<div><em>" +
        keyFor(i) +
        "  " +
        names[i] +
        " / " +
        s +
        "</em> &nbsp;" +
        powers[i] +
        "</div>",
    )
    .join("");
  html +=
    "<p>Follow the gold marker. Use <em>E</em> on cyan lifts and jump off roofs safely. Checkpoints restore your health and save mission progress in this browser.</p>";
  modal(
    "help",
    fromMenu ? "Neon Harbor / Field manual" : "Mission paused",
    "How to play",
    html,
    [["Back", fromMenu ? title : pause]],
  );
}
function pause() {
  let opts = [
    ["Resume", resume],
    ["Controls", () => guide(false)],
    ["Retry checkpoint", () => begin(saved())],
    ["Title screen", title],
    [
      "Graphics · " + (quality === 1 ? "High" : "Low"),
      () => {
        quality = quality === 1 ? 0.72 : 1;
        renderer.shadowMap.enabled = quality === 1;
        resize();
        pause();
      },
    ],
    ["Audio settings", () => audioMenu(false)],
  ];
  if (supportsFullscreen)
    opts.push([
      "Full screen",
      () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
      },
    ]);
  modal(
    "pause",
    S.ops
      ? arcs[arcIndex(S.stage)] + "  /  " + stages[S.stage][1]
      : (zone?.name || "Neon Harbor") + "  /  " + chapters[S.phase][0],
    "Paused",
    "<p>" +
      (S.ops
        ? stages[S.stage][2]
        : missionInfo()?.[1] || chapters[S.phase][1]) +
      "</p><p>" +
      names[P.k] +
      "  /  <em>" +
      skills[P.k] +
      "</em><br>" +
      powers[P.k] +
      "</p><p>" +
      (S.saveOK
        ? "Retry and title screen return to the last checkpoint."
        : "Browser storage is blocked. Checkpoints last until you close this page.") +
      "</p>",
    opts,
  );
}
const arc = [
  "Kilnlock is down, but a distress signal just came in from Pier 17. The Rift Warden has trapped three dockworkers in energy pods.",
  "The dockworkers found a route above the clouds. Follow the gates to intercept the Warden’s convoy.",
  "The rover carries the key to the foundry. Guide it through three ambushes and into the mountain outpost.",
  "The rover decoded a four-note signal. Tune the crystals in sequence to open the orbital gate.",
  "The Rift Warden is drawing power from the station. Break both shield links each time it locks down.",
];
function sceneName(id) {
  const i = Number(id.slice(1));
  if (id[0] === "n")
    return "Nightwatch " + number(i + 1) + "  /  " + stages[i][1];
  const side = id[0] === "s";
  return (
    (side ? "Side " : "Mission ") +
    number(i + 1) +
    "  /  " +
    chapters[side ? sideStart + i : i][0]
  );
}
let storyKey;
function conversation(id, exit, replay = false) {
  const script = linesFor(id);
  let index = 0;
  const done = () => {
    storyKey = null;
    if (!replay) visible("hud", true);
    exit();
  };
  function redraw() {
    const [speaker, line] = script[index];
    const end = index === script.length - 1;
    const buttons = [
      [end ? (replay ? "Story log" : "Continue") : "Next", advance],
    ];
    if (index) buttons.push(["Previous", back]);
    if (!end) buttons.push([replay ? "Close" : "Skip", done]);
    modal(
      "story",
      (replay ? "Story log" : "Clear") + "  /  " + sceneName(id),
      castNames[speaker],
      '<div class="speaker"><img alt="" src="' +
        photos[speaker] +
        '"></div>' +
        '<div class="line" aria-live="polite"></div>' +
        '<div class="pages">' +
        script
          .map((_, i) => '<i class="' + (i <= index ? "lit" : "") + '"></i>')
          .join("") +
        "<span>" +
        (index + 1) +
        " / " +
        script.length +
        "</span></div>",
      buttons,
    );
    $("copy").querySelector(".line").textContent = line;
    $("modal").style.setProperty(
      "--speaker",
      "#" +
        (accents[speaker] ?? palettes[speaker][3])
          .toString(16)
          .padStart(6, "0"),
    );
  }
  function advance() {
    if (index === script.length - 1) return done();
    index++;
    sound("switch");
    redraw();
  }
  function back() {
    if (index) {
      index--;
      sound("close");
      redraw();
    }
  }
  storyKey = (c) => {
    if (c === "Escape") done();
    else if (c === "ArrowLeft") back();
    else if (["KeyE", "Enter", "Space", "ArrowRight"].includes(c)) advance();
    else return false;
    return true;
  };
  visible("hud", false);
  redraw();
}
function stateModal() {
  if (S.finished) {
    const id = S.finished,
      after = S.mode;
    S.finished = null;
    remember(id, P.k);
    conversation(id, () => {
      S.mode = after;
      if (after === "brief") resume();
      else stateModal();
    });
    return;
  }
  if (S.mode === "sideWon") {
    modal(
      "sideWon",
      "Side mission complete  /  +750 points",
      chapters[S.phase][0],
      "<p>" +
        S.score.toLocaleString() +
        " points  ·  " +
        S.kills +
        " foes defeated</p><p>Conversation saved in the story log.</p>",
      [
        [
          "Side missions",
          () => {
            title();
            missions(2);
          },
        ],
        ["Play again", () => begin({ slot: "side", phase: S.phase })],
        ["Title screen", title],
      ],
    );
    return;
  }

  if (S.mode === "opsNext") {
    modal(
      "opsNext",
      arcs[arcIndex(S.stage)] + "  /  Stage " + (S.stage + 1) + " of 8",
      stages[S.stage][1],
      "<p>" +
        stages[S.stage][2] +
        "</p><p><em>" +
        S.score.toLocaleString() +
        " points  ·  " +
        S.bonuses +
        " bonuses</em></p>",
      [
        ["Deploy", () => begin(saved("ops"))],
        ["Title screen", title],
      ],
    );
    return;
  }
  if (S.mode === "opsWon") {
    modal(
      "opsWon",
      "Nightwatch  /  8 stages clear",
      "Operation complete",
      "<p>Evacuation complete. The harbor grid is secure.</p><p><em>" +
        S.score.toLocaleString() +
        " points · " +
        S.bonuses +
        " bonuses · " +
        S.kills +
        " enemies defeated</em></p>",
      [
        ["Title screen", title],
        ["Replay finale", () => begin(saved("ops"))],
      ],
    );
    return;
  }
  if (S.mode === "arrival")
    modal(
      "arrival",
      "Mission " +
        number(S.phase) +
        " clear  /  Next up  " +
        number(S.phase + 1),
      chapters[S.phase][0],
      "<p>" +
        (arc[S.phase - 5] ||
          "The Lost Minute  /  Hard mission  ·  Checkpoint after each objective") +
        "</p><p><em>" +
        chapters[S.phase][1] +
        "</em></p>",
      [
        ["Play mission " + number(S.phase + 1), () => begin(saved())],
        ["Title screen", title],
      ],
    );
  if (S.mode === "lost")
    modal(
      "lost",
      "Retry  /  " + (S.ops ? stages[S.stage][1] : chapters[S.phase][0]),
      "Mission failed",
      S.reason || "Retry the last checkpoint.",
      [
        ["Retry checkpoint", () => begin(saved())],
        ["Title screen", title],
      ],
    );
  if (S.mode === "victory")
    modal(
      "victory",
      S.slot === "select"
        ? "Mission Select  /  Finale clear"
        : "Campaign complete  /  " + FREE + " of " + FREE,
      "Harbor saved",
      "<p>The Rift Warden has fallen. The harbor is safe. The rooftop lifts are yours to explore.</p><p><em>" +
        S.score.toLocaleString() +
        " points &nbsp; • &nbsp; " +
        S.rare +
        "/10 blue studs &nbsp; • &nbsp; " +
        S.kills +
        " foes defeated</em></p>",
      [
        ["Free roam", () => begin(saved())],
        ["Title screen", title],
      ],
    );
}
function difficultyMenu() {
  let v = settings.difficulty;
  const pick = () => {
    modal(
      "setup",
      "Solo campaign  /  Nightwatch",
      "Difficulty",
      '<div class="ranks">' +
        levels
          .map(
            (n, i) =>
              '<button data-rank="' +
              i +
              '" class="' +
              (i === v ? "chosen" : "") +
              '">' +
              n +
              "</button>",
          )
          .join("") +
        '</div><p id="tip">' +
        tactics[v] +
        "</p><p>Pressure rises every two levels through mission 10. The Lost Minute and side missions start at Very Hard. This setting applies to all saves.</p>",
      [
        [
          "Apply",
          () => {
            setDifficulty(v);
            title();
          },
        ],
        ["Cancel", title],
      ],
    );
    for (let b of $("copy").querySelectorAll("[data-rank]"))
      b.onclick = () => {
        v = +b.dataset.rank;
        pick();
      };
  };
  pick();
}
function audioMenu(fromTitle) {
  const labels = [
    "Master volume",
    "Background music",
    "Combat effects",
    "Character effects",
    "Environment",
    "Interface",
  ];
  let rows = Object.keys(volumes)
    .map(
      (key, i) =>
        '<label class="slider"><span>' +
        labels[i] +
        '</span><input type="range" min="0" max="100" data-bus="' +
        key +
        '" value="' +
        volumes[key] +
        '"><output>' +
        volumes[key] +
        "%</output></label>",
    )
    .join("");
  modal("audio", "Sound studio  /  M to mute", "Audio settings", rows, [
    ["Done", fromTitle ? title : pause],
    [muted ? "Unmute" : "Mute", toggleSound],
    [
      "Reset defaults",
      () => {
        resetAudio();
        soundButton();
        audioMenu(fromTitle);
      },
    ],
  ]);
  for (let b of $("copy").querySelectorAll("input")) {
    b.oninput = () => {
      volume(b.dataset.bus, +b.value);
      b.nextElementSibling.textContent = b.value + "%";
    };
    b.onchange = () => preview(b.dataset.bus);
  }
}
function bestRun() {
  try {
    let score = Number(localStorage.getItem("brickstorm.neon.harbor.v1.best"));
    if (score > 0) return "  /  Best " + score.toLocaleString();
  } catch {}
  return "";
}
function operationMenu() {
  let cp = saved("ops");
  const opts = [];
  if (cp) opts.push(["Resume · " + stages[cp.stage][1], () => begin(cp)]);
  opts.push(
    [
      cp ? "Restart operation" : "Launch operation",
      () => {
        if (cp) {
          modal(
            "confirm",
            "Nightwatch",
            "Restart operation?",
            "This replaces only the Nightwatch checkpoint.",
            [
              ["Cancel", operationMenu],
              ["Restart", () => begin({ slot: "ops", stage: 0 })],
            ],
          );
        } else begin({ slot: "ops", stage: 0 });
      },
    ],
    ["Difficulty", difficultyMenu],
    ["Back", title],
  );
  modal(
    "ops",
    "Solo operations  /  " + levels[settings.difficulty] + bestRun(),
    "Nightwatch",
    "<p>Eight stages with a separate checkpoint. Any hero can finish the operation.</p>" +
      '<div class="opsRow"><b>01</b><div><em>Ghost Pier</em><br>Hold V to sneak. Free the workers and protect their evacuation.</div></div>' +
      '<div class="opsRow"><b>02</b><div><em>Cold Front</em><br>Guard the rover. Hold E to disarm the pulse bombs before time runs out.</div></div>' +
      '<div class="opsRow"><b>03</b><div><em>Last Light</em><br>Route power, hold the beacon and defeat the Rift Warden.</div></div><p><em>R</em> Dodge &nbsp; <em>Q</em> Switch hero &nbsp; <em>V</em> Sneak</p>',
    opts,
  );
}
function soloHUD() {
  el(
    "evade",
    "[R]  Dodge   /   " +
      (P.dodgeCd > 0 ? P.dodgeCd.toFixed(1) + "s" : "Ready"),
  );
  if (S.ops && S.mode === "play") {
    let info = ops.info();
    el("task", stages[S.stage][1]);
    el("chapter", arcs[arcIndex(S.stage)] + "  /  " + (S.stage + 1) + " of 8");
    el("desc", info.desc);
    el("timer", info.status);
    $("timer").style.color = ops.seconds < 12 ? "#ff6f76" : "#68f7ff";
  } else {
    const t = Math.max(0, Math.ceil(S.remaining));
    el(
      "timer",
      S.phase === FREE
        ? ""
        : grades[grade(S)] +
            (t
              ? "   /   " +
                Math.floor(t / 60) +
                ":" +
                String(t % 60).padStart(2, "0")
              : ""),
    );
    $("timer").style.color = t && t < 12 ? "#ff7283" : "#8eedff";
  }
  const dial = calibration();
  visible("rotor", !!dial?.near);
  if (dial?.near) {
    const g = $("rotor").style;
    g.setProperty("--needle", 100 * dial.needle + "%");
    g.setProperty("--begin", 100 * (dial.center - dial.w) + "%");
    g.setProperty("--end", 100 * (dial.center + dial.w) + "%");
  }
  const hint = challengeHint();
  if (hint) el("desc", hint);
  if (P.ice > 0 && zone?.phase === 8)
    el("toast", "Bars frozen  /  " + Math.ceil(P.ice) + "s");
}
$("setup").onclick = difficultyMenu;
$("operations").onclick = operationMenu;

function missions(tab = 0) {
  const side = tab === 2,
    archive = tab === 3;
  const cp = saved(side ? "side" : "select");
  const opts = [];
  if (!archive && cp && !cp.sideDone)
    opts.push([
      cp.phase === FREE
        ? "Resume free roam"
        : "Resume " +
          number(cp.phase + 1 - (side ? sideStart : 0)) +
          " · " +
          chapters[cp.phase][0],
      () => begin(cp),
    ]);
  opts.push(["Back", title]);
  const tabs = [
    "01–10  Harbor",
    "11–20  Lost Minute",
    "Side missions",
    "Story log",
  ]
    .map(
      (name, i) =>
        '<button data-tab="' +
        i +
        '" aria-pressed="' +
        (tab === i) +
        '">' +
        name +
        "</button>",
    )
    .join("");
  const offset = side ? sideStart : 10 * tab;
  const grid = archive
    ? logbook()
        .map(
          (id) =>
            '<button data-scene="' + id + '">' + sceneName(id) + "</button>",
        )
        .join("")
    : chapters
        .slice(offset, offset + (side ? sides.length : 10))
        .map(([name], i) => {
          const phase = offset + i;
          const complete = unlocked(side ? "s" + i : "m" + phase);
          return (
            '<button data-phase="' +
            phase +
            '"><b>' +
            number((side ? i : phase) + 1) +
            "</b>" +
            name +
            (complete ? '<i aria-label="Complete">✓</i>' : "") +
            "</button>"
          );
        })
        .join("");
  const note = [
    "Play any mission and continue from there. Mission Select has its own checkpoint.",
    "Ten hard missions. Each objective starts a new checkpoint. Your main campaign stays saved.",
    "Five optional stories. Starting a job replaces only your side mission checkpoint.",
    "Finish a mission to unlock its conversation here. Replays leave your checkpoints untouched.",
  ][tab];
  modal(
    "missions",
    "Brickstorm  /  20 missions  +  5 side missions",
    [
      "Mission select",
      "The Lost Minute",
      "Side missions",
      "Story log  ·  " +
        logbook().length +
        " / " +
        (FREE + sides.length + stages.length),
    ][tab],
    '<nav class="chapterTabs">' +
      tabs +
      '</nav><div class="' +
      (archive ? "logGrid" : side ? "levels sideGrid" : "levels") +
      '">' +
      grid +
      "</div><p>" +
      note +
      "</p>",
    opts,
  );
  $("copy")
    .querySelectorAll("[data-tab]")
    .forEach((b) => (b.onclick = () => missions(+b.dataset.tab)));
  $("copy")
    .querySelectorAll("[data-scene]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          conversation(b.dataset.scene, () => missions(3), true)),
    );
  $("copy")
    .querySelectorAll("[data-phase]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const phase = +b.dataset.phase;
          begin({
            slot: side ? "side" : "select",
            phase,
            active: phase >= 3 ? [0, 1] : [],
            broken: phase > 3 ? generators.map((g) => g.id) : [],
          });
        }),
    );
}
$("missions").onclick = () => missions();

$("play").onclick = () => begin(saved("main"));
$("how").onclick = () => guide(true);
$("fresh").onclick = () =>
  modal(
    "confirm",
    "Start over",
    "New campaign?",
    "Starting over replaces your saved checkpoint and collectibles.",
    [
      ["Cancel", title],
      ["Start over", () => begin(null)],
    ],
  );
function handleKey(e) {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const c = e.code;
  if (
    ["Space", "ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(c) &&
    S.mode === "play"
  )
    e.preventDefault();
  if (S.mode === "story" && storyKey && c !== "KeyM") {
    if (
      ["Enter", "Space"].includes(c) &&
      document.activeElement.tagName === "BUTTON" &&
      !e.repeat
    )
      return;
    if (e.repeat || storyKey(c)) e.preventDefault();
    return;
  }
  if (e.repeat) return;
  if (c === "KeyM") {
    toggleSound();
    return;
  }
  if (S.mode === "menu") {
    if (c === "Enter" && document.activeElement.tagName !== "BUTTON")
      begin(saved("main"));
    if (/^Digit[0-9]$/.test(c)) {
      select((+c.at(-1) + 9) % 10);
      sound("switch");
    }
    return;
  }
  if (c === "Escape") {
    if (S.mode === "play") pause();
    else if (S.mode === "audio") $("buttons").firstChild.click();
    else if (S.mode === "setup" || S.mode === "ops") title();
    else if (S.mode === "pause" || S.mode === "brief") resume();
    else if (S.mode === "help") $("buttons").firstChild.click();
    else if (S.mode === "confirm" || S.mode === "missions") title();
    return;
  }
  if (S.mode !== "play") return;
  unlock();
  keys.add(c);
  if (c === "KeyL") {
    if (document.pointerLockElement) document.exitPointerLock();
    else
      renderer.domElement
        .requestPointerLock?.()
        ?.catch(() => say("Drag to orbit the camera"));
  }
  if (c === "Space") jump();
  if (c === "KeyJ" || c === "KeyK") queueAttack(c);
  if (c === "KeyF") {
    power();
    if (S.mode !== "play") stateModal();
  }
  if (c === "KeyR") dodge();
  if (c === "KeyQ") switchTo((P.k + 1) % heroes.length);
  if (/^Digit[0-9]$/.test(c)) switchTo((+c.at(-1) + 9) % 10);
  if (c === "KeyE") {
    if (!S.prompt) sound("invalid");
    interact();
    if (S.mode !== "play") stateModal();
  }
}
window.addEventListener("keydown", handleKey);
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => {
  if (S.mode === "play") pause();
  keys.clear();
});
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("pointerlockchange", () => {
  lock = !!document.pointerLockElement;
});
renderer.domElement.addEventListener("mousedown", (e) => {
  if (S.mode !== "play") return;
  drag = true;
  unlock();
  if (e.button === 2 || e.button === 0) {
    let key = e.button === 2 ? "KeyK" : "KeyJ";
    queueAttack(key);
    keys.add(key);
  }
});
window.addEventListener("mouseup", (e) => {
  drag = false;
  keys.delete(e.button === 2 ? "KeyK" : "KeyJ");
});
window.addEventListener("mousemove", (e) => {
  if (S.mode === "play" && (drag || lock)) {
    P.yaw += e.movementX * 0.005;
    P.pitch = clamp(P.pitch + e.movementY * 0.004, -0.06, 0.98);
  }
});
window.addEventListener("wheel", (e) => {
  if (S.mode === "play") P.zoom = clamp(P.zoom + e.deltaY * 0.006, 4, 11);
});
function chase(dt) {
  let p = P.p.clone().add(V(0, 1.42, 0)),
    d = V(-sin(P.yaw) * cos(P.pitch), sin(P.pitch), cos(P.yaw) * cos(P.pitch));
  let len = P.zoom;
  const test = V();
  for (let i = 0.34; i < len; i += 0.18) {
    test.copy(p).addScaledVector(d, i);
    if ((zone?.blocks || buildings).some((b) => inside(test, b, 0.33))) {
      len = Math.max(0.25, i - 0.23);
      break;
    }
  }
  let dest = p.clone().addScaledVector(d, len);
  camera.position.lerp(
    dest,
    dt === 0 || len < P.zoom - 0.2 ? 1 : 1 - Math.exp(-dt * 16),
  );
  if ((zone?.blocks || buildings).some((b) => inside(camera.position, b, 0.18)))
    camera.position.copy(dest);
  camera.lookAt(p);
  lightAt(P.p);
  camera.updateMatrixWorld();
  heroes[P.k].g.visible = camera.position.distanceTo(p) > 1.26;
}
let overlayIndex = 0;
function badge(p, text, cls, pin = false, extra = 1) {
  let q = p.clone().project(camera);
  if (q.z > 1 || q.z < -1) {
    if (!pin) return;
    q.x = q.x > 0 ? -1 : 1;
    q.y = 0;
  }
  if (!pin && (Math.abs(q.x) > 1 || Math.abs(q.y) > 1)) return;
  let div = $("overlay").children[overlayIndex++];
  if (!div) {
    div = document.createElement("div");
    $("overlay").append(div);
  }
  div.className = cls;
  div.style.display = "block";
  div.style.opacity = extra;
  div.style.left = clamp(50 + q.x * 50, 6, 94) + "%";
  let top = clamp(50 - q.y * 50, 19, 72);
  if (pin && q.x > 0.4) top = Math.max(top, S.ops ? 30 : 24);
  div.style.top = top + "%";
  if (div.innerHTML !== text) div.innerHTML = text;
}
const rad = $("radar").getContext("2d");
function radar(goal) {
  let c = rad;
  c.save();
  c.clearRect(0, 0, 320, 320);
  c.translate(160, 160);
  c.rotate(-P.yaw);
  c.scale(3.4, 3.4);
  c.translate(-P.p.x, -P.p.z);
  if (zone) {
    c.fillStyle = "#304872";
    if (zone.phase !== 6) c.fillRect(-zone.w, -zone.d, zone.w * 2, zone.d * 2);
    c.fillStyle = "#688ab3";
    for (let b of [...zone.blocks, ...zone.platforms])
      c.fillRect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2);
    if (zone.phase === 7) {
      c.fillStyle = "#536e94";
      c.fillRect(-5, -45, 10, 90);
    }
    for (let a of zone.nodes) {
      if (!a.g.visible || (zone.phase === 9 && !a.light.visible)) continue;
      dot(
        a.p,
        1.65,
        zone.phase === 5 && !a.cage.visible ? "#5dff88" : "#40ecff",
      );
    }
  } else {
    c.fillStyle = "#2d547a";
    c.fillRect(-64, -64, 128, 128);
    c.fillStyle = "#12274b";
    for (let i of [-32, 0, 32]) {
      c.fillRect(i - 5, -64, 10, 128);
      c.fillRect(-64, i - 5, 128, 10);
    }
    for (let b of buildings) {
      c.fillStyle = "#6387a8";
      c.fillRect(b.x - 8, b.z - 8, 16, 16);
    }
  }
  function dot({ x, z }, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, z, r, 0, TAU);
    c.fill();
  }
  if (!zone) for (let a of pads) dot(a.p, 0.99, "#00faff");
  for (let a of enemies) dot(a.p, 1.35, a.hacked ? "#67ffa8" : "#ff3564");
  if (!zone) dot(mentor.g.position, 1.57, "#97fb84");
  if (goal) {
    let p = goal.p.clone().sub(P.p);
    p.y = 0;
    p.clampLength(0, 42).add(P.p);
    dot(p, 2.78, "#ffe132");
    dot(p, 1.36, "#242d47");
  }
  c.restore();
  c.save();
  c.translate(160, 160);
  c.beginPath();
  c.moveTo(0, -19);
  c.lineTo(14, 16);
  c.lineTo(0, 10);
  c.lineTo(-14, 16);
  c.closePath();
  c.fillStyle = "white";
  c.strokeStyle = "#092044";
  c.lineWidth = 4;
  c.stroke();
  c.fill();
  c.restore();
}
function hud() {
  let phase = S.phase,
    k = P.k,
    target = goal();
  if ($("avatar").getAttribute("src") !== photos[k])
    $("avatar").src = photos[k];
  el("playerName", names[k]);
  el("score", S.score.toLocaleString());
  el("rare", S.ops ? S.bonuses + "/7" : S.rare + "/10");
  el("health", Math.ceil(P.hp) + " HP");
  $("hp").style.width = P.hp + "%";
  $("hurt").style.opacity = P.hurt * 2.2;
  let count =
    phase === 0
      ? enemies.length > 4
        ? enemies.length + " left"
        : 4 - enemies.length + "/4"
      : phase === 1
        ? S.active.length + "/2"
        : phase === 3
          ? generators.filter((a) => a.hp <= 0).length + "/3"
          : "";
  const info = missionInfo();
  if (info) count = info[0];
  el("area", (zone?.name || "Neon Harbor").toUpperCase());
  el(
    "chapter",
    phase === FREE
      ? "FREE ROAM"
      : phase >= sideStart
        ? "Side mission " + number(phase - sideStart + 1) + " / " + sides.length
        : "Mission " + number(phase + 1) + " / " + FREE,
  );
  el("task", chapters[phase][0] + "  " + count);
  let desc = info?.[1] || chapters[phase][1];
  if (phase === 0 && !enemies.length) desc = "Speak with Tickwright.";
  if (
    phase === 1 &&
    target &&
    pads.includes(target) &&
    Math.abs(target.p.x - P.p.x) < 10 &&
    Math.abs(target.p.z - P.p.z) > 10
  )
    desc = "Go around to the lift on the far sidewalk.";
  if (phase === 1 && target?.f) desc = "Defeat the rooftop guards.";
  if (phase === 1 && target?.lights) desc = "Press E at the signal tower.";
  el("desc", desc);
  let boss = enemies.find((e) => e.boss);
  visible("boss", !!boss);
  if (boss) {
    $("boss").firstChild.textContent =
      (boss.title || castNames[boss.k]) +
      "  •  " +
      "P" +
      (boss.stage + 1) +
      "/3  •  " +
      (boss.locked
        ? "Shield"
        : boss.exposed > 0
          ? "Exposed"
          : boss.stage === 2
            ? "Armored"
            : Math.ceil(boss.hp) + " HP");
    $("boss").classList.toggle("open", boss.exposed > 0);
    $("boss").lastChild.firstChild.style.width =
      (100 * boss.hp) / boss.max + "%";
  }
  el(
    "power",
    "[F]  " +
      skills[k] +
      "  /  " +
      (Math.max(P.cd[k], P.powerLock) > 0
        ? Math.ceil(Math.max(P.cd[k], P.powerLock)) + "s"
        : "Ready"),
  );
  $("charge").style.width = (1 - P.cd[k] / cooldowns[k]) * 100 + "%";
  $("prompt").innerHTML = S.prompt ? "<kbd>E</kbd> &nbsp;" + S.prompt : "";
  el(
    "toast",
    S.toastTime > 0
      ? S.toast
      : P.guard > 0
        ? "Shield active  " + Math.ceil(P.guard) + "s"
        : "",
  );
  overlayIndex = 0;
  if (target && !P.flight) {
    let d = Math.ceil(P.p.distanceTo(target.p));
    if ((!target.f && (!S.prompt || d > 4)) || d > 16)
      badge(
        target.p
          .clone()
          .add(
            V(
              0,
              target.f
                ? target.boss
                  ? target.size * 2.7 + 0.5
                  : 3.62
                : phase === 6
                  ? 0.4
                  : phase === 8
                    ? 5.3
                    : phase === 5 || phase === 9
                      ? 4.6
                      : 2.42,
              0,
            ),
          ),
        (pads.includes(target) ? "LIFT  " : "◆  ") + d + " m",
        "marker",
        true,
      );
  }
  for (let e of [...enemies, ...(zone ? [] : generators)])
    if (e.hp > 0 && !e.boss && e.p.distanceTo(P.p) < 16 && (e.f || phase === 3))
      badge(
        e.p.clone().add(V(0, e.f ? 2.56 : 2.94, 0)),
        '<i style="width:' + (100 * e.hp) / (e.max || 105) + '%"></i>',
        "enemy",
      );
  for (let a of labels)
    badge(a.p, "−" + a.s, "damage", false, Math.min(1, a.t * 3));
  for (let i = overlayIndex; i < $("overlay").childElementCount; i++)
    $("overlay").children[i].style.display = "none";
  soloHUD();
  radar(target);
}
title();
function frame(t) {
  let dt = Math.min(0.08, (t - last) / 1000) || 0.016;
  last = t;
  clock += dt;
  soundtrack(
    S,
    P,
    enemies,
    cars,
    zone,
    S.ops ? ops.seconds : S.remaining,
    !$("menu").hidden,
  );
  if (S.mode === "menu") titleFrame();
  else if (S.mode === "play") {
    let n = Math.ceil(dt / 0.016);
    for (let i = 0; i < n && S.mode === "play"; i++) tick(dt / n);
    // A completed stage has already advanced the save. Its next map is
    // created only when the player chooses Deploy, so don't draw that HUD yet.
    if (S.mode === "play") {
      chase(S.time < 0.12 ? 0 : dt);
      hud();
    } else stateModal();
  } else {
    requestAnimationFrame(frame);
    return;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
