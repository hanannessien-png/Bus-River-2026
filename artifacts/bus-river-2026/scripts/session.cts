// Run the real controller and serial storage wrapper with memory-backed native I/O.
const assert = require("node:assert/strict");
const Module = require("node:module");
const React = require("react");
const { act, create } = require("react-test-renderer");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const values = new Map();
const disk = {
  async getItem(key) {
    return values.get(key) ?? null;
  },
  async setItem(key, value) {
    await Promise.resolve();
    values.set(key, value);
  },
};
const noop = () => {};
let onState, finish;
const native = {
  AppState: {
    addEventListener: (_, f) => {
      onState = f;
      return { remove: noop };
    },
  },
  Platform: { OS: "web" },
  Easing: { linear: noop },
  Animated: {
    Value: class {
      setValue() {}
    },
    timing: () => ({
      start: (f) => {
        finish = f;
      },
      stop: () => {
        finish = undefined;
      },
    }),
  },
};
const load = Module._load;
Module._load = function (id, ...args) {
  if (id === "react-native") return native;
  if (id === "expo-constants") return { executionEnvironment: "storeClient" };
  if (id === "@react-native-async-storage/async-storage") return disk;
  if (id === "../services/feedback") return { feedback: noop };
  if (id === "../services/audio") return { audio: noop, playSound: noop };
  return load.call(this, id, ...args);
};
global.requestAnimationFrame = () => 1;
global.cancelAnimationFrame = noop;
const { usePlay } = require("../src/ui/usePlay.ts");
const { en } = require("../src/i18n/en.ts");
let p, root;
function Page() {
  p = usePlay(false);
  return null;
}
async function start() {
  await act(async () => {
    root = create(React.createElement(Page));
  });
  assert(p.ready);
}
async function stop() {
  await act(async () => root.unmount());
}
async function run() {
  await start();
  assert.equal(p.run.page, "home");
  await act(async () => p.show("daily"));
  await act(async () => {
    p.gift(false);
    p.gift(false);
  });
  assert.equal(p.run.coins, 50);
  await act(async () => {
    p.close();
    p.show("game");
    p.tap(0);
    p.tap(0);
  });
  assert.equal(p.run.session.now.head, 6);
  assert.equal(p.active.kind, "park");
  await act(async () => finish({ finished: true }));
  assert.equal(p.active.kind, "board");
  assert.equal(p.active.times.length, 6);
  await act(async () => onState("background"));
  assert(p.run.paused);
  assert.equal(finish, undefined);
  await act(async () => onState("active"));
  assert(p.run.paused);
  await act(async () => p.pause(false));
  assert.equal(p.active.kind, "board");
  assert.equal(typeof finish, "function");
  await stop();
  await start();
  assert.equal(p.run.page, "home");
  await act(async () => p.show("game"));
  assert.equal(p.run.page, "game");
  assert.equal(p.current.head, 6);
  assert.equal(p.current.parked[0].left, 6);
  assert.equal(p.run.coins, 50);
  await act(async () => p.rewind());
  assert.equal(p.current.board.length, 4);
  assert.equal(p.current.parked.length, 0);
  assert.equal(p.free, 2);
  await act(async () => {
    p.pause(true);
    p.show("home");
    p.show("daily");
    p.gift(false);
  });
  assert.equal(p.run.coins, 50);
  await act(async () => {
    p.close();
    p.show("game");
    p.retry();
    p.retry();
    p.retry();
  });
  assert.equal(p.run.session.restarts, 2);
  assert.equal(p.notice, en.ad);
  await act(async () => {
    p.tap(0);
    p.tap(1);
    p.tap(2);
    p.tap(3);
  });
  await stop();
  await start();
  assert.equal(p.run.coins, 70);
  assert.equal(p.current.status, "won");
  await act(async () => p.next());
  assert.equal(p.run.index, 1);
  assert.equal(p.run.session.restarts, 0);
  await stop();
  console.log(
    "Controller and storage: coin claim, first boarding, reload, undo, ad unavailable, burst taps, win and next level OK",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (root) await stop();
    Module._load = load;
  });
