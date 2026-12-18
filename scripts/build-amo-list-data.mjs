/**
 * Build published AMO medal-list datasets for the static site from backend JSON.
 *
 * Usage (from repo root):
 *   node scripts/build-amo-list-data.mjs
 *   node scripts/build-amo-list-data.mjs --backend /path/to/backend
 *
 * Writes js/data/amo-finals-YYYY-data.js from data/amo-finals.json.
 * Copies preliminary 2026 from js/finals-2026-data.js when present.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, "..");
const backendArg = process.argv.indexOf("--backend");
const BACKEND =
  backendArg !== -1 && process.argv[backendArg + 1]
    ? path.resolve(process.argv[backendArg + 1])
    : path.resolve(REPO, "../backend");

const CAT_TO_CODE = {
  "AMO Normal Kidbee": "NK",
  "AMO Open Kidbee": "OK",
  "AMO Normal Senior": "NS",
  "AMO Open Senior": "OS",
};

const MEDAL_TO_CODE = {
  Gold: "G",
  Silver: "S",
  Bronze: "B",
  Participation: "P",
  "Honorable Mention": "H",
};

function gradeLabel(grade) {
  if (grade === undefined || grade === null || grade === "") return "";
  const g = String(grade).trim();
  if (!g) return "";
  if (/^grade\s/i.test(g)) return g;
  if (/^\d+$/.test(g)) return `Grade ${g}`;
  return g;
}

function toRows(records) {
  const rows = [];
  for (const r of records) {
    const code = CAT_TO_CODE[r.category];
    const award = MEDAL_TO_CODE[r.medal];
    if (!code || !award) {
      console.warn("Skip record (unknown cat/medal):", r.fullName, r.category, r.medal);
      continue;
    }
    const score =
      r.result === undefined || r.result === null || r.result === ""
        ? ""
        : Number(r.result);
    rows.push([
      code,
      award,
      0,
      r.fullName || `${r.firstName || ""} ${r.lastName || ""}`.trim(),
      r.school || "",
      gradeLabel(r.grade),
      r.country || "",
      score,
      0,
    ]);
  }

  const buckets = {};
  for (const row of rows) {
    const key = `${row[0]}|${row[1]}`;
    (buckets[key] ||= []).push(row);
  }
  for (const group of Object.values(buckets)) {
    group.sort((a, b) => {
      const sa = a[7] === "" ? -Infinity : a[7];
      const sb = b[7] === "" ? -Infinity : b[7];
      if (sb !== sa) return sb - sa;
      return String(a[3]).localeCompare(String(b[3]));
    });
    let rank = 0;
    let prevScore = Symbol.for("unset");
    group.forEach((row, i) => {
      const sc = row[7];
      if (sc !== prevScore) {
        rank = i + 1;
        prevScore = sc;
      }
      row[2] = rank;
    });
  }

  const order = { NK: 0, OK: 1, NS: 2, OS: 3 };
  const medalOrder = { G: 0, S: 1, B: 2, H: 3, P: 4 };
  rows.sort((a, b) => {
    const c = (order[a[0]] ?? 9) - (order[b[0]] ?? 9);
    if (c) return c;
    const m = (medalOrder[a[1]] ?? 9) - (medalOrder[b[1]] ?? 9);
    if (m) return m;
    return a[2] - b[2];
  });
  return rows;
}

function writeDataJs(outPath, globalName, comment, rows) {
  const body = `/** ${comment} */\nwindow.${globalName} = ${JSON.stringify(rows)};\n`;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, body, "utf8");
  console.log("Wrote", path.relative(REPO, outPath), `(${rows.length} rows)`);
}

const finalsPath = path.join(BACKEND, "data/amo-finals.json");
if (!fs.existsSync(finalsPath)) {
  console.error("Missing backend finals file:", finalsPath);
  process.exit(1);
}

const finals = JSON.parse(fs.readFileSync(finalsPath, "utf8"));
const byYear = { 2025: [], 2026: [] };
for (const r of finals) {
  const y = Number(r.year) || 2025;
  if (byYear[y]) byYear[y].push(r);
}

const dataDir = path.join(REPO, "js/data");
for (const [year, recs] of Object.entries(byYear)) {
  const rows = toRows(recs);
  writeDataJs(
    path.join(dataDir, `amo-finals-${year}-data.js`),
    `AMO_FINALS_${year}_DATA`,
    `AMO Finals ${year} — generated from backend data/amo-finals.json`,
    rows
  );
}

const prelimSource = path.join(REPO, "js/finals-2026-data.js");
const prelimOut = path.join(dataDir, "amo-preliminary-2026-data.js");
if (fs.existsSync(prelimSource)) {
  const src = fs.readFileSync(prelimSource, "utf8");
  const m =
    src.match(/window\.AMO_PRELIMINARY_2026_DATA\s*=\s*(\[[\s\S]*?\]);\s*\n/) ||
    src.match(/window\.FINALS_2026_DATA\s*=\s*(\[[\s\S]*?\]);\s*(?:\n|$)/);
  if (!m) {
    console.error("Could not parse preliminary rows from js/finals-2026-data.js");
    process.exit(1);
  }
  const rows = JSON.parse(m[1]);
  const shim = `/** AMO Preliminary 2026 — published medal list (source: js/finals-2026-data.js) */
window.AMO_PRELIMINARY_2026_DATA = ${JSON.stringify(rows)};
window.FINALS_2026_DATA = window.AMO_PRELIMINARY_2026_DATA;
`;
  fs.writeFileSync(prelimOut, shim, "utf8");
  console.log("Wrote", path.relative(REPO, prelimOut), `(${rows.length} rows)`);
  const compat = path.join(REPO, "js/finals-2026-data.js");
  fs.writeFileSync(
    compat,
    `/** Compatibility shim — use js/data/amo-preliminary-2026-data.js */\n${shim}`,
    "utf8"
  );
  console.log("Wrote", path.relative(REPO, compat));
}

const winnersSource = path.join(REPO, "data/amo-finals-2026-winners.json");
if (fs.existsSync(winnersSource)) {
  const { winners } = JSON.parse(fs.readFileSync(winnersSource, "utf8"));
  const buckets = {};
  const rows = winners.map((w) => {
    const key = `${w.category}|${w.medal}`;
    buckets[key] = (buckets[key] || 0) + 1;
    return [w.category, w.medal, buckets[key], w.fullName, "", "", w.country, "", 0];
  });
  writeDataJs(
    path.join(dataDir, "amo-finals-2026-winners-data.js"),
    "AMO_FINALS_2026_WINNERS_DATA",
    "AMO Finals 2026 — public Final Winner List (data/amo-finals-2026-winners.json)",
    rows
  );
}

const prelimBackend = path.join(BACKEND, "data/amo-preliminary.json");
const prelimBackendRows = JSON.parse(fs.readFileSync(prelimBackend, "utf8"));
console.log(
  "\nBackend check:",
  finals.length,
  "finals records;",
  prelimBackendRows.length,
  "preliminary API records (published list stays on site)."
);