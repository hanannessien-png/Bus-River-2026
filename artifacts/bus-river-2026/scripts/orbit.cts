// Drive the actual Parade component and RN Web timing/interpolation code with
// a deterministic frame clock. Replace only the host views and PNG loader.
const assert = require("node:assert/strict");
const Module = require("node:module");
const React = require("react");
const { act, create } = require("react-test-renderer");
const web = require("react-native-web");
const Animated = { ...web.Animated, View: "layer", Image: "poses" };
const load = Module._load;
Module._load = function (id, ...args) {
  if (id === "react-native")
    return { ...web, Animated, View: "box", Text: "text" };
  if (id.endsWith(".png")) return id;
  return load.call(this, id, ...args);
};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let frameMs = 20,
  now = 0,
  serial = 0;
const frames = new Map();
const previousClock = Date.now;
Object.defineProperty(performance, "now", {
  value: () => now,
  configurable: true,
});
Date.now = () => now;
global.requestAnimationFrame = (f) => {
  frames.set(++serial, f);
  return serial;
};
global.cancelAnimationFrame = (id) => frames.delete(id);
function advance(ms) {
  const end = now + ms;
  while (now < end) {
    now = Math.min(end, now + frameMs);
    const running = [...frames.values()];
    frames.clear();
    for (const callback of running) callback(now);
  }
}
const { Parade } = require("../src/ui/Parade");
const { layout } = require("../src/ui/geometry");
const {
  freshOrbit,
  coast,
  lapMs,
  timeline,
  capacity,
} = require("../src/ui/path");
const level = require("../src/levels/levels.json")[1];
const g = layout(400, 880, 38, 24, level, false);
const props = {
  g,
  queue: level.queue,
  head: 0,
  progress: new Animated.Value(0),
  symbols: false,
  motion: 0,
  low: false,
  orbit: freshOrbit(0),
  browsing: false,
  paused: false,
};
const draw = () => React.createElement(Parade, props);
let root;
act(() => {
  root = create(draw());
});
function actors() {
  return root.root
    .findAllByType("layer")
    .filter((x) => x.props.style[1]?.width);
}
function read(x) {
  return typeof x === "number" ? x : x.__getValue();
}
function position(actor) {
  const transform = actor.props.style[2].transform;
  return [read(transform[0].translateX), read(transform[1].translateY)];
}
const idle = timeline(0);
const crowd = actors();
assert(crowd.length >= capacity);
for (let j = 0; j <= 12; j++) {
  if (j) advance(lapMs / 4);
  for (let id = 0; id < capacity; id++) {
    const [x, y] = position(crowd[id]),
      target = idle(id, now, g);
    assert(
      Math.abs(x - target.x) < 1 && Math.abs(y - target.y) < 2,
      `rider ${id} at ${now}ms: ${x},${y} vs ${target.x},${target.y}`,
    );
  }
}
advance(600);
props.orbit = coast(props.orbit, 0, now);
props.paused = true;
act(() => root.update(draw()));
const held = position(actors()[0]);
advance(4200);
assert.deepEqual(position(actors()[0]), held);
props.paused = false;
act(() => root.update(draw()));
advance(1200);
const resumed = position(actors()[0]);
assert(Math.hypot(held[0] - resumed[0], held[1] - resumed[1]) > 25);
act(() => root.unmount());
assert.equal(frames.size, 0);
const { frameBudget } = require("../src/ui/frameQuality");
const { group, finishOrbit, align } = require("../src/ui/path");
const { move, start } = require("../src/engine/game");
const { solve } = require("../src/solver");
let game = start(level),
  raw;
for (const id of solve(game).line) {
  const turn = move(game, id);
  game = turn.game;
  raw = group(turn.steps).find((s) => s.times);
  if (raw) break;
}
const budget = frameBudget();
for (let i = 0; i < 30; i++) assert.equal(budget(1000 / 20), i >= 11);
for (let i = 0; i < 360; i++) budget(1000 / 60);
assert.equal(budget(1000 / 60), false);
for (const hz of [15, 20, 24, 30, 60, 90, 120]) {
  const adaptive = frameBudget();
  frameMs = 1000 / hz;
  now = 0;
  for (let i = 0; i < hz; i++) adaptive(frameMs);
  props.low = adaptive(frameMs);
  assert.equal(props.low, hz <= 30);
  props.orbit = freshOrbit(0);
  props.step = undefined;
  props.head = 0;
  act(() => {
    root = create(draw());
  });
  const ring = actors();
  let error = 0;
  for (let frame = 0; frame < hz * 6; frame++) {
    advance(frameMs);
    for (const id of [0, 11, 56, 111]) {
      const pos = position(ring[id]),
        expected = idle(id, now, g);
      error = Math.max(
        error,
        Math.hypot(pos[0] - expected.x, pos[1] - expected.y + expected.lift),
      );
    }
  }
  assert(error < 2, `drift ${error} at ${hz}Hz`);
  props.orbit = coast(props.orbit, 0, now);
  const step = (props.step = align(raw, props.orbit));
  props.progress.setValue(0);
  act(() => root.update(draw()));
  const moving = actors();
  const at = timeline(0, step, props.orbit);
  let completed = false;
  Animated.timing(props.progress, {
    duration: step.ms,
    easing: web.Easing.linear,
    toValue: 1,
    useNativeDriver: false,
  }).start(({ finished }) => {
    completed = finished;
  });
  const begin = now;
  let max = 0;
  while (!completed && now < begin + step.ms + 200) {
    advance(frameMs);
    for (let id = 0; id < step.times.length; id++) {
      const [x, y] = position(moving[id]),
        target = at(id, now - begin, g);
      max = Math.max(max, Math.hypot(x - target.x, y - target.y + target.lift));
    }
  }
  assert(completed && now - begin - step.ms < frameMs + 1);
  assert(max < 8, `wave drift ${max} at ${hz}Hz`);
  const carried = position(moving[step.times.length]);
  props.orbit = finishOrbit(props.orbit, step);
  props.head = step.times.length;
  props.step = undefined;
  act(() => root.update(draw()));
  const after = position(actors()[0]);
  assert(Math.hypot(after[0] - carried[0], after[1] - carried[1]) < 0.1);
  act(() => root.unmount());
  assert.equal(frames.size, 0);
  console.log(
    `Simulated ${hz} Hz: ${props.low ? "light" : "full"}, ${step.times.length} boardings, max offset idle ${error.toFixed(2)}, wave ${max.toFixed(2)} logical px`,
  );
}
Date.now = previousClock;
delete performance.now;
console.log(
  `Parade: ${capacity} riders kept turning for three laps, stopped on pause and moved on resume.`,
);
