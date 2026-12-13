import React, { memo, useMemo } from "react";
import {
  View,
  Text,
  Easing,
  Platform,
  Animated,
  StyleSheet,
} from "react-native";
import { ink } from "../../constants/colors";
import { rules, paint } from "../config/levels.config";
import type { Color, Step } from "../engine/game";
import { sprites } from "./sprites";
import { timeline, lapMs, capacity, freshOrbit, type Orbit } from "./path";
import type { Layout } from "./geometry";
import { en } from "../i18n/en";
export function Mark({ color, size }: { color: Color; size: number }) {
  return (
    <Text
      style={{
        position: "absolute",
        alignSelf: "center",
        fontSize: size,
        lineHeight: size * 1.19,
        textAlign: "center",
        color: ink.white,
        textShadowRadius: 2,
        textShadowColor: ink.navy,
        backgroundColor: ink.navy,
        borderRadius: 10,
        width: size * 1.25,
        top: "17%",
      }}
    >
      {en.symbols[Object.keys(paint).indexOf(color)]}
    </Text>
  );
}
type Props = {
  g: Layout;
  queue: Color[];
  head: number;
  step?: Step;
  progress: Animated.Value;
  symbols: boolean;
  motion: number;
  low: boolean;
  orbit: Orbit;
  paused: boolean;
  browsing: boolean;
};
export const Parade = memo(
  function Parade({
    g,
    queue,
    head,
    step,
    progress,
    orbit,
    paused,
    browsing,
    symbols,
    low,
    motion,
  }: Props) {
    const regroup = React.useRef(new Animated.Value(1)).current;
    React.useLayoutEffect(() => {
      if (!motion || low) {
        regroup.setValue(1);
        return;
      }
      regroup.setValue(0);
      const anim = Animated.spring(regroup, {
        toValue: 1,
        speed: 22,
        bounciness: 7,
        useNativeDriver: Platform.OS !== "web",
      });
      anim.start();
      return () => anim.stop();
    }, [regroup, motion, low]);
    const refill =
      head !== orbit.origin && queue.length > capacity + orbit.origin;
    // The first lap admits replacement rows. After that the belt closes on
    // itself: loop the second lap natively, without scheduling React frames.
    const idle = useMemo(() => {
      const first = new Animated.Value(0),
        repeat = new Animated.Value(0);
      return { first, repeat, value: Animated.add(first, repeat) };
    }, []);
    React.useLayoutEffect(() => {
      if (step) return;
      idle.first.setValue(0);
      idle.repeat.setValue(0);
      if (paused) return;
      // The JS loop restarts one frame late whenever lapMs isn't divisible
      // by the refresh period. Use elapsed time so the error never accumulates.
      if (Platform.OS === "web") {
        const start = performance.now();
        let frame = 0;
        function tick() {
          const t = (performance.now() - start) / lapMs;
          idle.first.setValue(refill && t >= 1 ? 1 + (t % 1) : t % 1);
          frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
      }
      const config = {
        duration: lapMs,
        toValue: 1,
        easing: Easing.linear,
        isInteraction: false,
        useNativeDriver: true,
      };
      const warm = Animated.timing(idle.first, config),
        loop = Animated.loop(Animated.timing(idle.repeat, config));
      if (!refill) loop.start();
      else
        warm.start(({ finished }) => {
          if (finished) loop.start();
        });
      return () => {
        warm.stop();
        loop.stop();
      };
    }, [idle, step, paused, orbit, refill]);
    const count = step?.times?.length ?? 0;
    const size = Math.min(19.2 * g.k, g.park * 0.077);
    const rows = useMemo(() => {
      const locate = timeline(head, step, browsing ? freshOrbit(head) : orbit),
        cycles = step || !refill ? 1 : 2,
        ms = step?.ms ?? lapMs * cycles;
      const ranges = new Map<number, number[]>();
      const interpolate = (inputRange: number[], outputRange: number[]) => {
        const config = {
          inputRange,
          outputRange,
          extrapolate: "clamp" as const,
        };
        return step
          ? progress.interpolate(config)
          : idle.value.interpolate(config);
      };
      const total = Math.min(queue.length - head, rules.visible + count + 36);
      const result = [];
      for (let i = 0; i < total; i++) {
        const id = head + i,
          start = locate(id, 0, g),
          end = locate(id, ms, g),
          walking = i < count;
        if (!start.opacity && !end.opacity && !walking) continue;
        const moving =
          walking ||
          i < capacity ||
          Math.hypot(start.x - end.x, start.y - end.y) > 0.01 ||
          start.opacity !== end.opacity;
        const intervals = Math.ceil(
          ms /
            (walking
              ? low
                ? 50
                : 30
              : step
                ? low
                  ? 86
                  : 55
                : low
                  ? 160
                  : 100),
        );
        let inputRange = ranges.get(intervals);
        if (!inputRange) {
          inputRange = Array.from(
            { length: intervals + 1 },
            (_, j) => (cycles * j) / intervals,
          );
          ranges.set(intervals, inputRange);
        }
        const pts = moving
          ? inputRange.map((_, j) =>
              j === 0
                ? start
                : j === intervals
                  ? end
                  : locate(id, (ms * j) / intervals, g),
            )
          : [];
        const tween = (f: (p: typeof start) => number) =>
          interpolate(inputRange, pts.map(f));
        const poseIndex = (p: typeof start) =>
          p.facing === 1 ? 2 : p.facing === -1 ? 3 : p.face === 1 ? 0 : 1;
        // Step between the four atlas cells without sliding through adjacent cells.
        const keys = [0],
          values = [-size * poseIndex(start)];
        for (let j = 1; j < pts.length; j++) {
          const x = -size * poseIndex(pts[j]);
          if (x === values[values.length - 1]) continue;
          const key = (inputRange[j] + inputRange[j - 1]) / 2;
          keys.push(key - 0.00001, key);
          values.push(values[values.length - 1], x);
        }
        const sprite =
          keys.length === 1 ? values[0] : interpolate(keys, values);
        result.push({
          id,
          i,
          walking,
          sprite,
          motion: moving
            ? {
                opacity:
                  walking || start.opacity !== end.opacity
                    ? tween((p) => p.opacity)
                    : start.opacity,
                transform: [
                  { translateX: tween((p) => p.x) },
                  { translateY: tween((p) => p.y - p.lift * g.k) },
                  ...(walking ? [{ scale: tween((p) => p.scale) }] : []),
                ],
              }
            : {
                opacity: start.opacity,
                transform: [{ translateX: start.x }, { translateY: start.y }],
              },
          stride:
            walking && !low
              ? tween((p) => Math.sin(p.lift * 2.1) * size * 0.16)
              : null,
        });
      }
      return result;
    }, [
      head,
      queue.length,
      step,
      g.w,
      g.park,
      g.strip,
      progress,
      low,
      size,
      orbit,
      browsing,
      refill,
      idle,
      count,
    ]);
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            zIndex: 6,
            transform: [
              {
                translateY: regroup.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-22 * g.k, 0],
                }),
              },
            ],
            opacity: regroup,
          },
        ]}
      >
        {rows.map(({ id, i, walking, sprite, motion, stride }) => {
          const c = queue[id],
            images = sprites[c];
          const box = {
            width: size,
            height: size * 1.25,
            left: -size / 2,
            top: -size * 0.79,
            zIndex: walking ? 500 - i : id % 4,
          };
          return (
            <Animated.View key={id} style={[styles.actor, box, motion]}>
              {walking && <View style={styles.shadow} />}
              {stride &&
                [1, -1].map((d) => (
                  <Animated.View
                    key={d}
                    style={[
                      styles.foot,
                      {
                        backgroundColor: ink.navy,
                        transform: [
                          { translateX: Animated.multiply(stride, d) },
                        ],
                      },
                    ]}
                  />
                ))}
              <View style={styles.clip}>
                <Animated.Image
                  resizeMode="stretch"
                  source={images.poses}
                  fadeDuration={0}
                  style={{
                    width: size * 4,
                    height: size * 1.25,
                    transform: [{ translateX: sprite }],
                  }}
                />
              </View>
              {symbols && <Mark size={size * 0.44} color={c} />}
            </Animated.View>
          );
        })}
      </Animated.View>
    );
  },
  (prev, next) =>
    prev.queue === next.queue &&
    prev.head === next.head &&
    prev.orbit === next.orbit &&
    prev.browsing === next.browsing &&
    prev.paused === next.paused &&
    prev.step === next.step &&
    prev.progress === next.progress &&
    prev.motion === next.motion &&
    prev.low === next.low &&
    prev.symbols === next.symbols &&
    prev.g.w === next.g.w &&
    prev.g.park === next.g.park &&
    prev.g.strip === next.g.strip,
);
const styles = StyleSheet.create({
  actor: { position: "absolute" },
  foot: {
    position: "absolute",
    left: "33%",
    width: "31%",
    height: "19%",
    bottom: "2%",
    borderColor: ink.navy,
    borderWidth: 0.6,
    borderRadius: 8,
  },
  shadow: {
    position: "absolute",
    bottom: 0,
    width: "84%",
    left: "10%",
    height: "18%",
    borderRadius: 18,
    backgroundColor: ink.shadow,
  },
  clip: { ...StyleSheet.absoluteFill, overflow: "hidden" },
});
