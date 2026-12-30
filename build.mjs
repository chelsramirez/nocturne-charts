import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
let rolldown;
try {
  ({ rolldown } = await import("rolldown"));
} catch (error) {
  throw new Error("Rolldown is required to build Nocturne Charts. Install it with: npm install --no-save rolldown@1.6.0", { cause: error });
}

const chunksDir = path.join(root, "assets", "chunks");
const bundle = await rolldown({
  input: path.join(root, "src", "main.tsx"),
  platform: "browser",
});
const { output } = await bundle.generate({
  dir: root,
  format: "esm",
  entryFileNames: "assets/chunks/main-[hash].js",
  chunkFileNames: "assets/chunks/[name]-[hash].js",
  minify: true,
});
await bundle.close();

// Remove only previously generated JavaScript chunks.
fs.mkdirSync(chunksDir, { recursive: true });
for (const name of fs.readdirSync(chunksDir)) {
  if (name.endsWith(".js")) fs.unlinkSync(path.join(chunksDir, name));
}
for (const file of output) {
  const target = path.join(root, file.fileName);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, file.type === "chunk" ? file.code : file.source);
}

// Download the default Birth Chart view in parallel with the entry bundle.
const chunks = new Map(output.filter((f) => f.type === "chunk").map((f) => [f.fileName, f]));
const preload = new Set();
function add(name) {
  if (preload.has(name)) return;
  const chunk = chunks.get(name);
  if (!chunk) return;
  preload.add(name);
  for (const dependency of chunk.imports) add(dependency);
}
for (const chunk of chunks.values()) {
  if (chunk.facadeModuleId && chunk.facadeModuleId.replaceAll("\\", "/").endsWith("/src/BirthChartView.tsx")) add(chunk.fileName);
}
const htmlPath = path.join(root, "index.html");
let html = fs.readFileSync(htmlPath, "utf8");
const links = [...preload].map((name) => '    <link rel="modulepreload" href="./' + name + '" />').join("\n");
const replacement = "    <!-- initial-view-preloads -->\n" + (links ? links + "\n" : "") + "    <!-- /initial-view-preloads -->";
if (/<!-- initial-view-preloads -->[\s\S]*?<!-- \/initial-view-preloads -->/.test(html)) {
  html = html.replace(/<!-- initial-view-preloads -->[\s\S]*?<!-- \/initial-view-preloads -->/, replacement.trim());
} else {
  html = html.replace("</head>", replacement + "\n  </head>");
}
const entry = [...chunks.values()].find((chunk) => chunk.isEntry);
if (!entry) throw new Error("Missing entry chunk.");
html = html.replace(/<script type="module" src="[^"]+"><\/script>/, '<script type="module" src="./' + entry.fileName + '"><\/script>');
html = html.replace(/\n[ \t]*<link rel="modulepreload" href="\.\/assets\/chunks\/main-[^"]+" \/>/, "");
fs.writeFileSync(htmlPath, html);

// Support pages cached before the site switched to module scripts.
fs.writeFileSync(
  path.join(root, "bundle.js"),
  "import(" + JSON.stringify("./" + entry.fileName) + ");\n"
);
console.log("Built " + chunks.size + " JavaScript chunks.");
