import { build } from "esbuild";
import fs from "node:fs";
const test = process.argv.includes("--test");
const base = fs.readFileSync("index.html", "utf8");
const api = `
import * as audio from './audio.js'
import * as game from './game.js'
import * as city from './city.js'
window.dev={T,figure,pose,audio,settings,...game,...city,get zone(){return game.zone},begin,hud,chase,camera,renderer,scene,frame,resume,pause,title,guide,titleFrame}
`;
const js = (
  await build({
    stdin: {
      contents: fs.readFileSync("main.js", "utf8") + (test ? api : ""),
      resolveDir: process.cwd(),
    },
    loader: { ".wav": "dataurl" },
    bundle: true,
    minify: !test,
    write: false,
    format: "iife",
    legalComments: "inline",
  })
).outputFiles[0].text;
const css = (
  await build({
    entryPoints: ["style.css"],
    bundle: true,
    minify: true,
    loader: { ".woff2": "dataurl" },
    write: false,
  })
).outputFiles[0].text;
const licenses = [
  "three",
  "@fontsource/anton",
  "@fontsource/barlow",
  "@fontsource/barlow-condensed",
]
  .map(
    (p) => p + "\n" + fs.readFileSync("node_modules/" + p + "/LICENSE", "utf8"),
  )
  .join("\n");
const html = base
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => "<style>" + css + "</style>",
  )
  .replace(
    '<script type="module" src="./main.js"></script>',
    () =>
      "<script>" +
      js.replaceAll("</script>", "<\\/script>") +
      "</script>\n<!-- " +
      licenses +
      " -->",
  );
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync(test ? "dist/test.html" : "dist/Brickstorm.html", html);
console.log("Bundled", html.length);
