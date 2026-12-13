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
let now = 0,
  serial = 0;
const frames = new Map();
const previousClock = Date.now;
Date.now = () => now;
global.requestAnimationFrame = (f) => {
  frames.set(++serial, f);
  return serial;
};
global.cancelAnimationFrame = (id) => frames.delete(id);
function advance(ms) {
  const end = now + ms;
  while (now < end) {
    now = Math.min(end, now + 20);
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
Date.now = previousClock;
console.log(
  `Parade: ${capacity} riders kept turning for three laps, stopped on pause and moved on resume.`,
);
