import React, { memo, useMemo } from "react";
import {
  View,
  Text,
  Image,
  Platform,
  Animated,
  StyleSheet,
} from "react-native";
import { ink } from "../../constants/colors";
import { rules, paint } from "../config/levels.config";
import type { Color, Step } from "../engine/game";
import { sprites } from "./sprites";
import { timeline, sideOf } from "./path";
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
};
export const Parade = memo(
  function Parade({
    g,
    queue,
    head,
    step,
    progress,
    symbols,
    low,
    motion,
  }: Props) {
    const regroup = React.useRef(new Animated.Value(1)).current;
    React.useLayoutEffect(() => {
      if (!motion || low) return;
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
    const count = step?.times?.length ?? 0;
    const size = Math.min(19 * g.k, g.park * 0.079);
    const rows = useMemo(() => {
      const locate = timeline(head, step),
        ms = step?.ms ?? 0;
      const total = Math.min(queue.length - head, rules.visible + count + 24);
      const sideActive = new Set(
        (step?.times ?? []).map((_, i) => sideOf(head + i)),
      );
      const result = [];
      for (let i = 0; i < total; i++) {
        const id = head + i,
          side = sideOf(id),
          start = locate(id, 0, g),
          end = locate(id, ms, g);
        if (!start.opacity && !end.opacity && i >= count) continue;
        const walking = i < count,
          moving = sideActive.has(side);
        const sample = (t: number) => locate(id, t * ms, g);
        const intervals = walking
          ? Math.ceil(ms / (low ? 68 : 46))
          : Math.max(3, Math.ceil(ms / 175));
        const inputRange = moving
          ? Array.from({ length: intervals + 1 }, (_, j) => j / intervals)
          : [];
        const pts = inputRange.map(sample);
        const tween = (f: (p: typeof start) => number) =>
          progress.interpolate({ inputRange, outputRange: pts.map(f) });
        const pose = walking ? start : end;
        const front =
          walking && pts.some((p) => p.facing === 1)
            ? tween((p) => (p.facing === 1 ? 1 : 0))
            : null;
        const back =
          walking && pts.some((p) => p.facing === -1)
            ? tween((p) => (p.facing === -1 ? 1 : 0))
            : null;
        const flip = walking ? tween((p) => p.face) : pose.face;
        result.push({
          id,
          i,
          walking,
          pose,
          front,
          back,
          flip,
          sideOpacity: walking ? tween((p) => (p.facing === 0 ? 1 : 0)) : 1,
          motion: moving
            ? {
                opacity: tween((p) => p.opacity),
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
    }, [head, queue.length, step, g.w, g.park, g.strip, progress, low, size]);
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
        {rows.map(
          ({
            id,
            i,
            walking,
            pose,
            front,
            back,
            sideOpacity,
            flip,
            motion,
            stride,
          }) => {
            const c = queue[id],
              images = sprites[c];
            const box = {
              width: size,
              height: size * 1.25,
              left: -size / 2,
              top: -size * 0.79,
              zIndex: Math.round(pose.y) + (walking ? 500 - i : 0),
            };
            const still = (
              <Image
                source={
                  pose.facing === 1
                    ? images.front
                    : pose.facing === -1
                      ? images.back
                      : images.person
                }
                fadeDuration={0}
                style={[
                  styles.full,
                  { transform: [{ scaleX: pose.facing ? 1 : pose.face }] },
                ]}
              />
            );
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
                {walking ? (
                  <>
                    <Animated.Image
                      source={images.person}
                      fadeDuration={0}
                      style={[
                        styles.full,
                        { opacity: sideOpacity, transform: [{ scaleX: flip }] },
                      ]}
                    />
                    {front && (
                      <Animated.Image
                        source={images.front}
                        fadeDuration={0}
                        style={[styles.full, { opacity: front }]}
                      />
                    )}
                    {back && (
                      <Animated.Image
                        source={images.back}
                        fadeDuration={0}
                        style={[styles.full, { opacity: back }]}
                      />
                    )}
                  </>
                ) : (
                  still
                )}
                {symbols && <Mark size={size * 0.44} color={c} />}
              </Animated.View>
            );
          },
        )}
      </Animated.View>
    );
  },
  (prev, next) =>
    prev.queue === next.queue &&
    prev.head === next.head &&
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
  full: { position: "absolute", width: "100%", height: "100%" },
});
