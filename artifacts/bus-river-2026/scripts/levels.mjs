import { writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { generate } from "../src/generator/index.ts";
import { start, move, horizontal } from "../src/engine/game.ts";
import { solve } from "../src/solver/index.ts";
const path = "src/levels/levels.json";
if (process.argv.includes("--generate")) {
  const vehicles = ["red", "blue", "yellow", "purple"].map((color, id) => ({
    color,
    id,
    kind: "bus",
    seats: 12,
    length: 3,
    x: [4, 0, 0, 2][id],
    y: [0, 1, 2, 3][id],
    dir: ["U", "R", "D", "L"][id],
  }));
  const first = {
    cols: 5,
    rows: 5,
    vehicles,
    queue: [...vehicles, ...vehicles].flatMap((v) => Array(6).fill(v.color)),
  };
  writeFileSync(
    path,
    JSON.stringify([
      first,
      ...Array.from({ length: 199 }, (_, i) => generate(i + 2, 1500)),
    ]),
  );
}
const levels = JSON.parse(readFileSync(path));
assert.equal(levels.length, 200);
const rows = [];
const seen = new Set();
for (const [index, l] of levels.entries()) {
  const cells = new Set();
  const n = index + 1;
  if (n > 1) assert(l.vehicles.length >= 40 && l.vehicles.length <= 50);
  const shape = JSON.stringify(l.vehicles);
  assert(!seen.has(shape));
  seen.add(shape);
  for (const v of l.vehicles)
    for (let j = 0; j < v.length; j++) {
      let x = v.x + (horizontal(v) ? j : 0),
        y = v.y + (horizontal(v) ? 0 : j);
      const key = x + "," + y;
      assert(!cells.has(key) && x >= 0 && y >= 0 && x < l.cols && y < l.rows);
      cells.add(key);
    }
  assert(cells.size <= 0.62 * l.cols * l.rows);
  let s = start(l);
  const time = performance.now();
  const a = solve(s);
  const elapsed = performance.now() - time;
  assert(a.solvable);
  for (const id of a.line) {
    const result = move(s, id);
    assert(!result.error);
    assert(result.steps.every((t) => t.target.slot > 0 && t.target.slot <= 4));
    s = result.game;
  }
  assert.equal(s.now.status, "won");
  assert.equal(s.now.head, l.queue.length);
  const row = [
    n,
    l.vehicles.length,
    new Set(l.queue).size,
    a.difficulty,
    elapsed.toFixed(2),
  ];
  rows.push(row);
  console.log(row.join("\t"));
}
const summary = [
  [1, 10],
  [11, 40],
  [41, 100],
  [101, 200],
]
  .map(([a, b]) => {
    const band = rows.slice(a - 1, b),
      range = (i) =>
        `${Math.min(...band.map((r) => r[i]))}–${Math.max(...band.map((r) => r[i]))}`;
    return `- Levels ${a}–${b}: ${band.length} layouts, ${range(1)} vehicles, ${range(2)} colors, ${range(4)} ms`;
  })
  .join("\n");
console.log(summary);
writeFileSync(
  "docs/LEVELS_REPORT.md",
  `# 200/200 solvable\n\nReplayed every solution using only standard bays. Timings are Node measurements.\n\n${summary}\n\nLevel|Vehicles|Colors|Search score|ms\n---|---|---|---|---\n${rows.map((r) => r.join("|")).join("\n")}\n`,
);
console.log("200/200 solvable");
