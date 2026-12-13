import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useLayoutEffect,
} from "react";
import {
  Animated,
  AppState,
  BackHandler,
  Platform,
  Easing,
  Linking,
} from "react-native";
import {
  move,
  undo,
  restart,
  unlock,
  revive,
  rearrange,
  grant,
  type Step,
} from "../engine/game";
import {
  fresh,
  tick,
  claim,
  spin,
  collect,
  buy,
  nextLevel,
  onColdLaunch,
  afterMove,
  type Profile,
} from "../engine/profile";
import { feedback } from "../services/feedback";
import { audio, playSound } from "../services/audio";
import { load, save } from "../services/storage";
import * as ads from "../services/ads";
import { prices, economy, rewards, contact } from "../config/economy.config";
import {
  group,
  enqueue,
  align,
  coast,
  freshOrbit,
  finishOrbit,
  type Orbit,
} from "./path";
import { jumbleForPlay } from "../generator";
import { adRules } from "../config/ads.config";
import { frameBudget } from "./frameQuality";
import { hintFor } from "../solver";
import { en } from "../i18n/en";
export type Panel =
  | "home"
  | "game"
  | "shop"
  | "settings"
  | "daily"
  | "wheel"
  | "tasks"
  | "medals"
  | "policy"
  | "reset"
  | "power"
  | "extra"
  | "hint";
type Run = Profile & {
  page: Panel;
  frames: Step[];
  paused: boolean;
  vip: boolean;
  hint: number;
  choice: number;
  spinIndex: number;
  turns: number;
  motion: number;
  suspended: boolean;
  orbit: Orbit;
};
const make = (p: Profile, page: Panel = "home"): Run => ({
  ...p,
  page,
  frames: [],
  paused: false,
  vip: false,
  hint: -1,
  choice: 0,
  spinIndex: -1,
  turns: 0,
  motion: 0,
  suspended: false,
  orbit: freshOrbit(p.session.now.head),
});
function serial({
  page,
  frames,
  paused,
  vip,
  hint,
  choice,
  spinIndex,
  turns,
  motion,
  suspended,
  orbit,
  ...data
}: Run) {
  return data;
}
export function usePlay(direct: boolean) {
  const [run, setRun] = useState(() => make(fresh(), direct ? "game" : "home")),
    [ready, setReady] = useState(false),
    [error, setError] = useState(false),
    [notice, setNotice] = useState(""),
    [low, setLow] = useState(false),
    [background, setBackground] = useState(false);
  const live = useRef(run),
    [bump, setBump] = useState({ id: -1, serial: 0 }),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    progress = useRef(new Animated.Value(0)).current,
    idleSince = useRef(performance.now());
  const { busy, privacy } = ads.useAds();
  const toast = useCallback((s: string) => {
    clearTimeout(timer.current);
    setNotice(s);
    timer.current = setTimeout(() => setNotice(""), 1900);
  }, []);
  const update = useCallback(
    (patch: Partial<Run>, persist = true) => {
      const current = live.current;
      let next = { ...current, ...patch };
      // Keep the visual clock outside the saved puzzle. Only the current
      // frame is timed, so fast taps never shift a wave already in motion.
      const prev = current.frames[0],
        frame = next.frames[0],
        now = performance.now();
      const head = frame?.before.head ?? next.session.now.head;
      if (
        patch.orbit ||
        (!prev && head !== current.session.now.head) ||
        (prev && !frame && next.session.now.head !== current.session.now.head)
      ) {
        next.orbit = freshOrbit(head);
        idleSince.current = now;
      } else if (
        prev !== frame ||
        (!prev &&
          (current.paused !== next.paused ||
            current.page !== next.page ||
            current.suspended !== next.suspended ||
            current.session.now.status !== next.session.now.status))
      ) {
        next.orbit = prev
          ? finishOrbit(current.orbit, prev)
          : coast(
              current.orbit,
              head,
              current.page === "game" &&
                current.session.now.status === "playing" &&
                !current.paused &&
                !current.suspended
                ? now - idleSince.current
                : 0,
            );
        idleSince.current = now;
      }
      if (frame && frame !== prev && frame.times) {
        next.frames = [align(frame, next.orbit), ...next.frames.slice(1)];
      }
      if (persist) {
        next = tick(next);
        void save(serial(next), () => toast(en.storage));
      }
      live.current = next;
      setRun(next);
    },
    [toast],
  );
  const booting = useRef(false),
    mounted = useRef(false);
  const boot = useCallback(async () => {
    if (booting.current) return;
    booting.current = true;
    setError(false);
    try {
      const saved = await load(),
        profile = onColdLaunch(saved);
      if (!mounted.current) return;
      update(make(profile, direct ? "game" : "home"));
      setReady(true);
      // Play is available as soon as progress is safe. Never interrupt a user
      // who left the launch screen while consent / SDK loading was pending.
      const launch = live.current,
        deadline = performance.now() + adRules.timeout;
      const untouched = () =>
        mounted.current &&
        !direct &&
        live.current === launch &&
        performance.now() < deadline;
      void ads
        .initAds()
        .then(async () => {
          if (
            saved === profile &&
            untouched() &&
            (await ads.showAppOpen(profile.index, profile.lastAd, untouched))
          )
            update({ lastAd: Date.now() });
        })
        .catch(() => console.warn("App-open ad unavailable."));
    } catch {
      booting.current = false;
      setError(true);
    }
  }, [update, direct]);
  useEffect(() => {
    mounted.current = true;
    void boot();
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, [boot]);
  const show = useCallback(
    (page: Panel, choice = 0) => {
      if (ads.adBusy()) return;
      setNotice("");
      playSound("button");
      update({
        page,
        choice,
        paused: false,
        vip: false,
        spinIndex: -1,
        ...(page === "game" ? { started: true } : {}),
      });
    },
    [update],
  );
  function close() {
    const r = live.current;
    show(
      (["extra", "power", "hint"] as Panel[]).includes(r.page)
        ? "game"
        : r.page === "policy" || r.page === "reset"
          ? "settings"
          : "home",
    );
  }
  const active = run.frames[0],
    current = active?.before ?? run.session.now;
  const paused = run.paused || background || busy || run.page !== "game";
  useLayoutEffect(() => {
    if (live.current.suspended !== (background || busy))
      update({ suspended: background || busy }, false);
  }, [background, busy, update, run.suspended]);
  const pause = useCallback(
    (b: boolean) => {
      if (!ads.adBusy()) update({ paused: b, vip: false }, false);
    },
    [update],
  );
  useEffect(() => {
    if (!ready) return;
    const event = AppState.addEventListener("change", (state) => {
      const b = state !== "active";
      setBackground(b);
      if (
        b &&
        live.current.page === "game" &&
        !ads.adBusy() &&
        (live.current.frames.length ||
          live.current.session.now.status === "playing")
      )
        pause(true);
      if (!b) update({});
    });
    const back =
      Platform.OS === "android"
        ? BackHandler.addEventListener("hardwareBackPress", () => {
            const r = live.current;
            if (ads.adBusy()) return true;
            if (r.page === "home") return false;
            if (r.page !== "game") close();
            else if (!r.frames.length && r.session.now.status !== "playing")
              show("home");
            else pause(!r.paused);
            return true;
          })
        : undefined;
    const interval = setInterval(() => {
      const r = live.current,
        t = tick(r);
      if (t.daily !== r.daily || t.frozen !== r.frozen) update({});
    }, 60000);
    return () => {
      event.remove();
      back?.remove();
      clearInterval(interval);
    };
  }, [ready, pause, show, update]);
  useEffect(() => {
    if (!ready) return;
    const muted = background || busy || run.paused;
    audio(!muted && run.settings.sound, !muted && run.settings.music);
    return () => audio(false, false);
  }, [ready, background, busy, run.paused, run.settings]);
  useEffect(() => {
    if (!ready || paused || current.status !== "playing") return;
    const measure = frameBudget(low);
    let last = 0,
      id = 0;
    function sample(now: number) {
      if (last && measure(now - last) !== low) {
        setLow(!low);
        return;
      }
      last = now;
      id = requestAnimationFrame(sample);
    }
    id = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(id);
  }, [low, ready, paused, current.status]);
  // Change the crowd sampling density between moves, never rebuild its
  // native animation graph partway through a walk.
  const frameQuality = useRef(low);
  useLayoutEffect(() => {
    if (!active) frameQuality.current = low;
  }, [low, active]);
  const played = useRef(0);
  useLayoutEffect(() => {
    played.current = 0;
    progress.setValue(0);
  }, [active, progress]);
  useEffect(() => {
    if (!active || paused) return;
    if (!played.current && active.kind !== "board")
      playSound(active.kind === "leave" ? "full" : "move");
    const started = performance.now();
    const motion = Animated.timing(progress, {
      toValue: 1,
      duration: Math.max(1, active.ms - played.current),
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== "web",
    });
    motion.start(({ finished }) => {
      const r = live.current;
      if (!finished || r.frames[0] !== active || r.paused) return;
      const frames = r.frames.slice(1);
      update({ frames }, false);
      if (!frames.length && r.session.now.status !== "playing") {
        const win = r.session.now.status === "won";
        if (r.settings.vibrate) feedback(win ? "win" : "error");
        playSound(win ? "win" : "lose");
      }
    });
    return () => {
      motion.stop();
      if (live.current.frames[0] === active)
        played.current += performance.now() - started;
    };
  }, [active, paused, progress, update]);
  function reward(key: string, fn: (r: Run) => Partial<Run>) {
    if (ads.adBusy() || advancing.current) return;
    void ads
      .showRewarded(key, () => {
        const r = tick(live.current);
        update({ ...fn(r), lastAd: Date.now() });
      })
      .then(({ shown, rewarded }) => {
        if (shown && !rewarded) update({ lastAd: Date.now() });
        if (!shown) toast(en.ad);
      });
  }
  function tap(id: number) {
    const r = live.current;
    if (r.page !== "game" || r.paused || r.suspended || ads.adBusy()) return;
    const res = move(r.session, id, r.vip);
    if (res.error) {
      if (res.error !== "inactive") {
        setBump((b) => ({ id, serial: b.serial + 1 }));
        if (r.settings.vibrate) feedback("error");
        playSound("blocked");
        if (res.error === "full") toast(en.noSpace);
      }
      return;
    }
    if (r.settings.vibrate) feedback("tap");
    playSound("tap");
    setNotice("");
    update({
      ...afterMove(serial(r), res.game, res.steps, r.vip ? 2 : -1),
      hint: -1,
      vip: false,
      frames: enqueue(r.frames, group(res.steps)),
    });
  }
  function rewind() {
    const r = live.current;
    if (r.frames.length) return toast(en.busy);
    if (!r.session.history.length) return toast(en.none);
    const change = (a: Run) => ({
      session: undo(a.session, true),
      vip: false,
      hint: -1,
    });
    if (r.session.undos >= economy.undos) return reward("undo", change);
    update(change(r));
  }
  function retry() {
    const r = live.current;
    if (r.session.now.status === "won" || ads.adBusy()) return;
    const change = (a: Run) =>
      make({ ...serial(a), session: restart(a.session, true) }, "game");
    if (r.session.restarts >= economy.restarts)
      return reward("restart", change);
    update(change(r));
  }
  function offer(page: Panel, choice = 0) {
    const r = live.current;
    if (r.frames.length) return toast(en.busy);
    if (r.session.now.status === "playing") show(page, choice);
  }
  const calculating = useRef(false);
  async function boost(i: number) {
    const r = live.current,
      s = r.session;
    if (r.frames.length) return toast(en.busy);
    if (r.index + 1 < economy.boosters[i])
      return toast(en.unlock(economy.boosters[i]));
    if (i === 2 && s.now.parked.some((x) => x.slot === 0))
      return toast(en.vipBusy);
    if (!s.now.charges[i]) return offer("power", i);
    if (i === 2) return update({ vip: !r.vip, hint: -1 }, false);
    if (calculating.current) return;
    let board;
    if (i === 0) {
      calculating.current = true;
      try {
        board = await jumbleForPlay(s);
      } finally {
        calculating.current = false;
      }
      if (!mounted.current || live.current !== r) return;
    }
    if (board === null) return toast(en.noChange);
    const res = rearrange(s, board);
    if (!res) return toast(en.noChange);
    playSound("move");
    update({
      ...afterMove(serial(r), res.game, res.steps, i),
      motion: r.motion + 1,
      hint: -1,
      vip: false,
      frames: group(res.steps),
    });
  }
  async function purchase(ad: boolean) {
    const r = live.current,
      price =
        r.page === "extra"
          ? prices.extra[r.choice - 5]
          : r.page === "power"
            ? prices.power[r.choice]
            : prices.hint;
    if (!["extra", "power", "hint"].includes(r.page) || ads.adBusy()) return;
    if (!ad && r.coins < price) return toast(en.notEnough);
    if (calculating.current) return;
    let hint: number | undefined = -1;
    if (r.page === "hint") {
      calculating.current = true;
      try {
        hint = await hintFor(r.session);
      } finally {
        calculating.current = false;
      }
      if (!mounted.current || live.current !== r) return;
    }
    if (hint === undefined) return toast(en.noHint);
    const change = (a: Run) => ({
      page: "game" as const,
      coins: a.coins - (ad ? 0 : price),
      hint,
      session:
        a.page === "power"
          ? grant(a.session, a.choice)
          : a.page === "extra"
            ? unlock(a.session, a.choice)
            : a.session,
    });
    if (ad) return reward(r.page, change);
    playSound("coin");
    update(change(r));
  }
  function shop(kind: "pack" | "skin" | "theme", i: number) {
    const r = live.current;
    const next = buy(r, kind, i);
    if (next === r) return toast(en.notEnough);
    playSound("coin");
    update(next);
  }
  function award(medal: boolean, i: number) {
    const r = tick(live.current),
      next = collect(r, medal, i);
    if (next !== r) playSound("coin");
    update(next);
  }
  function gift(double: boolean) {
    const r = tick(live.current);
    if (r.frozen || r.daily.claimed) return update(r);
    if (double) return reward("daily", (a) => claim(a, true));
    playSound("coin");
    update(claim(r));
  }
  function wheel() {
    const r = tick(live.current);
    if (r.frozen) return update(r);
    const i = Math.floor(Math.random() * rewards.wheel.length);
    const change = (a: Run) => ({
      ...spin(a, i, true),
      spinIndex: i,
      turns: a.turns + 1,
    });
    if (r.daily.spun) return reward("wheel", change);
    update(change(r));
  }
  function toggle(key: keyof Profile["settings"]) {
    const s = live.current.settings;
    update({ settings: { ...s, [key]: !s[key] } });
  }
  function link(policy: boolean) {
    const url = policy ? contact.policy : contact.email;
    if (!url) return policy ? show("policy") : toast(en.contact);
    void Linking.openURL(policy ? url : "mailto:" + url).catch(() =>
      toast(en.contact),
    );
  }
  const advancing = useRef(false);
  async function next() {
    const r = live.current;
    if (
      advancing.current ||
      r.frames.length ||
      ads.adBusy() ||
      r.session.now.status !== "won"
    )
      return;
    advancing.current = true;
    try {
      // Next is the only interstitial placement. Never wait for a load, and
      // retry a missed opportunity on the next win, not during the new puzzle.
      const shown = await ads
        .showInterstitial(r.winsSinceAd, r.lastAd)
        .catch(() => false);
      const current = live.current;
      if (current.index !== r.index || current.session.now.status !== "won")
        return;
      const profile = nextLevel(serial(current));
      if (shown) {
        profile.winsSinceAd = 0;
        profile.lastAd = Date.now();
      }
      update(make(profile, "game"));
    } finally {
      advancing.current = false;
    }
  }
  function double() {
    const r = live.current;
    if (
      r.session.now.status !== "won" ||
      r.frames.length ||
      r.doubled ||
      advancing.current
    )
      return;
    reward("win", (a) =>
      a.index !== r.index || a.doubled || a.session.now.status !== "won"
        ? {}
        : { coins: a.coins + economy.reward, doubled: true },
    );
  }
  return {
    run,
    current,
    active,
    paused,
    progress,
    tap,
    bump,
    pause,
    notice,
    toast,
    rewind,
    retry,
    next,
    pending: run.frames
      .filter((f) => f.kind === "park")
      .map((f) => f.target.v.id),
    free: Math.max(0, economy.undos - run.session.undos),
    low: active ? frameQuality.current : low,
    ready,
    error,
    boot,
    busy,
    privacy,
    offer,
    boost,
    hint: run.hint,
    show,
    close,
    purchase,
    shop,
    award,
    gift,
    wheel,
    toggle,
    link,
    reset: () => update(make(fresh())),
    options: () => {
      void ads.privacyOptions().catch(() => toast(en.ad));
    },
    freeCoins: () => reward("shop", (r) => ({ coins: r.coins + rewards.free })),
    double,
    rescue: () => reward("revive", (r) => ({ session: revive(r.session) })),
    skip: () => reward("skip", (r) => make(nextLevel(serial(r)), "game")),
  };
}
export type Play = ReturnType<typeof usePlay>;
