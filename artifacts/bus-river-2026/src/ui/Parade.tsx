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
import { ring, location } from "./path";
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
export const Parade = memo(function Parade({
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
  const times = step?.times,
    count = times?.length ?? 0;
  const size = Math.min(27 * g.k, g.roadH * 0.088);
  const path = useMemo(() => {
    if (!times || !step) return [];
    const intervals = Math.ceil(step.ms / (low ? 65 : 40)),
      inputRange = Array.from(
        { length: intervals + 1 },
        (_, j) => j / intervals,
      );
    return Array.from(
      { length: Math.min(queue.length - head, rules.visible + count) },
      (_, i) => {
        const pts = inputRange.map((t) =>
          location(i, t * step.ms, times, step.target.slot, g),
        );
        const tween = (f: (point: (typeof pts)[number], j: number) => number) =>
          progress.interpolate({ inputRange, outputRange: pts.map(f) });
        const foot = Array.from(
          { length: Math.ceil(step.ms / 98) + 1 },
          (_, j) => (j % 2 ? 1 : -1),
        );
        const stride = progress.interpolate({
          inputRange: foot.map((_, j) => j / (foot.length - 1)),
          outputRange: foot.map((v) => v * size * 0.1),
        });
        return {
          side: tween((p) => (p.facing === 0 ? 1 : 0)),
          flip: tween((p) => p.face),
          front: pts.some((p) => p.facing === 1)
            ? tween((p) => (p.facing === 1 ? 1 : 0))
            : null,
          back: pts.some((p) => p.facing === -1)
            ? tween((p) => (p.facing === -1 ? 1 : 0))
            : null,
          motion: {
            opacity: tween((p) => p.opacity),
            transform: [
              { translateX: tween((p) => p.x) },
              { translateY: tween((p) => p.y - p.lift * g.k) },
              { scale: tween((p) => p.scale) },
            ],
          },
          stride,
        };
      },
    );
  }, [step, progress, queue.length, head, g.w, g.park, g.roadH, g.strip, low]);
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
                outputRange: [-20 * g.k, 0],
              }),
            },
          ],
          opacity: regroup,
        },
      ]}
    >
      {queue.slice(head, head + rules.visible + count).map((c, i) => {
        const r = ring(i, g),
          a = path[i];
        return (
          <Animated.View
            key={head + i}
            style={[
              styles.actor,
              {
                width: size,
                height: size * 1.34,
                left: -size / 2,
                top: -size * 0.75,
                zIndex: Math.round(r.y) + (i < count ? 500 : 0),
              },
              a
                ? a.motion
                : {
                    transform: [{ translateX: r.x }, { translateY: r.y }],
                  },
            ]}
          >
            <View style={styles.shadow} />
            {a &&
              !low &&
              i < 12 + count &&
              [1, -1].map((d) => (
                <Animated.View
                  key={d}
                  style={[
                    styles.foot,
                    {
                      backgroundColor: paint[c],
                      transform: [
                        { translateX: Animated.multiply(a.stride, d) },
                      ],
                    },
                  ]}
                />
              ))}
            {a ? (
              <>
                <Animated.Image
                  source={sprites[c].person}
                  fadeDuration={0}
                  style={[
                    styles.full,
                    { opacity: a.side, transform: [{ scaleX: a.flip }] },
                  ]}
                />
                {a.front && (
                  <Animated.Image
                    source={sprites[c].front}
                    fadeDuration={0}
                    style={[styles.full, { opacity: a.front }]}
                  />
                )}
                {a.back && (
                  <Animated.Image
                    source={sprites[c].back}
                    fadeDuration={0}
                    style={[styles.full, { opacity: a.back }]}
                  />
                )}
              </>
            ) : (
              <Image
                source={
                  r.facing === 1
                    ? sprites[c].front
                    : r.facing === -1
                      ? sprites[c].back
                      : sprites[c].person
                }
                fadeDuration={0}
                style={[
                  styles.full,
                  { transform: [{ scaleX: r.facing ? 1 : r.face }] },
                ]}
              />
            )}
            {symbols && <Mark size={size * 0.39} color={c} />}
          </Animated.View>
        );
      })}
    </Animated.View>
  );
});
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
