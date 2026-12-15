export const levels = ["Easy", "Normal", "Hard", "Heroic", "Nightmare"];
export const grades = [
  "Normal",
  "Moderate",
  "Challenging",
  "Hard",
  "Very hard",
];
export const tactics = [
  "More time, lighter hits and fewer patrols.",
  "Standard solo progression with tactical encounters.",
  "Quicker reinforcements and more evasive rivals.",
  "Extra hazards, tighter timers and less healing.",
  "Relentless waves and the shortest recovery windows.",
];
export const settings = { difficulty: 1 };
const key = "brickstorm.difficulty";
try {
  let n = JSON.parse(localStorage.getItem(key));
  if (Number.isInteger(n) && levels[n]) settings.difficulty = n;
} catch {}
export function setDifficulty(n) {
  if (levels[n]) {
    settings.difficulty = n;
    try {
      localStorage.setItem(key, String(n));
    } catch {}
  }
}
export function grade(s) {
  return s.ops
    ? [0, 1, 1, 2, 2, 3, 3, 4][s.stage]
    : Math.min(4, Math.floor(s.phase / 2));
}
export const tuning = {
  health: 1.1,
  speed: 1.1,
  damage: 1.15,
  cooldown: 1.15,
  healingRate: 0.8,
};
