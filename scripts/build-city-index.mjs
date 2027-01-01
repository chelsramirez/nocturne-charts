// Builds the compact, sharded GeoNames city index used by the birth-city search.
// Source: https://download.geonames.org/export/dump/ (cities500.zip, admin1CodesASCII.txt, countryInfo.txt)
// Usage: node scripts/build-city-index.mjs <dir-with-geonames-files>
// Output: assets/cities/<key>.txt (committed; GitHub Pages serves them gzip-compressed)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srcDir = process.argv[2] || path.join(root, "geonames");
const outDir = path.join(root, "assets", "cities");

const fold = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const readLines = (f) => fs.readFileSync(path.join(srcDir, f), "utf8").split("\n").filter(Boolean);

const admin = new Map();
for (const line of readLines("admin1CodesASCII.txt")) {
  const p = line.split("\t");
  admin.set(p[0], p[1]);
}
const admin2 = new Map();
try {
  for (const line of readLines("admin2Codes.txt")) {
    const p = line.split("	");
    admin2.set(p[0], p[1]);
  }
} catch {
  // Optional: only used to tell apart places that share a name and region.
}
const countries = new Map();
for (const line of readLines("countryInfo.txt")) {
  if (line.startsWith("#")) continue;
  const p = line.split("\t");
  if (p.length > 4) countries.set(p[0], p[4]);
}

// Skip abandoned, historical, destroyed and historical capitals.
const excluded = new Set(["PPLQ", "PPLH", "PPLW", "PPLCH"]);
const rows = readLines("cities500.txt")
  .map((l) => l.split("\t"))
  .filter((r) => r[6] === "P" && !excluded.has(r[7]));

const shards = new Map();
for (const r of rows) {
  let key = fold(r[2] || r[1]).charAt(0);
  if (!/^[a-z]$/.test(key)) key = "_";
  if (!shards.has(key)) shards.set(key, []);
  shards.get(key).push(r);
}

fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith(".txt")) fs.unlinkSync(path.join(outDir, f));

let rawTotal = 0;
let gzTotal = 0;
const summary = [];
for (const key of [...shards.keys()].sort()) {
  const list = shards.get(key).sort((a, b) => (Number(b[14]) || 0) - (Number(a[14]) || 0));
  const tzList = [...new Set(list.map((r) => r[17]))].sort();
  const adminKeys = [...new Set(list.map((r) => r[8] + "." + r[10]))].sort();
  const tzIdx = new Map(tzList.map((t, i) => [t, i]));
  const adminIdx = new Map(adminKeys.map((t, i) => [t, i]));
  const cols = [[], [], [], [], [], []];
  for (const r of list) {
    cols[0].push(r[1].replace(/[\t\n\f]/g, " "));
    cols[1].push(r[2] !== r[1] ? r[2] : "");
    cols[2].push(adminIdx.get(r[8] + "." + r[10]).toString(36));
    cols[3].push(String(Math.round(Number(r[4]) * 1000)));
    cols[4].push(String(Math.round(Number(r[5]) * 1000)));
    cols[5].push(tzIdx.get(r[17]).toString(36));
  }
  // County / district names, stored only for rows whose "City, Region, Country" label repeats.
  const labelCount = new Map();
  for (const r of list) {
    const k = r[1] + "|" + r[8] + "." + r[10];
    labelCount.set(k, (labelCount.get(k) || 0) + 1);
  }
  const districts = list.map((r) => {
    const k = r[1] + "|" + r[8] + "." + r[10];
    if ((labelCount.get(k) || 0) < 2) return "";
    return admin2.get(r[8] + "." + r[10] + "." + r[11]) || "";
  });
  const adminTable = adminKeys.map((k) => {
    const cc = k.split(".")[0];
    const code = k.slice(cc.length + 1);
    const name = admin.get(k) || "";
    // US states: keep the postal abbreviation too, so "Florence, AL" searches work.
    const abbr = cc === "US" ? code : "";
    return [name, countries.get(cc) || cc, cc, abbr].join("|");
  });
  const text = cols.map((c) => c.join("\n")).join("\n\f\n") + "\n\f\n" + districts.join("\n") + "\n\f\n" + adminTable.join("\n") + "\n\f\n" + tzList.join("\n") + "\n";
  fs.writeFileSync(path.join(outDir, key + ".txt"), text);
  const raw = Buffer.byteLength(text);
  const gz = zlib.gzipSync(Buffer.from(text), { level: 9 }).length;
  rawTotal += raw;
  gzTotal += gz;
  summary.push({ key, rows: list.length, raw, gz });
}
console.table(summary);
console.log("cities", rows.length, "raw", rawTotal, "gz", gzTotal);
