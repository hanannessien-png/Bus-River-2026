import { trials } from "../src/levels/trials.ts";
import {
  horizontal,
  move,
  start,
  undo,
  restart,
  clear,
} from "../src/engine/game.ts";
import assert from "node:assert/strict";
for (const [index, level] of trials.entries()) {
  let g = start(level);
  const used = new Set();
  for (const v of level.vehicles) {
    for (let k = 0; k < v.length; k++) {
      const x = v.x + (horizontal(v) ? k : 0),
        y = v.y + (horizontal(v) ? 0 : k),
        cell = `${x}:${y}`;
      assert(
        x >= 0 && x < level.cols && y >= 0 && y < level.rows && !used.has(cell),
        cell,
      );
      used.add(cell);
    }
    assert(clear(v, g.now.board), `blocked: level ${index + 1} id ${v.id}`);
    const before = JSON.stringify(g.now);
    const { game, steps, error } = move(g, v.id);
    assert(!error, `level ${index + 1} id ${v.id} ${error}`);
    assert.equal(before, JSON.stringify(g.now));
    assert.equal(move(game, v.id).game, game);
    for (const step of steps) {
      assert(step.target.slot <= 4 && step.target.slot >= 1);
      if (step.kind === "board")
        assert.equal(
          step.target,
          step.before.parked.find(
            (b) => b.v.color === level.queue[step.before.head],
          ),
        );
    }
    if (game.now.status === "playing") assert.deepEqual(undo(game).now, g.now);
    g = game;
  }
  assert(used.size <= 0.62 * level.cols * level.rows);
  assert.equal(g.now.status, "won");
  assert.equal(g.now.head, level.queue.length);
  console.log(
    `Level ${index + 1}: ${level.vehicles.length} vehicles / ${level.queue.length} riders, cleared`,
  );
}
const one = start(trials[0]);
assert.equal(move(one, 1).error, "blocked");
const second = restart(restart(one));
assert.equal(restart(second), second);
let session = one;
for (let i = 0; i < 3; i++) session = undo(move(session, 0).game);
session = move(session, 0).game;
assert.equal(undo(session), session);
let loss = start(trials[4]);
for (const id of [1, 7, 0, 11]) loss = move(loss, id).game;
assert.equal(loss.now.status, "lost");
assert.equal(loss.now.parked.length, 4);
const flow = move(one, 0);
assert.deepEqual(
  flow.steps.map((s) => s.kind),
  ["park", ...Array(12).fill("board"), "leave"],
);
assert.equal(flow.steps[7].ms, 100);
console.log(
  "Blocking, repeat taps, snapshots, free limits, loss, animation order OK",
);
import { layout } from "../src/ui/geometry.ts";
for (const [width, height, top, bottom] of [
  [320, 568, 30, 24],
  [360, 740, 30, 35],
  [402, 874, 67, 34],
  [800, 1280, 40, 24],
]) {
  for (const level of trials) {
    const g = layout(width, height, top, bottom, level, level === trials[0]);
    for (const v of level.vehicles) {
      const b = g.vehicle(v);
      assert(b.x >= b.width / 2 && b.x + b.width / 2 <= g.w);
      assert(
        b.y - b.height / 2 >= g.y &&
          b.y + b.height / 2 <= g.y + g.board - g.help,
      );
    }
    assert(g.y + g.board + g.tray <= height - bottom - 49.9);
  }
}
console.log("Board bounds and banner separation checked at 4 portrait sizes");
