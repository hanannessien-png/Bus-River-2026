import assert from "node:assert/strict";
import {
  move,
  undo,
  restart,
  grant,
  revive,
  unlock,
  rearrange,
  start,
  clear,
} from "../src/engine/game.ts";
import {
  fresh,
  claim,
  spin,
  decode,
  tick,
  levelAt,
  nextLevel,
  afterMove,
  buy,
  collect,
} from "../src/engine/profile.ts";
import { rules } from "../src/config/levels.config.ts";
import { layout } from "../src/ui/geometry.ts";
import { group, launches, ring, door, location } from "../src/ui/path.ts";
import { jumble, generate } from "../src/generator/index.ts";
import { solve } from "../src/solver/index.ts";
const initial = fresh(),
  one = initial.session;
assert.equal(move(one, 1).error, "blocked");
const second = restart(restart(one));
assert.equal(restart(second), second);
assert.equal(restart(second, true).restarts, 3);
let session = one;
for (let i = 0; i < 3; i++) session = undo(move(session, 0).game);
session = move(session, 0).game;
assert.equal(undo(session), session);
assert.equal(undo(session, true).now.head, 0);
const res = move(one, 0);
assert.equal(res.game.now.parked[0].left, 6);
assert.equal(move(res.game, 0).game, res.game);
assert.equal(res.game.now.head, 6);
assert.equal(group(res.steps)[1].ms, 1250 + rules.walk);
const resume = decode(JSON.stringify(afterMove(initial, res.game, res.steps)));
assert.deepEqual(resume.session, res.game);
assert.deepEqual(undo(resume.session).now, one.now);
assert.equal(decode("unfinished").index, 0);
let p = initial;
for (let i = 0; i < 4; i++) {
  const action = move(p.session, i);
  p = afterMove(p, action.game, action.steps);
}
assert.equal(p.coins, 20);
assert.equal(p.session.now.status, "won");
assert.equal(p.stats[1], 48);
p = nextLevel(p);
assert.equal(p.session.now.charges[1], 1);
assert.equal(p.index, 1);
const vip = move(grant(one, 2), 1, true);
assert.equal(vip.game.now.parked[0].slot, 0);
assert.equal(undo(vip.game).now.charges[2], 1);
const arranged = rearrange(grant(res.game, 1));
assert.equal(arranged.game.now.parked.length, 0);
assert.deepEqual(undo(arranged.game).now.queue, res.game.now.queue);
const mixed = jumble(one);
assert(mixed);
const remixed = rearrange(grant(one, 0), mixed);
assert(solve(remixed.game).solvable);
assert.deepEqual(undo(remixed.game).now.board, one.now.board);
let loss = start(levelAt(149));
for (let i = 0; i < 4; i++) {
  const s = loss.now;
  const v = s.board.find(
    (b) => b.color !== s.queue[s.head] && clear(b, s.board),
  );
  assert(v);
  if (i === 3) {
    const extended = move(unlock(loss, 6), v.id).game;
    assert.equal(extended.now.status, "playing");
    assert.equal(restart(extended).now.extras.length, 0);
  }
  loss = move(loss, v.id).game;
}
assert.equal(loss.now.status, "lost");
assert.equal(loss.now.parked.length, 4);
const back = revive(loss);
assert.equal(back.history.length, 1);
assert.deepEqual(back.now.extras, [5]);
console.log(
  "Game: win, loss, snapshots, duplicate tap, reload, undo, quotas, all boosters and revive OK",
);
const today = claim(initial);
assert.equal(today.coins, 50);
assert.equal(claim(today), today);
const spun = spin(today, 2);
assert.equal(spun.coins, 90);
assert.equal(spin(spun, 2), spun);
const tomorrow = tick(spun, spun.maxSeen + 86400000);
assert.equal(tomorrow.daily.spun, false);
const frozen = tick(tomorrow, today.maxSeen);
assert(frozen.frozen);
assert.equal(claim(frozen), frozen);
assert.equal(spin(frozen, 1), frozen);
assert.equal(tick(frozen, tomorrow.maxSeen - 1).frozen, true);
assert.equal(tick(frozen, tomorrow.maxSeen).frozen, false);
let reward = initial;
for (let i = 0; i < 7; i++)
  reward = claim(tick(reward, initial.maxSeen + i * 86400000));
assert.equal(reward.cycle, 0);
assert.equal(reward.coins, 810);
assert.equal(reward.session.now.charges[1], 1);
const skin = buy(reward, "skin", 1);
assert.equal(skin.coins, 460);
assert.equal(buy(skin, "skin", 1).coins, 460);
assert.equal(buy(skin, "theme", 5), skin);
const pack = buy(skin, "pack", 2);
assert.equal(pack.session.now.charges[2], 3);
const medal = collect(p, true, 0);
assert.equal(medal.coins, p.coins + 50);
assert.equal(collect(medal, true, 0), medal);
console.log(
  "Economy: reward cycle, wheel, purchases, clock rollback and claims OK",
);
const heavy = levelAt(199);
assert.equal(heavy.vehicles.length, 50);
for (const n of [201, 238, 314, 982, 1201, 5000]) {
  const a = generate(n);
  assert.deepEqual(generate(n), a);
  assert(solve(start(a)).solvable);
  assert(a.vehicles.length >= 45);
}
assert(solve(start(generate(400, 0))).solvable);
for (const [width, height, top, bottom] of [
  [320, 568, 30, 24],
  [360, 740, 30, 35],
  [402, 874, 67, 34],
  [800, 1280, 40, 24],
]) {
  for (let n = 0; n < 200; n++) {
    const l = levelAt(n),
      g = layout(width, height, top, bottom, l, n === 0);
    for (const v of l.vehicles) {
      const b = g.vehicle(v);
      assert(b.x >= b.width / 2 && b.x + b.width / 2 <= g.w);
      assert(
        b.y - b.height / 2 >= g.y &&
          b.y + b.height / 2 <= g.y + g.board - g.help,
      );
    }
    assert(g.y + g.board + g.tray <= height - bottom - 49.9);
  }
  const g = layout(width, height, top, bottom, heavy, false);
  const times = launches(20);
  assert.equal(times[1], 250);
  assert.equal(times[7] - times[6], 100);
  const finalMs = times[19] + rules.walk;
  for (let slot = 0; slot <= 7; slot++) {
    const end = door(slot, g);
    for (let i = 0; i < 20; i++) {
      const launch = location(i, times[i], times, slot, g);
      assert.equal(launch.x, ring(0, g).x);
      assert.equal(launch.y, ring(0, g).y);
      const last = location(i, times[i] + rules.walk, times, slot, g);
      assert(Math.hypot(last.x - end.x, last.y - end.y) < 1e-8);
      assert.equal(last.opacity, 0);
    }
    for (let i = 20; i < 44; i++) {
      const last = location(i, finalMs, times, slot, g);
      assert.equal(last.x, ring(i - 20, g).x);
      assert.equal(last.y, ring(i - 20, g).y);
    }
  }
}
console.log(
  "Path: 8 doors × 20 arrivals × 4 screen sizes, every following rider continuous at rest. Board bounds: 800 layouts OK",
);
const before = performance.now();
let peak = 0;
const queue = Array.from(
  { length: 500 },
  (_, i) => heavy.queue[i % heavy.queue.length],
);
const g = layout(360, 740, 32, 24, heavy, false),
  t = launches(20);
for (let frame = 0; frame < 1000; frame++) {
  const now = performance.now();
  for (let i = 0; i < Math.min(queue.length, 44); i++)
    location(i, frame * 3.74, t, 1, g);
  peak = Math.max(peak, performance.now() - now);
}
console.log(
  `Node path model only: 50 vehicles, ${queue.length} riders, ${Math.round(performance.now() - before)}ms / 1000 samples, peak sample ${peak.toFixed(2)}ms, heap ${Math.round(process.memoryUsage().heapUsed / 1048576)}MiB`,
);
