import {
  useState,
  useLayoutEffect,
  useRef,
  useEffect,
  useCallback,
} from "react";
import {
  Animated,
  AppState,
  BackHandler,
  Easing,
  Platform,
} from "react-native";
import { start, move, undo, restart, type Step } from "../engine/game";
import { trials } from "../levels/trials";
import { feedback } from "../services/feedback";
import { en } from "../i18n/en";
import { economy } from "../config/economy.config";
const make = (index = 0) => ({
  index,
  session: start(trials[index]),
  frames: [] as Step[],
  paused: false,
  finished: false,
});
export function usePlay() {
  const [run, setRun] = useState(() => make()),
    [vibrate, setVibrate] = useState(true),
    [notice, setNotice] = useState("");
  const live = useRef(run),
    [bump, setBump] = useState({ id: -1, serial: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const update = useCallback((next: typeof run) => {
    live.current = next;
    setRun(next);
  }, []);
  const progress = useRef(new Animated.Value(0)).current;
  const active = run.frames[0],
    current = active?.before ?? run.session.now;
  const toast = (msg: string) => {
    clearTimeout(timer.current);
    setNotice(msg);
    timer.current = setTimeout(() => setNotice(""), 1600);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const pause = useCallback(
    (paused: boolean) => {
      const r = live.current;
      if (r.frames.length || r.session.now.status === "playing")
        update({ ...r, paused });
    },
    [update],
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") pause(true);
    });
    const back =
      Platform.OS === "android"
        ? BackHandler.addEventListener("hardwareBackPress", () => {
            const r = live.current;
            if (!r.frames.length && r.session.now.status !== "playing")
              return false;
            pause(!r.paused);
            return true;
          })
        : undefined;
    return () => {
      sub.remove();
      back?.remove();
    };
  }, [pause]);
  const played = useRef(0);
  useEffect(() => {
    if (!active || run.paused) return;
    const duration = Math.max(1, active.ms - played.current),
      started = Date.now();
    let completed = false;
    const motion = Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== "web",
    });
    motion.start(({ finished }) => {
      if (!finished || live.current.paused || live.current.frames[0] !== active)
        return;
      completed = true;
      played.current = 0;
      const r = live.current;
      const frames = r.frames.slice(1);
      update({ ...r, frames });
      if (!frames.length && r.session.now.status !== "playing" && vibrate)
        feedback(r.session.now.status === "won" ? "win" : "error");
    });
    return () => {
      motion.stop();
      if (!completed) played.current += Date.now() - started;
    };
  }, [active, progress, run.paused, update, vibrate]);
  // A new event starts at its own origin; resuming a paused event preserves its fraction.
  useLayoutEffect(() => {
    played.current = 0;
    progress.setValue(0);
  }, [active, progress]);
  const tap = (id: number) => {
    const r = live.current;
    if (r.paused || r.finished) return;
    const result = move(r.session, id);
    if (result.error) {
      if (result.error !== "inactive") {
        setBump((b) => ({ id, serial: b.serial + 1 }));
        if (vibrate) feedback("error");
        if (result.error === "full") toast(en.noSpace);
      }
      return;
    }
    if (vibrate) feedback("tap");
    setNotice("");
    update({
      ...r,
      session: result.game,
      frames: [...r.frames, ...result.steps],
    });
  };
  function rewind() {
    const r = live.current;
    if (r.frames.length) return toast(en.busy);
    if (!r.session.history.length) return toast(en.none);
    const session = undo(r.session);
    if (session === r.session) return toast(en.ad);
    update({ ...r, session });
  }
  function retry() {
    const r = live.current;
    const session = restart(r.session);
    if (session === r.session) return toast(en.ad);
    update({ ...make(r.index), session });
    setNotice("");
  }
  function next() {
    const r = live.current;
    if (r.frames.length || r.session.now.status !== "won") return;
    if (r.index + 1 === trials.length) update({ ...r, finished: true });
    else update(make(r.index + 1));
  }
  const pending = run.frames
    .filter((f) => f.kind === "park")
    .map((f) => f.target.v.id);
  return {
    run,
    current,
    active,
    progress,
    tap,
    bump,
    pause,
    notice,
    toast,
    vibrate,
    setVibrate,
    rewind,
    retry,
    next,
    pending,
    free: economy.undos - run.session.undos,
  };
}
export type Play = ReturnType<typeof usePlay>;
