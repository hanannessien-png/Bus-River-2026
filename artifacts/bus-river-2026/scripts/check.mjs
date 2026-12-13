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
  encode,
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
import {
  group,
  enqueue,
  launches,
  door,
  timeline,
  freshOrbit,
  coast,
  finishOrbit,
  align,
  lapMs,
  capacity,
} from "../src/ui/path.ts";
import { jumble, generate, jumbleForPlay } from "../src/generator/index.ts";
import { solve, hintFor } from "../src/solver/index.ts";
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
assert.equal(group(res.steps)[1].ms, 5 * rules.boarding + rules.walk);
const resume = decode(JSON.stringify(afterMove(initial, res.game, res.steps)));
assert.deepEqual(resume.session, res.game);
assert.deepEqual(undo(resume.session).now, one.now);
assert.equal(decode("unfinished").index, 0);
assert.throws(() => decode("unfinished", true));
assert.throws(() => decode('{"version":900}', true));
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
    assert(Math.abs(g.y + g.board + g.tray - (height - bottom)) < 0.01);
    const loaded = layout(width, height, top, bottom, l, n === 0, rules.banner);
    assert(
      Math.abs(
        loaded.y +
          loaded.board +
          loaded.tray -
          (height - bottom - rules.banner),
      ) < 0.01,
    );
    if (n > 0) assert(l.vehicles.length >= 40 && l.vehicles.length <= 50);
  }
  const g = layout(width, height, top, bottom, heavy, false);
  const times = launches(20);
  assert.equal(times[1], rules.boarding);
  assert.equal(times[7] - times[6], rules.fast);
  const ms = times[19] + rules.walk;
  for (let slot = 0; slot <= 7; slot++) {
    const at = timeline(0, { ms, times, slots: Array(20).fill(slot) }),
      after = timeline(
        20,
        undefined,
        finishOrbit(freshOrbit(0), { before: { head: 0 }, times }),
      );
    const end = door(slot, g);
    for (let i = 0; i < 20; i++) {
      const last = at(i, times[i] + rules.walk, g);
      assert(Math.hypot(last.x - end.x, last.y - end.y) < 1e-8);
      assert.equal(last.opacity, 0);
      const waiting = at(i, 0, g),
        start = timeline(0)(i, 0, g);
      assert.equal(waiting.x, start.x);
      assert.equal(waiting.y, start.y);
    }
    for (let i = 20; i < 200; i++) {
      const a = at(i, ms, g),
        b = after(i, 0, g);
      assert.equal(a.x, b.x);
      assert.equal(a.y, b.y);
    }
  }
}
const seq = enqueue(group(res.steps), group(move(res.game, 1).steps));
assert.equal(seq[0].kind, "park");
assert.equal(seq[1].kind, "park");
const mixedWave = seq[2];
assert.equal(mixedWave.kind, "board");
assert.deepEqual([...new Set(mixedWave.slots)], [1, 2]);
assert(mixedWave.times[6] < mixedWave.times[0] + rules.walk);
assert.equal(mixedWave.before.parked.length, 2);
let parallel = 0;
for (let i = 0; i < 200; i++) {
  let game = start(levelAt(i));
  for (const id of solve(game).line) {
    const { steps, game: next } = move(game, id),
      waves = group(steps);
    assert.deepEqual(
      waves.flatMap((w) => w.slots ?? []),
      steps.filter((s) => s.kind === "board").map((s) => s.target.slot),
    );
    assert.deepEqual(
      waves.filter((w) => w.kind === "leave").map((w) => w.target.v.id),
      steps.filter((s) => s.kind === "leave").map((s) => s.target.v.id),
    );
    for (const wave of waves) {
      if (wave.kind !== "board") continue;
      if (new Set(wave.slots).size > 1) parallel++;
      assert.equal(wave.times.length, wave.slots.length);
      const counts = new Map();
      for (let j = 0; j < wave.slots.length; j++) {
        const slot = wave.slots[j],
          target = wave.before.parked.find((b) => b.slot === slot);
        assert.equal(target.v.color, wave.before.queue[wave.before.head + j]);
        counts.set(slot, (counts.get(slot) ?? 0) + 1);
        assert(counts.get(slot) <= target.left);
      }
    }
    game = next;
  }
  const profile = { ...fresh(), index: i, session: game };
  const compact = encode(profile);
  assert.deepEqual(decode(compact, true).session, game);
  if (i === 199)
    console.log(
      "Level 200 full undo history:",
      JSON.stringify(profile).length,
      "->",
      compact.length,
      "bytes",
    );
}
assert(parallel > 0);
const legacy = { ...initial, index: 1, started: true, coins: 189 };
assert.equal(decode(JSON.stringify(legacy)).session.now.board.length, 44);
const ongoing = { ...legacy, session: res.game };
const restored = decode(JSON.stringify(ongoing));
assert.deepEqual(restored.session, res.game);
assert.equal(restored.coins, 189);
console.log(
  `Parallel waves: ${parallel}; checked all 200 solution timelines, old saves, dynamic banners and 8 doors at 4 sizes.`,
);
const g = layout(360, 740, 32, 24, heavy, false),
  positions = timeline(0, mixedWave);

// Follow a single passenger for two revolutions without parking any bus.
const idle = timeline(0);
const delta = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const [bottom, left, top, right, lapEnd] = [0, 1, 2, 3, 4].map((n) =>
  idle(0, (n * lapMs) / 4, g),
);
assert(
  bottom.y > left.y && left.x < top.x && top.y < right.y && right.x > bottom.x,
);
assert.equal(left.facing, -1);
assert.equal(right.facing, 1);
assert.equal(top.face, 1);
assert.equal(bottom.face, -1);
assert(delta(lapEnd, bottom) < 1e-6);
for (let i = 0; i < capacity; i++) {
  const a = idle(i, 0, g),
    b = idle(i, lapMs / 4, g);
  const x = g.w / 2,
    y = (186 * g.park) / 264;
  assert(
    (a.x - x) * (b.y - y) - (b.x - x) * (a.y - y) > 0,
    "clockwise quarter-turn",
  );
  assert(delta(idle(i, 100, g), idle(i, lapMs + 100, g)) < 1e-6);
}
// Transition from idle through parking, several partial rows and successive
// boarding waves, including a refill that spans the end of an animation.
for (let start = 0; start < 24; start++) {
  let head = start,
    orbit = coast(freshOrbit(head), head, start * 753);
  for (const n of [1, 6, 20, 24, 3, 11]) {
    const wave = align(
      {
        before: { head },
        slots: Array.from({ length: n }, (_, i) => 1 + (i % 3)),
      },
      orbit,
    );
    const at = timeline(head, wave, orbit),
      prior = timeline(head, undefined, orbit);
    const done = finishOrbit(orbit, wave),
      later = timeline(head + n, undefined, done);
    const settled = coast(done, head + n, lapMs),
      next = timeline(head + n, undefined, settled);
    for (let j = 0; j < rules.visible + 24; j++) {
      const id = head + j;
      assert(delta(prior(id, 0, g), at(id, 0, g)) < 1e-6);
      if (j < n) {
        const t = wave.times[j];
        assert(Math.abs(at(id, t, g).x - g.w / 2) < 9 * g.k);
        assert(delta(at(id, t + rules.walk, g), door(wave.slots[j], g)) < 1e-6);
        assert(delta(at(id, Math.max(0, t - 0.01), g), at(id, t, g)) < 0.1);
      } else {
        assert(delta(at(id, wave.ms, g), later(id, 0, g)) < 1e-6);
        assert(delta(later(id, lapMs, g), next(id, 0, g)) < 1e-6);
        assert(delta(later(id, lapMs, g), later(id, lapMs * 2, g)) < 1e-6);
        assert(
          delta(
            at(id, Math.max(0, wave.times[0] - 0.01), g),
            at(id, wave.times[0], g),
          ) < 0.1,
        );
      }
    }
    head += n;
    orbit = coast(done, head, start * 50);
  }
}
console.log(
  "Clockwise idle laps, four facing directions, gate, two refills and 144 chained waves OK",
);
const before = performance.now();
let peak = 0;
for (let frame = 0; frame < 1000; frame++) {
  const t = performance.now();
  for (let i = 0; i < rules.visible + 24; i++)
    positions(i, (mixedWave.ms * frame) / 1000, g);
  peak = Math.max(peak, performance.now() - t);
}
console.log(
  `Path math only, ${rules.visible + 24} positions x 1000: ${Math.round(performance.now() - before)}ms, peak ${peak.toFixed(2)}ms`,
);

// Run the sliced UI versions, not just the synchronous level validator.
globalThis.requestAnimationFrame = (fn) =>
  setImmediate(() => fn(performance.now()));
const puzzle = start(heavy);
assert.equal(await hintFor(puzzle), solve(puzzle).line[0]);
const changed = await jumbleForPlay(puzzle);
assert(changed);
const shuffled = rearrange(grant(puzzle, 0), changed).game;
assert(solve(shuffled).solvable);
assert.deepEqual(
  decode(encode({ ...initial, session: shuffled }), true).session,
  shuffled,
);
console.log(
  "Sliced hint and jumble on level 200, including saved shuffle/undo history OK",
);
