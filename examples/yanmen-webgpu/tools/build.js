import { build } from "esbuild";
import { readFileSync as read, writeFileSync } from "node:fs";
const {
  outputFiles: [js],
} = await build({
  plugins: [
    {
      name: "portable-view",
      setup(b) {
        b.onLoad({ filter: /three.webgpu.js$/ }, ({ path }) => ({
          contents: read(path, "utf8").replaceAll("this.swizzle = 'rgba';", ""),
        }));
      },
    },
  ],
  entryPoints: ["src/main.js"],
  bundle: true,
  write: false,
  format: "iife",
  target: "es2022",
  minify: true,
  legalComments: "inline",
});
let template = read("src/layout.html", "utf8");
const font = "node_modules/@fontsource/ma-shan-zheng/";
let faces = "";
for (const [key, unicode] of Object.entries(
  JSON.parse(read(font + "unicode.json")),
)) {
  if (!key.startsWith("[")) continue;
  let ranges = unicode
    .replaceAll("U+", "")
    .split(",")
    .map((a) => a.split("-").map((c) => parseInt(c, 16)));
  if (
    !Array.from(template).some(
      (c) =>
        c.charCodeAt(0) > 255 &&
        ranges.some(
          ([a, b = a]) => c.charCodeAt(0) >= a && c.charCodeAt(0) <= b,
        ),
    )
  )
    continue;
  let base = read(
    font + "files/ma-shan-zheng-" + key.slice(1, -1) + "-400-normal.woff2",
  ).toString("base64");
  faces +=
    "@font-face{font-family:brush;src:url(data:font/woff2;base64," +
    base +
    ') format("woff2");unicode-range:' +
    unicode +
    "}";
}
let licenses = [
  "node_modules/three/LICENSE",
  font + "LICENSE",
  "tools/LICENSE-hybrid",
]
  .map((p) => read(p, "utf8"))
  .join("\n");
writeFileSync(
  "index.html",
  template
    .replace("/*fonts*/", () => faces)
    .replace("/*bundle*/", () => js.text.replace(/<\/script/gi, "<\\/script")) +
    "\n<!--" +
    licenses +
    "-->",
);
