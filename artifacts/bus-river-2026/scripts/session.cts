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
  BackHandler: { addEventListener: () => ({ remove: noop }) },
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
const constants = { executionEnvironment: "storeClient" };
const { sdk, control, requests, shows } = require("./ad-events.cts");
const load = Module._load;
Module._load = function (id, ...args) {
  if (id === "react-native") return native;
  if (id === "expo-constants") return constants;
  if (id === "react-native-google-mobile-ads") return sdk;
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
async function adReview() {
  const {
    fresh,
    levelAt,
    encode,
    decode,
  } = require("../src/engine/profile.ts");
  const { start: begin, clear } = require("../src/engine/game.ts");
  const { solve } = require("../src/solver/index.ts");
  const { initAds } = require("../src/services/ads");
  const key = "bus-river:progress";
  native.Platform.OS = "android";
  await initAds();
  assert.equal(requests.length, 0);
  constants.executionEnvironment = "standalone";
  control.allowed = false;
  await initAds();
  assert.equal(requests.length, 0);
  control.allowed = true;
  const profile = fresh();
  profile.index = 149;
  profile.session = begin(levelAt(149));
  profile.coins = 147;
  profile.winsSinceAd = 2;
  profile.lastAd = Date.now();
  profile.session.now.charges = [1, 2, 3];
  profile.session.restarts = 2;
  values.set(key, encode(profile));
  await start();
  await act(async () => p.show("game"));
  for (let i = 0; i < 4; i++) {
    const state = p.run.session.now;
    const v = state.board.find(
      (b) => b.color !== state.queue[state.head] && clear(b, state.board),
    );
    await act(async () => p.tap(v.id));
  }
  while (p.active) await act(async () => finish({ finished: true }));
  assert.equal(p.current.status, "lost");
  assert.equal(p.run.winsSinceAd, 2);
  assert.equal(shows.length, 0);
  await act(async () => onState("background"));
  await act(async () => onState("active"));
  assert.equal(p.current.status, "lost");
  await act(async () => p.retry());
  assert.equal(p.current.status, "lost");
  assert.deepEqual(shows, ["rewarded"]);
  await stop();
  const saved = decode(values.get(key), true);
  saved.lastAd = 0;
  values.set(key, encode(saved));
  await start();
  await act(async () => p.show("game"));
  assert.equal(p.run.index, 149);
  assert.equal(p.current.status, "playing");
  assert.equal(p.current.head, 0);
  assert.deepEqual(p.current.charges, [1, 2, 3]);
  assert.equal(p.run.coins, 147);
  assert.equal(p.run.session.restarts, 2);
  assert.deepEqual(shows, ["rewarded"]);
  await stop();
  shows.length = 0;
  // Win four real levels. The third interstitial isn't ready, the fourth is.
  async function win() {
    const line = solve(p.run.session).line;
    assert(line);
    await act(async () => {
      for (const id of line) p.tap(id);
    });
    let n = 0;
    while (p.active) {
      assert(++n < 500);
      await act(async () => finish({ finished: true }));
    }
    assert.equal(p.current.status, "won");
  }
  const { ads } = require("../src/config/ads.config.ts");
  assert.equal(new Set(Object.values(ads)).size, 5);
  assert(
    Object.values(ads).every((id) => /^ca-app-pub-\d{16}[~/]\d{10}$/.test(id)),
  );
  values.set(key, encode(fresh()));
  await start();
  await act(async () => p.show("game"));
  assert.equal(shows.length, 0);
  for (let n = 1; n <= 3; n++) {
    await win();
    assert.equal(p.run.winsSinceAd, n);
    assert.equal(shows.length, 0);
    if (n === 3) {
      control.interstitialAvailable = false;
      // Simulate an SDK show failure on Next. There is no mid-level retry.
      control.mode = "failed";
    }
    await act(async () => Promise.all([p.next(), p.next()]));
    assert.equal(p.run.index, n);
  }
  assert.deepEqual(shows, ["interstitial"]);
  assert.equal(p.run.winsSinceAd, 3);
  control.mode = "close";
  control.interstitialAvailable = true;
  control.pending();
  await win();
  assert.equal(shows.length, 1);
  await act(async () => p.next());
  assert.equal(p.run.index, 4);
  assert.equal(p.run.winsSinceAd, 0);
  assert.deepEqual(shows, ["interstitial", "interstitial"]);
  await win();
  const coins = p.run.coins;
  await act(async () => p.double());
  assert.equal(p.run.coins, coins);
  assert(!p.run.doubled);
  control.mode = "earned";
  await act(async () => {
    p.double();
    p.double();
  });
  assert.equal(p.run.coins, coins + 20);
  assert(p.run.doubled);
  await act(async () => p.double());
  assert.equal(p.run.coins, coins + 20);
  assert.equal(shows.filter((k) => k === "rewarded").length, 2);
  await stop();
  await start();
  assert(p.run.doubled);
  assert.equal(p.run.coins, coins + 20);
  await stop();
  const readyProfile = decode(values.get(key), true);
  readyProfile.lastAd = 0;
  readyProfile.winsSinceAd = 3;
  values.set(key, encode(readyProfile));
  await start();
  assert.equal(shows.at(-1), "appOpen");
  await act(async () => p.show("game"));
  await act(async () => p.next());
  assert.equal(p.run.index, 5);
  assert.equal(shows.at(-1), "appOpen");
  await stop();
  console.log(
    "Ad event tests: preview/consent, third win vs fourth fallback, no loss ad, cold restart, resume, early close, double reward exactly once, app open and cooldown OK",
  );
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
  await adReview();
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
